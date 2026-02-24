import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowRight, Check, BookOpen, Target, GraduationCap, Sparkles, Mail, Lock, User, Calendar, Upload, Globe } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Checkbox } from '../components/ui/checkbox';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '../components/ui/input-otp';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { cn } from '../components/ui/utils';
import { asset_8476e58164025357e9807b7a0ec3c66f3fd953ac as backgroundImage } from '@/assets/images';
import { useTheme } from '../context/ThemeContext';
import { Combobox } from '../components/Combobox';
import { projectId, publicAnonKey } from '@/utils/supabase/info';
import { auth } from '../utils/auth';
import { toast } from 'sonner';

interface OnboardingProps {
  onComplete: () => void;
  initialView?: 'intro' | 'login' | 'signup';
}

const OnboardingProgressBar = ({ currentStep, totalSteps }: { currentStep: number, totalSteps: number }) => {
  const progress = (currentStep / totalSteps) * 100;
  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-6 pointer-events-none">
        <div className="max-w-md mx-auto">
            <div className="flex justify-between text-xs font-medium text-white/60 mb-2 uppercase tracking-wider">
                <span>Account</span>
                <span>Profile</span>
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500 ease-out rounded-full"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    </div>
  );
};

export default function Onboarding({ onComplete, initialView = 'intro' }: OnboardingProps) {
  const { isDarkTheme } = useTheme();
  
  // View State: 'intro' -> 'login' <-> 'signup' -> 'verify' -> 'about-you' -> 'animation'
  const [view, setView] = useState<'intro' | 'login' | 'signup' | 'verify' | 'about-you' | 'animation' | 'forgot-password'>(initialView);
  
  // Login/Signup State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [wantsUpdates, setWantsUpdates] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [otp, setOtp] = useState("");

  // About You State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [country, setCountry] = useState('');
  const [university, setUniversity] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [discoveryMethod, setDiscoveryMethod] = useState('');

  // Dynamic Options State
  const [countries, setCountries] = useState<{value: string, label: string}[]>([]);
  const [universityOptions, setUniversityOptions] = useState<Record<string, { value: string; label: string }[]>>({});
  const [fieldOptions, setFieldOptions] = useState<{value: string, label: string}[]>([]);

  // Profile Picture State
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Onboarding Data
  useEffect(() => {
      const fetchOnboardingData = async () => {
          // Check if Supabase is configured
          const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';
          
          if (!hasValidCredentials) {
              // Use fallback data when Supabase is not configured
              setCountries([
                  { value: 'us', label: 'United States' },
                  { value: 'uk', label: 'United Kingdom' },
                  { value: 'ca', label: 'Canada' },
                  { value: 'au', label: 'Australia' },
                  { value: 'de', label: 'Germany' },
                  { value: 'fr', label: 'France' },
                  { value: 'es', label: 'Spain' },
                  { value: 'it', label: 'Italy' },
                  { value: 'nl', label: 'Netherlands' },
                  { value: 'se', label: 'Sweden' },
              ]);
              setFieldOptions([
                  { value: 'computer-science', label: 'Computer Science' },
                  { value: 'engineering', label: 'Engineering' },
                  { value: 'business', label: 'Business' },
                  { value: 'medicine', label: 'Medicine' },
                  { value: 'law', label: 'Law' },
                  { value: 'arts', label: 'Arts' },
                  { value: 'sciences', label: 'Sciences' },
                  { value: 'mathematics', label: 'Mathematics' },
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

  // Auto-detect country
  useEffect(() => {
    const detectCountry = async () => {
      try {
        const response = await fetch('https://ipapi.co/json/', {
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });
        if (!response.ok) {
          // Silently fail if response is not OK
          return;
        }
        const data = await response.json();
        if (data.country_code) {
          const detectedCode = data.country_code.toLowerCase();
          // Only set if not already set manually or if still empty
          setCountry(prev => prev || detectedCode);
        }
      } catch (err) {
        // Silently fail - country detection is not critical
        // User can manually select their country if auto-detection fails
      }
    };
    detectCountry();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProfileImage(e.target.files[0]);
    }
  };

  useEffect(() => {
    if (!profileImage) {
        setPreviewUrl(null);
        return;
    }
    const objectUrl = URL.createObjectURL(profileImage);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [profileImage]);

  // Fetch Universities when Country changes (API Integration)
  useEffect(() => {
    const fetchUniversities = async () => {
        if (!country) return;
        
        // Check if Supabase is configured
        const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';
        
        if (!hasValidCredentials) {
            // Use fallback university list when Supabase is not configured
            if (!universityOptions[country]) {
                setUniversityOptions(prev => ({
                    ...prev,
                    [country]: [
                        { value: 'university-1', label: 'University 1' },
                        { value: 'university-2', label: 'University 2' },
                        { value: 'university-3', label: 'University 3' },
                        { value: 'other', label: 'Other' },
                    ]
                }));
            }
            return;
        }
        
        // Find country label
        const countryObj = countries.find(c => c.value === country);
        if (!countryObj) return;

        try {
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/search-universities?country=${encodeURIComponent(countryObj.label)}`, {
                 headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            
            if (res.ok) {
                const data = await res.json();
                if (data.universities && Array.isArray(data.universities)) {
                    setUniversityOptions(prev => {
                        const currentList = prev[country] || [];
                        const combined = [...currentList, ...data.universities];
                        // Dedup by value
                        const unique = Array.from(new Map(combined.map(item => [item.value, item])).values());
                        
                        return {
                            ...prev,
                            [country]: unique
                        };
                    });
                }
            }
        } catch (e) {
            console.error("Failed to fetch universities", e);
        }
    };
    
    fetchUniversities();
  }, [country, countries]);

  // Fetch Custom Data
  useEffect(() => {
    const fetchCustomData = async () => {
        // Check if Supabase is configured
        const hasValidCredentials = projectId && publicAnonKey && projectId.trim() !== '' && publicAnonKey.trim() !== '';
        
        if (!hasValidCredentials) {
            // Skip custom data fetch when Supabase is not configured
            return;
        }
        
        try {
            const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/custom-data`, {
                headers: { 'Authorization': `Bearer ${publicAnonKey}` }
            });
            if (res.ok) {
                const data = await res.json();
                if (data.fields) {
                    setFieldOptions(prev => {
                        // Merge unique fields
                        const existingValues = new Set(prev.map(p => p.value));
                        const newFields = data.fields.filter((f: any) => !existingValues.has(f.value));
                        return [...prev, ...newFields];
                    });
                }
                if (data.universities) {
                    setUniversityOptions(prev => {
                        const next = { ...prev };
                        Object.keys(data.universities).forEach(countryCode => {
                            if (!next[countryCode]) {
                                // If starting a new list for a country that used default
                                next[countryCode] = [...(next['default'] || [])];
                            }
                            // Merge unique universities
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
    if (!country) return;
    const value = label;
    
    // Optimistic Update
    setUniversityOptions(prev => {
        const next = { ...prev };
        if (!next[country]) {
            // If starting a new list for a country that used default
            next[country] = [...(next['default'] || [])];
        }
        // Avoid duplicates in state
        if (!next[country].some(u => u.value === value)) {
            next[country] = [...next[country], { value, label }];
        }
        return next;
    });
    setUniversity(value);

    // Persist
    try {
        await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/custom-university`, {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${publicAnonKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ country, value, label })
        });
    } catch (err) {
        console.error("Failed to persist university", err);
    }
  };

  const handleCreateField = async (label: string) => {
    const value = label;
    
    // Optimistic Update
    setFieldOptions(prev => {
        if (prev.some(f => f.value === value)) return prev;
        return [...prev, { value, label }];
    });
    setFieldOfStudy(value);

    // Persist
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

  const [isExiting, setIsExiting] = useState(false);

  const handleComplete = useCallback(() => {
    setIsExiting(true);
    setTimeout(() => {
      onComplete();
    }, 500);
  }, [onComplete]);

  useEffect(() => {
    if (view !== 'intro') return;
    const timer = setTimeout(() => {
      setView('login');
    }, 3000);
    return () => clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    if (view === 'animation') {
        const timer = setTimeout(() => {
            handleComplete();
        }, 3000);
        return () => clearTimeout(timer);
    }
  }, [view, handleComplete]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) return;
    
    setIsLoading(true);
    try {
        const { isSignedIn } = await auth.signIn({
            username: cleanEmail,
            password
        });
        
        if (isSignedIn) {
            handleComplete();
        }
    } catch (error: any) {
        let msg = error.message || "Login failed";
        if (msg.includes("Invalid login credentials")) {
            msg = "Incorrect email or password. Please try again or Sign Up if you are new.";
        } else if (msg.includes("fetch") || msg.includes("Failed to fetch")) {
            msg = "Unable to connect to authentication service. Please check your internet connection.";
        }
        toast.error(msg);
    } finally {
        setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanUsername = username.trim();
    if (!cleanEmail || !password || !cleanUsername) return;
    
    setIsLoading(true);
    
    // Check if we're in mock mode (no valid Supabase credentials)
    const isMockMode = !projectId || !publicAnonKey || projectId.trim() === '' || publicAnonKey.trim() === '';
    
    try {
        if (isMockMode) {
            // Mock signup for demo mode
            await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
            
            // Auto login in mock mode
            await auth.signIn({
                username: cleanEmail,
                password
            });
            
            setView('about-you');
            return;
        }
        
        // Call backend signup (Supabase Admin)
        const res = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-772bad1f/signup`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${publicAnonKey}`
            },
            body: JSON.stringify({ email: cleanEmail, password, username: cleanUsername })
        });
        
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.error || "Signup failed");
        }

        // Auto login with delay to ensure propagation
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        try {
             const { isSignedIn } = await auth.signIn({
                username: cleanEmail,
                password
             });
             // If we're auto-logging in, we proceed to setup unless caught
        } catch (loginError) {
             await new Promise(resolve => setTimeout(resolve, 1000));
             await auth.signIn({
                username: cleanEmail,
                password
             });
        }

        setView('about-you');
    } catch (error: any) {
        let msg = error.message || "Signup failed";
        if (msg.includes("already registered")) {
            toast.error(msg);
            setTimeout(() => setView('login'), 1500);
        } else if (msg.includes("fetch") || msg.includes("Failed to fetch")) {
            toast.error("Unable to connect to authentication service. Please check your internet connection.");
        } else {
            toast.error(msg);
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleVerify = async (value: string) => {
     // For Supabase, verification is usually via link click.
     // If we are here, it means the user needs to check their email.
     // We can't really "verify" with a code via client-side API easily without custom flow.
     // But for this environment which likely auto-confirms, we shouldn't reach here often.
     // If we do, we might just ask them to click the link.
     setOtp(value);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
        toast.error("Please enter your email address");
        return;
    }

    setIsLoading(true);
    try {
        await auth.resetPasswordForEmail(cleanEmail);
        toast.success("Password reset link sent! Check your email.");
        setView('login');
    } catch (error: any) {
        toast.error(error.message || "Failed to send reset link");
    } finally {
        setIsLoading(false);
    }
  };

  const handleAboutYouSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Save user profile data to Supabase User Metadata
    try {
        await auth.updateUserAttributes({
            userAttributes: {
                given_name: firstName,
                family_name: lastName,
                university: university,
                fieldOfStudy: fieldOfStudy,
                yearOfStudy: yearOfStudy,
                country: country,
                onboarded: 'true',
                // Initialize Trial Data
                coursesCreatedCount: 0,
                subscriptionStatus: 'trial',
                trialStartDate: new Date().toISOString()
            }
        });
    } catch (err) {
        console.error("Error updating profile", err);
    }

    // Save to localStorage for compatibility
    const userProfile = {
      firstName,
      lastName,
      email,
      university,
      fieldOfStudy,
      yearOfStudy,
      country
    };
    localStorage.setItem('userProfile', JSON.stringify(userProfile));

    // Save profile image if selected
    if (profileImage instanceof File) {
      const reader = new FileReader();
      reader.onloadend = () => {
        localStorage.setItem('profileImage', reader.result as string);
      };
      reader.readAsDataURL(profileImage);
      
      // Upload to Supabase Storage if authenticated (Optional enhancement)
    }

    // Initialize subscription trial
    if (!localStorage.getItem('trialStartDate')) {
        localStorage.setItem('trialStartDate', new Date().toISOString());
    }

    setView('animation');
  };

  const renderBackground = () => (
    <div className="absolute inset-0 z-0">
      <img 
        src={backgroundImage} 
        alt="" 
        className="absolute inset-0 w-full h-full object-cover"
      />
    </div>
  );

  if (view === 'intro') {
    return (
      <div className={cn(
        "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-1000"
      )}>
        {renderBackground()}
        
        <div className="relative z-10 flex flex-col items-center justify-center animate-in fade-in zoom-in duration-1000 slide-in-from-bottom-10">
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 drop-shadow-[0_0_15px_rgba(139,92,246,0.5)]">
              Growth Student
            </h1>
        </div>
      </div>
    );
  }

  if (view === 'login') {
      return (
        <div className={cn(
            "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-500 animate-in fade-in duration-700",
            isExiting ? "opacity-0" : "opacity-100"
          )}>
            {renderBackground()}

            <div className="relative z-10 w-full max-w-md mx-4">
                <div className="bg-[#1e1b4b]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-purple-900/40">
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
                        <p className="text-white/60">Log in to continue your journey</p>
                    </div>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                                <Input 
                                    type="email" 
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="your.email@example.com"
                                    className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-medium text-white/80 ml-1">Password</label>
                                <button 
                                    type="button"
                                    onClick={() => setView('forgot-password')}
                                    className="text-xs font-medium text-purple-400 hover:text-purple-300 transition-colors"
                                >
                                    Forgot Password?
                                </button>
                            </div>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                                <Input 
                                    type="password" 
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                                />
                            </div>
                        </div>

                        <Button 
                            type="submit" 
                            disabled={isLoading}
                            className="w-full h-12 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 transition-all hover:scale-[1.02]"
                        >
                            {isLoading ? "Logging in..." : "Log In"}
                        </Button>
                    </form>

                    <div className="mt-8 text-center text-sm text-white/60">
                        Don't have an account?{' '}
                        <button 
                            onClick={() => setView('signup')}
                            className="text-white font-bold hover:underline decoration-purple-400 decoration-2 underline-offset-4"
                        >
                            Sign up
                        </button>
                    </div>
                </div>
            </div>
        </div>
      );
  }

  if (view === 'forgot-password') {
    return (
      <div className={cn(
          "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-500 animate-in fade-in duration-700",
          isExiting ? "opacity-0" : "opacity-100"
        )}>
          {renderBackground()}

          <div className="relative z-10 w-full max-w-md mx-4">
              <div className="bg-[#1e1b4b]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-purple-900/40">
                  <div className="text-center mb-8">
                      <h1 className="text-2xl font-bold text-white mb-2">Reset Password</h1>
                      <p className="text-white/60">Enter your email to receive a reset link</p>
                  </div>

                  <form onSubmit={handleForgotPassword} className="space-y-6">
                      <div className="space-y-2">
                          <label className="text-sm font-medium text-white/80 ml-1">Email</label>
                          <div className="relative">
                              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                              <Input 
                                  type="email" 
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="your.email@example.com"
                                  className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                              />
                          </div>
                      </div>

                      <Button 
                          type="submit" 
                          disabled={isLoading}
                          className="w-full h-12 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 transition-all hover:scale-[1.02]"
                      >
                          {isLoading ? "Sending..." : "Send Reset Link"}
                      </Button>
                  </form>

                  <div className="mt-8 text-center text-sm text-white/60">
                      Remember your password?{' '}
                      <button 
                          onClick={() => setView('login')}
                          className="text-white font-bold hover:underline decoration-purple-400 decoration-2 underline-offset-4"
                      >
                          Log in
                      </button>
                  </div>
              </div>
          </div>
      </div>
    );
  }

  if (view === 'signup') {
    return (
      <div className={cn(
          "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-500 animate-in fade-in duration-700",
          isExiting ? "opacity-0" : "opacity-100"
        )}>
          {renderBackground()}
          <OnboardingProgressBar currentStep={1} totalSteps={2} />

          <div className="relative z-10 w-full max-w-md mx-4">
              <div className="bg-[#1e1b4b]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-purple-900/40">
                  <div className="text-center mb-6">
                      <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">Welcome to Growth Student</h1>
                      <p className="text-white/60">Create your account to get started</p>
                  </div>

                  <form onSubmit={handleSignup} className="space-y-4">
                      <div className="space-y-2">
                          <label className="text-sm font-medium text-white/80 ml-1">Email</label>
                          <div className="relative">
                              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                              <Input 
                                  type="email" 
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="your.email@example.com"
                                  className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                              />
                          </div>
                      </div>

                      <div className="space-y-2">
                          <label className="text-sm font-medium text-white/80 ml-1">Username</label>
                          <div className="relative">
                              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                              <Input 
                                  type="text" 
                                  value={username}
                                  onChange={(e) => setUsername(e.target.value)}
                                  placeholder="Choose a username"
                                  className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                              />
                          </div>
                      </div>

                      <div className="space-y-2">
                          <label className="text-sm font-medium text-white/80 ml-1">Password</label>
                          <div className="relative">
                              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                              <Input 
                                  type="password" 
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  placeholder="Create a strong password"
                                  className="pl-12 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                              />
                          </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 py-2">
                        <Checkbox 
                          id="updates" 
                          checked={wantsUpdates}
                          onCheckedChange={(c) => setWantsUpdates(c === true)}
                          className="border-white/20 data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600"
                        />
                        <label
                          htmlFor="updates"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-white/80"
                        >
                          I want to receive email updates
                        </label>
                      </div>

                      <Button 
                          type="submit" 
                          disabled={isLoading}
                          className="w-full h-12 bg-[#a855f7] hover:bg-[#9333ea] text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 transition-all hover:scale-[1.02]"
                      >
                          {isLoading ? "Creating account..." : "Continue"}
                      </Button>
                  </form>

                  <div className="mt-6 text-center text-sm text-white/60">
                      Already have an account?{' '}
                      <button 
                          onClick={() => setView('login')}
                          className="text-white font-bold hover:underline decoration-purple-400 decoration-2 underline-offset-4"
                      >
                          Log in
                      </button>
                  </div>
              </div>
          </div>
      </div>
    );
  }

  if (view === 'verify') {
    return (
      <div className={cn(
          "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-500 animate-in fade-in duration-700",
          isExiting ? "opacity-0" : "opacity-100"
        )}>
          {renderBackground()}
          <OnboardingProgressBar currentStep={1} totalSteps={2} />

          <div className="relative z-10 w-full max-w-sm mx-4">
              <div className="bg-[#1e1b4b]/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-purple-900/40 text-center">
                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10">
                      <Mail className="text-purple-400" size={32} />
                  </div>
                  
                  <h1 className="text-2xl font-bold text-white mb-2">Check Your Email</h1>
                  <p className="text-white/60 mb-8">
                    We sent a launch code to <br/>
                    <span className="text-white font-medium">{email}</span>
                  </p>

                  <div className="flex justify-center mb-8">
                    <InputOTP
                        maxLength={6}
                        value={otp}
                        onChange={handleVerify}
                        disabled={isLoading}
                    >
                        <InputOTPGroup className="gap-2 sm:gap-4">
                            <InputOTPSlot index={0} className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-white/10 bg-[#0f0e24]/50 text-white text-lg ring-offset-purple-500 focus:ring-purple-500 focus:border-purple-500" />
                            <InputOTPSlot index={1} className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-white/10 bg-[#0f0e24]/50 text-white text-lg ring-offset-purple-500 focus:ring-purple-500 focus:border-purple-500" />
                            <InputOTPSlot index={2} className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-white/10 bg-[#0f0e24]/50 text-white text-lg ring-offset-purple-500 focus:ring-purple-500 focus:border-purple-500" />
                            <InputOTPSlot index={3} className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-white/10 bg-[#0f0e24]/50 text-white text-lg ring-offset-purple-500 focus:ring-purple-500 focus:border-purple-500" />
                            <InputOTPSlot index={4} className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-white/10 bg-[#0f0e24]/50 text-white text-lg ring-offset-purple-500 focus:ring-purple-500 focus:border-purple-500" />
                            <InputOTPSlot index={5} className="w-10 h-12 sm:w-12 sm:h-14 rounded-xl border-white/10 bg-[#0f0e24]/50 text-white text-lg ring-offset-purple-500 focus:ring-purple-500 focus:border-purple-500" />
                        </InputOTPGroup>
                    </InputOTP>
                  </div>

                  <button 
                      className="text-sm font-medium text-white/60 hover:text-white transition-colors"
                      onClick={() => {
                          // Resend logic
                      }}
                  >
                      Resend code
                  </button>
              </div>
          </div>
      </div>
    );
  }

  if (view === 'about-you') {
    return (
      <div className={cn(
        "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-500 animate-in fade-in duration-700",
        isExiting ? "opacity-0" : "opacity-100"
      )}>
        {renderBackground()}
        <OnboardingProgressBar currentStep={2} totalSteps={2} />

        <div className="relative z-10 w-full max-w-2xl mx-4 my-8 max-h-[90vh] flex flex-col">
            <div className="bg-[#1e1b4b]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl shadow-purple-900/40 overflow-y-auto custom-scrollbar">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">About You</h1>
                    <p className="text-white/60">Help us personalize your experience</p>
                </div>

                <form onSubmit={handleAboutYouSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1">First Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                                <Input 
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    placeholder="John"
                                    className="pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1">Last Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                                <Input 
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    placeholder="Doe"
                                    className="pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">Birthdate</label>
                        <div className="relative">
                            <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                            <Input 
                                type="date"
                                value={birthdate}
                                onChange={(e) => setBirthdate(e.target.value)}
                                className="pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white placeholder:text-white/20 focus:border-purple-500 focus:ring-purple-500/20 rounded-xl [color-scheme:dark]"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">Profile Picture (Optional)</label>
                        <div className="flex items-center gap-4 p-2 bg-[#0f0e24]/30 border border-white/10 rounded-xl border-dashed">
                             <div className="h-12 w-12 rounded-full bg-purple-500/20 flex items-center justify-center border border-purple-500/30 overflow-hidden">
                                {previewUrl ? (
                                    <img 
                                        src={previewUrl} 
                                        alt="Profile" 
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <Upload className="text-purple-400" size={20} />
                                )}
                             </div>
                             <div className="flex-1">
                                <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    onChange={handleFileChange} 
                                    className="hidden" 
                                    accept="image/*"
                                />
                                <Button 
                                    type="button" 
                                    variant="secondary" 
                                    className="bg-purple-600 text-white hover:bg-purple-700 h-9 text-sm"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    Choose file
                                </Button>
                                <span className="ml-3 text-white/40 text-sm truncate max-w-[200px] inline-block align-middle">
                                    {profileImage ? profileImage.name : "No file selected"}
                                </span>
                             </div>
                        </div>
                        <p className="text-xs text-white/40 ml-1">You can skip this for now</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">Country</label>
                        <div className="relative">
                             <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                             <Combobox 
                                options={countries}
                                value={country}
                                onSelect={(val) => {
                                    setCountry(val);
                                    setUniversity("");
                                }}
                                placeholder="Select your country"
                                searchPlaceholder="Search country..."
                                className="!pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white hover:bg-[#0f0e24]/70 hover:text-white w-full rounded-xl text-left"
                                allowCustom={false}
                             />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">University/School</label>
                        <div className="relative">
                            <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                            <Combobox 
                                options={universityOptions[country] || universityOptions['default']}
                                value={university}
                                onSelect={setUniversity}
                                onCreateOption={handleCreateUniversity}
                                placeholder="Select university"
                                searchPlaceholder="Search university..."
                                className="!pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white hover:bg-[#0f0e24]/70 hover:text-white w-full rounded-xl text-left"
                                disabled={!country}
                                allowCustom={true}
                            />
                        </div>
                        <p className="text-xs text-white/40 ml-1">Select your country first</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1">Field of Study</label>
                            <div className="relative">
                                <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                                <Combobox 
                                    options={fieldOptions}
                                    value={fieldOfStudy}
                                    onSelect={setFieldOfStudy}
                                    onCreateOption={handleCreateField}
                                    placeholder="Select field"
                                    searchPlaceholder="Search field..."
                                    className="!pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white hover:bg-[#0f0e24]/70 hover:text-white w-full rounded-xl text-left"
                                    allowCustom={true}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-white/80 ml-1">Year of Study</label>
                            <div className="relative">
                                <Target className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 z-10 pointer-events-none" size={20} />
                                <Select value={yearOfStudy} onValueChange={setYearOfStudy}>
                                    <SelectTrigger className="pl-14 h-12 bg-[#0f0e24]/50 border-white/10 text-white hover:bg-[#0f0e24]/70 hover:text-white w-full rounded-xl">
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

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-white/80 ml-1">How did you discover Growth Student?</label>
                        <Select value={discoveryMethod} onValueChange={setDiscoveryMethod}>
                            <SelectTrigger className="h-12 bg-[#0f0e24]/50 border-white/10 text-white hover:bg-[#0f0e24]/70 hover:text-white w-full rounded-xl">
                                <SelectValue placeholder="Select an option" />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1e1b4b] border-white/10 text-white">
                                <SelectItem value="social">Social Media (Instagram, TikTok, etc.)</SelectItem>
                                <SelectItem value="friend">Friend / Colleague</SelectItem>
                                <SelectItem value="search">Search Engine (Google, etc.)</SelectItem>
                                <SelectItem value="ad">Advertisement</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <Button 
                        type="submit" 
                        className="w-full h-12 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-bold rounded-xl shadow-lg shadow-purple-900/20 transition-all hover:scale-[1.02] mt-8"
                    >
                        Complete Setup
                    </Button>
                </form>
            </div>
        </div>
      </div>
    );
  }

  if (view === 'animation') {
    return (
      <div className={cn(
        "fixed inset-0 z-50 flex items-center justify-center font-sans transition-opacity duration-1000",
        isExiting ? "opacity-0" : "opacity-100"
      )}>
        {renderBackground()}
        
        <div className="relative z-10 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-1000 slide-in-from-bottom-10">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 drop-shadow-[0_0_15px_rgba(139,92,246,0.5)]">
              Welcome to <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">Growth Student</span>
            </h1>
        </div>
      </div>
    );
  }

  return null;
}