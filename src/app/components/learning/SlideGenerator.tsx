import React, { useEffect, useRef, useState } from 'react';
import Reveal from 'reveal.js';
// Theme CSS removed to avoid font loading issues
import { LearningAsset } from '../../types/learning-assets';
import { Loader2, X, Sparkles, RefreshCw, Download } from 'lucide-react';
import { Button } from "../ui/button";
import { useSubscription } from '../../context/SubscriptionContext';

interface SlideGeneratorProps {
    assets: LearningAsset[];
    onClose: () => void;
}
// ... (skip lines)

export const SlideGenerator: React.FC<SlideGeneratorProps> = ({ assets, onClose }) => {
    const deckDivRef = useRef<HTMLDivElement>(null);
    const revealRef = useRef<Reveal.Api | null>(null);
    const [slides, setSlides] = useState<Slide[]>([]);
    const [loading, setLoading] = useState(true);
    const { checkAccess } = useSubscription();

    useEffect(() => {
        // Initial generation is allowed (or maybe not? Prompt says "Regenerate questions on an existing course... Block the action")
        // Slide generator is usually for course creation or viewing. 
        // If it's creating, it's covered by course limit. 
        // If it's re-viewing, it's fine. 
        // Regenerating inside the view should be blocked.
        generate(true);
    }, [assets]);

    const generate = async (isInitial = false) => {
        if (!isInitial && !checkAccess('regenerate')) return;
        
        setLoading(true);
        const generated = await generateSlidesWithAI(assets);
        setSlides(generated);
        setLoading(false);
    };

    useEffect(() => {
        if (!loading && slides.length > 0 && deckDivRef.current) {
            // Initialize Reveal.js
            // We need a small delay to ensure DOM is rendered
            setTimeout(() => {
                if (revealRef.current) {
                    revealRef.current.destroy();
                }

                const deck = new Reveal(deckDivRef.current!, {
                    embedded: true,
                    hash: false,
                    mouseWheel: true,
                    transition: 'slide', // none/fade/slide/convex/concave/zoom
                    backgroundTransition: 'fade',
                    autoAnimate: true, // Enable auto-animate
                    controls: true,
                    progress: true,
                    center: true,
                });

                deck.initialize().then(() => {
                    revealRef.current = deck;
                });
            }, 100);
        }

        return () => {
            if (revealRef.current) {
                // revealRef.current.destroy(); 
                // Cleanup sometimes causes issues if component unmounts rapidly, handle with care
            }
        };
    }, [loading, slides]);

    return (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
            {/* Header */}
            <div className="h-14 bg-gray-900 border-b border-gray-800 flex justify-between items-center px-4 shrink-0">
                <div className="flex items-center gap-2 text-white">
                    <Sparkles className="text-purple-400" size={20} />
                    <span className="font-bold">AI Slide Generator</span>
                    <span className="text-xs bg-purple-900 text-purple-200 px-2 py-0.5 rounded border border-purple-700">gpt-5-nano</span>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={generate} disabled={loading} className="text-white hover:bg-white/10">
                        <RefreshCw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Regenerate
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onClose} className="text-white hover:bg-white/10">
                        <X size={20} />
                    </Button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 relative overflow-hidden bg-gray-950">
                {loading ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                        <Loader2 size={48} className="animate-spin text-purple-500 mb-4" />
                        <h3 className="text-xl font-medium">Generating Presentation...</h3>
                        <p className="text-gray-400 mt-2">Analyzing {assets.length} documents and structuring context...</p>
                    </div>
                ) : (
                    <div className="reveal" ref={deckDivRef} style={{ height: '100%', width: '100%' }}>
                        <div className="slides">
                            {slides.map((slide, index) => (
                                <section key={slide.id} data-auto-animate>
                                    {/* Horizontal Slide Content */}
                                    <section data-auto-animate>
                                        <h2 data-id="title">{slide.title}</h2>
                                        <div className="r-stack">
                                            <ul className="text-left mt-8 space-y-4">
                                                {slide.content.map((item, i) => (
                                                    <li key={i} className="fragment fade-up">{item}</li>
                                                ))}
                                            </ul>
                                        </div>
                                        {slide.notes && <aside className="notes">{slide.notes}</aside>}
                                    </section>

                                    {/* Vertical Slides (Details) */}
                                    {slide.verticalSlides?.map((vSlide) => (
                                        <section key={vSlide.id} data-auto-animate>
                                            <h3 data-id="title" style={{ fontSize: '1.5em', opacity: 0.8 }}>{vSlide.title}</h3>
                                            
                                            <div className="grid grid-cols-2 gap-8 items-center mt-8">
                                                <div className="flex justify-center">
                                                    {vSlide.image && (
                                                        <img 
                                                            src={vSlide.image} 
                                                            className="rounded-lg shadow-2xl max-h-[50vh] object-contain" 
                                                            data-id={`img-${slide.id}`}
                                                        />
                                                    )}
                                                </div>
                                                <div className="text-left">
                                                     {vSlide.content.map((item, i) => (
                                                        <p key={i} className="fragment">{item}</p>
                                                    ))}
                                                </div>
                                            </div>
                                            
                                            {vSlide.notes && <aside className="notes">{vSlide.notes}</aside>}
                                        </section>
                                    ))}
                                </section>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
