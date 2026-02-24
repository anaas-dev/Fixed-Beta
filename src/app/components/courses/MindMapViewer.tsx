import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, ZoomIn, ZoomOut, Maximize, Share2, LayoutDashboard, GitBranch, Clock, Activity, Database, ChartPie, Box, Map, AlignLeft, LoaderCircle, RefreshCw, Image as ImageIcon, Search, ChevronRight, ChevronDown } from "lucide-react";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { Mermaid } from "../ui/Mermaid";
// Use placeholder for example image
const exampleImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect width='100' height='100' fill='%23ddd'/%3E%3C/svg%3E";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { toast } from "sonner";

interface MindMapNode {
  id: string;
  label: string;
  type: 'root' | 'chapter' | 'item' | 'section' | 'concept' | 'detail';
  children?: MindMapNode[];
  color?: string;
}

interface MindMapViewerProps {
  rootTitle: string;
  chapters: Array<{ id: number | string; title: string; content?: string; items?: Array<{ id: string; question: string }> }>;
  courseId?: string | number;
  onNodeClick?: (node: MindMapNode) => void;
  height?: string;
  onBack?: () => void;
}

type DiagramType = 
  | 'interactive' 
  | 'mindmap' 
  | 'flowchart' 
  | 'timeline' 
  | 'gantt'
  | 'sequence'
  | 'class'
  | 'state'
  | 'er'
  | 'journey'
  | 'pie'
  | 'quadrant'
  | 'requirement'
  | 'gitGraph'
  | 'c4'
  | 'sankey';

const DIAGRAM_TYPES: { id: DiagramType | 'example'; label: string; icon: any }[] = [
  { id: 'interactive', label: 'Course Structure', icon: Share2 },
  { id: 'mindmap', label: 'AI Deep Map', icon: Map },
  { id: 'example', label: 'Visual Example', icon: ImageIcon },
  { id: 'flowchart', label: 'Flowchart', icon: GitBranch },
  { id: 'pie', label: 'Pie Chart', icon: ChartPie },
];

// Color Palette from the image
const BRANCH_COLORS = [
    '#bef264', // Lime (Diagnosis)
    '#fde047', // Yellow (Symptoms)
    '#2dd4bf', // Teal (Prevention)
    '#d8b4fe', // Purple (Definition)
    '#4ade80', // Green (Treatment)
    '#93c5fd', // Blue (Causes)
    '#fdba74', // Orange (Center/Extra)
];

export function MindMapViewer({ rootTitle, chapters, courseId, onNodeClick, height = "600px", onBack }: MindMapViewerProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [activeType, setActiveType] = useState<DiagramType | 'example'>('interactive');
  
  // AI Generation State
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFetchingStored, setIsFetchingStored] = useState(false);
  const [generatedCharts, setGeneratedCharts] = useState<Record<string, any>>({});
  
  // Search & Progressive Loading State
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['root']));
  const [foundNodes, setFoundNodes] = useState<Set<string>>(new Set());

  // Function to assign colors recursively
  const assignColors = (node: MindMapNode, color?: string, depth = 0, index = 0): MindMapNode => {
      let assignedColor = color;
      if (depth === 1) {
          assignedColor = BRANCH_COLORS[index % BRANCH_COLORS.length];
      }
      return {
          ...node,
          color: assignedColor,
          children: node.children?.map((child, i) => assignColors(child, assignedColor, depth + 1, i))
      };
  };

  // Fetch stored mind map on mount
  useEffect(() => {
    const fetchStoredMindMap = async () => {
      if (!courseId || activeType !== 'mindmap') return;
      if (generatedCharts['mindmap']) return; // Already have data
      
      setIsFetchingStored(true);
      try {
        const res = await fetch(`${supabaseFunctionsUrl}/courses/${courseId}/mindmap`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`
          }
        });
        
        if (res.ok) {
          const data = await res.json();
          if (data.mindmap) {
            const coloredTree = assignColors(data.mindmap);
            setGeneratedCharts(prev => ({ ...prev, mindmap: coloredTree }));
            setExpandedNodes(new Set(['root', ...((coloredTree.children || []).map((c: any) => c.id))]));
          }
        }
      } catch (error) {
        console.error("Failed to fetch stored mind map:", error);
      } finally {
        setIsFetchingStored(false);
      }
    };
    
    fetchStoredMindMap();
  }, [courseId, activeType]);

  useEffect(() => {
    const generateDiagram = async () => {
        if (activeType === 'interactive' || activeType === 'example') {
            return;
        }

        if (generatedCharts[activeType]) return;
        if (isFetchingStored) return; // Wait for stored data fetch to complete

        setIsGenerating(true);
        try {
            const context = chapters
                .map(c => `Chapter: ${c.title}\nContent: ${c.content || 'No content'}`)
                .join('\n\n')
                .slice(0, 15000);

            // Use 'interactive_mindmap' for 'mindmap' type to get JSON
            const reqType = activeType === 'mindmap' ? 'interactive_mindmap' : activeType;

            const res = await fetch(`${supabaseFunctionsUrl}/diagram/generate`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${publicAnonKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: reqType,
                    title: rootTitle,
                    context
                })
            });

            if (!res.ok) throw new Error("Failed to generate diagram");
            
            const data = await res.json();
            
            if (activeType === 'mindmap' && data.tree) {
                const coloredTree = assignColors(data.tree);
                setGeneratedCharts(prev => ({ ...prev, [activeType]: coloredTree }));
                // Auto-expand first level
                setExpandedNodes(new Set(['root', ...((coloredTree.children || []).map((c: any) => c.id))]));
            } else if (data.chart) {
                setGeneratedCharts(prev => ({ ...prev, [activeType]: data.chart }));
            }

        } catch (error) {
            console.error("Diagram generation failed:", error);
            toast.error("Failed to generate diagram. Showing placeholder.");
        } finally {
            setIsGenerating(false);
        }
    };

    generateDiagram();
  }, [activeType, chapters, rootTitle, generatedCharts]);

  // Handle Search
  useEffect(() => {
      if (!searchQuery.trim()) {
          setFoundNodes(new Set());
          return;
      }

      const query = searchQuery.toLowerCase();
      const matches = new Set<string>();
      const pathNodes = new Set<string>();

      const searchTree = (node: MindMapNode, path: string[]) => {
          if (node.label.toLowerCase().includes(query)) {
              matches.add(node.id);
              path.forEach(id => pathNodes.add(id));
          }
          if (node.children) {
              node.children.forEach(child => searchTree(child, [...path, node.id]));
          }
      };

      const currentTree = activeType === 'interactive' ? treeData : (activeType === 'mindmap' ? generatedCharts['mindmap'] : null);
      if (currentTree) {
          searchTree(currentTree, []);
      }

      setFoundNodes(matches);
      if (matches.size > 0) {
          setExpandedNodes(prev => {
              const next = new Set(prev);
              pathNodes.forEach(id => next.add(id));
              return next;
          });
      }
  }, [searchQuery, activeType, generatedCharts]);


  const treeData: MindMapNode = useMemo(() => {
    return {
        id: "root",
        label: rootTitle,
        type: "root",
        children: chapters.map((c, index) => ({
        id: `chap-${c.id}`,
        label: c.title,
        type: "chapter",
        color: BRANCH_COLORS[index % BRANCH_COLORS.length],
        children: c.items?.map(i => ({
            id: i.id,
            label: i.question,
            type: "item",
            color: BRANCH_COLORS[index % BRANCH_COLORS.length] // Inherit color
        })) || []
        }))
    };
  }, [chapters, rootTitle]);

  const toggleNode = (id: string) => {
      setExpandedNodes(prev => {
          const next = new Set(prev);
          if (next.has(id)) {
              next.delete(id);
          } else {
              next.add(id);
          }
          return next;
      });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag if clicking background
    if ((e.target as HTMLElement).closest('.node-interactive')) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Re-implementing Node with specific Tree CSS for perfect lines
  const HorizontalNode = ({ node, depth = 0 }: { node: MindMapNode, depth?: number }) => {
      const isExpanded = expandedNodes.has(node.id);
      const isMatch = foundNodes.has(node.id);
      const hasChildren = node.children && node.children.length > 0;

      // Dynamic Spacing Calculations
      const horizontalGap = depth === 0 ? 'w-32' : depth === 1 ? 'w-24' : 'w-16'; // Level 0->1: 128px, 1->2: 96px, 2+: 64px
      const verticalPadding = depth === 0 ? 'py-8' : 'py-5'; // More breathing room for root children
      
      const nodePadding = depth === 0 ? 'px-8 py-6' : 'px-6 py-3';
      const fontSize = depth === 0 ? 'text-2xl' : depth === 1 ? 'text-lg' : 'text-base';
      const minWidth = depth === 0 ? 'min-w-[180px]' : 'min-w-[150px]';

      return (
          <div className="flex flex-row items-center">
              {/* The Node Itself */}
              <div 
                  className={`
                      node-interactive
                      z-20 relative flex items-center justify-center gap-3
                      transition-all duration-300 cursor-pointer
                      ${node.type === 'root' ? 'rounded-full font-bold border-4 text-center aspect-square flex flex-col' : `rounded-2xl font-medium border-2 text-left shadow-lg ${nodePadding} ${minWidth} max-w-[300px]`}
                      ${fontSize}
                      ${isMatch ? 'ring-4 ring-white shadow-[0_0_30px_rgba(255,255,255,0.6)] scale-110' : 'hover:scale-105 hover:shadow-2xl'}
                  `}
                  style={{
                      backgroundColor: node.type === 'root' ? '#1f2937' : (node.color || '#4c1d95'),
                      borderColor: node.type === 'root' ? '#4b5563' : (node.color || '#8b5cf6'),
                      color: 'white',
                      boxShadow: isMatch ? '0 0 30px rgba(255,255,255,0.4)' : '0 10px 25px -5px rgba(0,0,0,0.3)'
                  }}
                  onClick={(e) => { 
                      e.stopPropagation(); 
                      if(hasChildren) toggleNode(node.id);
                      onNodeClick?.(node); 
                  }}
              >
                  <span className="leading-snug">{node.label}</span>
                  {hasChildren && node.type !== 'root' && (
                      <div className="ml-2 bg-black/30 rounded-full p-1 shrink-0 backdrop-blur-sm">
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </div>
                  )}
              </div>

              {/* Children Group */}
              <AnimatePresence>
              {hasChildren && isExpanded && (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className="flex flex-row items-center"
                  >
                      {/* Horizontal Link from Parent to Spine */}
                      <div className={`${horizontalGap} h-0.5 bg-white/20 origin-left`}></div>

                      {/* Children Column */}
                      <div className="flex flex-col justify-center relative">
                          {/* The Spine (Vertical Line) */}
                          {node.children!.length > 1 && (
                              <div 
                                className="absolute left-0 w-0.5 bg-white/20"
                                style={{
                                    top: node.children!.length === 1 ? '50%' : '32px', // Adjusted for increased padding
                                    bottom: node.children!.length === 1 ? '50%' : '32px'
                                }}
                              ></div>
                          )}

                          {node.children!.map((child, index) => (
                              <div key={child.id} className={`flex flex-row items-center ${verticalPadding} pl-0 relative`}>
                                  {/* Connector from Spine to Child */}
                                  <div className="w-12 h-0.5 bg-white/20"></div> 
                                  {/* Note: Fixed 48px here, could be dynamic but this is the "branch" length */}
                                  <HorizontalNode node={child} depth={depth + 1} />
                              </div>
                          ))}
                      </div>
                  </motion.div>
              )}
              </AnimatePresence>
              
              {/* Collapsed Indicator */}
              {hasChildren && !isExpanded && (
                  <div className="w-16 h-0.5 bg-white/20 opacity-50 border-dashed ml-1"></div>
              )}
          </div>
      );
  }

  return (
    <div className="relative w-full overflow-hidden bg-[#0f0e24] rounded-3xl border border-white/5 shadow-2xl group" style={{ height }}>
       {/* Background Grid */}
       <div className="absolute inset-0 opacity-20 pointer-events-none" 
            style={{ 
                backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.15) 1px, transparent 0)',
                backgroundSize: '40px 40px' 
            }} 
       />

       {/* Controls */}
       <div className="absolute top-6 left-6 z-30 flex items-center gap-4 flex-wrap max-w-[80%]">
            {onBack && (
                <button 
                    onClick={onBack}
                    className="flex items-center gap-2 px-4 py-2 bg-black/40 hover:bg-black/60 text-white rounded-xl text-sm font-medium border border-white/10 backdrop-blur-md transition-all"
                >
                    <ArrowLeft size={16} />
                    Back
                </button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-medium border border-white/10 backdrop-blur-md transition-all outline-none">
                <LayoutDashboard size={16} />
                <span>{DIAGRAM_TYPES.find(t => t.id === activeType)?.label || 'View'}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#1e1b4b] border-white/10 text-white z-50">
                {DIAGRAM_TYPES.map((type) => (
                  <DropdownMenuItem 
                    key={type.id}
                    onClick={() => setActiveType(type.id)}
                    className="flex items-center gap-2 hover:bg-white/10 cursor-pointer text-white"
                  >
                    <type.icon size={14} className="opacity-70" />
                    {type.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Search Bar - Only for tree views */}
            {(activeType === 'interactive' || activeType === 'mindmap') && (
                <div className="relative flex items-center group/search">
                    <Search className="absolute left-3 text-white/40 group-focus-within/search:text-white/80 transition-colors" size={16} />
                    <input 
                        type="text" 
                        placeholder="Search concepts..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-4 py-2 bg-black/20 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/30 focus:outline-none focus:bg-black/40 focus:border-white/30 transition-all w-48 focus:w-64"
                    />
                    {foundNodes.size > 0 && (
                        <span className="absolute right-3 text-xs text-green-400 font-mono">{foundNodes.size}</span>
                    )}
                </div>
            )}
       </div>

       <div className="absolute bottom-6 right-6 z-20 flex items-center gap-2 bg-black/40 backdrop-blur-md p-2 rounded-xl border border-white/10">
            <button onClick={() => setScale(s => Math.max(s - 0.1, 0.1))} className="p-2 hover:bg-white/10 rounded-lg text-white/80 transition-colors"><ZoomOut size={18}/></button>
            <span className="text-xs font-mono text-white/60 w-12 text-center">{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale(s => Math.min(s + 0.1, 4))} className="p-2 hover:bg-white/10 rounded-lg text-white/80 transition-colors"><ZoomIn size={18}/></button>
            <div className="w-px h-4 bg-white/10 mx-1"></div>
            <button onClick={() => { setScale(1); setPosition({x:0, y:0}); }} className="p-2 hover:bg-white/10 rounded-lg text-white/80 transition-colors" title="Reset View"><Maximize size={18}/></button>
       </div>

       {/* Canvas */}
       <div 
        className="w-full h-full cursor-grab active:cursor-grabbing overflow-hidden relative"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
       >
           <motion.div 
            style={{ 
                x: position.x, 
                y: position.y, 
                scale: scale,
                transformOrigin: 'center center'
            }}
            className="w-full h-full flex items-center justify-center min-w-max min-h-max p-40"
           >
               {(activeType === 'interactive' || activeType === 'mindmap') ? (
                   // Render Tree (Local or AI)
                   activeType === 'mindmap' && isGenerating ? (
                        <div className="flex flex-col items-center gap-4 text-white/50">
                            <LoaderCircle className="w-12 h-12 animate-spin text-purple-500" />
                            <span className="text-lg font-medium animate-pulse">Growing Knowledge Tree...</span>
                            <span className="text-sm opacity-60">Constructing deep relationships (Levels 5-7)</span>
                        </div>
                   ) : (activeType === 'interactive' ? treeData : generatedCharts['mindmap']) ? (
                        <div className="flex items-center justify-center">
                            <HorizontalNode node={activeType === 'interactive' ? treeData : generatedCharts['mindmap']} />
                        </div>
                   ) : (
                       <div className="text-white/30">Select a diagram type</div>
                   )
               ) : activeType === 'example' ? (
                   <div className="flex items-center justify-center">
                       <img src={exampleImage} alt="Mind Map Example" className="max-w-full max-h-full rounded-xl shadow-2xl" draggable={false} />
                   </div>
               ) : (
                   <div className="bg-[#1e1b4b]/80 p-8 rounded-2xl border border-white/5 backdrop-blur-sm relative min-w-[300px] min-h-[300px] flex items-center justify-center shadow-2xl">
                       {isGenerating ? (
                           <div className="flex flex-col items-center gap-4 text-white/50">
                               <LoaderCircle className="w-8 h-8 animate-spin text-purple-500" />
                               <span className="text-sm font-medium animate-pulse">Designing {activeType} diagram with AI...</span>
                           </div>
                       ) : (
                           generatedCharts[activeType] ? (
                               <Mermaid 
                                   chart={generatedCharts[activeType]} 
                                   config={activeType === 'mindmap' ? { fontFamily: "'Courier New', Courier, monospace" } : undefined}
                               />
                           ) : <div className="text-white/30">Select a diagram type</div>
                       )}
                   </div>
               )}
           </motion.div>
       </div>
    </div>
  );
}
