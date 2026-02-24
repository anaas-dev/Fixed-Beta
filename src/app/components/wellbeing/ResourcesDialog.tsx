import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { BookHeart, ChevronDown, ChevronLeft, Moon, Brain, Wind, CheckCircle2, FileText, ArrowLeft, ChevronRight, Clock } from 'lucide-react';
import { ScrollArea } from "../ui/scroll-area";
import { Badge } from "../ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../ui/collapsible";
import { cn } from "../ui/utils";

interface ResourcesDialogProps {
    isOpen: boolean;
    onClose: () => void;
}

interface ArticleSection {
    type: 'text' | 'list';
    title?: string;
    content?: string;
    items?: string[];
}

interface Article {
    title: string;
    subtitle: string;
    badge: string;
    imageUrl: string;
    sections: ArticleSection[];
    sources: string[];
}

interface Category {
    title: string;
    icon: any;
    color: string;
    articles: Article[];
}

const LIBRARY_CONTENT: Category[] = [
    {
        title: "Sleep",
        icon: Moon,
        color: "text-indigo-400",
        articles: [
            {
                title: "The Science of Sleep Stages",
                subtitle: "Understanding REM and Deep Sleep Cycles",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1586556694980-b3fb230ac3f9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzbGVlcCUyMGN5Y2xlJTIwcmVtfGVufDF8fHx8MTc2Nzk5NjIwM3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Sleep is not a uniform state. It is composed of repeating cycles lasting approximately 90 minutes, alternating between non-REM and REM sleep. Each stage plays a distinct role in physical recovery, memory consolidation, and emotional regulation."
                    },
                    {
                        type: 'list',
                        title: "Sleep stages include:",
                        items: [
                            "N1 (Light Sleep): Transition from wakefulness. Muscle tone decreases and brain activity slows.",
                            "N2 (Core Sleep): Heart rate and body temperature drop. Memory processing begins.",
                            "N3 (Deep Sleep): Also called slow-wave sleep. Essential for physical restoration, immune function, and growth hormone release.",
                            "REM Sleep: Brain activity increases and dreaming occurs. Critical for learning, creativity, and emotional regulation."
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why cycles matter:",
                        content: "Disrupting sleep cycles through irregular schedules, short nights, or late caffeine intake reduces deep and REM sleep, even if total sleep time appears sufficient."
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "Consistent bedtimes and sufficient sleep duration are more important than optimization tricks for long-term brain and body recovery."
                    }
                ],
                sources: [
                    "Reviews on sleep architecture and memory consolidation",
                    "Research on slow-wave sleep and physical recovery",
                    "Neuroscience studies on REM sleep and emotional regulation"
                ]
            },
            {
                title: "Sleep Hygiene Checklist",
                subtitle: "10 Steps to Perfect Your Bedroom Environment",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1732057226198-0711f1cfb512?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb3p5JTIwYmVkcm9vbSUyMG5pZ2h0fGVufDF8fHx8MTc2Nzg3NTc4OXww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Sleep hygiene refers to behavioral and environmental practices that support consistent, high-quality sleep by aligning the brain’s circadian rhythm with external cues."
                    },
                    {
                        type: 'list',
                        title: "Checklist:",
                        items: [
                            "Maintain consistent bed and wake times",
                            "Keep the bedroom cool (around 18–20°C)",
                            "Eliminate artificial light sources",
                            "Avoid screens at least 60 minutes before bed",
                            "Use the bed only for sleep",
                            "Reduce noise or use stable white noise",
                            "Avoid heavy meals late in the evening",
                            "Limit alcohol consumption",
                            "Get daylight exposure early in the day",
                            "Establish a calming pre-sleep routine"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "These practices stabilize circadian rhythms, reduce sleep latency, and improve deep sleep quality."
                    }
                ],
                sources: [
                    "Circadian rhythm and light exposure research",
                    "Sleep hygiene clinical guidelines",
                    "Environmental sleep quality studies"
                ]
            },
            {
                title: "Caffeine & Sleep",
                subtitle: "When to Stop Drinking Coffee for Better Rest",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1644889017176-c97b128dece3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2ZmZWUlMjBjdXAlMjBuaWdodHxlbnwxfHx8fDE3Njc5OTYyMDN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Caffeine blocks adenosine, a neurochemical that builds sleep pressure across the day. While alertness may fade quickly, caffeine’s biological effects persist much longer."
                    },
                    {
                        type: 'list',
                        title: "Key points:",
                        items: [
                            "Caffeine half-life averages 5–7 hours",
                            "Late-day intake reduces deep and REM sleep",
                            "Sensitivity varies between individuals"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Recommended guideline:",
                        content: "For most people, avoid caffeine after 13:00–14:00 to protect nighttime sleep quality."
                    },
                    {
                        type: 'text',
                        title: "Hidden sources of caffeine:",
                        content: "Tea, energy drinks, chocolate, pre-workout supplements, and some medications."
                    },
                    {
                        type: 'text',
                        title: "Practical rule:",
                        content: "Treat caffeine as a morning cognitive tool rather than an all-day habit."
                    }
                ],
                sources: [
                    "Pharmacokinetic studies on caffeine metabolism",
                    "Research on caffeine and sleep architecture",
                    "Inter-individual variability studies"
                ]
            },
            {
                title: "Using a Sunrise Alarm",
                subtitle: "Waking Up Gently With Light Instead of Sound",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1626800681383-a069a314d98c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdW5yaXNlJTIwYWxhcm0lMjB3YWtlJTIwdXAlMjBsaWdodCUyMGJlZHJvb20lMjBtb3JuaW5nfGVufDF8fHx8MTc2ODA0NzI2NHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "A sunrise alarm is a wake-up method that gradually increases light intensity before your scheduled wake time, mimicking a natural sunrise."
                    },
                    {
                        type: 'text',
                        content: "Instead of abruptly waking the brain with sound, gradual light exposure helps the body transition smoothly from sleep to wakefulness."
                    },
                    {
                        type: 'list',
                        title: "How it works:",
                        items: [
                            "Light intensity slowly increases over 20–45 minutes",
                            "The brain reduces melatonin production",
                            "Alertness rises naturally before waking",
                            "Optional soft sounds can be added at the end of the cycle"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it feels easier:",
                        content: "Sudden alarms interrupt sleep cycles and trigger stress responses. Gradual light exposure supports a calmer, more natural awakening experience."
                    },
                    {
                        type: 'list',
                        title: "Benefits for daily routines:",
                        items: [
                            "Easier wake-ups",
                            "Reduced morning grogginess",
                            "More consistent wake times",
                            "Improved morning mood and focus"
                        ]
                    },
                    {
                        type: 'list',
                        title: "How to use it effectively:",
                        items: [
                            "Set a consistent wake-up time",
                            "Start the light 30 minutes before waking",
                            "Place the alarm within direct line of sight",
                            "Combine with a fixed bedtime for best results"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "A sunrise alarm supports smoother transitions into wakefulness, especially during dark mornings or winter months."
                    }
                ],
                sources: [
                    "Research on light exposure and circadian rhythms",
                    "Studies on melatonin suppression by morning light",
                    "Reviews on sleep inertia and wake-up methods"
                ]
            },
            {
                title: "Your Natural Sleep Timing",
                subtitle: "Understanding Chronotype Without Labels",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1650697807213-c61f7be60835?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaXJjYWRpYW4lMjByaHl0aG0lMjBzbGVlcCUyMHdha2UlMjBjeWNsZSUyMG5hdHVyYWwlMjBsaWdodHxlbnwxfHx8fDE3NjgwNDc4NjJ8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "People naturally differ in when they feel sleepy, alert, and most focused. This natural timing preference is often referred to as a chronotype."
                    },
                    {
                        type: 'text',
                        content: "Rather than fixed “types”, chronotype exists on a spectrum and reflects how your body aligns with the day–night cycle."
                    },
                    {
                        type: 'list',
                        title: "Timing preferences:",
                        items: [
                            "Some people feel alert earlier in the morning and prefer earlier bedtimes.",
                            "Others feel more alert later in the evening and prefer later bedtimes.",
                            "Many people fall somewhere in between."
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why this matters for sleep:",
                        content: "Sleep quality is influenced not only by duration, but also by timing. When sleep schedules strongly conflict with natural timing, falling asleep and waking up can feel more difficult."
                    },
                    {
                        type: 'list',
                        title: "Key influences on natural sleep timing:",
                        items: [
                            "Light exposure",
                            "Age",
                            "Daily routines",
                            "Social schedules"
                        ]
                    },
                    {
                        type: 'text',
                        content: "Importantly, natural sleep timing is a preference — not a limitation or condition."
                    },
                    {
                        type: 'list',
                        title: "Practical examples:",
                        items: [
                            "Early preferences often feel most alert in the morning",
                            "Later preferences may struggle with very early wake times",
                            "Alertness naturally fluctuates across the day for everyone"
                        ]
                    },
                    {
                        type: 'list',
                        title: "How to work with your natural timing:",
                        items: [
                            "Keep consistent bed and wake times",
                            "Use morning light to support earlier alertness",
                            "Avoid forcing major schedule shifts abruptly",
                            "Align demanding tasks with natural energy peaks when possible"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "Understanding your natural sleep timing helps reduce friction, improve consistency, and make sleep feel more natural rather than forced."
                    }
                ],
                sources: [
                    "Circadian rhythm and chronotype research",
                    "Studies on sleep–wake timing preferences",
                    "Light exposure and biological timing literature"
                ]
            }
        ]
    },
    {
        title: "Focus & Productivity",
        icon: Brain,
        color: "text-blue-400",
        articles: [
            {
                title: "The Pomodoro Technique",
                subtitle: "Work in Focused Bursts With Rest Intervals",
                badge: "Evidence-based",
                imageUrl: "https://images.unsplash.com/photo-1592924625601-63601e1bca95?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx0b21hdG8lMjB0aW1lciUyMHN0dWR5fGVufDF8fHx8MTc2Nzk5NjIwM3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "The Pomodoro Technique structures work into short, focused sessions followed by brief breaks, reducing cognitive fatigue and resistance to task initiation."
                    },
                    {
                        type: 'list',
                        title: "Standard structure:",
                        items: [
                            "25 minutes of focused work",
                            "5 minutes of rest",
                            "After four cycles, a longer break (15–30 minutes)"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "Short time constraints improve attention, reduce procrastination, and support sustained mental effort."
                    },
                    {
                        type: 'text',
                        title: "Best use cases:",
                        content: "Studying dense material, low-motivation tasks, and long work sessions."
                    }
                ],
                sources: [
                    "Attention span and cognitive fatigue research",
                    "Time-boxing and productivity studies"
                ]
            },
            {
                title: "Flow State Triggers",
                subtitle: "How to Get Into the Zone Effortlessly",
                badge: "Evidence-based",
                imageUrl: "https://images.unsplash.com/photo-1531323386183-43890b5c766d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZWVwJTIwZm9jdXMlMjB3b3JrJTIwZmxvd3xlbnwxfHx8fDE3Njc5OTYyMDN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Flow is a mental state of deep absorption where performance and enjoyment peak, and perception of time fades."
                    },
                    {
                        type: 'list',
                        title: "Core flow triggers:",
                        items: [
                            "Clear goals",
                            "Immediate feedback",
                            "Challenge matched to skill level",
                            "Distraction-free focus"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Common blockers:",
                        content: "Notifications, multitasking, and unclear task objectives."
                    },
                    {
                        type: 'text',
                        title: "How to increase flow probability:",
                        content: "Define a single goal, remove distractions in advance, work in uninterrupted blocks, and start with a short warm-up task."
                    }
                ],
                sources: [
                    "Flow theory research",
                    "Cognitive control and attention studies"
                ]
            },
            {
                title: "Deep Work Guide",
                subtitle: "Minimizing Distractions for Cognitive Performance",
                badge: "Evidence-based",
                imageUrl: "https://images.unsplash.com/photo-1737018363337-c11847e9f39b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsaWJyYXJ5JTIwc3R1ZHklMjBxdWlldHxlbnwxfHx8fDE3Njc5OTYyMDN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Deep work refers to sustained, distraction-free concentration on cognitively demanding tasks."
                    },
                    {
                        type: 'text',
                        title: "Why it matters:",
                        content: "Deep work accelerates learning, improves problem-solving, and increases the quality of output."
                    },
                    {
                        type: 'list',
                        title: "Core principles:",
                        items: [
                            "Schedule deep work intentionally",
                            "Focus on one task at a time",
                            "Eliminate shallow distractions",
                            "Build tolerance to boredom"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Practical strategy:",
                        content: "Plan 1–3 deep work blocks per day, each lasting 60–120 minutes, protected like important appointments."
                    }
                ],
                sources: [
                    "Cognitive load theory",
                    "Attention fragmentation research",
                    "Knowledge-work performance studies"
                ]
            }
        ]
    },
    {
        title: "Stress Management",
        icon: Wind,
        color: "text-green-400",
        articles: [
            {
                title: "Box Breathing 101",
                subtitle: "A Simple Technique to Calm the Nervous System",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1662454996001-062d2ae08d76?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjYWxtJTIwYnJlYXRoaW5nJTIwbmF0dXJlfGVufDF8fHx8MTc2Nzk5NjIwM3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Box breathing is a controlled breathing technique that regulates the autonomic nervous system by slowing respiration and increasing parasympathetic activity."
                    },
                    {
                        type: 'list',
                        title: "It follows a simple four-step pattern:",
                        items: [
                            "Inhale for 4 seconds",
                            "Hold for 4 seconds",
                            "Exhale for 4 seconds",
                            "Hold for 4 seconds"
                        ]
                    },
                    {
                        type: 'text',
                        content: "This cycle is repeated for several minutes."
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "Slow, rhythmic breathing reduces sympathetic nervous system activation, lowers heart rate, and improves emotional regulation through vagal nerve stimulation."
                    },
                    {
                        type: 'list',
                        title: "When to use it:",
                        items: [
                            "Acute stress or anxiety",
                            "Before exams or presentations",
                            "During moments of cognitive overload"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "Even 2–3 minutes of box breathing can significantly reduce physiological stress markers."
                    }
                ],
                sources: [
                    "Autonomic nervous system regulation research",
                    "Breathing rate and heart rate variability studies",
                    "Stress physiology and vagal tone literature"
                ]
            },
            {
                title: "Mindfulness for Students",
                subtitle: "Staying Present During Exam Season",
                badge: "Evidence-based",
                imageUrl: "https://images.unsplash.com/photo-1764661441867-473a59a765bc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdHVkZW50JTIwbWVkaXRhdGluZ3xlbnwxfHx8fDE3Njc5OTYyMDN8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Mindfulness is the practice of maintaining non-judgmental awareness of the present moment, including thoughts, emotions, and bodily sensations."
                    },
                    {
                        type: 'text',
                        content: "For students, mindfulness helps reduce stress by interrupting rumination, performance anxiety, and anticipatory worry."
                    },
                    {
                        type: 'list',
                        title: "Core principles:",
                        items: [
                            "Attention to the present moment",
                            "Acceptance without judgment",
                            "Awareness of thoughts as mental events"
                        ]
                    },
                    {
                        type: 'list',
                        title: "Practical applications:",
                        items: [
                            "Brief mindfulness breaks between study sessions",
                            "Grounding before exams",
                            "Noticing stress signals early"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "Mindfulness reduces activity in brain networks associated with stress and improves emotional regulation and attention control."
                    }
                ],
                sources: [
                    "Mindfulness-based stress reduction research",
                    "Student anxiety and academic stress studies",
                    "Neuroimaging studies on attention regulation"
                ]
            },
            {
                title: "Progressive Muscle Relaxation",
                subtitle: "Release Physical Tension Systematically",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1758599880425-7862af0a4b50?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxyZWxheGluZyUyMHlvZ2ElMjBtdXNjbGVzfGVufDF8fHx8MTc2Nzk5NjIwNHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Progressive Muscle Relaxation (PMR) is a technique that involves intentionally tensing and then relaxing muscle groups to reduce physical and mental stress."
                    },
                    {
                        type: 'list',
                        title: "How it works:",
                        items: [
                            "Muscle groups are tensed for 5–7 seconds",
                            "Followed by slow relaxation for 15–20 seconds",
                            "The process moves systematically through the body"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "Stress often manifests as chronic muscle tension. PMR increases body awareness and activates the relaxation response, reducing anxiety and somatic stress symptoms."
                    },
                    {
                        type: 'list',
                        title: "When to use PMR:",
                        items: [
                            "Before sleep",
                            "During prolonged study periods",
                            "When experiencing physical tension or restlessness"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "Regular practice improves the ability to recognize and release tension early."
                    }
                ],
                sources: [
                    "Clinical relaxation therapy research",
                    "Psychophysiology of muscle tension studies",
                    "Anxiety and somatic stress literature"
                ]
            }
        ]
    },
    {
        title: "Routines",
        icon: Clock,
        color: "text-orange-400",
        articles: [
            {
                title: "Why Routines Matter",
                subtitle: "How Consistent Habits Reduce Cognitive Load",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1585693907431-69d82bdced6f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYWlseSUyMHJvdXRpbmUlMjBoYWJpdHMlMjBvcmdhbml6YXRpb24lMjBub3RlYm9vayUyMGNvZmZlZXxlbnwxfHx8fDE3NjgwNDc0Nzh8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Routines are repeated behaviors that reduce the need for constant decision-making. By automating common actions, routines free up mental energy for focus, learning, and problem-solving."
                    },
                    {
                        type: 'list',
                        title: "Why routines are effective:",
                        items: [
                            "Reduce cognitive load",
                            "Lower daily stress and uncertainty",
                            "Improve consistency and follow-through",
                            "Support long-term habit formation"
                        ]
                    },
                    {
                        type: 'text',
                        title: "From a brain perspective:",
                        content: "Predictable patterns help the brain conserve energy and stabilize attention, making it easier to focus on demanding tasks."
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "Well-designed routines act as a mental shortcut, helping you start and end your days with less friction."
                    }
                ],
                sources: [
                    "Research on habit formation and automaticity",
                    "Cognitive load theory studies",
                    "Behavioral consistency and performance research"
                ]
            },
            {
                title: "Morning Routines",
                subtitle: "Starting the Day With Clarity and Momentum",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1621771778232-7594321b6eb9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtb3JuaW5nJTIwc3VubGlnaHQlMjB3YWtlJTIwdXAlMjBzdHJldGNoJTIwY2FsbXxlbnwxfHx8fDE3NjgwNDc0Nzh8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Morning routines shape how the brain transitions from sleep to wakefulness. A consistent routine helps establish alertness, focus, and emotional balance early in the day."
                    },
                    {
                        type: 'list',
                        title: "Key principles of effective morning routines:",
                        items: [
                            "Consistency over complexity",
                            "Light exposure early in the day",
                            "Gentle activation of body and mind",
                            "Clear start signal for the brain"
                        ]
                    },
                    {
                        type: 'list',
                        title: "Common elements:",
                        items: [
                            "Getting up at a consistent time",
                            "Exposure to natural or bright light",
                            "Light movement or stretching",
                            "Reviewing the day’s main priority"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "Morning routines reduce decision fatigue and create a predictable mental state, making it easier to engage in focused work or study."
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "A simple, repeatable morning routine is more effective than an ambitious but inconsistent one."
                    }
                ],
                sources: [
                    "Circadian rhythm and morning light research",
                    "Decision fatigue studies",
                    "Attention and arousal regulation research"
                ]
            },
            {
                title: "Night Routines",
                subtitle: "Winding Down for Better Recovery",
                badge: "Science-backed",
                imageUrl: "https://images.unsplash.com/photo-1730832970158-152ffa2307e7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxldmVuaW5nJTIwbmlnaHQlMjByZWxheCUyMGJvb2slMjB0ZWElMjBjb3p5fGVufDF8fHx8MTc2ODA0NzQ3OHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral",
                sections: [
                    {
                        type: 'text',
                        content: "Night routines help the brain transition from active engagement to rest. A predictable wind-down period signals that it is time to slow down and disengage."
                    },
                    {
                        type: 'list',
                        title: "Key principles of effective night routines:",
                        items: [
                            "Gradual reduction of stimulation",
                            "Consistent timing",
                            "Separation between work and rest",
                            "Calm, repetitive activities"
                        ]
                    },
                    {
                        type: 'list',
                        title: "Common elements:",
                        items: [
                            "Dimming lights in the evening",
                            "Reducing screen exposure",
                            "Preparing the next day in advance",
                            "Relaxing, non-stimulating activities"
                        ]
                    },
                    {
                        type: 'text',
                        title: "Why it works:",
                        content: "Evening routines support the body’s natural sleep–wake rhythm and reduce mental activation that interferes with rest."
                    },
                    {
                        type: 'text',
                        title: "Practical takeaway:",
                        content: "A consistent night routine improves sleep readiness even if total sleep time does not change."
                    }
                ],
                sources: [
                    "Sleep–wake rhythm research",
                    "Evening light exposure studies",
                    "Pre-sleep behavior and recovery research"
                ]
            }
        ]
    }
];

export function ResourcesDialog({ isOpen, onClose }: ResourcesDialogProps) {
    const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

    const handleClose = () => {
        setSelectedArticle(null);
        onClose();
    };

    const handleArticleSelect = (article: Article) => {
        setSelectedArticle(article);
    };

    const handleBack = () => {
        setSelectedArticle(null);
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="sm:max-w-2xl bg-[#1e1b4b] text-white border-white/10 h-[80vh] flex flex-col p-0 gap-0 overflow-hidden">
                {/* Header */}
                <DialogHeader className="p-6 pb-4 border-b border-white/10 shrink-0">
                    <div className="flex items-center gap-3">
                        {selectedArticle ? (
                            <Button 
                                variant="ghost" 
                                size="icon" 
                                onClick={handleBack}
                                className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10 -ml-2"
                            >
                                <ChevronLeft size={24} />
                            </Button>
                        ) : (
                            <div className="h-8 w-8 flex items-center justify-center rounded-lg bg-pink-500/20 text-pink-400">
                                <BookHeart size={18} />
                            </div>
                        )}
                        <div>
                            <DialogTitle className="text-lg font-semibold tracking-tight">
                                {selectedArticle ? "Back to Library" : "Wellbeing Library"}
                            </DialogTitle>
                            <DialogDescription className="text-white/60 text-sm mt-1">
                                {selectedArticle ? "Reading article details" : "Evidence-based content for your health."}
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {/* Content Area */}
                <ScrollArea className="flex-1 min-h-0 bg-[#151336]/50">
                    <div className="p-6">
                        {selectedArticle ? (
                            <ArticleView article={selectedArticle} />
                        ) : (
                            <LibraryListView onSelect={handleArticleSelect} />
                        )}
                    </div>
                </ScrollArea>

                {/* Footer */}
                <DialogFooter className="p-4 border-t border-white/10 bg-[#1e1b4b] shrink-0">
                    <Button onClick={handleClose} className="bg-white/10 hover:bg-white/20 text-white w-full sm:w-auto">
                        Close Library
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function LibraryListView({ onSelect }: { onSelect: (article: Article) => void }) {
    return (
        <div className="space-y-8">
            {LIBRARY_CONTENT.map((section) => (
                <div key={section.title} className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                        <section.icon className={section.color} size={20} />
                        <h3 className="text-sm font-semibold text-white/90 uppercase tracking-wider">
                            {section.title}
                        </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {section.articles.map((article, idx) => (
                            <div 
                                key={idx}
                                onClick={() => onSelect(article)}
                                className="group relative overflow-hidden p-5 rounded-2xl bg-[#1e1b4b] border border-white/10 hover:border-white/20 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                            >
                                {/* Background Image */}
                                <div className="absolute inset-0 z-0">
                                    <img 
                                        src={article.imageUrl} 
                                        className="w-full h-full object-cover opacity-30 group-hover:opacity-40 transition-all duration-500 grayscale group-hover:grayscale-0" 
                                        alt="" 
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-[#1e1b4b] via-[#1e1b4b]/90 to-[#1e1b4b]/40" />
                                </div>

                                <div className="relative z-10 flex flex-col h-full gap-3">
                                    <div className="flex justify-between items-start">
                                        <Badge variant="secondary" className="bg-white/10 text-white/80 hover:bg-white/20 border-0 text-[10px] font-normal tracking-wide px-2 py-0.5 h-auto backdrop-blur-sm">
                                            {article.badge}
                                        </Badge>
                                        <div className="bg-white/10 p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity -mr-1 -mt-1 backdrop-blur-sm">
                                            <ChevronRight size={14} className="text-white" />
                                        </div>
                                    </div>
                                    
                                    <div>
                                        <h4 className="font-medium text-white text-base leading-tight mb-1 group-hover:text-purple-300 transition-colors">
                                            {article.title}
                                        </h4>
                                        <p className="text-sm text-white/50 leading-relaxed line-clamp-2">
                                            {article.subtitle}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

function ArticleView({ article }: { article: Article }) {
    const [isSourcesOpen, setIsSourcesOpen] = useState(false);

    return (
        <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-right-4 duration-300">
             {/* Banner Image */}
             <div className="w-full h-48 md:h-64 rounded-xl overflow-hidden mb-6 relative shadow-2xl border border-white/10">
                <img 
                    src={article.imageUrl} 
                    className="w-full h-full object-cover" 
                    alt={article.title} 
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#151336] via-transparent to-transparent opacity-80" />
            </div>

            {/* Article Header */}
            <div className="space-y-4 border-b border-white/10 pb-6">
                <Badge className="bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 border-0">
                    {article.badge}
                </Badge>
                <h2 className="text-3xl font-bold text-white tracking-tight leading-tight">
                    {article.title}
                </h2>
                <p className="text-xl text-white/60 font-light">
                    {article.subtitle}
                </p>
            </div>

            {/* Article Content */}
            <div className="space-y-8">
                {article.sections.map((section, idx) => (
                    <div key={idx} className="space-y-3">
                        {section.title && (
                            <h3 className="text-lg font-semibold text-white/90 flex items-center gap-2">
                                {section.title}
                            </h3>
                        )}
                        
                        {section.type === 'text' && section.content && (
                            <p className="text-white/70 leading-relaxed text-base">
                                {section.content}
                            </p>
                        )}

                        {section.type === 'list' && section.items && (
                            <ul className="space-y-3 pl-1">
                                {section.items.map((item, i) => (
                                    <li key={i} className="flex gap-3 text-white/70 text-base leading-relaxed">
                                        <div className="mt-2 h-1.5 w-1.5 rounded-full bg-purple-400 shrink-0" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                ))}
            </div>

            {/* Collapsible Sources */}
            <div className="pt-8 border-t border-white/10">
                <Collapsible
                    open={isSourcesOpen}
                    onOpenChange={setIsSourcesOpen}
                    className="w-full space-y-2 rounded-xl bg-white/5 border border-white/10 overflow-hidden"
                >
                    <CollapsibleTrigger asChild>
                        <Button 
                            variant="ghost" 
                            className="w-full flex justify-between items-center p-4 h-auto hover:bg-white/5 text-white/80 font-normal group"
                        >
                            <span className="flex items-center gap-2">
                                <FileText size={16} className="text-white/50 group-hover:text-purple-400 transition-colors" />
                                Sources & Scientific Background
                            </span>
                            <ChevronDown 
                                size={16} 
                                className={cn("text-white/50 transition-transform duration-200", isSourcesOpen && "rotate-180")} 
                            />
                        </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="px-4 pb-4">
                        <ul className="space-y-2 pt-2">
                            {article.sources.map((source, idx) => (
                                <li key={idx} className="text-sm text-white/50 pl-6 relative">
                                    <span className="absolute left-1 top-2 h-1 w-1 rounded-full bg-white/30" />
                                    {source}
                                </li>
                            ))}
                        </ul>
                    </CollapsibleContent>
                </Collapsible>
            </div>
        </div>
    );
}