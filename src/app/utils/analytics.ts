import ReactGA from 'react-ga4';

// Replace with your actual Google Analytics Measurement ID
// You can also use an environment variable: import.meta.env.VITE_GA_MEASUREMENT_ID
const GA_MEASUREMENT_ID = (import.meta && import.meta.env && import.meta.env.VITE_GA_MEASUREMENT_ID) || 'G-RM356E9DL3'; 

export const initGA = () => {
  if (GA_MEASUREMENT_ID === 'G-PLACEHOLDER') {
    console.warn('Google Analytics: Measurement ID is missing. Please set GA_MEASUREMENT_ID in src/app/utils/analytics.ts');
    return;
  }
  ReactGA.initialize(GA_MEASUREMENT_ID);
};

export const logPageView = (pageName: string) => {
  if (GA_MEASUREMENT_ID === 'G-PLACEHOLDER') return;
  
  // Convert page name to a path-like structure for better GA reporting
  const path = `/${pageName.toLowerCase().replace(/\s+/g, '-')}`;
  
  ReactGA.send({ hitType: "pageview", page: path, title: pageName });
};

export const logEvent = (category: string, action: string, label?: string) => {
  if (GA_MEASUREMENT_ID === 'G-PLACEHOLDER') return;
  
  ReactGA.event({
    category,
    action,
    label,
  });
};
