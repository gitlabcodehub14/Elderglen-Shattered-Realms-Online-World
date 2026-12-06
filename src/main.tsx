import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Mount React application immediately without blocking on service worker registration
createRoot(document.getElementById('root')!).render(<App />);

// Safely register PWA service worker after window load to prevent stalling the initial bundle parse or WebGL setup
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });

      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            void registration.update().catch(() => {});
          }
        },
        onNeedRefresh() {
          console.info('[Elderglen] New version available.');
        },
        onOfflineReady() {
          console.info('[Elderglen] Offline cache active.');
        },
        onRegisterError(err) {
          console.warn('[Elderglen] PWA registration deferred/skipped:', err);
        },
      });
    } catch (err) {
      console.warn('[Elderglen] Service worker registration error:', err);
    }
  });
}
