export const getSubscriptionStatus = () => {
  const startStr = localStorage.getItem('trialStartDate');
  // If no trial start date found, assume trial hasn't started (or effectively free/expired? 
  // But usually this means new user who hasn't finished onboarding. 
  // Let's return isTrial: true to be safe or false? 
  // If we return false/expired, they get locked out.
  // If we return isTrial: true, they have access.
  // Let's assume free tier (expired) if missing, unless we want to be generous.
  if (!startStr) return { isTrial: false, isExpired: false, daysLeft: 0 }; 
  
  const start = new Date(startStr);
  const now = new Date();
  const diffTime = now.getTime() - start.getTime();
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  const daysLeft = Math.max(0, Math.ceil(14 - diffDays));
  
  return {
      isTrial: diffDays <= 14,
      isExpired: diffDays > 14,
      daysLeft
  };
};

export const canAccessFeature = (feature: 'import_course' | 'unlimited_practice' | 'advanced_tools') => {
    const status = getSubscriptionStatus();
    if (status.isTrial) return true;
    
    // Logic for expired trial / Free Tier
    switch (feature) {
        case 'import_course': return false;
        case 'unlimited_practice': return false; // Limited to 5 questions
        case 'advanced_tools': return false; // Only basic tools allowed
        default: return false;
    }
};
