import loainaFoto from './assets/loainafoto.jpeg';
import boekjesFoto from './assets/classlou-boekjes-3d.png';
import ezelVoorbeeld from './assets/ezelbruggetjes-begrijpend-lezen.jpg';
import opgavenVoorbeeld from './assets/cito-opgaven-voorbeeld.jpg';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Euro,
  Lightbulb,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  CITO_CANCEL,
  CITO_DURATION,
  CITO_FORMAT,
  CITO_LOCATIONS,
  CITO_PRICE,
  CITO_PRICE_NOTE,
  CITO_TARGET_GROUP,
  CITO_TRAINING_SLOTS,
  CONTACT_EMAIL,
  HERO_INTRO,
  HERO_TITLE,
  WHATSAPP_LINK,
} from './citoConfig';
import CitoShell, { CitoSteps, StickyBar } from './CitoShell';
import { EMPTY_FORM, FIELDS, PAY_PAGE, fieldInputClass, makeReference, saveState, validateForm, type CitoErrors, type CitoFormState } from './citoStore';

/* --------------------------------------------------------------- section */

const SectionHeading: React.FC<{ eyebrow?: string; title: string; intro?: string; center?: boolean }> = ({ eyebrow, title, intro, center }) => (
  <div className={center ? 'text-center' : ''}>
    {eyebrow && <p className="text-sm font-bold uppercase tracking-wider text-secondary mb-2">{eyebrow}</p>}
    <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight">{title}</h2>
    {intro && <p className="mt-3 text-base sm:text-lg text-gray-600 leading-relaxed">{intro}</p>}
  </div>
);

const Bullet: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex items-start gap-3 text-gray-600 leading-relaxed">
    <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-primary" />
    <span>{children}</span>
  </li>
);

/* --------------------------------------------------------------- the page */

const CitoPage: React.FC = () => {
  const [form, setForm] = useState<CitoFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<CitoErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [formInView, setFormInView] = useState(false);
  const [benefitsPaused, setBenefitsPaused] = useState(false);

  const formSectionRef = useRef<HTMLDivElement | null>(null);

  const hasOnlineSlot = useMemo(() => CITO_TRAINING_SLOTS.some((s) => /online/i.test(s.location)), []);
  const errorList = useMemo(() => Object.entries(errors).map(([k, v]) => ({ field: k as keyof CitoFormState, message: v as string })), [errors]);

  /* de vaste knop onderaan verdwijnt zolang het formulier zelf in beeld is */
  useEffect(() => {
    const el = formSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver((entries) => setFormInView(entries[0].isIntersecting), { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const goToForm = () => {
    const el = document.getElementById('inschrijven');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goToDates = () => document.getElementById('trainingsdata')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const chooseSlot = (slotId: string) => {
    if (CITO_TRAINING_SLOTS.find((slot) => slot.id === slotId)?.full) return;
    setForm((prev) => ({ ...prev, slotId }));
    goToForm();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (submitted) {
      const next = { ...form, [name]: value };
      const found = validateForm(next);
      setErrors(found);
      if (Object.keys(found).length === 0) setShowValidation(false);
    }
  };

  /* Aanmelding opslaan en direct door naar de aparte betaalpagina. Versturen
     naar ons gebeurt daar pas nadat de bezoeker meldt dat hij heeft betaald. */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateForm(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setShowValidation(true);
      const first = Object.keys(found)[0];
      const el = document.querySelector<HTMLElement>(`[name="${first}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const reference = makeReference();
    saveState({ reference, form, paymentReported: false, sendState: 'idle' });
    window.location.href = PAY_PAGE;
  };

  return (
    <CitoShell
      activeStep={0}
      showSteps={false}
      headerRight={
        <button
          type="button"
          onClick={goToDates}
          className="inline-flex items-center gap-2 bg-secondary text-white font-bold px-5 py-2.5 rounded-full shadow-md hover:bg-orange-500 transition-colors"
        >
          Bekijk data <ArrowRight size={18} />
        </button>
      }
      stickyBar={
        !formInView ? (
          <StickyBar>
            <div className="flex items-center gap-3">
              <div className="leading-tight">
                <p className="text-sm font-bold text-gray-900"><del className="mr-2 font-normal text-gray-500">€200</del>{CITO_PRICE}</p>
                <p className="text-xs text-gray-500">{CITO_DURATION} · incl. 2 boekjes</p>
              </div>
              <button
                type="button"
                onClick={goToForm}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-primary text-white font-bold px-5 py-3 rounded-xl shadow-lg"
              >
                Kies je training <ArrowRight size={18} />
              </button>
            </div>
          </StickyBar>
        ) : undefined
      }
    >
      <section aria-label="Inbegrepen bij de training" className="-mt-8 sm:-mt-12 border-y border-indigo-100 bg-white py-3 mb-6">
        <style>{`
          @keyframes classlou-benefits { to { transform: translateX(-50%); } }
          .classlou-benefits-track { display: flex; width: max-content; animation: classlou-benefits 65s linear infinite; }
          .classlou-benefits-group { display: flex; gap: 12px; padding-right: 12px; }
          .classlou-benefits-window { overflow: hidden; mask-image: linear-gradient(to right, transparent, black 5%, black 95%, transparent); }
          .classlou-benefits-window:hover .classlou-benefits-track { animation-play-state: paused; }
          @media (prefers-reduced-motion: reduce) {
            .classlou-benefits-track { animation: none; width: 100%; }
            .classlou-benefits-group { flex-wrap: wrap; justify-content: center; padding: 0 16px; }
            .classlou-benefits-group[aria-hidden="true"] { display: none; }
            .classlou-benefits-window { mask-image: none; }
            .classlou-benefits-toggle { display: none; }
          }
        `}</style>
        <div className="mb-3 flex items-center justify-between gap-4 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-gray-600">Klein van opzet, met aandacht voor uw kind</p>
          <button type="button" aria-pressed={benefitsPaused} onClick={() => setBenefitsPaused(!benefitsPaused)} className="classlou-benefits-toggle shrink-0 text-xs text-gray-500 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{benefitsPaused ? 'Beweging hervatten' : 'Beweging pauzeren'}</button>
        </div>
        <div className="classlou-benefits-window">
          <div className="classlou-benefits-track" style={{ animationPlayState: benefitsPaused ? 'paused' : undefined }}>
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1 ? true : undefined} className="classlou-benefits-group">
                {['Nu afgeprijsd met 25% korting', 'Maximaal 6 kinderen', 'Persoonlijke uitleg', 'Ruimte voor vragen', '3 uur samen oefenen', 'Twee boekjes mee naar huis', 'Handige ezelsbruggetjes', 'Inclusief hapje en drankje'].map((benefit) => (
                  <li key={benefit} className="flex shrink-0 items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50 px-5 py-3 text-sm font-semibold text-gray-700"><CheckCircle2 size={16} className="text-primary" aria-hidden="true" />{benefit}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ hero */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="rounded-3xl border border-indigo-100 bg-white overflow-hidden shadow-sm">
          <div className="grid lg:grid-cols-2">
            <div className="p-6 sm:p-8 lg:p-10">
              <p className="text-sm font-bold text-primary">Cito- & doorstroomtoetstraining · groep 5–8</p>
              <h1 className="mt-4 text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight">{HERO_TITLE}</h1>
              <p className="mt-4 text-base text-gray-600 leading-relaxed">{HERO_INTRO}</p>
              <div className="mt-5 flex items-start gap-3 rounded-xl bg-indigo-50 p-4">
                <Users size={22} className="text-primary shrink-0 mt-0.5" />
                <div><p className="font-bold text-primary">Maximaal 6 kinderen per klas</p><p className="mt-1 text-sm text-gray-600">Tijd voor persoonlijke uitleg en vragen van uw kind.</p></div>
              </div>
              <button type="button" onClick={goToDates} className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-bold rounded-xl text-white bg-primary hover:bg-primaryHover transition-colors">Bekijk data & beschikbaarheid <ArrowRight size={18} /></button>
              <a href="#leren" className="mt-4 block text-sm font-semibold text-primary underline underline-offset-4">Wat uw kind leert</a>
            </div>
            <figure className="bg-indigo-50 flex flex-col justify-center p-5 sm:p-8 lg:p-6">
              <img src={boekjesFoto} width="1536" height="1024" alt="Het opgavenboekje en ezelbruggetjesboekje van The Classlou, voorbeeld groep 7" fetchPriority="high" className="w-full h-auto rounded-2xl" />
              <figcaption className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold text-primary"><BookOpenCheck size={18} /> Beide boekjes zijn voor uw kind</figcaption>
            </figure>
          </div>
          <div className="grid sm:grid-cols-3 gap-5 border-t border-indigo-100 bg-gray-50 p-6 sm:px-8">
            <div className="flex gap-3"><CalendarCheck size={20} className="text-primary shrink-0 mt-1" /><div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Wanneer</p><p className="mt-1 font-bold text-gray-900">13 december 2026</p><p className="text-sm text-gray-600">13:45–16:45 · 3 uur</p><p className="mt-1 text-xs text-gray-500">20 december: vol · wachtlijst mogelijk</p></div></div>
            <div className="flex gap-3"><MapPin size={20} className="text-primary shrink-0 mt-1" /><div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Waar</p><p className="mt-1 font-bold text-gray-900">Antoniushuis Noord</p><p className="text-sm text-gray-600">Kamperfoelieweg 207<br />Amsterdam Noord</p></div></div>
            <div className="flex gap-3"><Euro size={20} className="text-primary shrink-0 mt-1" /><div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Alles inbegrepen</p><p className="mt-1"><del className="mr-2 text-sm text-gray-400">€200</del><strong className="text-2xl text-primary">{CITO_PRICE}</strong><span className="ml-2 text-xs font-semibold text-orange-800">€50 voordeel</span></p><p className="text-sm text-gray-600">Training, beide boekjes,<br />een hapje en een drankje</p></div></div>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs sm:text-sm text-gray-500"><CheckCircle2 size={16} className="shrink-0 text-primary mt-0.5" />{CITO_CANCEL}</p>
        <details className="mt-5 rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
          <summary className="cursor-pointer text-sm font-semibold text-gray-700">De training in het kort</summary>
          <div className="mt-4 grid sm:grid-cols-3 gap-5">
            {[
              { title: '3 uur training', text: 'Samen oefenen: de vraag lezen, een aanpak kiezen en het antwoord controleren.' },
              { title: 'Twee boekjes', text: 'Een opgavenboekje en een ezelsbruggetjesboekje, van uw kind.' },
              { title: 'Persoonlijke aandacht', text: 'Een klas van maximaal 6 kinderen met ruimte voor vragen en persoonlijke uitleg bij de stappenplannen.' },
            ].map((card) => <div key={card.title}><p className="text-sm font-bold text-primary">{card.title}</p><p className="mt-1 text-sm text-gray-600 leading-relaxed">{card.text}</p></div>)}
          </div>
        </details>
      </section>

      <section aria-labelledby="begeleider" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
        <div className="grid sm:grid-cols-5 gap-6 sm:gap-8 lg:gap-12 items-center rounded-3xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-sm">
          <img src={loainaFoto} alt="Loaina van The Classlou" width="955" height="1188" loading="lazy" className="sm:col-span-2 w-full max-w-sm h-auto rounded-2xl" />
          <div className="sm:col-span-3 min-w-0">
            <p className="text-sm font-bold uppercase tracking-wider text-secondary">Maak kennis met The Classlou</p>
            <h2 id="begeleider" className="mt-2 text-2xl sm:text-3xl font-extrabold text-gray-900">Hoi, ik ben Loaina</h2>
            <p className="mt-3 text-gray-600 leading-relaxed">Ik heb een vwo-achtergrond met een bèta-dubbelprofiel en geef sinds de derde klas bijles. Bij The Classlou staat begrijpelijke uitleg centraal: stap voor stap oefenen en ruimte om vragen te stellen.</p>
            <p className="mt-3 text-gray-600 leading-relaxed">Twijfelt u of deze training past bij uw kind? Vertel ons in welke groep uw kind zit en waar het tegenaan loopt.</p>
            <a href={`mailto:${CONTACT_EMAIL}?subject=Past%20de%20Cito-training%20bij%20mijn%20kind%3F`} className="mt-4 inline-flex items-center gap-2 font-semibold text-primary underline underline-offset-4"><Mail size={18} /> Stel je vraag over de training</a>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ materialen */}
      <section id="materiaal" className="py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="De materialen"
            title="Twee boekjes die uw kind mag houden"
            intro="Uw kind oefent tijdens de training én gaat verder met materiaal waarmee het thuis zelfstandig aan de slag kan."
          />
          <figure className="mt-8 max-w-4xl mx-auto">
            <img src={boekjesFoto} width="1536" height="1024" alt="3D-impressie van het The Classlou opgavenboekje en ezelbruggetjesboekje met de originele covers voor groep 7" loading="lazy" className="w-full h-auto rounded-2xl border border-indigo-100 shadow-md" />
            <figcaption className="mt-3 text-sm text-center text-gray-600">Het opgavenboekje en het ezelbruggetjesboekje · impressie groep 7 · beide inbegrepen</figcaption>
          </figure>
          <div className="mt-6 max-w-4xl mx-auto grid md:grid-cols-2 gap-4 items-start">
            <details className="rounded-xl bg-white border border-indigo-100 p-5">
              <summary className="cursor-pointer font-semibold text-primary">Bekijk het ezelsbruggetjesboekje van binnen</summary>
              <p className="mt-3 text-sm text-gray-600">Begrijpend lezen: een geheugensteuntje, uitleg, voorbeeld, valkuil en een oefening om zelf te proberen. Voorbeeld uit groep 7.</p>
              <a href={ezelVoorbeeld} target="_blank" rel="noreferrer" className="mt-4 block text-sm font-semibold text-primary underline underline-offset-4">
                <img src={ezelVoorbeeld} width="1273" height="1800" alt="Voorbeeldpagina Begrijpend lezen: bewijs woont in de tekst, met aanpak, voorbeeld en oefening" loading="lazy" className="mb-3 w-full h-auto rounded-lg border border-gray-100" />
                Open de pagina op groot formaat
              </a>
            </details>
            <details className="rounded-xl bg-white border border-indigo-100 p-5">
              <summary className="cursor-pointer font-semibold text-primary">Bekijk een pagina met Cito-opgaven</summary>
              <p className="mt-3 text-sm text-gray-600">Vijf meerkeuzevragen over spelling uit het opgavenboekje voor groep 7. Zo ziet het oefenen er in het boekje uit.</p>
              <a href={opgavenVoorbeeld} target="_blank" rel="noreferrer" className="mt-4 block text-sm font-semibold text-primary underline underline-offset-4">
                <img src={opgavenVoorbeeld} width="1308" height="1800" alt="Voorbeeld Cito-opgaven groep 7: vijf spellingvragen met antwoordmogelijkheden A tot en met D" loading="lazy" className="mb-3 w-full h-auto rounded-lg border border-gray-100" />
                Open de pagina op groot formaat
              </a>
            </details>
          </div>
          <div className="mt-10 grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-7">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-primary flex items-center justify-center mb-4">
                <BookOpenCheck size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Het opgavenboekje</h3>
              <ul className="mt-4 space-y-3">
                <Bullet>Cito-opgaven waarmee uw kind de strategieën stap voor stap oefent.</Bullet>
                <Bullet>Per onderdeel duidelijk welke aanpak hoort bij welk type vraag.</Bullet>
                <Bullet>Zo ziet uw kind zelf dat iedere vraag een aanpak heeft.</Bullet>
              </ul>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-7">
              <div className="w-12 h-12 rounded-xl bg-orange-50 text-secondary flex items-center justify-center mb-4">
                <Lightbulb size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Het ezelsbruggetjesboekje</h3>
              <ul className="mt-4 space-y-3">
                <Bullet>Korte geheugensteuntjes bij de stappenplannen.</Bullet>
                <Bullet>De ezelsbruggetjes helpen om de aanpak te onthouden.</Bullet>
                <Bullet>Handig om nog eens na te kijken vlak voor de toets.</Bullet>
              </ul>
            </div>
          </div>
          <p className="mt-6 text-center text-gray-600">Beide boekjes, een hapje en een drankje zitten bij de prijs in. Uw kind neemt de boekjes na de training mee naar huis.</p>
        </div>
      </section>

      {/* ------------------------------------------------ wat uw kind leert */}
      <section id="leren" className="mt-20 py-16 bg-white scroll-mt-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Wat uw kind leert"
            title="Van een lastige vraag naar een duidelijk stappenplan"
            intro={`In ${CITO_DURATION} oefenen we een vaste aanpak: begrijpen, oplossen en controleren. Uw kind past de uitleg direct toe op Cito-opgaven.`}
          />

          <div className="mt-10 grid md:grid-cols-3 gap-6">
            {[
              {
                title: 'De vraag begrijpen',
                text: 'Wat wordt er gevraagd? Uw kind oefent met rustig lezen en het herkennen van de informatie die nodig is om de vraag op te lossen.',
              },
              {
                title: 'Een aanpak kiezen en oefenen',
                text: 'Met uitleg, oefenopgaven en geheugensteuntjes past uw kind de stappen meteen toe. De aanpak wordt afgestemd op de groep en het niveau van uw kind.',
              },
              {
                title: 'Het antwoord controleren',
                text: 'Uw kind oefent met terugkijken: past het antwoord bij de vraag en zijn alle stappen gevolgd? Zo wordt controleren onderdeel van de aanpak.',
              },
            ].map((item, i) => (
              <div key={item.title} className="bg-gray-50 rounded-2xl border border-gray-100 p-6">
                <span className="inline-flex w-9 h-9 items-center justify-center rounded-full bg-primary text-white font-bold mb-4">{i + 1}</span>
                <p className="font-bold text-gray-900">{item.title}</p>
                <p className="mt-2 text-gray-600 leading-relaxed text-[15px]">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={goToForm}
              className="inline-flex items-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg transition-all"
            >
              Kies je training <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ praktisch */}
      <section id="praktisch" className="py-16 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Praktische informatie" title="Alles wat u vooraf wilt weten" />
          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: <Clock size={20} />, label: 'Duur', value: CITO_DURATION },
              { icon: <Euro size={20} />, label: 'Investering', value: <><del className="mr-2 text-gray-500">€200</del><strong>Nu {CITO_PRICE}</strong> {CITO_PRICE_NOTE} · €50 voordeel</> },
              { icon: <Users size={20} />, label: 'Vorm', value: CITO_FORMAT },
              { icon: <BookOpenCheck size={20} />, label: 'Doelgroep', value: CITO_TARGET_GROUP },
              { icon: <MapPin size={20} />, label: 'Locatie', value: CITO_LOCATIONS },
              { icon: <CalendarCheck size={20} />, label: 'Verzetten of annuleren', value: CITO_CANCEL },
            ].map((item) => (
              <div key={item.label} className="bg-gray-50 rounded-2xl border border-gray-100 p-5">
                <div className="flex items-center gap-2 text-primary font-semibold text-sm uppercase tracking-wide">
                  {item.icon} {item.label}
                </div>
                <p className="mt-2 text-gray-800 leading-relaxed">{item.value}</p>
              </div>
            ))}
          </div>

          <div id="trainingsdata" className="mt-12 bg-indigo-50 rounded-2xl border border-indigo-100 p-5 sm:p-7 scroll-mt-24">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <CalendarCheck className="text-primary" size={22} /> Beschikbare trainingsmomenten
            </h3>
            <p className="mt-2 text-gray-600">Kies één training van 3 uur. Locatie: Antoniushuis Noord, Kamperfoelieweg 207, Amsterdam.</p>
            <ul className="mt-5 grid sm:grid-cols-2 gap-3">
              {CITO_TRAINING_SLOTS.map((s) => (
                <li key={s.id} className="bg-white rounded-xl border border-indigo-100 px-4 py-3 flex items-start gap-3">
                  <CalendarCheck size={18} className="mt-0.5 text-primary shrink-0" />
                  <span className="text-gray-800 text-[15px]">
                    <strong className="block">{s.day}</strong>
                    {s.time} · {s.location}
                    {s.full ? (
                      <>
                        <span className="mt-2 block text-sm font-bold text-orange-800">Vol · wachtlijst geopend</span>
                        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Wachtlijst Cito-training ${s.day}`)}&body=${encodeURIComponent('Beste The Classlou,\n\nMeld me wanneer er een plek vrijkomt voor de Cito-training op ' + s.day + '.\n\nNaam ouder/verzorger: \nGroep van mijn kind: \nTelefoonnummer (optioneel): ')}`} className="mt-3 block rounded-lg border border-indigo-200 bg-indigo-50 text-primary font-semibold px-4 py-2.5 hover:bg-indigo-100">Meld me wanneer er een plek vrijkomt</a>
                        <span className="mt-2 block text-xs text-gray-500">Opent uw e-mail. Verstuur het bericht om een plek op de wachtlijst te vragen.</span>
                      </>
                    ) : <button type="button" onClick={() => chooseSlot(s.id)} className="mt-3 block rounded-lg bg-primary text-white font-bold px-4 py-2.5 hover:bg-primaryHover">Kies deze datum <span className="sr-only">{s.day}</span></button>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-gray-700"><strong>Locatie:</strong> Antoniushuis Noord, Kamperfoelieweg 207, Amsterdam. <a href="https://www.google.com/maps/search/?api=1&query=Kamperfoelieweg+207+Amsterdam" target="_blank" rel="noreferrer" className="text-primary font-semibold underline">Bekijk de route naar Antoniushuis Noord</a></p>
            {CITO_TRAINING_SLOTS.length === 0 && (
              <p className="mt-4 text-gray-600">Nieuwe momenten worden binnenkort geplaatst. Neem gerust contact op voor de mogelijkheden.</p>
            )}
            {!hasOnlineSlot && (
              <p className="mt-4 text-gray-600">
                Online training nodig? Er staan nu alleen fysieke momenten in de lijst. Mail ons op{' '}
                <a className="font-semibold text-primary underline" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>{' '}
                en we plannen een online moment in overleg.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ inschrijven */}
      <section id="inschrijven" className="py-16 bg-gray-50 scroll-mt-20" ref={formSectionRef}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <CitoSteps activeStep={0} />

          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Boek een plek voor de Cito-training</h2>
              <p className="mt-2 text-gray-600">
                Kies een datum en vul uw gegevens in. Op de volgende pagina controleert u uw keuze en betaalt u veilig via Mollie.
              </p>
            </div>

            {showValidation && errorList.length > 0 && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
                <p className="flex items-center gap-2 font-bold text-red-800">
                  <AlertCircle size={20} /> Nog even deze gegevens aanpassen
                </p>
                <ul className="mt-2 space-y-1 text-red-700 text-sm list-disc list-inside">
                  {errorList.map((err) => (
                    <li key={err.field}>{err.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {FIELDS.map((field) => (
                <div key={field.name}>
                  <label htmlFor={field.name} className="block text-sm font-semibold text-gray-700 mb-2">
                    {field.label} {field.required ? '*' : ''}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      id={field.name}
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleChange}
                      aria-invalid={!!errors[field.name]}
                      className={fieldInputClass(!!errors[field.name])}
                    >
                      <option value="">Kies een optie</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type}
                      inputMode={field.type === 'tel' ? 'tel' : undefined}
                      autoComplete={field.name === 'email' ? 'email' : field.name === 'phone' ? 'tel' : field.name === 'parentName' ? 'name' : 'off'}
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      aria-invalid={!!errors[field.name]}
                      className={fieldInputClass(!!errors[field.name])}
                    />
                  )}
                  {errors[field.name] && (
                    <p className="mt-2 flex items-start gap-2 text-sm text-red-600">
                      <AlertCircle size={16} className="mt-0.5 shrink-0" /> {errors[field.name]}
                    </p>
                  )}
                </div>
              ))}

              <div>
                <label htmlFor="slotId" className="block text-sm font-semibold text-gray-700 mb-2">
                  Gewenst trainingsmoment *
                </label>
                <select
                  id="slotId"
                  name="slotId"
                  value={form.slotId}
                  onChange={handleChange}
                  aria-invalid={!!errors.slotId}
                  className={fieldInputClass(!!errors.slotId)}
                >
                  <option value="">Kies een moment</option>
                  {CITO_TRAINING_SLOTS.map((s) => (
                    <option key={s.id} value={s.id} disabled={s.full}>
                      {s.day}{s.full ? ' — Vol' : ''} · {s.time} · {s.location}
                    </option>
                  ))}
                </select>
                {errors.slotId && (
                  <p className="mt-2 flex items-start gap-2 text-sm text-red-600">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" /> {errors.slotId}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="comments" className="block text-sm font-semibold text-gray-700 mb-2">
                  Eventuele opmerkingen <span className="font-normal text-gray-500">(optioneel)</span>
                </label>
                <textarea
                  id="comments"
                  name="comments"
                  rows={3}
                  value={form.comments}
                  onChange={handleChange}
                  placeholder="Bijv. waar uw kind moeite mee heeft, of een vraag over de training"
                  className={fieldInputClass(false)}
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg"
              >
                Verder naar betalen <ArrowRight size={20} />
              </button>

              <p className="text-center text-sm text-gray-500">
                Veilig betalen met iDEAL, creditcard of Bancontact via Mollie. Uw aanmelding wordt automatisch doorgestuurd zodra Mollie uw betaling bevestigt.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ faq */}
      <section id="faq" className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading center eyebrow="Veelgestelde vragen" title="Vragen van ouders" />
          <div className="mt-8 space-y-3">
            {[
              {
                q: 'Is de training ook bedoeld voor de doorstroomtoets?',
                a: 'Ja, de training kan ook worden gevolgd als voorbereiding op de doorstroomtoets. Uw kind oefent met vragen begrijpen, een aanpak kiezen en antwoorden controleren.',
              },
              {
                q: 'Hoe groot is de klas?',
                a: 'Er zitten maximaal 6 kinderen in een klas. Zo is er tijdens het oefenen tijd voor persoonlijke uitleg en vragen van uw kind.',
              },
              {
                q: 'Hoe lang duurt de Cito-training?',
                a: `De training duurt ${CITO_DURATION}. Uw kind oefent met het begrijpen van de vraag, het toepassen van een stappenplan en het controleren van het antwoord.`,
              },
              {
                q: 'Wat krijgt mijn kind mee naar huis?',
                a: 'Ieder kind krijgt een opgavenboekje en een ezelsbruggetjesboekje. De boekjes zitten bij de prijs in en zijn van uw kind.',
              },
              {
                q: 'Wat leert mijn kind precies?',
                a: 'Uw kind oefent met vragen zorgvuldig lezen, een aanpak kiezen en het antwoord controleren. We gebruiken stappenplannen en geheugensteuntjes om die aanpak te onthouden. De training biedt oefening en uitleg; we beloven geen bepaalde toetsscore.',
              },
              {
                q: 'Voor welke kinderen is de training bedoeld?',
                a: `${CITO_TARGET_GROUP}. Twijfelt u of de training passend is? Mail ons gerust, dan denken we met u mee.`,
              },
              {
                q: 'Is de training fysiek of online?',
                a: `${CITO_LOCATIONS}. De fysieke trainingen staan bij de beschikbare momenten. Voor een online training plannen we samen een moment; uw kind krijgt de boekjes dan vooraf toegestuurd.`,
              },
              {
                q: 'Hoe betaal ik?',
                a: `De investering is ${CITO_PRICE} ${CITO_PRICE_NOTE}. Na het invullen van uw gegevens controleert u het overzicht en betaalt u via Mollie met iDEAL, creditcard of Bancontact. Uw aanmelding wordt automatisch doorgestuurd zodra Mollie de betaling bevestigt.`,
              },
              {
                q: 'Kan ik kosteloos verzetten of annuleren?',
                a: `${CITO_CANCEL}. Laat het ons zo snel mogelijk weten, dan kijken we samen naar een ander moment.`,
              },
              {
                q: 'Hoe weet ik of mijn betaling is aangekomen?',
                a: 'Na het betalen keert u terug naar de website. Daar ziet u de betaalstatus. Zodra Mollie de betaling bevestigt, wordt uw aanmelding automatisch doorgestuurd. Heeft u betaald maar blijft de status onduidelijk? Mail ons met uw referentie.',
              },
            ].map((faq, i) => (
              <div key={faq.q} className="border border-gray-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-5 py-4 text-left flex justify-between items-center gap-4 bg-gray-50 hover:bg-white transition-colors"
                >
                  <span className="font-semibold text-gray-900">{faq.q}</span>
                  {openFaq === i ? <ChevronUp size={20} className="text-primary shrink-0" /> : <ChevronDown size={20} className="text-gray-500 shrink-0" />}
                </button>
                {openFaq === i && <div className="px-5 py-4 bg-white text-gray-600 leading-relaxed border-t border-gray-100">{faq.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ afsluitende cta */}
      <section className="py-16 bg-gradient-to-br from-indigo-900 to-primary text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-extrabold">Klaar om de Cito-toets met vertrouwen tegemoet te gaan?</h2>
          <p className="mt-3 text-indigo-100 text-lg">
            Boek een plek voor de training van {CITO_DURATION}. Uw kind leert de stappenplannen en krijgt beide boekjes mee.
          </p>
          <button
            type="button"
            onClick={goToForm}
            className="mt-8 inline-flex items-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-primary bg-white hover:bg-indigo-50 shadow-lg"
          >
            Kies je training <ArrowRight size={20} />
          </button>
          <p className="mt-6 text-indigo-100 text-sm">
            Vragen? Mail ons op{' '}
            <a className="underline font-semibold" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
            {WHATSAPP_LINK && (
              <>
                {' '}
                of stuur een bericht via{' '}
                <a className="underline font-semibold" href={WHATSAPP_LINK}>
                  WhatsApp
                </a>
              </>
            )}
          </p>
        </div>
      </section>

      {formInView && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-4 right-4 z-40 md:hidden bg-gray-900 text-white text-sm font-semibold px-4 py-2 rounded-full shadow-lg"
        >
          Naar boven
        </button>
      )}
    </CitoShell>
  );
};

export default CitoPage;

