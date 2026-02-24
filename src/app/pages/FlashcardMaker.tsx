import { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { Header } from '../components/dashboard/Header';
import { ArrowLeft, Plus, Layers, Play, EllipsisVertical, Trash2, Pen, RotateCcw, Image as ImageIcon, X, FileText, LoaderCircle, Upload } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "../components/ui/dialog";
import clsx from 'clsx';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';
import chatbotButtonImage from 'figma:asset/8e8f55c4055f86b70f0fe8902ada2460e1b2a145.png';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { useFlashcards, Deck, Card } from '../context/FlashcardContext';
import { useMistakes } from '../context/MistakeContext';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { toast } from 'sonner';

interface FlashcardMakerProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onClockClick?: () => void;
  onProfileClick?: () => void;
  onFocusSessionClick?: () => void;
}

export default function FlashcardMaker({ onNavigate, onAddClick, onClockClick, onProfileClick, onFocusSessionClick }: FlashcardMakerProps) {
  const { isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);

  const { decks, addDeck, deleteDeck: deleteDeckFromContext, addCardToDeck, updateCardMastery } = useFlashcards();
  const { addMistake } = useMistakes();

  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [isStudyMode, setIsStudyMode] = useState(false);
  
  // Dialog States
  const [isCreateDeckOpen, setIsCreateDeckOpen] = useState(false);
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);
  const [isGenerateFromPDFOpen, setIsGenerateFromPDFOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Form States
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckDesc, setNewDeckDesc] = useState('');
  const [newCardFront, setNewCardFront] = useState('');
  const [newCardBack, setNewCardBack] = useState('');
  const [newCardFrontImage, setNewCardFrontImage] = useState<string | null>(null);
  const [newCardBackImage, setNewCardBackImage] = useState<string | null>(null);

  // Study Mode State
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Sync selectedDeck with decks from context (e.g. when cards are added)
  useEffect(() => {
    if (selectedDeck) {
        const updatedDeck = decks.find(d => d.id === selectedDeck.id);
        if (updatedDeck) {
            setSelectedDeck(updatedDeck);
        } else {
            // Deck was deleted
            setSelectedDeck(null);
            setIsStudyMode(false);
        }
    }
  }, [decks, selectedDeck?.id]); // Only dependency on decks and current deck ID

  const handleCreateDeck = () => {
    if (!newDeckTitle) return;
    addDeck(newDeckTitle, newDeckDesc);
    setNewDeckTitle('');
    setNewDeckDesc('');
    setIsCreateDeckOpen(false);
  };

  const handleAddCard = () => {
    if ((!newCardFront && !newCardFrontImage) || (!newCardBack && !newCardBackImage) || !selectedDeck) return;
    addCardToDeck(selectedDeck.id, newCardFront, newCardBack, newCardFrontImage || undefined, newCardBackImage || undefined);
    setNewCardFront('');
    setNewCardBack('');
    setNewCardFrontImage(null);
    setNewCardBackImage(null);
    setIsAddCardOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              if (side === 'front') setNewCardFrontImage(reader.result as string);
              else setNewCardBackImage(reader.result as string);
          };
          reader.readAsDataURL(file);
      }
  };

  const deleteDeck = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteDeckFromContext(id);
  };

  const startStudy = () => {
      if (selectedDeck && selectedDeck.cards.length > 0) {
          setIsStudyMode(true);
          setCurrentCardIndex(0);
          setIsFlipped(false);
      }
  };

  const nextCard = () => {
      if (selectedDeck && currentCardIndex < selectedDeck.cards.length - 1) {
          setIsFlipped(false);
          setTimeout(() => setCurrentCardIndex(prev => prev + 1), 150);
      }
  };

  const prevCard = () => {
      if (currentCardIndex > 0) {
          setIsFlipped(false);
          setTimeout(() => setCurrentCardIndex(prev => prev - 1), 150);
      }
  };

  const handleCorrect = () => {
      if (selectedDeck) {
          const card = selectedDeck.cards[currentCardIndex];
          const newMastery = Math.min((card.mastery || 0) + 20, 100);
          updateCardMastery(selectedDeck.id, card.id, newMastery);
      }
      nextCard();
  };

  const handleIncorrect = () => {
      if (selectedDeck) {
          const card = selectedDeck.cards[currentCardIndex];
          const newMastery = Math.max((card.mastery || 0) - 20, 0);
          updateCardMastery(selectedDeck.id, card.id, newMastery);

          addMistake({
              question: card.front,
              answer: card.back,
              source: 'Flashcard',
              subject: selectedDeck.subjectName || selectedDeck.title
          });
          nextCard();
      }
  };

  const handleGenerateFromPDF = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsGenerating(true);
    const toastId = toast.loading("Analyzing PDF and generating questions...");

    const formData = new FormData();
    formData.append('file', file);

    try {
        const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/chatpdf/generate-questions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${publicAnonKey}`
            },
            body: formData
        });

        if (!res.ok) {
            throw new Error("Failed to generate questions");
        }

        const data = await res.json();
        
        if (data.questions && data.questions.length > 0) {
            // Create a new deck
            const deckTitle = file.name.replace(/\.[^/.]+$/, "") + " (AI Generated)";
            const newDeckId = addDeck(deckTitle, "Generated from PDF via ChatPDF");
            
            // Add cards
            // Wait a bit to ensure deck is added
            setTimeout(() => {
                data.questions.forEach((q: any) => {
                    addCardToDeck(newDeckId, q.question, q.answer);
                });
                toast.success(`Generated ${data.questions.length} questions!`);
                setIsGenerateFromPDFOpen(false);
            }, 500);
            
        } else {
            toast.error("No questions were generated.");
        }

    } catch (error) {
        console.error(error);
        toast.error("Failed to generate questions");
    } finally {
        setIsGenerating(false);
        toast.dismiss(toastId);
    }
  };

  return (
    <div className={`min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500`}>
      {/* Background is now global in App.tsx via AnimatedBackground component */}

      <Sidebar currentPage="Tools" onNavigate={onNavigate} onSupportClick={() => setIsSupportPopupOpen(true)} />

      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'pl-20' : 'pl-64'}`}>
        <div className="p-8 max-w-[1200px] mx-auto">
          <div className="flex items-center justify-between mb-8">
             <div className="flex items-center gap-4">
                 <button 
                    onClick={() => {
                        if (isStudyMode) setIsStudyMode(false);
                        else if (selectedDeck) setSelectedDeck(null);
                        else onNavigate('Tools');
                    }}
                    className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                 >
                    <ArrowLeft size={24} />
                 </button>
                 <div>
                    <h1 className="text-3xl font-bold text-white mb-1">
                        {isStudyMode ? `Studying: ${selectedDeck?.title}` : selectedDeck ? selectedDeck.title : 'Flashcards'}
                    </h1>
                    <p className="text-white/60">
                        {isStudyMode ? `${currentCardIndex + 1} / ${selectedDeck?.cards.length} cards` : selectedDeck ? selectedDeck.description : 'Create manual decks or study AI-generated ones'}
                    </p>
                 </div>
             </div>
             <div className="[&>div]:mb-0">
               <Header 
                   showGreeting={false} 
                   onAddClick={onAddClick}
                   onClockClick={onClockClick}
                   onWellbeingClick={() => onNavigate('Wellbeing')}
                   onProfileClick={onProfileClick}
                   onFocusSessionClick={onFocusSessionClick}
               />
             </div>
          </div>

          {!selectedDeck ? (
            // Decks Grid
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <button 
                    onClick={() => setIsCreateDeckOpen(true)}
                    className="group flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-white/10 hover:border-white/20 hover:bg-white/5 transition-all min-h-[200px]"
                >
                    <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4 group-hover:bg-white/10 text-white/40 group-hover:text-white transition-colors">
                        <Plus size={24} />
                    </div>
                    <span className="font-bold text-white/60 group-hover:text-white">Create New Deck</span>
                </button>

                <button 
                    onClick={() => setIsGenerateFromPDFOpen(true)}
                    className="group flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-purple-500/30 hover:border-purple-500/60 hover:bg-purple-500/10 transition-all min-h-[200px]"
                >
                    <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center mb-4 group-hover:bg-purple-500/20 text-purple-400 transition-colors">
                        <FileText size={24} />
                    </div>
                    <span className="font-bold text-purple-300 group-hover:text-purple-200">Generate from PDF</span>
                    <span className="text-xs text-white/40 mt-2">Use ChatPDF AI</span>
                </button>

                {decks.map(deck => {
                    const DeckIcon = deck.icon || Layers;
                    return (
                    <div 
                        key={deck.id}
                        onClick={() => setSelectedDeck(deck)}
                        className="group relative bg-[#2e2b5b]/40 backdrop-blur-md border border-white/5 p-6 rounded-2xl hover:bg-[#2e2b5b]/60 transition-all cursor-pointer hover:-translate-y-1 hover:shadow-xl"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-3 rounded-xl ${deck.color ? `bg-gradient-to-br ${deck.color} shadow-lg` : 'bg-green-500/10'}`}>
                                <DeckIcon size={24} className={deck.color ? 'text-white' : 'text-green-400'} />
                            </div>
                            <button 
                                onClick={(e) => deleteDeck(deck.id, e)}
                                className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">{deck.title}</h3>
                        <p className="text-white/60 text-sm mb-4 line-clamp-2">{deck.description}</p>
                        <div className="flex items-center gap-2 text-xs text-white/40 font-bold uppercase tracking-wider bg-black/20 px-3 py-1.5 rounded-lg w-fit">
                            <span>{deck.cards.length} Cards</span>
                        </div>
                    </div>
                )})}
            </div>
          ) : isStudyMode && selectedDeck ? (
              // Study Mode
              <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-2xl mx-auto">
                  <div 
                    className="w-full aspect-[3/2] perspective-1000 cursor-pointer mb-8"
                    onClick={() => setIsFlipped(!isFlipped)}
                  >
                      <div 
                          className={clsx(
                          "relative w-full h-full transition-all duration-500 transform-style-3d",
                          isFlipped ? "rotate-y-180" : ""
                      )}
                      style={{ transformStyle: 'preserve-3d' }}
                      >
                          {/* Front */}
                          <div 
                            className="absolute inset-0 backface-hidden bg-[#2e2b5b]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-2xl"
                            style={{ backfaceVisibility: 'hidden' }}
                          >
                              <span className="absolute top-6 left-6 text-sm font-bold text-white/20 uppercase tracking-widest">Front</span>
                              {selectedDeck.cards[currentCardIndex].frontImage && (
                                  <img 
                                    src={selectedDeck.cards[currentCardIndex].frontImage} 
                                    alt="Front" 
                                    className="max-h-40 mb-4 rounded-lg object-contain"
                                  />
                              )}
                              <h2 className="text-3xl font-bold text-white leading-relaxed">{selectedDeck.cards[currentCardIndex].front}</h2>
                              <p className="absolute bottom-6 text-white/40 text-sm">Click to flip</p>
                          </div>

                          {/* Back */}
                          <div 
                            className="absolute inset-0 backface-hidden bg-gradient-to-br from-indigo-900/90 to-purple-900/90 backdrop-blur-xl border border-white/10 rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-2xl rotate-y-180"
                            style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}
                          >
                              <span className="absolute top-6 left-6 text-sm font-bold text-white/20 uppercase tracking-widest">Back</span>
                              {selectedDeck.cards[currentCardIndex].backImage && (
                                  <img 
                                    src={selectedDeck.cards[currentCardIndex].backImage} 
                                    alt="Back" 
                                    className="max-h-40 mb-4 rounded-lg object-contain"
                                  />
                              )}
                              <h2 className="text-3xl font-bold text-white leading-relaxed">{selectedDeck.cards[currentCardIndex].back}</h2>
                              <p className="absolute bottom-6 text-white/40 text-sm">Click to flip</p>
                          </div>
                      </div>
                  </div>

                  <div className="flex items-center gap-4">
                      {isFlipped ? (
                          <>
                            <Button 
                                variant="outline" 
                                size="lg"
                                onClick={handleIncorrect}
                                className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border-red-500/20 flex-1"
                            >
                                I don't know
                            </Button>
                            <Button 
                                variant="outline" 
                                size="lg"
                                onClick={handleCorrect}
                                className="bg-green-500/10 hover:bg-green-500/20 text-green-400 border-green-500/20 flex-1"
                            >
                                I know it
                            </Button>
                          </>
                      ) : (
                          <>
                            <Button 
                                variant="outline" 
                                size="lg"
                                onClick={prevCard}
                                disabled={currentCardIndex === 0}
                                className="bg-transparent border-white/10 text-white hover:bg-white/5"
                            >
                                Previous
                            </Button>
                            <div className="text-white/60 font-mono">
                                {currentCardIndex + 1} / {selectedDeck.cards.length}
                            </div>
                            <Button 
                                variant="outline" 
                                size="lg"
                                onClick={nextCard}
                                disabled={currentCardIndex === selectedDeck.cards.length - 1}
                                className="bg-transparent border-white/10 text-white hover:bg-white/5"
                            >
                                Next
                            </Button>
                          </>
                      )}
                  </div>
              </div>
          ) : (
              // Deck View
              <div>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      <div className="lg:col-span-2 space-y-4">
                          {selectedDeck.cards.length === 0 ? (
                              <div className="bg-[#2e2b5b]/20 border border-dashed border-white/10 rounded-2xl p-12 text-center text-white/40">
                                  <Layers size={48} className="mx-auto mb-4 opacity-50" />
                                  <p>No cards in this deck yet. Add some to get started!</p>
                              </div>
                          ) : (
                              selectedDeck.cards.map((card, idx) => (
                                  <div key={card.id} className="bg-[#2e2b5b]/40 border border-white/5 p-4 rounded-xl flex gap-4 items-center group">
                                      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-xs font-bold text-white/40 shrink-0">
                                          {idx + 1}
                                      </div>
                                      <div className="flex-1 grid grid-cols-2 gap-4">
                                          <div>
                                              <span className="text-xs text-white/20 uppercase font-bold block mb-1">Front</span>
                                              <div className="flex flex-col gap-2">
                                                {card.frontImage && (
                                                    <img src={card.frontImage} alt="Front" className="w-20 h-20 object-cover rounded-lg bg-white/5" />
                                                )}
                                                <p className="text-white">{card.front}</p>
                                              </div>
                                          </div>
                                          <div>
                                              <span className="text-xs text-white/20 uppercase font-bold block mb-1">Back</span>
                                              <div className="flex flex-col gap-2">
                                                {card.backImage && (
                                                    <img src={card.backImage} alt="Back" className="w-20 h-20 object-cover rounded-lg bg-white/5" />
                                                )}
                                                <p className="text-white/80">{card.back}</p>
                                              </div>
                                          </div>
                                      </div>

                                      {/* Mastery Indicator */}
                                      <div className="w-32 pl-4 border-l border-white/5 flex flex-col items-start justify-center gap-1.5 shrink-0 self-stretch">
                                            <div className="flex w-full justify-between items-center text-[10px] uppercase font-bold text-white/40">
                                                <span>Mastery</span>
                                                <span className={clsx(
                                                    (card.mastery || 0) >= 80 ? "text-green-400" :
                                                    (card.mastery || 0) >= 50 ? "text-yellow-400" :
                                                    "text-white/40"
                                                )}>{card.mastery || 0}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                                 <div 
                                                    className={clsx(
                                                        "h-full rounded-full transition-all duration-500",
                                                        (card.mastery || 0) >= 80 ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.4)]" :
                                                        (card.mastery || 0) >= 50 ? "bg-yellow-500" :
                                                        "bg-white/20"
                                                    )}
                                                    style={{ width: `${card.mastery || 0}%` }}
                                                 />
                                            </div>
                                      </div>
                                  </div>
                              ))
                          )}
                      </div>

                      <div className="space-y-4">
                          <div className="bg-[#2e2b5b]/60 backdrop-blur-md rounded-2xl border border-white/10 p-6 sticky top-8">
                              <h3 className="font-bold text-white mb-4">Actions</h3>
                              <div className="space-y-3">
                                  <Button 
                                    className="w-full bg-green-500 hover:bg-green-600 text-white"
                                    onClick={startStudy}
                                    disabled={selectedDeck.cards.length === 0}
                                  >
                                      <Play size={16} className="mr-2" /> Start Studying
                                  </Button>
                                  <Button 
                                    className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/5"
                                    onClick={() => setIsAddCardOpen(true)}
                                  >
                                      <Plus size={16} className="mr-2" /> Add Card
                                  </Button>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          )}
        </div>

        {/* Create Deck Dialog */}
        <Dialog open={isCreateDeckOpen} onOpenChange={setIsCreateDeckOpen}>
            <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create New Deck</DialogTitle>
                    <DialogDescription className="sr-only">
                      Create a new flashcard deck
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Title</label>
                        <Input 
                            value={newDeckTitle}
                            onChange={(e) => setNewDeckTitle(e.target.value)}
                            placeholder="e.g., Biology Chapter 1"
                            className="bg-white/5 border-white/10 text-white"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Description (Optional)</label>
                        <Textarea 
                            value={newDeckDesc}
                            onChange={(e) => setNewDeckDesc(e.target.value)}
                            placeholder="Brief description of the deck content"
                            className="bg-white/5 border-white/10 text-white resize-none"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsCreateDeckOpen(false)} className="bg-transparent border-white/10 text-white hover:bg-white/5">Cancel</Button>
                    <Button onClick={handleCreateDeck} className="bg-purple-600 hover:bg-purple-700 text-white">Create Deck</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        {/* Generate from PDF Dialog */}
        <Dialog open={isGenerateFromPDFOpen} onOpenChange={(open) => !isGenerating && setIsGenerateFromPDFOpen(open)}>
            <DialogContent className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Generate from PDF</DialogTitle>
                    <DialogDescription className="sr-only">
                      Generate flashcards from a PDF document
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-6 text-center">
                    {isGenerating ? (
                        <div className="flex flex-col items-center justify-center gap-4">
                            <LoaderCircle className="animate-spin text-purple-400" size={48} />
                            <p className="text-white/60">Reading PDF and creating questions...</p>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center gap-4">
                            <div className="w-20 h-20 bg-purple-500/10 rounded-full flex items-center justify-center border-2 border-dashed border-purple-500/30">
                                <FileText size={32} className="text-purple-400" />
                            </div>
                            <p className="text-white/60 text-sm max-w-[280px] mx-auto">
                                Upload a PDF document (notes, textbook chapter, etc.) and we'll automatically generate flashcards for you.
                            </p>
                            
                            <label className="cursor-pointer">
                                <div className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-colors shadow-lg shadow-purple-900/20">
                                    <Upload size={18} />
                                    <span>Select PDF File</span>
                                </div>
                                <input 
                                    type="file" 
                                    accept=".pdf" 
                                    className="hidden" 
                                    onChange={handleGenerateFromPDF} 
                                />
                            </label>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>

        {/* Add Card Dialog */}
        <Dialog open={isAddCardOpen} onOpenChange={setIsAddCardOpen}>
            <DialogContent aria-describedby={undefined} className="bg-[#1e1b4b] border-white/10 text-white sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add New Card</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Front</label>
                        <Textarea 
                            value={newCardFront}
                            onChange={(e) => setNewCardFront(e.target.value)}
                            placeholder="Question or term"
                            className="bg-white/5 border-white/10 text-white resize-none"
                        />
                        <div className="flex items-center gap-2">
                            <input 
                                type="file" 
                                accept="image/*"
                                id="front-image-upload"
                                className="hidden"
                                onChange={(e) => handleImageUpload(e, 'front')}
                            />
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full border-dashed border-white/20 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                                onClick={() => document.getElementById('front-image-upload')?.click()}
                            >
                                <ImageIcon size={14} className="mr-2" /> 
                                {newCardFrontImage ? "Change Front Image" : "Add Front Image"}
                            </Button>
                        </div>
                         {newCardFrontImage && (
                            <div className="relative w-full h-32 bg-black/20 rounded-lg overflow-hidden group">
                                <img src={newCardFrontImage} alt="Front Preview" className="w-full h-full object-contain" />
                                <button 
                                    onClick={() => setNewCardFrontImage(null)}
                                    className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/60">Back</label>
                        <Textarea 
                            value={newCardBack}
                            onChange={(e) => setNewCardBack(e.target.value)}
                            placeholder="Answer or definition"
                            className="bg-white/5 border-white/10 text-white resize-none"
                        />
                         <div className="flex items-center gap-2">
                            <input 
                                type="file" 
                                accept="image/*"
                                id="back-image-upload"
                                className="hidden"
                                onChange={(e) => handleImageUpload(e, 'back')}
                            />
                            <Button 
                                variant="outline" 
                                size="sm" 
                                className="w-full border-dashed border-white/20 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                                onClick={() => document.getElementById('back-image-upload')?.click()}
                            >
                                <ImageIcon size={14} className="mr-2" /> 
                                {newCardBackImage ? "Change Back Image" : "Add Back Image"}
                            </Button>
                        </div>
                         {newCardBackImage && (
                            <div className="relative w-full h-32 bg-black/20 rounded-lg overflow-hidden group">
                                <img src={newCardBackImage} alt="Back Preview" className="w-full h-full object-contain" />
                                <button 
                                    onClick={() => setNewCardBackImage(null)}
                                    className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddCardOpen(false)} className="bg-transparent border-white/10 text-white hover:bg-white/5">Cancel</Button>
                    <Button onClick={handleAddCard} className="bg-purple-600 hover:bg-purple-700 text-white">Add Card</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        {/* Chatbot & Support */}
        {isChatbotOpen && <SupportModal isOpen={isChatbotOpen} onClose={() => setIsChatbotOpen(false)} />}
        {isSupportPopupOpen && <SupportPopup isOpen={isSupportPopupOpen} onClose={() => setIsSupportPopupOpen(false)} />}
      </main>
    </div>
  );
}