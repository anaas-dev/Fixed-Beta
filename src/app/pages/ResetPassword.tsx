import React, { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Lock, Check, AlertCircle } from 'lucide-react';
import { supabase } from '../utils/supabaseClient';
import { toast } from 'sonner';

interface ResetPasswordProps {
  onComplete: () => void;
}

export default function ResetPassword({ onComplete }: ResetPasswordProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
        toast.error("Please enter a new password");
        return;
    }
    if (password !== confirmPassword) {
        toast.error("Passwords do not match");
        return;
    }
    if (password.length < 6) {
        toast.error("Password must be at least 6 characters");
        return;
    }

    setIsLoading(true);
    try {
        const { error } = await supabase.auth.updateUser({
            password: password
        });

        if (error) throw error;

        toast.success("Password updated successfully!");
        onComplete();
    } catch (error: any) {
        console.error("Error updating password:", error);
        toast.error(error.message || "Failed to update password");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f0e24]/90 backdrop-blur-sm">
        <div className="w-full max-w-md mx-4">
            <div className="bg-[#1e1b4b] border border-white/10 rounded-3xl p-8 shadow-2xl">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="text-purple-400" size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Set New Password</h1>
                    <p className="text-white/60">Please enter your new password below</p>
                </div>

                <form onSubmit={handleUpdatePassword} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">New Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                            <Input 
                                type="password" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter new password"
                                className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">Confirm Password</label>
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                            <Input 
                                type="password" 
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm new password"
                                className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                            />
                        </div>
                    </div>

                    <Button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full h-12 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 transition-all hover:scale-[1.02]"
                    >
                        {isLoading ? "Updating..." : "Update Password"}
                    </Button>
                </form>
            </div>
        </div>
    </div>
  );
}