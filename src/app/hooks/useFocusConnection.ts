import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../utils/supabaseClient';
import { RealtimeChannel } from '@supabase/supabase-js';

const STUN_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ]
};

export type ConnectionState = 'idle' | 'matching' | 'connecting' | 'connected' | 'failed' | 'disconnected';

interface SignalMessage {
  type: 'offer' | 'answer' | 'ice' | 'invite' | 'reject' | 'chat';
  from: string;
  to: string;
  data?: any;
}

export function useFocusConnection(
  enabled: boolean, 
  mode: string,
  localMediaStream: MediaStream | null,
  onMessage?: (msg: any) => void
) {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [peerId, setPeerId] = useState<string | null>(null);
  const onMessageRef = useRef(onMessage);

  useEffect(() => {
      onMessageRef.current = onMessage;
  }, [onMessage]);
  
  // Refs to keep track of state without triggering re-renders inside callbacks
  const userIdRef = useRef<string>(() => {
    // Persist User ID in session storage to prevent "ghost peers" on refresh
    if (typeof sessionStorage !== 'undefined') {
        let stored = sessionStorage.getItem('focus_session_user_id');
        if (!stored) {
            stored = crypto.randomUUID();
            sessionStorage.setItem('focus_session_user_id', stored);
        }
        return stored;
    }
    return crypto.randomUUID();
  });
  // Execute the initializer once if it's a function (mimicking lazy init for ref)
  if (typeof userIdRef.current === 'function') {
      userIdRef.current = (userIdRef.current as Function)();
  }

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isInitiatorRef = useRef(false);
  const connectedPeerIdRef = useRef<string | null>(null);
  
  // Connection Timeout
  useEffect(() => {
    let timeout: any;
    if (connectionState === 'connecting') {
      timeout = setTimeout(() => {
        console.warn('Connection timed out');
        setConnectionState('failed');
        setError('Connection timed out. The partner may have left.');
        if (peerConnectionRef.current) {
            peerConnectionRef.current.close();
            peerConnectionRef.current = null;
        }
      }, 15000); // 15 seconds
    }
    return () => clearTimeout(timeout);
  }, [connectionState]);

  // Initialize PeerConnection
  const createPeerConnection = useCallback(() => {
    if (peerConnectionRef.current) return peerConnectionRef.current;

    const pc = new RTCPeerConnection(STUN_SERVERS);
    
    pc.onicecandidate = (event) => {
      if (event.candidate && connectedPeerIdRef.current) {
        sendSignal('ice', event.candidate);
      }
    };

    pc.ontrack = (event) => {
      console.log('Received remote track', event.streams[0]);
      setRemoteStream(event.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      console.log('Connection state:', pc.connectionState);
      if (pc.connectionState === 'connected') {
        setConnectionState('connected');
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        setConnectionState('failed');
        setError('Connection lost');
      }
    };

    // Add local tracks if available
    if (localMediaStream) {
      localMediaStream.getTracks().forEach(track => {
        pc.addTrack(track, localMediaStream);
      });
    }

    peerConnectionRef.current = pc;
    return pc;
  }, [localMediaStream]);

  // Send signaling message
  const sendSignal = (type: SignalMessage['type'], data?: any) => {
    if (!channelRef.current || !connectedPeerIdRef.current) return;
    
    channelRef.current.send({
      type: 'broadcast',
      event: 'signal',
      payload: {
        type,
        from: userIdRef.current,
        to: connectedPeerIdRef.current,
        data
      }
    });
  };

  // Handle incoming signals
  const handleSignal = async (payload: SignalMessage) => {
    if (payload.to !== userIdRef.current) return;
    
    // Ignore if we are already connected to someone else (unless it's the same person)
    if (connectedPeerIdRef.current && connectedPeerIdRef.current !== payload.from) return;

    // Fix: Set peer ID before creating PC to ensure callbacks have access to it
    connectedPeerIdRef.current = payload.from;
    setPeerId(payload.from);

    const pc = peerConnectionRef.current || createPeerConnection();

    try {
      switch (payload.type) {
        case 'invite':
          // Received invite, accept it and wait for offer
          setConnectionState('connecting');
          // We don't need to do anything specifically for invite other than lock onto this peer
          break;

        case 'offer':
          setConnectionState('connecting');
          await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSignal('answer', answer);
          break;

        case 'answer':
          await pc.setRemoteDescription(new RTCSessionDescription(payload.data));
          break;

        case 'ice':
          if (payload.data) {
             try {
                await pc.addIceCandidate(new RTCIceCandidate(payload.data));
             } catch (e) {
                console.error("Error adding ice candidate", e);
             }
          }
          break;
          
        case 'chat':
          if (onMessageRef.current) {
              onMessageRef.current(payload.data);
          }
          break;
      }
    } catch (err) {
      console.error('Signaling error:', err);
      setError('Failed to establish connection');
      setConnectionState('failed');
    }
  };

  // Matching Logic
  const attemptMatch = useCallback(async (presenceState: any) => {
    if (connectedPeerIdRef.current || connectionState === 'connected' || connectionState === 'connecting') return;

    const myId = userIdRef.current;
    const users = Object.values(presenceState).flat() as any[];
    
    // Find other available users in same mode
    const candidates = users.filter(u => 
      u.userId !== myId && 
      u.status === 'idle' && 
      u.mode === mode
    );

    if (candidates.length > 0) {
      // Sort to ensure deterministic pairing
      candidates.sort((a, b) => a.joinTime - b.joinTime);
      
      const target = candidates[0];
      
      // Simple collision avoidance: Lower ID initiates
      if (myId < target.userId) {
        console.log('Initiating connection with', target.userId);
        isInitiatorRef.current = true;
        connectedPeerIdRef.current = target.userId;
        setPeerId(target.userId);
        setConnectionState('connecting');
        
        // Update my status to avoid others picking me
        await channelRef.current?.track({ 
            userId: myId, 
            status: 'busy', 
            mode,
            joinTime: Date.now() 
        });

        // Send invite
        // We broadcast invite specifically to this user
        channelRef.current?.send({
          type: 'broadcast',
          event: 'signal',
          payload: {
             type: 'invite',
             from: myId,
             to: target.userId
          }
        });

        // Start WebRTC Offer flow
        const pc = createPeerConnection();
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        // Wait a tiny bit for invite to be processed or just send offer immediately
        // Sending invite first is good practice to reserve the peer, but for simplicity sending offer works
        sendSignal('offer', offer);
      }
    }
  }, [mode, connectionState, createPeerConnection]);

  // Main Effect
  useEffect(() => {
    if (!enabled) {
      // Cleanup
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
      if (channelRef.current) {
        channelRef.current.unsubscribe();
        channelRef.current = null;
      }
      setConnectionState('idle');
      setRemoteStream(null);
      connectedPeerIdRef.current = null;
      setPeerId(null);
      return;
    }

    setConnectionState('matching');
    
    // Setup Supabase Channel
    const channel = supabase.channel('focus-lobby', {
       config: {
         presence: {
           key: userIdRef.current,
         },
       },
    });

    channel
      .on('broadcast', { event: 'signal' }, (payload) => {
        handleSignal(payload.payload as SignalMessage);
      })
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        attemptMatch(state);
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.track({ 
            userId: userIdRef.current, 
            status: 'idle', 
            mode,
            joinTime: Date.now() 
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.unsubscribe();
      if (peerConnectionRef.current) {
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
      }
    };
  }, [enabled, mode]);

  // Handle local stream updates (toggle mic/cam)
  useEffect(() => {
    const pc = peerConnectionRef.current;
    if (pc && localMediaStream) {
       // Replace tracks logic if needed, or just relying on track enabled/disabled in UI
       // RTCPeerConnection handles track updates if they are the same MediaStreamTracks
       // If the stream object changed entirely, we might need to replace senders.
       
       const senders = pc.getSenders();
       localMediaStream.getTracks().forEach(track => {
          const sender = senders.find(s => s.track?.kind === track.kind);
          if (sender) {
             sender.replaceTrack(track);
          } else {
             pc.addTrack(track, localMediaStream);
          }
       });
    }
  }, [localMediaStream]);

  return {
    connectionState,
    remoteStream,
    error,
    peerId,
    sendMessage: (text: string) => sendSignal('chat', { text, timestamp: Date.now() }),
    endConnection: () => {
       if (peerConnectionRef.current) peerConnectionRef.current.close();
       if (channelRef.current) channelRef.current.unsubscribe();
       setConnectionState('disconnected');
    }
  };
}
