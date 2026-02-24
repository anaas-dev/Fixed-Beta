import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import { useTheme } from '../../context/ThemeContext';

import { getThemeVariables } from '../../utils/mermaid-theme';

interface Chapter {
    id: number | string;
    title: string;
}

interface MermaidOutlineProps {
    chapters: Chapter[];
    activeChapterId: string;
    onSelectChapter: (id: string) => void;
}

export function MermaidOutline({ chapters, activeChapterId, onSelectChapter }: MermaidOutlineProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const { isDarkTheme } = useTheme();

    useEffect(() => {
        const themeVariables = getThemeVariables({ darkMode: isDarkTheme });
        mermaid.initialize({
            startOnLoad: false,
            theme: 'base',
            themeVariables,
            securityLevel: 'loose',
            fontFamily: 'Inter, system-ui, sans-serif',
        });
    }, [isDarkTheme]);

    useEffect(() => {
        const renderGraph = async () => {
            if (!containerRef.current) return;

            // Define global callback with a unique name to avoid conflicts
            const callbackName = `onChapterClick_${Math.random().toString(36).substr(2, 9)}`;
            (window as any)[callbackName] = (id: string) => {
                onSelectChapter(id);
            };

            let graphDefinition = 'graph LR\n';
            
            // Add styling class
            graphDefinition += 'classDef active fill:#8b5cf6,stroke:#7c3aed,stroke-width:2px,color:white;\n';
            // Default styling is now handled by the mermaid theme configuration

            chapters.forEach((chapter, index) => {
                // Sanitize title: remove quotes, parens, limit length
                let safeTitle = chapter.title.replace(/["()]/g, '').trim();
                if (safeTitle.length > 20) safeTitle = safeTitle.substring(0, 20) + '...';
                
                const nodeId = `node_${chapter.id}`;
                
                // Add node
                graphDefinition += `${nodeId}["${safeTitle}"]\n`;
                
                // Link to next chapter (sequential flow)
                if (index < chapters.length - 1) {
                    const nextNodeId = `node_${chapters[index + 1].id}`;
                    graphDefinition += `${nodeId} --> ${nextNodeId}\n`;
                }

                // Add click event
                graphDefinition += `click ${nodeId} call ${callbackName}("${chapter.id}")\n`;
                
                // Apply active style
                if (String(chapter.id) === String(activeChapterId)) {
                    graphDefinition += `class ${nodeId} active\n`;
                }
            });

            // If no chapters, empty graph
            if (chapters.length === 0) {
                graphDefinition = 'graph LR\nEmpty["No Chapters"]';
            }

            try {
                const id = `mermaid-outline-${Math.random().toString(36).substr(2, 9)}`;
                const { svg } = await mermaid.render(id, graphDefinition);
                if (containerRef.current) {
                    containerRef.current.innerHTML = svg;
                }
            } catch (error) {
                console.error('Mermaid render error:', error);
                if (containerRef.current) {
                    containerRef.current.innerHTML = `<div class="text-xs text-red-400 p-2">Failed to render graph</div>`;
                }
            }
            
            return () => {
                delete (window as any)[callbackName];
            };
        };

        renderGraph();
    }, [chapters, activeChapterId, isDarkTheme, onSelectChapter]);

    return <div ref={containerRef} className="w-full h-full overflow-auto flex justify-center p-4 min-h-[300px]" />;
}