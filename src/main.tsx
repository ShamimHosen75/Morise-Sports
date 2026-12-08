import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
// Bengali subset only: supplies the taka sign (৳), loaded on demand via unicode-range.
import '@fontsource/hind-siliguri/bengali-600.css';
import '@fontsource/hind-siliguri/bengali-700.css';
import './index.css';
import { App } from './App';
import { loadShopData } from './lib/shopData';
import { startTracking } from './lib/tracking';

const render = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Remember an ad campaign tag for this visit (?utm_campaign= or ?ref=), so orders can be credited to it.
try {
  const q = new URLSearchParams(window.location.search);
  const tag = (q.get('utm_campaign') ?? q.get('ref') ?? '').trim().slice(0, 60);
  if (tag) sessionStorage.setItem('morise-campaign', tag);
} catch { /* ignore */ }

// The shop waits for the live catalogue (a few hundred ms); the admin loads its own data.
if (window.location.pathname.startsWith('/admin')) render();
else void loadShopData().finally(() => { render(); startTracking(); });
