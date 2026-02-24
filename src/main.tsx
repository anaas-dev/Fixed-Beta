import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./styles/index.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found");
}

// Add global error handlers to catch any unhandled errors
window.addEventListener('error', (event) => {
  console.error('[Global Error]:', event.error);
  console.error('[Error Details]:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno
  });
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[Unhandled Promise Rejection]:', event.reason);
});

console.log('[App] Starting application...');
console.log('[App] Environment:', import.meta.env.MODE);

createRoot(rootElement).render(<App />);