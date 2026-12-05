import React, { useEffect, useRef } from 'react';
import { ArrowRight, ChevronDown, Home, Mail, Menu, Phone, MessageCircle } from 'lucide-react';
import { CONTACT_EMAIL, WHATSAPP_LINK } from './citoConfig';
import { CONFIRM_PAGE, LANDING_PAGE, PAY_PAGE } from './citoStore';

const STEPS = [
  { label: 'Gegevens invullen', href: LANDING_PAGE },
  { label: 'Betalen', href: PAY_PAGE },
  { label: 'Bevestiging', href: CONFIRM_PAGE },
];

const CitoSiteMenu: React.FC = () => {
  const menuRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        menuRef.current.open = false;
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  return (
    <details
      ref={menuRef}
      className="group relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 py-2.5 text-sm font-bold text-primary hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        <Menu size={18} aria-hidden="true" /> Menu
        <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
      </summary>
      <nav aria-label="Hoofdnavigatie" className="absolute right-0 top-full z-50 mt-3 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-indigo-100 bg-white p-2 shadow-xl">
        <a href="/" className="flex items-center gap-3 rounded-xl px-4 py-3 font-semibold text-gray-800 hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><Home size={18} aria-hidden="true" className="text-primary" /> Naar de homepage</a>
        <a href={LANDING_PAGE} aria-current="page" className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-primary hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><ArrowRight size={18} aria-hidden="true" /> Cito-training</a>
      </nav>
    </details>
  );
};

/* Vaste kop, stappenbalk en voettekst voor alle drie de Cito-pagina's. */
export const CitoSteps: React.FC<{ activeStep: 0 | 1 | 2 }> = ({ activeStep }) => (
  <ol className="flex items-center justify-center gap-2 sm:gap-4 mb-8 text-xs sm:text-sm">
    {STEPS.map((s, i) => {
      const done = i < activeStep;
      const active = i === activeStep;
      return (
        <li key={s.label} className="flex items-center gap-2">
          {done ? (
            <a
              href={s.href}
              className="w-7 h-7 rounded-full flex items-center justify-center font-bold bg-green-500 text-white"
              title={`Terug naar ${s.label}`}
            >
              ✓
            </a>
          ) : (
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold ${
                active ? 'bg-primary text-white' : 'bg-white border border-gray-300 text-gray-400'
              }`}
            >
              {i + 1}
            </span>
          )}
          <span className={active ? 'font-bold text-gray-900' : 'text-gray-500'}>{s.label}</span>
          {i < STEPS.length - 1 && <span className="hidden sm:block w-6 sm:w-10 h-px bg-gray-300" />}
        </li>
      );
    })}
  </ol>
);

const CitoShell: React.FC<{
  activeStep: 0 | 1 | 2;
  showSteps?: boolean;
  minimal?: boolean;
  showSiteMenu?: boolean;
  headerRight?: React.ReactNode;
  stickyBar?: React.ReactNode;
  children: React.ReactNode;
}> = ({ activeStep, showSteps = true, minimal = false, showSiteMenu = false, headerRight, stickyBar, children }) => (
  <div className={`min-h-screen bg-background text-gray-800 font-sans ${minimal ? '' : 'pb-24 md:pb-0'}`}>
    <header className="fixed top-0 w-full bg-white/95 backdrop-blur-md shadow-sm z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-4">
          <a href={LANDING_PAGE} className="flex shrink-0 flex-col leading-none">
            <span className="text-xl font-bold text-primary">The Classlou</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary">Cito-training</span>
          </a>
          <div className="flex items-center gap-2 sm:gap-3">
            {headerRight && <div className={showSiteMenu ? 'hidden sm:block' : undefined}>{headerRight}</div>}
            {showSiteMenu && <CitoSiteMenu />}
          </div>
        </div>
      </div>
    </header>

    <main className="pt-24 sm:pt-28">
      {showSteps && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <CitoSteps activeStep={activeStep} />
        </div>
      )}
      {children}
    </main>

    {!minimal && <footer className="bg-gray-900 text-gray-400 py-10 mt-4">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
        <span className="text-white font-bold text-lg">The Classlou</span>
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <a href="/" className="hover:text-white transition-colors">
            Hele website
          </a>
          <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-white transition-colors flex items-center gap-1">
            <Mail size={14} /> {CONTACT_EMAIL}
          </a>
          <span className="flex items-center gap-1">
            <Phone size={14} /> Via het contactformulier
          </span>
        </div>
        <span>
          &copy; {new Date().getFullYear()} The Classlou ·{' '}
          <a href="/privacy.html" className="hover:text-white transition-colors">
            Privacyverklaring
          </a>
        </span>
      </div>
    </footer>}

    {stickyBar}
    {!minimal && <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" aria-label="Stel je vraag via WhatsApp aan The Classlou" className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-green-700 hover:bg-green-800 px-5 py-3 text-white font-semibold shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-700"><MessageCircle size={22} aria-hidden="true" />WhatsApp</a>}
  </div>
);

export const StickyBar: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
    {children}
  </div>
);

export const PrimaryArrow: React.FC<{ label: string; onClick?: () => void; href?: string; className?: string }> = ({ label, onClick, href, className }) => {
  const cls = `inline-flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg transition-all ${className || ''}`;
  if (href) {
    return (
      <a href={href} className={cls}>
        {label} <ArrowRight size={20} />
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {label} <ArrowRight size={20} />
    </button>
  );
};

export default CitoShell;
