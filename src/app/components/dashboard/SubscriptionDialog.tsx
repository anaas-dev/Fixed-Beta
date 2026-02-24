import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import { PricingSection } from "../subscription/PricingSection";

interface SubscriptionDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SubscriptionDialog({ isOpen, onOpenChange }: SubscriptionDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-[95vw] sm:max-w-[95vw] w-full h-[95vh] bg-[#1e1b4b] border-white/10 text-white p-0 overflow-hidden shadow-2xl rounded-3xl"
      >
        <DialogTitle className="sr-only">Subscription Plans</DialogTitle>
        <DialogDescription className="sr-only">
          Choose a subscription plan that fits your needs. Options include Basic, Premium, and Wellbeing tiers.
        </DialogDescription>
        <div className="h-full overflow-y-auto px-4 py-8 md:px-8 md:py-12 flex items-center justify-center">
            <PricingSection mode="dialog" />
        </div>
      </DialogContent>
    </Dialog>
  );
}