import { useState } from 'react';
import { X, Bug, Sparkles, Lightbulb, MessageSquare, FileText, Send, CircleHelp, ChevronRight, CircleAlert, ChevronDown, Book, ExternalLink, Target, MessageCircle, Image as ImageIcon, Trash2 } from 'lucide-react';
// import { motion, AnimatePresence } from 'motion/react';
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { cn } from "../ui/utils";

interface SupportPopupProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

type Category = 'bug' | 'improvement' | 'feature' | 'feedback' | 'other';

export function SupportPopup({ isOpen, onOpenChange }: SupportPopupProps) {
  const [activeTab, setActiveTab] = useState<'submit' | 'help'>('submit');
  const [selectedCategory, setSelectedCategory] = useState<Category>('bug');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Mock user profile data - in a real app this would come from a context/store
  const userProfile = {
    name: "John Doe",
    email: "john@example.com"
  };
  
  const categories = [
    { id: 'bug', label: 'Bug Report', icon: Bug },
    { id: 'improvement', label: 'Improvement', icon: Sparkles },
    { id: 'feature', label: 'Feature Request', icon: Lightbulb },
    { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    { id: 'other', label: 'Other', icon: FileText },
  ] as const;

  const categoryConfig = {
    bug: {
      bannerText: "Report technical issues",
      subjectPlaceholder: "Brief description of the bug",
      descriptionPlaceholder: `Please describe:
• What you were trying to do
• What actually happened
• Steps to reproduce the issue
• Any error messages you saw`
    },
    improvement: {
      bannerText: "Suggest enhancements",
      subjectPlaceholder: "What would you like to improve?",
      descriptionPlaceholder: `Please describe:
• Current behavior
• Why it could be better
• Your suggested solution`
    },
    feature: {
      bannerText: "Request new features",
      subjectPlaceholder: "What feature would you like?",
      descriptionPlaceholder: `Please describe:
• What the feature should do
• How it would help you
• Any examples or references`
    },
    feedback: {
      bannerText: "Share your thoughts",
      subjectPlaceholder: "Brief description",
      descriptionPlaceholder: "Please provide detailed information about your request..."
    },
    other: {
      bannerText: "Something else",
      subjectPlaceholder: "Brief description",
      descriptionPlaceholder: "Please provide detailed information about your request..."
    }
  };

  const currentConfig = categoryConfig[selectedCategory];

  const faqs = [
    {
      question: "How do I report a bug effectively?",
      answer: "When reporting a bug, please include as much detail as possible. Steps to reproduce the issue, screenshots, and error messages are particularly helpful for our engineering team to identify and fix the problem quickly."
    },
    {
      question: "What happens after I submit a request?",
      answer: "Our team reviews all submissions within 24-48 hours. You will receive an email confirmation immediately, and follow-up notifications as the status of your request changes."
    },
    {
      question: "Can I track my submitted requests?",
      answer: "Currently, you can track requests via the email updates we send. We are working on a dedicated 'My Requests' dashboard which will be available in the next release."
    },
    {
      question: "How are feature requests evaluated?",
      answer: "Feature requests are prioritized based on user demand, strategic alignment with our roadmap, and technical feasibility. We review the most upvoted requests weekly."
    },
    {
      question: "What should I include in an improvement suggestion?",
      answer: "Focus on the 'why'. Explain the problem you're solving or the friction you're experiencing with the current implementation. Concrete examples of how it affects your workflow are great."
    },
    {
      question: "Is my feedback anonymous?",
      answer: "No, we require your contact information to follow up if we need more details and to notify you when your feedback has been addressed."
    }
  ];

  return (
    <>
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60]"
          />
          
          {/* Modal */}
          <div
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl bg-[#1e1b4b] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[70] text-white flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-6 pb-4 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center">
                    <MessageSquare size={18} />
                  </div>
                  <h2 className="text-xl font-bold">Support & Feedback</h2>
                </div>
                <p className="text-white/60 text-sm ml-11">
                  Report bugs, suggest improvements, or request new features
                </p>
              </div>
              <button 
                onClick={() => onOpenChange(false)}
                className="text-white/40 hover:text-white transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-6 mb-6">
              <div className="flex bg-white/5 p-1 rounded-xl">
                <button
                  onClick={() => setActiveTab('submit')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all",
                    activeTab === 'submit' 
                      ? "bg-[#6d28d9] text-white shadow-lg" 
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                >
                  <Send size={16} />
                  Submit Request
                </button>
                <button
                  onClick={() => setActiveTab('help')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all",
                    activeTab === 'help' 
                      ? "bg-[#6d28d9] text-white shadow-lg" 
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  )}
                >
                  <CircleHelp size={16} />
                  Help & FAQ
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-6 pb-6 custom-scrollbar">
              {activeTab === 'submit' ? (
                <div className="space-y-6">
                  {/* Category Selection */}
                  <div className="space-y-3">
                    <Label className="text-white">What would you like to do?</Label>
                    <div className="grid grid-cols-5 gap-3">
                      {categories.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setSelectedCategory(cat.id)}
                          className={cn(
                            "flex flex-col items-center justify-center gap-2 p-3 rounded-xl border transition-all h-24",
                            selectedCategory === cat.id
                              ? "bg-purple-500/20 border-purple-500 text-purple-200"
                              : "bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:border-white/20 hover:text-white"
                          )}
                        >
                          <cat.icon size={20} />
                          <span className="text-xs font-medium text-center leading-tight">{cat.label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3 flex items-center gap-2 text-sm text-purple-200">
                      <CircleAlert size={16} />
                      <span>{currentConfig.bannerText}</span>
                    </div>
                  </div>

                  {/* Personal Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-white">Your Name</Label>
                      <Input 
                        id="name" 
                        value={userProfile.name}
                        disabled
                        className="bg-white/5 border-white/5 text-white/40 cursor-not-allowed pointer-events-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-white">Email Address</Label>
                      <Input 
                        id="email" 
                        type="email"
                        value={userProfile.email}
                        disabled
                        className="bg-white/5 border-white/5 text-white/40 cursor-not-allowed pointer-events-none"
                      />
                    </div>
                  </div>

                  {/* Subject */}
                  <div className="space-y-2">
                    <Label htmlFor="subject" className="text-white">Subject</Label>
                    <Input 
                      id="subject" 
                      placeholder={currentConfig.subjectPlaceholder}
                      className="bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20"
                    />
                  </div>

                  {/* Detailed Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-white">Detailed Description</Label>
                    <Textarea 
                      id="description" 
                      placeholder={currentConfig.descriptionPlaceholder}
                      className="min-h-[160px] bg-white/5 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 resize-none"
                    />
                  </div>

                  {/* Screenshot Attachment */}
                  <div className="space-y-2">
                      <Label className="text-white">Screenshot (Optional)</Label>
                      
                      {!attachedImage ? (
                          <div className="relative">
                              <input 
                                  type="file" 
                                  id="screenshot-upload" 
                                  accept="image/*" 
                                  className="hidden" 
                                  onChange={handleImageUpload}
                              />
                              <label 
                                  htmlFor="screenshot-upload"
                                  className="flex items-center gap-2 p-3 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer w-full"
                              >
                                  <ImageIcon size={18} />
                                  <span className="text-sm">Attach a screenshot</span>
                              </label>
                          </div>
                      ) : (
                          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/20 group">
                              <img src={attachedImage} alt="Preview" className="w-full h-48 object-contain bg-black/40" />
                              <button 
                                  onClick={() => setAttachedImage(null)}
                                  className="absolute top-2 right-2 p-2 rounded-lg bg-black/50 text-white/80 hover:text-white hover:bg-red-500/80 transition-colors backdrop-blur-sm"
                              >
                                  <Trash2 size={16} />
                              </button>
                          </div>
                      )}
                  </div>

                  {/* Pro Tips */}
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-blue-300 font-medium mb-2">
                      <Lightbulb size={16} />
                      <span>Pro Tips:</span>
                    </div>
                    <ul className="space-y-1 ml-6 text-xs text-blue-200/60 list-disc">
                      <li>Be as specific as possible</li>
                      <li>Include screenshots if relevant</li>
                      <li>Mention your browser/device if reporting a bug</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Header */}
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">Support Guidelines</h3>
                    <p className="text-sm text-white/60">
                      Learn how to effectively submit bugs, improvements, and requests
                    </p>
                  </div>

                  {/* FAQ Accordion */}
                  <div className="space-y-3">
                    {faqs.map((faq, index) => (
                      <div 
                        key={index}
                        className="bg-[#2e2b5b] rounded-xl overflow-hidden border border-white/5 transition-colors hover:border-white/10"
                      >
                        <button
                          onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)}
                          className="w-full flex items-center justify-between p-4 text-left"
                        >
                          <span className="text-sm font-medium text-white">{faq.question}</span>
                          <ChevronDown 
                            size={16} 
                            className={cn(
                              "text-white/40 transition-transform duration-200",
                              openFaqIndex === index ? "rotate-180" : ""
                            )} 
                          />
                        </button>
                        {openFaqIndex === index && (
                          <div className="overflow-hidden">
                            <div className="px-4 pb-4 text-sm text-white/60 leading-relaxed">
                              {faq.answer}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Additional Resources */}
                  <div className="rounded-xl border border-purple-500/20 bg-purple-500/10 p-5 space-y-4">
                    <div className="flex items-center gap-2 text-purple-200 font-medium">
                      <Book size={18} />
                      <span>Additional Resources</span>
                    </div>
                    
                    <div className="space-y-2">
                      <button className="w-full flex items-center justify-between p-3 rounded-lg bg-[#2e2b5b]/50 hover:bg-[#2e2b5b] border border-white/5 hover:border-white/10 transition-all group">
                        <div className="flex items-center gap-3">
                          <Book size={16} className="text-white/60 group-hover:text-purple-400 transition-colors" />
                          <span className="text-sm text-white/80 group-hover:text-white">Documentation & Guides</span>
                        </div>
                        <ExternalLink size={14} className="text-white/20 group-hover:text-white/60" />
                      </button>

                      <button className="w-full flex items-center justify-between p-3 rounded-lg bg-[#2e2b5b]/50 hover:bg-[#2e2b5b] border border-white/5 hover:border-white/10 transition-all group">
                        <div className="flex items-center gap-3">
                          <MessageCircle size={16} className="text-white/60 group-hover:text-purple-400 transition-colors" />
                          <span className="text-sm text-white/80 group-hover:text-white">Community Forum</span>
                        </div>
                        <ExternalLink size={14} className="text-white/20 group-hover:text-white/60" />
                      </button>

                      <button className="w-full flex items-center justify-between p-3 rounded-lg bg-[#2e2b5b]/50 hover:bg-[#2e2b5b] border border-white/5 hover:border-white/10 transition-all group">
                        <div className="flex items-center gap-3">
                          <Target size={16} className="text-white/60 group-hover:text-purple-400 transition-colors" />
                          <span className="text-sm text-white/80 group-hover:text-white">Feature Roadmap</span>
                        </div>
                        <ExternalLink size={14} className="text-white/20 group-hover:text-white/60" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            {activeTab === 'submit' && (
              <div className="p-6 pt-0 mt-auto">
                <Button className="w-full bg-gradient-to-r from-[#8b5cf6] to-[#d946ef] hover:opacity-90 text-white border-none h-12 text-base font-medium">
                  <Send size={18} className="mr-2" />
                  Submit Request
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}