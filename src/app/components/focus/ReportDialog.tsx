import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { toast } from 'sonner';
import { supabase } from '../../utils/supabaseClient';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;

interface ReportDialogProps {
    isOpen: boolean;
    onClose: () => void;
    targetUserId: string;
    onReportSubmitted: () => void;
}

export function ReportDialog({ isOpen, onClose, targetUserId, onReportSubmitted }: ReportDialogProps) {
    const [reason, setReason] = useState('disruptive');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            
            if (!session) return;

            await fetch(`${supabaseFunctionsUrl}/focus/report`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ targetUserId, reason })
            });
            
            toast.success("Report submitted. We will review this user.");
            onReportSubmitted();
            onClose();
        } catch (e) {
            toast.error("Failed to submit report");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Report User</DialogTitle>
                    <DialogDescription>
                        Why are you reporting this user? This will be kept anonymous.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <RadioGroup value={reason} onValueChange={setReason}>
                        <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="disruptive" id="r1" />
                            <Label htmlFor="r1">Disruptive behavior</Label>
                        </div>
                        <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="harassment" id="r2" />
                            <Label htmlFor="r2">Harassment or inappropriate language</Label>
                        </div>
                        <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="inappropriate_profile" id="r3" />
                            <Label htmlFor="r3">Inappropriate profile</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="spam" id="r4" />
                            <Label htmlFor="r4">Spam or distraction</Label>
                        </div>
                    </RadioGroup>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button variant="destructive" onClick={handleSubmit} disabled={isSubmitting}>
                        {isSubmitting ? "Reporting..." : "Report User"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
