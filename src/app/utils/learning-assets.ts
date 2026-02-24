import { projectId, publicAnonKey } from "@/utils/supabase/info";
import { LearningAsset, MaskRect } from "../types/learning-assets";
import { supabase } from "./supabaseClient";

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

async function getSessionToken() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
}

export async function fetchLearningAssets(): Promise<LearningAsset[]> {
  try {
    const token = await getSessionToken();
    if (!token) return [];

    const res = await fetch(`${API_BASE}/learning-assets`, {
      headers: {
        'Authorization': `Bearer ${publicAnonKey}`,
        'X-User-Token': token
      }
    });

    if (res.status === 401) {
      const errBody = await res.text();
      console.warn(`Unauthorized access to learning assets (401). Server response: ${errBody}`);
      return [];
    }

    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Failed to fetch assets: ${res.status} ${errText}`);
    }

    const data = await res.json();
    return data.assets || [];
  } catch (error) {
    console.error(error);
    return [];
  }
}

export async function createLearningAsset(asset: LearningAsset): Promise<LearningAsset | null> {
  try {
    const token = await getSessionToken();
    if (!token) throw new Error("Not authenticated");

    const res = await fetch(`${API_BASE}/learning-assets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
        'X-User-Token': token
      },
      body: JSON.stringify(asset)
    });
    if (!res.ok) throw new Error('Failed to create asset');
    const data = await res.json();
    return data.asset;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function updateLearningAsset(id: string, updates: Partial<LearningAsset>): Promise<LearningAsset | null> {
  try {
    const token = await getSessionToken();
    if (!token) throw new Error("Not authenticated");

    const res = await fetch(`${API_BASE}/learning-assets/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${publicAnonKey}`,
        'X-User-Token': token
      },
      body: JSON.stringify(updates)
    });
    if (!res.ok) throw new Error('Failed to update asset');
    const data = await res.json();
    return data.asset;
  } catch (error) {
    console.error(error);
    return null;
  }
}

export async function uploadImageFile(file: File): Promise<string | null> {
  try {
    const token = await getSessionToken();
    const headers: Record<string, string> = {
        'Authorization': `Bearer ${publicAnonKey}`
    };
    if (token) {
        headers['X-User-Token'] = token;
    }

    const formData = new FormData();
    formData.append('file', file);
    
    const res = await fetch(`${API_BASE}/storage/upload`, {
      method: 'POST',
      headers: headers,
      body: formData
    });
    
    if (!res.ok) throw new Error('Upload failed');
    const data = await res.json();
    return data.url;
  } catch (error) {
    console.error("Upload error:", error);
    return null;
  }
}

export async function smartExtractImages(file: File): Promise<{ url: string, name: string }[]> {
    const token = await getSessionToken();
    const headers: Record<string, string> = {
        'Authorization': `Bearer ${publicAnonKey}`
    };
    if (token) {
        headers['X-User-Token'] = token;
    }

    const formData = new FormData();
    formData.append('file', file);
    
    const res = await fetch(`${API_BASE}/smart-extract`, {
      method: 'POST',
      headers: headers,
      body: formData
    });
    
    if (!res.ok) {
        throw new Error(`Smart extraction failed: ${res.status}`);
    }
    
    const data = await res.json();
    return data.images || [];
}
