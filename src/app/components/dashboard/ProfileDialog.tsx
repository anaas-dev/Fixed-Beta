import { useState, useRef, useEffect } from 'react';
import { Camera } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useTheme } from '../../context/ThemeContext';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
const supabaseFunctionsUrl = `https://${projectId}.supabase.co/functions/v1/make-server-772bad1f`;
import { auth } from '../../utils/auth';

interface ProfileDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProfileDialog({ isOpen, onOpenChange }: ProfileDialogProps) {
  const { isDarkTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
    university: '',
    fieldOfStudy: '',
    yearOfStudy: '',
    country: ''
  });
  const [countries, setCountries] = useState<{value: string, label: string}[]>([]);

  // Load Data
  useEffect(() => {
    if (isOpen) {
        // Load Profile
        const savedImage = localStorage.getItem('profileImage');
        if (savedImage) setProfileImage(savedImage);

        const savedProfile = localStorage.getItem('userProfile');
        if (savedProfile) {
            try {
                const parsed = JSON.parse(savedProfile);
                setUserProfile(prev => ({ ...prev, ...parsed }));
            } catch (e) {
                console.error("Failed to parse user profile", e);
            }
        } else {
             // Default if not found
             setUserProfile({
                firstName: 'John',
                lastName: 'Doe',
                email: 'test@example.com',
                university: 'Sorbonne University',
                fieldOfStudy: 'Computer Science',
                yearOfStudy: '3rd Year',
                country: ''
             });
        }

        // Fetch Countries
        const fetchCountries = async () => {
            try {
                const res = await fetch(`${supabaseFunctionsUrl}/onboarding-options`, {
                    headers: { 'Authorization': `Bearer ${publicAnonKey}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setCountries(data.countries || []);
                }
            } catch (err) {
                console.error("Failed to fetch countries", err);
            }
        };
        fetchCountries();
    }
  }, [isOpen]);

  const handleSave = async () => {
    localStorage.setItem('userProfile', JSON.stringify(userProfile));
    if (profileImage) localStorage.setItem('profileImage', profileImage);
    
    // Persist to Supabase
    try {
        await auth.updateUserAttributes({
            userAttributes: {
                given_name: userProfile.firstName,
                family_name: userProfile.lastName,
                university: userProfile.university,
                fieldOfStudy: userProfile.fieldOfStudy,
                yearOfStudy: userProfile.yearOfStudy,
                country: userProfile.country
            }
        });
    } catch (err) {
        console.error("Failed to sync profile to backend", err);
        // Continue anyway as local storage is updated
    }

    window.dispatchEvent(new Event('userProfileUpdated'));
    window.dispatchEvent(new Event('profileImageUpdated'));
    onOpenChange(false);
  };

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setProfileImage(result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className={`max-w-2xl border-white/10 ${isDarkTheme ? 'bg-[#1e1b4b]' : 'bg-[#5b21b6]'} text-white shadow-2xl p-8`}>
            <DialogHeader>
                <DialogTitle className="text-xl font-bold">Profile Information</DialogTitle>
                <DialogDescription className="text-white/60">
                    Update your personal details and preferences.
                </DialogDescription>
            </DialogHeader>

            <div className="mt-6 space-y-8">
                {/* Profile Photo */}
                <div className="flex items-center gap-6">
                    <div className="relative group">
                        {profileImage ? (
                            <img src={profileImage} alt="Profile" className="w-24 h-24 rounded-full object-cover border-2 border-white/10" />
                        ) : (
                            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-3xl font-bold text-white">
                                {userProfile.firstName ? userProfile.firstName[0]?.toUpperCase() : 'J'}
                            </div>
                        )}
                        <button 
                             onClick={() => fileInputRef.current?.click()}
                             className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#6d28d9] border-2 border-[#1e1b4b] flex items-center justify-center text-white hover:bg-[#5b21b6] transition-colors"
                        >
                             <Camera size={14} />
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg">Profile Photo</h3>
                        <p className="text-white/60 text-sm mb-3">Update your profile picture</p>
                        <Button 
                             onClick={() => fileInputRef.current?.click()}
                             variant="outline" 
                             className="bg-white/5 border-white/10 hover:bg-white/10 text-white"
                        >
                             Upload New Photo
                        </Button>
                    </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>First Name</Label>
                        <Input 
                            value={userProfile.firstName} 
                            onChange={(e) => setUserProfile({...userProfile, firstName: e.target.value})}
                            className="bg-[#1e1b4b]/50 border-white/10 text-white focus:border-purple-500"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Last Name</Label>
                        <Input 
                            value={userProfile.lastName} 
                            onChange={(e) => setUserProfile({...userProfile, lastName: e.target.value})}
                            className="bg-[#1e1b4b]/50 border-white/10 text-white focus:border-purple-500"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <Label>Email Address</Label>
                    <Input 
                        value={userProfile.email} 
                        onChange={(e) => setUserProfile({...userProfile, email: e.target.value})}
                        className="bg-[#1e1b4b]/50 border-white/10 text-white focus:border-purple-500"
                    />
                </div>

                <div className="space-y-2">
                    <Label>University</Label>
                    <Input 
                        value={userProfile.university} 
                        onChange={(e) => setUserProfile({...userProfile, university: e.target.value})}
                        className="bg-[#1e1b4b]/50 border-white/10 text-white focus:border-purple-500"
                    />
                </div>

                <div className="space-y-2">
                    <Label>Country</Label>
                    <Select value={userProfile.country} onValueChange={(val) => setUserProfile({...userProfile, country: val})}>
                        <SelectTrigger className="bg-[#1e1b4b]/50 border-white/10 text-white">
                             <SelectValue placeholder="Select your country" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1e1b4b] border-white/10 text-white max-h-60">
                             {countries.map((c) => (
                                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                             ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Field of Study</Label>
                        <Input 
                            value={userProfile.fieldOfStudy} 
                            onChange={(e) => setUserProfile({...userProfile, fieldOfStudy: e.target.value})}
                            className="bg-[#1e1b4b]/50 border-white/10 text-white focus:border-purple-500"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Year of Study</Label>
                        <Input 
                            value={userProfile.yearOfStudy} 
                            onChange={(e) => setUserProfile({...userProfile, yearOfStudy: e.target.value})}
                            className="bg-[#1e1b4b]/50 border-white/10 text-white focus:border-purple-500"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-4 pt-4">
                    <Button onClick={handleSave} className="bg-[#a855f7] hover:bg-[#9333ea] text-white px-8 h-11">
                        Save Changes
                    </Button>
                    <Button onClick={() => onOpenChange(false)} variant="ghost" className="text-white/60 hover:text-white hover:bg-white/5 h-11 px-8">
                        Cancel
                    </Button>
                </div>
            </div>
        </DialogContent>
    </Dialog>
  );
}