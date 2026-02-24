import React from 'react';
import { Check, ArrowRight, Zap, Heart, BookOpen, Star } from 'lucide-react';
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { motion } from "motion/react";
import { clsx } from 'clsx';

interface PricingFeatureProps {
    text: string;
    included: boolean;
}

const PricingFeature = ({ text, included }: PricingFeatureProps) => (
    <div className="flex items-start gap-3 text-sm">
        <div className={clsx(
            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
            included ? "border-purple-500/50 bg-purple-500/20 text-purple-300" : "border-white/10 bg-white/5 text-white/20"
        )}>
            {included ? <Check size={12} strokeWidth={3} /> : <div className="h-0.5 w-2 bg-white/20 rotate-45" />}
        </div>
        <span className={clsx("leading-tight", included ? "text-white/90" : "text-white/40")}>{text}</span>
    </div>
);

interface PricingCardProps {
    title: string;
    price: string;
    period: string;
    monthlyEquivalent?: string;
    description: string;
    features: string[];
    isPopular?: boolean;
    isWellbeing?: boolean;
    badge?: string;
    ctaText: string;
    ctaVariant?: "default" | "outline" | "secondary" | "ghost" | "link";
    onSelect?: () => void;
    delay?: number;
    mode?: 'default' | 'dialog';
}

const PricingCard = ({ 
    title, 
    price, 
    period,
    monthlyEquivalent,
    description, 
    features, 
    isPopular, 
    isWellbeing,
    badge,
    ctaText, 
    ctaVariant = "outline",
    onSelect,
    delay = 0,
    mode = 'default' 
}: PricingCardProps) => {
    // We use the same styling for both modes to ensure consistency
    // The dialog mode might have slight layout tweaks but the card internals remain consistent
    const isDialog = mode === 'dialog';

    return (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay }}
            className={clsx(
                "relative flex flex-col h-full border transition-all duration-300 rounded-2xl",
                isPopular 
                    ? "bg-[#2e2b5b]/80 border-purple-500/50 shadow-2xl shadow-purple-900/30 scale-105 p-8 z-10" 
                    : isWellbeing
                        ? "bg-[#1e1b4b]/60 border-teal-500/30 hover:border-teal-500/50 shadow-xl shadow-teal-900/10 p-6 mt-4"
                        : "bg-[#1e1b4b]/60 border-white/10 hover:border-white/20 shadow-xl p-6 mt-4"
            )}
        >
            {badge && (
                <div className={clsx("absolute left-0 right-0 flex justify-center", 
                    isPopular ? "-top-4" : "-top-3"
                )}>
                    <Badge className={clsx(
                        "text-white border-0 font-bold uppercase tracking-wider shadow-lg px-3 py-1 text-[10px] rounded-full",
                        isPopular ? "bg-[#a855f7] hover:bg-[#9333ea]" : 
                        isWellbeing ? "bg-[#0d9488] hover:bg-[#0f766e]" : 
                        "bg-white/10 hover:bg-white/20 backdrop-blur-md"
                    )}>
                        {badge}
                    </Badge>
                </div>
            )}

            <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                    <h3 className={clsx(
                        "font-bold uppercase tracking-widest text-base",
                        isPopular ? "text-white" : "text-white"
                    )}>
                        {title}
                    </h3>
                    {isPopular && <Zap size={16} className="text-purple-400 fill-purple-400" />}
                </div>
                <div className="flex items-baseline gap-1 mb-1">
                    <span className={clsx("font-bold text-white", 
                        isPopular ? "text-4xl" : "text-3xl"
                    )}>${price}</span>
                    <span className="text-sm text-white/50 font-medium">{period}</span>
                </div>
                {monthlyEquivalent && (
                    <p className="text-[10px] text-green-400 font-medium mb-2">
                        {monthlyEquivalent}
                    </p>
                )}
                <p className="text-white/60 leading-relaxed text-xs min-h-[40px]">
                    {description}
                </p>
            </div>

            <div className="flex-1 mb-6">
                <div className="space-y-3">
                    {features.map((feature, i) => (
                        <PricingFeature key={i} text={feature} included={true} />
                    ))}
                </div>
            </div>

            <Button 
                variant={isPopular ? "default" : "outline"}
                className={clsx(
                    "w-full font-bold tracking-wide transition-all rounded-xl h-10 text-xs sm:text-sm",
                    isPopular 
                        ? "bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] hover:opacity-90 text-white shadow-lg shadow-purple-500/25" 
                        : isWellbeing
                            ? "bg-transparent border-teal-500/50 text-white hover:bg-teal-500/10"
                            : "bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white"
                )}
                onClick={onSelect}
            >
                {ctaText}
            </Button>
            
            <p className="mt-3 text-center text-white/30 font-medium text-[9px]">
                Cancel anytime
            </p>
        </motion.div>
    );
};

export const PricingSection = ({ mode = 'default' }: { mode?: 'default' | 'dialog' }) => {
    const [billingCycle, setBillingCycle] = React.useState<'monthly' | 'annual'>('monthly');
    const isDialog = mode === 'dialog';

    return (
        <section className="w-full relative">
            <div className="w-full relative z-10">
                <div className={clsx("text-center mx-auto space-y-4", isDialog ? "max-w-4xl mb-12" : "max-w-3xl mb-10")}>
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                    >
                        <h2 className="font-bold text-white tracking-tight text-3xl md:text-5xl mb-4">
                            Invest in Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c084fc] to-[#f472b6]">Growth</span>
                        </h2>
                        <p className="text-white/60 mx-auto text-base max-w-2xl">
                            Choose the plan that fits your academic journey. Built for focus, not distraction.
                        </p>
                    </motion.div>

                    {/* Billing Toggle */}
                    <div className="flex flex-col items-center gap-2 pt-6">
                        <div className="relative p-1 bg-[#2e2b5b] rounded-full flex items-center border border-white/10">
                            <button
                                onClick={() => setBillingCycle('monthly')}
                                className={clsx(
                                    "relative rounded-full font-semibold transition-all duration-200 z-10 px-6 py-2 text-sm",
                                    billingCycle === 'monthly' ? "text-white" : "text-white/60 hover:text-white"
                                )}
                            >
                                <span className="relative z-10">Monthly</span>
                                {billingCycle === 'monthly' && (
                                    <motion.div
                                        layoutId="billing-highlight"
                                        className="absolute inset-0 bg-[#4c1d95] rounded-full shadow-lg"
                                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                    />
                                )}
                            </button>
                            <button
                                onClick={() => setBillingCycle('annual')}
                                className={clsx(
                                    "relative rounded-full font-semibold transition-all duration-200 z-10 px-6 py-2 text-sm",
                                    billingCycle === 'annual' ? "text-white" : "text-white/60 hover:text-white"
                                )}
                            >
                                <span className="relative z-10">Annual</span>
                                {billingCycle === 'annual' && (
                                    <motion.div
                                        layoutId="billing-highlight"
                                        className="absolute inset-0 bg-[#4c1d95] rounded-full shadow-lg"
                                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                    />
                                )}
                            </button>
                        </div>
                        <div className="h-6">
                            {billingCycle === 'annual' ? (
                                <motion.span 
                                    initial={{ opacity: 0, y: -5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="text-xs font-semibold text-[#4ade80]"
                                >
                                    Save 20% with annual billing
                                </motion.span>
                            ) : (
                                <span className="text-xs font-medium text-white/30">
                                    Save 20% with annual billing
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 items-start mx-auto px-4 gap-6 lg:gap-8 max-w-7xl">
                    {/* Basic Plan */}
                    <PricingCard 
                        mode={mode}
                        title="Basic"
                        price={billingCycle === 'monthly' ? "14.99" : "144"}
                        period={billingCycle === 'monthly' ? "/ month" : "/ year"}
                        monthlyEquivalent={billingCycle === 'annual' ? "Equivalent to $12.00 / mo" : undefined}
                        description="Affordable entry point for students."
                        features={[
                            "Core learning content access",
                            "Structured study paths",
                            "AI-generated summaries",
                            "Progress tracking",
                            "Limited daily usage"
                        ]}
                        badge="Get Started"
                        ctaText="Start with Basic"
                        delay={0.1}
                    />

                    {/* Premium Plan */}
                    <PricingCard 
                        mode={mode}
                        title="Premium"
                        price={billingCycle === 'monthly' ? "29.99" : "288"}
                        period={billingCycle === 'monthly' ? "/ month" : "/ year"}
                        monthlyEquivalent={billingCycle === 'annual' ? "Equivalent to $24.00 / mo" : undefined}
                        description="The core Growth experience for serious learners."
                        features={[
                            "Everything in Basic",
                            "Advanced active learning tools",
                            "Personalized learning paths",
                            "Performance analytics & insights",
                            "Priority access to new features"
                        ]}
                        isPopular={true}
                        badge="Most Popular"
                        ctaText="Upgrade to Premium"
                        ctaVariant="default"
                        delay={0.2}
                    />

                    {/* Wellbeing Plan */}
                    <PricingCard 
                        mode={mode}
                        title="Wellbeing"
                        price={billingCycle === 'monthly' ? "39.99" : "384"}
                        period={billingCycle === 'monthly' ? "/ month" : "/ year"}
                        monthlyEquivalent={billingCycle === 'annual' ? "Equivalent to $32.00 / mo" : undefined}
                        description="Mental clarity, stress reduction & resilience."
                        features={[
                            "Everything in Premium",
                            "Wellbeing & mental tools",
                            "Stress & burnout prevention",
                            "Guided routines for exams",
                            "AI wellbeing companion"
                        ]}
                        isWellbeing={true}
                        badge="Peak Performance"
                        ctaText="Unlock Wellbeing"
                        ctaVariant="default"
                        delay={0.3}
                    />
                </div>

                <div className={clsx("text-center", isDialog ? "mt-16" : "mt-12")}>
                    <p className="text-white/40 text-sm">
                        Need a custom plan? <a href="#" className="text-purple-400 hover:text-purple-300 underline underline-offset-4">Contact Sales</a>
                    </p>
                </div>
            </div>
        </section>
    );
};
