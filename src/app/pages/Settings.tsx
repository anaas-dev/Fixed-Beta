import { useState, useRef, useEffect } from 'react';
import { User, Shield, Clock, Bell, Palette, Lock, Info, LogOut, Camera, ChevronRight, Trash2, Mail, Sun, Moon, Globe, Map, Zap, Check, Shuffle, Heart, Music, GraduationCap, BookOpen, Target } from 'lucide-react';
// import { motion } from 'motion/react';
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import { Slider } from "../components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Combobox } from '../components/Combobox';
import { Sidebar } from '../components/Sidebar';
import { useTheme } from '../context/ThemeContext';
import { useSidebar } from '../context/SidebarContext';
import { useLanguage } from '../context/LanguageContext';
import { useUserPreferences } from '../context/UserPreferencesContext';
import { Header } from '../components/dashboard/Header';
import { SupportModal } from '../components/dashboard/SupportModal';
import { SupportPopup } from '../components/dashboard/SupportPopup';
import { PricingSection } from '../components/subscription/PricingSection';
import { BottomNav } from '../components/BottomNav';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { auth } from '../utils/auth';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { asset_8107508b2103c4ab5dcc6df8bb4140ce8c3f9ad9 as logoImage } from '@/assets/images';

interface SettingsProps {
  onNavigate: (page: string) => void;
  onAddClick?: () => void;
  onConfigurePathClick?: () => void;
  onConfigurePracticeModeClick?: () => void;
  onOpenPomodoro: () => void;
  onFocusSessionClick?: () => void;
}

export default function Settings({ onNavigate, onAddClick, onConfigurePathClick, onConfigurePracticeModeClick, onOpenPomodoro, onFocusSessionClick }: SettingsProps) {
  const [activeTab, setActiveTab] = useState('profile');
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [isSupportPopupOpen, setIsSupportPopupOpen] = useState(false);

  // Data State
  const [countries, setCountries] = useState<{value: string, label: string}[]>([]);
  const [universityOptions, setUniversityOptions] = useState<Record<string, { value: string; label: string }[]>>({});
  const [fieldOptions, setFieldOptions] = useState<{value: string, label: string}[]>([]);

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState({
    firstName: 'John',
    lastName: 'Doe',
    email: 'test@example.com',
    university: 'Sorbonne University',
    fieldOfStudy: 'Computer Science',
    yearOfStudy: '3rd Year',
    country: ''
  });

  useEffect(() => {
    const fetchOnboardingData = async () => {
        const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';

        if (!hasValidCredentials) {
             setCountries([
                  { value: 'us', label: 'United States' },
                  { value: 'uk', label: 'United Kingdom' },
                  { value: 'fr', label: 'France' },
                  { value: 'de', label: 'Germany' },
                  // ... others
              ]);
              setFieldOptions([
                  { value: 'computer-science', label: 'Computer Science' },
                  { value: 'engineering', label: 'Engineering' },
                  { value: 'business', label: 'Business' },
                  { value: 'medicine', label: 'Medicine' },
              ]);
              setUniversityOptions({
                  'default': [
                      { value: 'other', label: 'Other' },
                  ]
              });
              return;
        }

        try {
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/onboarding-options`, {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            if (res.ok) {
                const data = await res.json();
                setCountries(data.countries || []);
                setFieldOptions(data.fieldsOfStudy || []);
                setUniversityOptions(data.universities || {});
            }
        } catch (err) {
            console.error("Failed to fetch onboarding data", err);
        }
    };
    fetchOnboardingData();
  }, []);

  // Fetch Universities when Country changes
  useEffect(() => {
    const fetchUniversities = async () => {
        if (!userProfile.country) return;
        
        const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';
        
        if (!hasValidCredentials) {
            if (!universityOptions[userProfile.country]) {
                setUniversityOptions(prev => ({
                    ...prev,
                    [userProfile.country]: [
                        { value: 'university-1', label: 'University 1' },
                        { value: 'university-2', label: 'University 2' },
                        { value: 'other', label: 'Other' },
                    ]
                }));
            }
            return;
        }
        
        const countryObj = countries.find(c => c.value === userProfile.country);
        if (!countryObj) return;

        try {
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/search-universities?country=${encodeURIComponent(countryObj.label)}`, {
                 headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            
            if (res.ok) {
                const data = await res.json();
                if (data.universities && Array.isArray(data.universities)) {
                    setUniversityOptions(prev => {
                        const currentList = prev[userProfile.country] || [];
                        const combined = [...currentList, ...data.universities];
                        const unique = Array.from(new Map(combined.map(item => [item.value, item])).values());
                        return { ...prev, [userProfile.country]: unique };
                    });
                }
            }
        } catch (e) {
            console.error("Failed to fetch universities", e);
        }
    };
    
    fetchUniversities();
  }, [userProfile.country, countries]);

  // Fetch Custom Data
  useEffect(() => {
    const fetchCustomData = async () => {
        const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';
        if (!hasValidCredentials) return;
        
        try {
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/custom-data`, {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.fields) {
                    setFieldOptions(prev => {
                        const existingValues = new Set(prev.map(p => p.value));
                        const newFields = data.fields.filter((f: any) => !existingValues.has(f.value));
                        return [...prev, ...newFields];
                    });
                }
                if (data.universities) {
                    setUniversityOptions(prev => {
                        const next = { ...prev };
                        Object.keys(data.universities).forEach(countryCode => {
                            if (!next[countryCode]) next[countryCode] = [...(next['default'] || [])];
                            const existingValues = new Set(next[countryCode].map(u => u.value));
                            const newUnis = data.universities[countryCode].filter((u: any) => !existingValues.has(u.value));
                            next[countryCode] = [...next[countryCode], ...newUnis];
                        });
                        return next;
                    });
                }
            }
        } catch (err) {
            console.error("Failed to fetch custom data", err);
        }
    };
    fetchCustomData();
  }, []);

  const handleCreateUniversity = async (label: string) => {
    if (!userProfile.country) return;
    const value = label;
    
    setUniversityOptions(prev => {
        const next = { ...prev };
        if (!next[userProfile.country]) next[userProfile.country] = [...(next['default'] || [])];
        if (!next[userProfile.country].some(u => u.value === value)) {
            next[userProfile.country] = [...next[userProfile.country], { value, label }];
        }
        return next;
    });
    setUserProfile(prev => ({ ...prev, university: value }));

    try {
        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/custom-university`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ country: userProfile.country, value, label })
        });
    } catch (err) {
        console.error("Failed to persist university", err);
    }
  };

  const handleCreateField = async (label: string) => {
    const value = label;
    
    setFieldOptions(prev => {
        if (prev.some(f => f.value === value)) return prev;
        return [...prev, { value, label }];
    });
    setUserProfile(prev => ({ ...prev, fieldOfStudy: value }));

    try {
        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/custom-field`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ value, label })
        });
    } catch (err) {
        console.error("Failed to persist field", err);
    }
  };

  // Study Preferences State
  // Notifications State
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [studyReminders, setStudyReminders] = useState(true);

  const { theme, setTheme, isDarkTheme } = useTheme();
  const { isCollapsed } = useSidebar();
  const { language, setLanguage, t } = useLanguage();
  const { preferences, updatePreferences } = useUserPreferences();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [price, setPrice] = useState({ amount: "9.99", currency: "$" });

  useEffect(() => {
    if (activeTab === 'subscription') {
      const fetchPricing = async () => {
        try {
          const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/pricing`, {
            headers: { 'Authorization': `Bearer ${publicAnonKey}` }
          });
          if (res.ok) {
            const data = await res.json();
            setPrice({ amount: data.amount, currency: data.currency });
          }
        } catch (err) {
          console.error("Failed to fetch pricing from server", err);
        }
      };
      fetchPricing();
    }
  }, [activeTab]);

  useEffect(() => {
    const profile = userProfile;
    const country = profile.country;
    
    // Basic price adaptation logic
    if (country) {
      const tier1Countries = ['us', 'ca', 'uk', 'gb', 'au', 'nz', 'de', 'fr', 'ch', 'se', 'no', 'dk', 'be', 'nl', 'at', 'ie', 'jp', 'sg', 'kr'];
      if (tier1Countries.includes(country.toLowerCase())) {
        setPrice({ amount: "9.99", currency: "$" });
      } else {
        setPrice({ amount: "4.99", currency: "$" });
      }
    }
  }, [userProfile.country]);

  useEffect(() => {
    const savedImage = localStorage.getItem('profileImage');
    if (savedImage) {
      setProfileImage(savedImage);
    }
    
    const savedProfile = localStorage.getItem('userProfile');
    if (savedProfile) {
        try {
            const parsed = JSON.parse(savedProfile);
            setUserProfile(prev => ({ ...prev, ...parsed }));
        } catch (e) {
            console.error("Failed to parse user profile", e);
        }
    }
  }, []);

  const handleSaveProfile = () => {
    localStorage.setItem('userProfile', JSON.stringify(userProfile));
    window.dispatchEvent(new Event('userProfileUpdated'));
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setProfileImage(result);
        localStorage.setItem('profileImage', result);
        // Dispatch custom event for other components to update
        window.dispatchEvent(new Event('profileImageUpdated'));
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };



  const menuItems = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'account', label: 'Account & Security', icon: Shield },
    { id: 'subscription', label: 'Subscription', icon: Zap },
    { id: 'preferences', label: 'Study Preferences', icon: Clock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'privacy', label: 'Privacy', icon: Lock },
    { id: 'about', label: 'About', icon: Info },
  ];

  return (
    <div className="min-h-screen text-white font-sans selection:bg-purple-500/30 transition-colors duration-500">
      {/* Sidebar */}
      <Sidebar 
        currentPage="Settings" 
        onNavigate={onNavigate} 
        onSupportClick={() => setIsSupportPopupOpen(true)}
      />

      {/* Main Content */}
      <main className={`relative z-1 min-h-screen transition-all duration-300 ${isCollapsed ? 'md:pl-20' : 'md:pl-64'} pb-24 md:pb-0`}>
        <div className="p-4 md:p-8 max-w-[1600px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
             <div>
                <h1 className="text-3xl font-bold text-white mb-2">{t('Settings')}</h1>
                <p className="text-white/60">Manage your account and preferences</p>
             </div>
             <div className="[&>div]:mb-0">
               <Header 
                  showGreeting={false} 
                  onAddClick={onAddClick} 
                  onClockClick={onOpenPomodoro}
                  onWellbeingClick={() => onNavigate('Wellbeing')}
                  onFocusSessionClick={onFocusSessionClick}
               />
             </div>
          </div>

          <div className="grid grid-cols-12 gap-8">
            {/* Settings Sidebar */}
            <div className="col-span-3">
              <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 overflow-hidden p-2 space-y-1">
                {menuItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${
                      activeTab === item.id 
                        ? 'bg-[#6d28d9] text-white shadow-lg shadow-purple-900/20' 
                        : 'text-white/60 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon size={18} />
                      <span className="font-medium">{t(item.label)}</span>
                    </div>
                    <ChevronRight size={16} className={`transition-transform ${activeTab === item.id ? 'opacity-100' : 'opacity-0'}`} />
                  </button>
                ))}

                <div className="pt-2 mt-2 border-t border-white/5">
                  <button 
                    onClick={async () => {
                      try {
                        await auth.signOut();
                      } catch (e) {
                        console.error("Sign out error", e);
                      }
                      localStorage.removeItem('hasOnboarded');
                      window.location.reload();
                    }}
                    className="w-full flex items-center gap-3 p-3 rounded-xl text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
                  >
                    <LogOut size={18} />
                    <span className="font-medium">{t('Logout')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="col-span-9">
               <div className="bg-[#2e2b5b]/40 backdrop-blur-md rounded-2xl border border-white/5 p-8">
                 {activeTab === 'profile' && (
                   <div className="space-y-8">
                     <div>
                       <h2 className="text-lg font-medium text-white mb-6">{t('Profile Information')}</h2>
                       
                       {/* Profile Photo */}
                       <div className="flex items-center gap-6 mb-8">
                         <input 
                           type="file" 
                           ref={fileInputRef} 
                           onChange={handleImageUpload} 
                           className="hidden" 
                           accept="image/*"
                         />
                         <div className="relative group">
                           {profileImage ? (
                             <img 
                               src={profileImage} 
                               alt="Profile" 
                               className="w-24 h-24 rounded-full object-cover shadow-xl border-2 border-[#2e2b5b]" 
                             />
                           ) : (
                             <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-3xl font-bold text-white shadow-xl">
                               {userProfile.firstName ? userProfile.firstName[0].toUpperCase() : 'J'}
                             </div>
                           )}
                           <button 
                             onClick={triggerFileInput}
                             className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#6d28d9] border-2 border-[#2e2b5b] flex items-center justify-center text-white hover:bg-[#5b21b6] transition-colors shadow-lg cursor-pointer"
                           >
                             <Camera size={14} />
                           </button>
                         </div>
                         <div>
                           <h3 className="text-white font-medium mb-1">{t('Profile Photo')}</h3>
                           <p className="text-white/60 text-sm mb-3">{t('Update your profile picture')}</p>
                           <Button 
                             onClick={triggerFileInput}
                             variant="outline" 
                             className="bg-white/5 border-white/10 hover:bg-white/10 text-white h-9 text-sm"
                           >
                             {t('Upload New Photo')}
                           </Button>
                         </div>
                       </div>
                     </div>

                     {/* Form */}
                     <div className="space-y-6">
                       <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                           <Label className="text-white/80">{t('First Name')}</Label>
                           <Input 
                             value={userProfile.firstName}
                             onChange={(e) => setUserProfile({...userProfile, firstName: e.target.value})}
                             placeholder="John"
                             className="bg-[#1e1b4b]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 h-11" 
                           />
                         </div>
                         <div className="space-y-2">
                           <Label className="text-white/80">{t('Last Name')}</Label>
                           <Input 
                             value={userProfile.lastName}
                             onChange={(e) => setUserProfile({...userProfile, lastName: e.target.value})}
                             placeholder="Doe"
                             className="bg-[#1e1b4b]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 h-11" 
                           />
                         </div>
                       </div>

                       <div className="space-y-2">
                         <Label className="text-white/80">{t('Email Address')}</Label>
                         <Input 
                           value={userProfile.email}
                           onChange={(e) => setUserProfile({...userProfile, email: e.target.value})}
                           placeholder="test@example.com"
                           className="bg-[#1e1b4b]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 h-11" 
                         />
                       </div>

                       <div className="space-y-2">
                         <Label className="text-white/80">{t('Country')}</Label>
                         <div className="relative">
                              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                              <Combobox 
                                 options={countries}
                                 value={userProfile.country}
                                 onSelect={(val) => {
                                     setUserProfile(prev => ({ ...prev, country: val, university: '' }));
                                 }}
                                 placeholder="Select your country"
                                 searchPlaceholder="Search country..."
                                 className="!pl-14 h-11 bg-[#1e1b4b]/50 border-white/10 text-white hover:bg-[#1e1b4b]/70 hover:text-white w-full rounded-md text-left"
                                 allowCustom={false}
                              />
                         </div>
                       </div>

                       <div className="space-y-2">
                         <Label className="text-white/80">{t('University')}</Label>
                         <div className="relative">
                            <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                            <Combobox 
                                options={universityOptions[userProfile.country] || universityOptions['default']}
                                value={userProfile.university}
                                onSelect={(val) => setUserProfile(prev => ({ ...prev, university: val }))}
                                onCreateOption={handleCreateUniversity}
                                placeholder="Select university"
                                searchPlaceholder="Search university..."
                                className="!pl-14 h-11 bg-[#1e1b4b]/50 border-white/10 text-white hover:bg-[#1e1b4b]/70 hover:text-white w-full rounded-md text-left"
                                disabled={!userProfile.country}
                                allowCustom={true}
                            />
                         </div>
                       </div>

                       <div className="grid grid-cols-2 gap-6">
                         <div className="space-y-2">
                           <Label className="text-white/80">{t('Field of Study')}</Label>
                           <div className="relative">
                                <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                                <Combobox 
                                    options={fieldOptions}
                                    value={userProfile.fieldOfStudy}
                                    onSelect={(val) => setUserProfile(prev => ({ ...prev, fieldOfStudy: val }))}
                                    onCreateOption={handleCreateField}
                                    placeholder="Select field"
                                    searchPlaceholder="Search field..."
                                    className="!pl-14 h-11 bg-[#1e1b4b]/50 border-white/10 text-white hover:bg-[#1e1b4b]/70 hover:text-white w-full rounded-md text-left"
                                    allowCustom={true}
                                />
                           </div>
                         </div>
                         <div className="space-y-2">
                           <Label className="text-white/80">{t('Year of Study')}</Label>
                           <div className="relative">
                                <Target className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                                <Select 
                                   value={userProfile.yearOfStudy} 
                                   onValueChange={(val) => setUserProfile(prev => ({ ...prev, yearOfStudy: val }))}
                                >
                                  <SelectTrigger className="pl-14 bg-[#1e1b4b]/50 border-white/10 text-white focus:ring-purple-500/20 h-11">
                                    <SelectValue placeholder="Select year" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    <SelectItem value="1">1st Year</SelectItem>
                                    <SelectItem value="2">2nd Year</SelectItem>
                                    <SelectItem value="3">3rd Year</SelectItem>
                                    <SelectItem value="4">4th Year</SelectItem>
                                    <SelectItem value="5">5th+ Year</SelectItem>
                                    <SelectItem value="grad">Graduate Student</SelectItem>
                                    <SelectItem value="phd">PhD Student</SelectItem>
                                  </SelectContent>
                                </Select>
                           </div>
                         </div>
                       </div>
                     </div>

                     <div className="flex items-center gap-4 pt-4">
                       <Button onClick={handleSaveProfile} className="bg-[#a855f7] hover:bg-[#9333ea] text-white px-8 h-11 rounded-lg shadow-lg shadow-purple-500/20">
                         {t('Save Changes')}
                       </Button>
                       <Button variant="ghost" className="text-white/60 hover:text-white hover:bg-white/5 h-11 px-8">
                         {t('Cancel')}
                       </Button>
                     </div>
                   </div>
                 )}

                 {activeTab === 'account' && (
                   <div className="space-y-8">
                     <h2 className="text-lg font-medium text-white mb-6">{t('Account & Security')}</h2>

                     <div className="space-y-6">
                        {/* Change Password */}
                        <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5">
                            <div className="flex items-center gap-3 mb-6">
                                <Lock className="text-white/60" size={20} />
                                <h3 className="text-base font-medium text-white">{t('Change Password')}</h3>
                            </div>
                            
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-white/80">{t('Current Password')}</Label>
                                    <Input 
                                        type="password"
                                        className="bg-[#1e1b4b]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-white/80">{t('New Password')}</Label>
                                    <Input 
                                        type="password"
                                        className="bg-[#1e1b4b]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-white/80">{t('Confirm New Password')}</Label>
                                    <Input 
                                        type="password"
                                        className="bg-[#1e1b4b]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 h-11"
                                    />
                                </div>
                                
                                <div className="pt-2">
                                    <Button className="bg-[#6d28d9] hover:bg-[#5b21b6] text-white px-6 h-10 rounded-lg shadow-lg shadow-purple-500/20">
                                        {t('Update Password')}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Two-Factor Authentication */}
                        <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <Shield className="text-white/60" size={20} />
                                    <h3 className="text-base font-medium text-white">{t('Two-Factor Authentication')}</h3>
                                    <span className="px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 text-xs font-medium border border-red-500/20">
                                        Disabled
                                    </span>
                                </div>
                                <p className="text-white/60 text-sm">Add an extra layer of security to your account</p>
                            </div>
                            <Button className="bg-[#6d28d9]/20 hover:bg-[#6d28d9]/30 text-[#a855f7] border border-[#a855f7]/20 hover:border-[#a855f7]/40 h-10 px-6">
                                {t('Enable 2FA')}
                            </Button>
                        </div>

                        {/* Delete Account */}
                        <div className="bg-red-500/5 rounded-xl p-6 border border-red-500/10 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-3 mb-2">
                                    <Trash2 className="text-red-400" size={20} />
                                    <h3 className="text-base font-medium text-red-400">{t('Delete Account')}</h3>
                                </div>
                                <p className="text-red-400/60 text-sm">Permanently delete your account and all associated data</p>
                            </div>
                            <Button className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 h-10 px-6">
                                {t('Delete Account')}
                            </Button>
                        </div>
                     </div>
                   </div>
                 )}

                 {activeTab === 'subscription' && (
                    <div>
                      <PricingSection />
                    </div>
                 )}

                 {activeTab === 'preferences' && (
                   <div className="space-y-8">
                     <div className="mb-6">
                        <h2 className="text-lg font-medium text-white mb-1">{t('Study Preferences')}</h2>
                        <p className="text-white/60 text-sm">Customize automation and settings for when you <span className="text-white font-medium">Start Practice</span>.</p>
                     </div>

                     {/* Learning Path */}
                     <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <Map className="text-white/60" size={20} />
                                <h3 className="text-base font-medium text-white">{t('Learning Path')}</h3>
                            </div>
                            <p className="text-white/60 text-sm">{t('Customize your learning journey methodology')}</p>
                        </div>
                        <Button 
                            onClick={onConfigurePathClick}
                            className="bg-[#6d28d9] hover:bg-[#5b21b6] text-white px-6 h-10 rounded-lg shadow-lg shadow-purple-500/20"
                        >
                            {t('Configure Path')}
                        </Button>
                     </div>

                     {/* Practice Mode */}
                     <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 flex items-center justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <Shuffle className="text-white/60" size={20} />
                                <h3 className="text-base font-medium text-white">{t('Practice Mode')}</h3>
                            </div>
                            <p className="text-white/60 text-sm">{t('Choose between interleaved or subject-based practice')}</p>
                        </div>
                        <Button
                            onClick={onConfigurePracticeModeClick}
                            className="bg-[#6d28d9] hover:bg-[#5b21b6] text-white px-6 h-10 rounded-lg shadow-lg shadow-purple-500/20"
                        >
                            Configure Mode
                        </Button>
                     </div>

                     <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 space-y-6">
                        <h3 className="text-base font-medium text-white">Automation</h3>

                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="text-white font-medium mb-1">Auto-launch Focus Session</h4>
                                <p className="text-white/60 text-sm">Automatically open Focus Together when starting practice from Home</p>
                            </div>
                            <Switch 
                                checked={preferences.autoLaunchFocusSession} 
                                onCheckedChange={(checked) => updatePreferences({ autoLaunchFocusSession: checked })}
                                className="data-[state=checked]:bg-[#a855f7]"
                            />
                        </div>

                        {preferences.autoLaunchFocusSession && (
                            <div className="flex items-center justify-between pl-4 border-l-2 border-white/10 mt-4">
                                <div>
                                    <h4 className="text-white font-medium mb-1">Session Mode</h4>
                                    <p className="text-white/60 text-sm">Default mode for auto-launched sessions</p>
                                </div>
                                <Select 
                                   value={preferences.autoLaunchFocusSessionMode || 'silent'} 
                                   onValueChange={(val) => updatePreferences({ autoLaunchFocusSessionMode: val as 'silent' | 'talk' | 'camera' | 'live' })}
                                >
                                  <SelectTrigger className="w-40 bg-[#1e1b4b]/50 border-white/10 text-white h-10">
                                    <SelectValue placeholder="Select mode" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    <SelectItem value="silent">Silent Focus</SelectItem>
                                    <SelectItem value="talk">Talk & Study</SelectItem>
                                    <SelectItem value="camera">Camera Focus</SelectItem>
                                    <SelectItem value="live">Live Study</SelectItem>
                                  </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="border-t border-white/5 my-4"></div>

                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="text-white font-medium mb-1">Auto-start Focus Music</h4>
                                <p className="text-white/60 text-sm">Automatically play music when starting practice</p>
                            </div>
                            <Switch 
                                checked={preferences.autoStartFocusMusic} 
                                onCheckedChange={(checked) => updatePreferences({ autoStartFocusMusic: checked })}
                                className="data-[state=checked]:bg-[#a855f7]"
                            />
                        </div>

                        {preferences.autoStartFocusMusic && (
                            <div className="pl-4 border-l-2 border-white/10 mt-4">
                                <h4 className="text-white font-medium mb-1">Music Mood</h4>
                                <p className="text-white/60 text-sm mb-3">Balance between motivation and deep focus</p>
                                
                                <div className="flex items-center gap-4">
                                    <span className="text-xs font-bold text-[#d946ef] uppercase tracking-wider">Motivation</span>
                                    <Slider 
                                        defaultValue={[preferences.focusMusicMood]} 
                                        max={100} 
                                        step={1}
                                        onValueChange={(vals) => updatePreferences({ focusMusicMood: vals[0] })}
                                        className="flex-1"
                                    />
                                    <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">Focus</span>
                                </div>
                            </div>
                        )}

                        <div className="border-t border-white/5 my-4"></div>

                        <div className="flex items-center justify-between">
                            <div>
                                <h4 className="text-white font-medium mb-1">Auto-start Pomodoro</h4>
                                <p className="text-white/60 text-sm">Automatically start a timer when beginning practice</p>
                            </div>
                            <Switch 
                                checked={preferences.autoStartPomodoro} 
                                onCheckedChange={(checked) => updatePreferences({ autoStartPomodoro: checked })}
                                className="data-[state=checked]:bg-[#a855f7]"
                            />
                        </div>

                        {preferences.autoStartPomodoro && (
                            <div className="flex items-center justify-between pl-4 border-l-2 border-white/10 mt-4">
                                <div>
                                    <h4 className="text-white font-medium mb-1">Timer Duration</h4>
                                    <p className="text-white/60 text-sm">Default length for auto-started sessions</p>
                                </div>
                                <Select 
                                   value={preferences.defaultPomodoroDuration.toString()} 
                                   onValueChange={(val) => updatePreferences({ defaultPomodoroDuration: parseInt(val) })}
                                >
                                  <SelectTrigger className="w-32 bg-[#1e1b4b]/50 border-white/10 text-white h-10">
                                    <SelectValue placeholder="25 min" />
                                  </SelectTrigger>
                                  <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                    <SelectItem value="15">15 min</SelectItem>
                                    <SelectItem value="25">25 min</SelectItem>
                                    <SelectItem value="45">45 min</SelectItem>
                                    <SelectItem value="60">60 min</SelectItem>
                                    <SelectItem value="90">90 min</SelectItem>
                                    <SelectItem value="120">120 min</SelectItem>
                                  </SelectContent>
                                </Select>
                            </div>
                        )}
                     </div>
                   </div>
                 )}

                 {activeTab === 'notifications' && (
                   <div className="space-y-8">
                     <h2 className="text-lg font-medium text-white mb-6">{t('Notifications')}</h2>

                     <div className="space-y-6">
                        {/* Email Notifications */}
                        <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <Mail className="text-white/60" size={20} />
                                    <h3 className="text-base font-medium text-white">{t('Email Notifications')}</h3>
                                </div>
                                <p className="text-white/60 text-sm">{t('Receive notifications via email')}</p>
                            </div>
                            <Switch 
                                checked={emailNotifications} 
                                onCheckedChange={setEmailNotifications}
                                className="data-[state=checked]:bg-[#a855f7]"
                            />
                        </div>

                        {/* Push Notifications */}
                        <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <Bell className="text-white/60" size={20} />
                                    <h3 className="text-base font-medium text-white">{t('Push Notifications')}</h3>
                                </div>
                                <p className="text-white/60 text-sm">{t('Receive push notifications in your browser')}</p>
                            </div>
                            <Switch 
                                checked={pushNotifications} 
                                onCheckedChange={setPushNotifications}
                                className="data-[state=checked]:bg-[#a855f7]"
                            />
                        </div>

                        {/* Study Reminders */}
                        <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <Clock className="text-white/60" size={20} />
                                    <h3 className="text-base font-medium text-white">{t('Study Reminders')}</h3>
                                </div>
                                <p className="text-white/60 text-sm">{t('Get reminded about your study sessions')}</p>
                            </div>
                            <Switch 
                                checked={studyReminders} 
                                onCheckedChange={setStudyReminders}
                                className="data-[state=checked]:bg-[#a855f7]"
                            />
                        </div>
                     </div>
                   </div>
                 )}

                 {activeTab === 'appearance' && (
                   <div className="space-y-8">
                     <h2 className="text-lg font-medium text-white mb-6">{t('Appearance')}</h2>

                     {/* Theme Selection */}
                     <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5">
                        <div className="flex items-center gap-3 mb-6">
                            <Palette className="text-white/60" size={20} />
                            <h3 className="text-base font-medium text-white">{t('Theme')}</h3>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-6">
                            <button 
                                onClick={() => setTheme('light')}
                                className={`flex flex-col items-center justify-center gap-3 h-32 rounded-xl transition-all border-2 ${
                                    theme === 'light' 
                                        ? 'bg-[#1e1b4b]/80 border-[#a855f7] shadow-[0_0_20px_rgba(168,85,247,0.2)]' 
                                        : 'bg-[#1e1b4b]/30 border-white/5 hover:bg-[#1e1b4b]/50 hover:border-white/10'
                                }`}
                            >
                                <Sun className={theme === 'light' ? "text-[#a855f7]" : "text-white/40"} size={32} />
                                <span className={`text-sm font-medium ${theme === 'light' ? "text-white" : "text-white/60"}`}>{t('Light')}</span>
                            </button>
                            
                            <button 
                                onClick={() => setTheme('dark')}
                                className={`flex flex-col items-center justify-center gap-3 h-32 rounded-xl transition-all border-2 ${
                                    theme === 'dark' 
                                        ? 'bg-[#1e1b4b]/80 border-[#a855f7] shadow-[0_0_20px_rgba(168,85,247,0.2)]' 
                                        : 'bg-[#1e1b4b]/30 border-white/5 hover:bg-[#1e1b4b]/50 hover:border-white/10'
                                }`}
                            >
                                <Moon className={theme === 'dark' ? "text-[#a855f7]" : "text-white/40"} size={32} />
                                <span className={`text-sm font-medium ${theme === 'dark' ? "text-white" : "text-white/60"}`}>{t('Dark')}</span>
                            </button>
                            
                            <button 
                                onClick={() => setTheme('auto')}
                                className={`flex flex-col items-center justify-center gap-3 h-32 rounded-xl transition-all border-2 ${
                                    theme === 'auto' 
                                        ? 'bg-[#1e1b4b]/80 border-[#a855f7] shadow-[0_0_20px_rgba(168,85,247,0.2)]' 
                                        : 'bg-[#1e1b4b]/30 border-white/5 hover:bg-[#1e1b4b]/50 hover:border-white/10'
                                }`}
                            >
                                <div className="flex items-center gap-1">
                                    <Sun className={theme === 'auto' ? "text-[#a855f7]" : "text-white/40"} size={24} />
                                    <Moon className={theme === 'auto' ? "text-[#a855f7]" : "text-white/40"} size={20} />
                                </div>
                                <span className={`text-sm font-medium ${theme === 'auto' ? "text-white" : "text-white/60"}`}>{t('Auto')}</span>
                            </button>
                        </div>
                     </div>

                     {/* Language Selection */}
                     <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5">
                        <div className="flex items-center gap-3 mb-6">
                            <Globe className="text-white/60" size={20} />
                            <h3 className="text-base font-medium text-white">{t('Language')}</h3>
                        </div>
                        
                        <Select value={language} onValueChange={(val: any) => setLanguage(val)}>
                          <SelectTrigger className="w-full h-12 bg-[#1e1b4b]/50 border-white/10 text-white focus:ring-purple-500/20">
                            <SelectValue placeholder={t('Select Language')} />
                          </SelectTrigger>
                          <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-60">
                            <SelectItem value="en-US">English (US)</SelectItem>
                            <SelectItem value="en-GB">English (UK)</SelectItem>
                            <SelectItem value="es">Español</SelectItem>
                            <SelectItem value="fr">Français</SelectItem>
                            <SelectItem value="de">Deutsch</SelectItem>
                            <SelectItem value="zh">中文</SelectItem>
                            <SelectItem value="ja">日本語</SelectItem>
                            <SelectItem value="ar">العربية</SelectItem>
                            <SelectItem value="pt">Português</SelectItem>
                            <SelectItem value="ru">Русский</SelectItem>
                            <SelectItem value="hi">हिन्दी</SelectItem>
                          </SelectContent>
                        </Select>
                     </div>
                   </div>
                 )}

                 {activeTab === 'privacy' && (
                   <div className="space-y-8">
                     <h2 className="text-lg font-medium text-white mb-6">{t('Privacy')}</h2>

                     {/* Data & Privacy */}
                     <div className="bg-[#1e1b4b]/50 rounded-xl p-6 border border-white/5">
                        <h3 className="text-base font-medium text-white mb-6">Data & Privacy</h3>
                        
                        <div className="space-y-2">
                            <button className="w-full h-14 px-4 bg-[#1e1b4b]/30 hover:bg-[#1e1b4b]/50 rounded-lg flex items-center justify-between transition-colors group border border-white/5 hover:border-white/10">
                                <span className="font-medium text-white">Download Your Data</span>
                                <ChevronRight size={20} className="text-white/40 group-hover:text-white transition-colors" />
                            </button>

                            <button className="w-full h-14 px-4 bg-[#1e1b4b]/30 hover:bg-[#1e1b4b]/50 rounded-lg flex items-center justify-between transition-colors group border border-white/5 hover:border-white/10">
                                <span className="font-medium text-white">Privacy Policy</span>
                                <ChevronRight size={20} className="text-white/40 group-hover:text-white transition-colors" />
                            </button>

                            <button className="w-full h-14 px-4 bg-[#1e1b4b]/30 hover:bg-[#1e1b4b]/50 rounded-lg flex items-center justify-between transition-colors group border border-white/5 hover:border-white/10">
                                <span className="font-medium text-white">Terms of Service</span>
                                <ChevronRight size={20} className="text-white/40 group-hover:text-white transition-colors" />
                            </button>
                        </div>
                     </div>
                   </div>
                 )}

                 {activeTab === 'about' && (
                   <div className="space-y-8">
                     <h2 className="text-lg font-medium text-white mb-6">{t('About')} Growth Student</h2>

                     {/* App Info Card */}
                     <div className="bg-[#1e1b4b]/50 rounded-xl p-12 border border-white/5 flex flex-col items-center justify-center text-center">
                        <div className="w-24 h-24 rounded-3xl bg-[#a855f7] flex items-center justify-center mb-6 shadow-xl shadow-purple-500/20">
                            <span className="text-3xl font-bold text-white">GS</span>
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">Growth Student</h3>
                        <p className="text-white/60 text-sm mb-6">{t('Version')} 1.0.0</p>
                        <p className="text-white/80 text-lg">{t('Your AI-powered learning companion')}</p>
                     </div>

                     {/* Support Links - REMOVED */}
                     
                     <div className="text-center pt-4">
                        <p className="text-white/40 text-sm">© 2026 Growth Student. {t('All rights reserved.')}</p>
                     </div>
                   </div>
                 )}
               </div>
            </div>
          </div>
        </div>

        {/* Floating Action Button (Support/Chat) */}
        <div className="fixed bottom-8 right-8 z-50">
            <button 
                onClick={() => setIsChatbotOpen(true)}
                className="w-16 h-16 rounded-full bg-[#a855f7] hover:bg-[#9333ea] flex items-center justify-center hover:scale-110 transition-transform shadow-xl shadow-purple-500/40"
            >
                <span className="text-white font-semibold text-sm">Chat</span>
            </button>
        </div>

        <SupportModal isOpen={isChatbotOpen} onOpenChange={setIsChatbotOpen} />
        <SupportPopup isOpen={isSupportPopupOpen} onOpenChange={setIsSupportPopupOpen} />
        <BottomNav currentPage="Settings" onNavigate={onNavigate} />
      </main>
    </div>
  );
}