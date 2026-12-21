import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { Sky } from './gl/Sky';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Dial } from './components/Dial';
import { WhatsApp } from './components/ui';
import { useLeaving, useLoc } from './lib/router';
import { contentFor } from './content';
import Home from './pages/Home';
import Services from './pages/Services';
import Projects from './pages/Projects';
import About from './pages/About';
import Contact from './pages/Contact';
import Legal from './pages/Legal';
import NotFound from './pages/NotFound';

const PAGES = { '/': Home, '/servicios': Services, '/trabajos': Projects, '/nosotros': About, '/contacto': Contact, '/aviso-legal': Legal, '/privacidad': Legal, '/cookies': Legal, '/404': NotFound };

export default function App() {
  const { id, lang } = useLoc();
  const leaving = useLeaving();
  const Page = PAGES[id];
  const t = contentFor(lang);
  useEffect(() => { document.title = t.meta[id][0]; }, [id, t]);
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#contenido">{t.ui.skip}</a>
      <Sky />
      <Header />
      <div className={`page ${leaving ? 'is-leaving' : ''}`} key={id}>
        <main id="contenido" tabIndex={-1}><Page /></main>
        <Footer />
      </div>
      {!/contacto|aviso|privacidad|cookies/.test(id) && <Dial />}
      <WhatsApp />
    </MotionConfig>
  );
}
