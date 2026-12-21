import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App';
import { startScroll } from './lib/scroll';
import { startDay } from './lib/day';

document.documentElement.classList.add('js');
const root = document.getElementById('root')!;
const app = <StrictMode><App /></StrictMode>;
// Las páginas publicadas ya vienen escritas (scripts/prerender.mjs): React solo las despierta.
if (root.dataset.page === (location.pathname.replace(/\/+$/, '') || '/')) hydrateRoot(root, app);
else { root.replaceChildren(); createRoot(root).render(app); }
startScroll();
startDay();
