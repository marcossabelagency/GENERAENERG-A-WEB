import { useEffect } from 'react';
import { Sky } from './gl/Sky';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { Dial } from './components/Dial';
import { WhatsApp } from './components/ui';
import { useLeaving, useLoc } from './lib/router';
import { contentFor } from './content';
import { pagina } from './pages';

export default function App() {
  const { id, lang } = useLoc();
  const leaving = useLeaving();
  const Page = pagina(id);
  const t = contentFor(lang);
  useEffect(() => { document.title = t.meta[id][0]; }, [id, t]);
  return (
    <>
      <a className="skip" href="#contenido">{t.ui.skip}</a>
      <Sky />
      <Header />
      <div className={`page ${leaving ? 'is-leaving' : ''}`} key={id}>
        <main id="contenido" tabIndex={-1}><Page /></main>
        <Footer />
      </div>
      {!/contacto|aviso|privacidad|cookies/.test(id) && <Dial />}
      <WhatsApp />
    </>
  );
}
