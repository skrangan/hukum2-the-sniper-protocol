import React from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

declare global {
  interface Window {
    __hukumMarkBootMounted?: () => void;
  }
}

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'disabled';
const rootEl = document.getElementById('root');

if (!rootEl) {
  throw new Error('Root mount element (#root) was not found in the document.');
}

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <ErrorBoundary>
      <GoogleOAuthProvider clientId={googleClientId}>
        <App />
      </GoogleOAuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

window.__hukumMarkBootMounted?.();
