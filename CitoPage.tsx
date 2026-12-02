import loainaFoto from './assets/loainafoto.jpeg';
import boekjesFoto from './assets/classlou-boekjes-3d.png';
import ezelVoorbeeld from './assets/ezelbruggetjes-begrijpend-lezen.jpg';
import opgavenVoorbeeld from './assets/cito-opgaven-voorbeeld.jpg';
import bijlesSfeer from './assets/bijles-sfeerbeeld.png';
import './CitoPage.css';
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
  MessageCircle,
  Search,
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
    {eyebrow && <p className="cito-eyebrow text-sm font-bold uppercase tracking-wider mb-2">{eyebrow}</p>}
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

  const formSectionRef = useRef<HTMLDivElement | null>(null);

  const nextSlot = CITO_TRAINING_SLOTS.find((slot) => !slot.full);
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
      showSiteMenu
      headerRight={
        <button
          type="button"
          onClick={goToDates}
          className="inline-flex items-center gap-2 bg-primary text-white font-bold px-5 py-2.5 rounded-full shadow-sm hover:bg-primaryHover transition-colors"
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
      <div className="classlou-cito">
      <section className="cito-marquee" aria-label="Inbegrepen bij de training">
        <div className="cito-marquee-window">
          <div id="cito-benefits-track" className="cito-marquee-track">
            {[0, 1].map((copy) => (
              <ul key={copy} className="cito-marquee-group" aria-hidden={copy === 1 ? true : undefined}>
                {['Nu afgeprijsd met 25% korting', 'Maximaal 6 kinderen', 'Persoonlijke uitleg', 'Ruimte voor vragen', `${CITO_DURATION} samen oefenen`, 'Twee boekjes mee naar huis', 'Handige ezelsbruggetjes', 'Inclusief hapje en drankje'].map((benefit) => (
                  <li key={benefit}><CheckCircle2 size={16} aria-hidden="true" />{benefit}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>
      {/* ------------------------------------------------ hero */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="cito-hero rounded-3xl border bg-white overflow-hidden">
          <div className="grid lg:grid-cols-2">
            <div className="p-6 sm:p-8 lg:p-10 self-center">
              <p className="text-sm font-bold text-primary">Cito- & doorstroomtoetstraining · groep 5–8</p>
              <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">{HERO_TITLE}</h1>
              <p className="mt-4 text-base text-gray-600 leading-relaxed">{HERO_INTRO}</p>
              <p className="mt-3 text-sm text-gray-500 leading-relaxed">Rustig de vraag lezen, weten waar je begint en zelf verder kunnen. Daar oefenen we samen mee, in een kleine groep met ruimte voor vragen.</p>
              <button type="button" onClick={goToDates} className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-bold rounded-xl text-white bg-primary hover:bg-primaryHover transition-colors">Bekijk data & beschikbaarheid <ArrowRight size={18} /></button>
              <a href="#aanpak" className="mt-4 block text-sm font-semibold text-primary underline underline-offset-4">Ontdek hoe we oefenen</a>
            </div>
            <figure className="cito-hero-photo flex flex-col justify-center p-5 sm:p-8 lg:p-6">
              <img src={bijlesSfeer} width="1536" height="1024" alt="Sfeerbeeld van een begeleider in een lila trui die een leerling rustig helpt bij het oefenen" fetchPriority="high" className="w-full h-auto rounded-2xl" />
              <figcaption className="cito-hero-caption mt-4 px-2"><p className="font-bold text-gray-900">De ruimte om het te begrijpen.</p><p className="mt-1 text-sm text-gray-600">Persoonlijke uitleg, samen oefenen en vragen durven stellen.</p></figcaption>
            </figure>
          </div>
          <div className="cito-facts grid sm:grid-cols-3 gap-5 border-t p-6 sm:px-8">
            <div className="flex gap-3"><CalendarCheck size={20} className="text-primary shrink-0 mt-1" /><div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Eerstvolgende training</p><p className="mt-1 font-bold text-gray-900">{nextSlot?.day ?? 'Nieuwe data volgen'}</p><p className="text-sm text-gray-600">{nextSlot ? `${nextSlot.time} · ${CITO_DURATION}` : 'Neem contact op voor de mogelijkheden'}</p><a href="#trainingsdata" className="mt-1 inline-block text-xs font-semibold text-primary underline underline-offset-2">Alle momenten & wachtlijst</a></div></div>
            <div className="flex gap-3"><MapPin size={20} className="text-primary shrink-0 mt-1" /><div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Waar</p><p className="mt-1 font-bold text-gray-900">{nextSlot?.location.split(',')[0] ?? 'Amsterdam Noord'}</p><p className="text-sm text-gray-600">{nextSlot?.location.split(',').slice(1).join(',').trim() || 'Bekijk de mogelijkheden bij de trainingsmomenten'}</p></div></div>
            <div className="flex gap-3"><Euro size={20} className="text-primary shrink-0 mt-1" /><div><p className="text-xs font-bold uppercase tracking-wide text-gray-500">Alles inbegrepen</p><p className="mt-1"><del className="mr-2 text-sm text-gray-400">€200</del><strong className="text-2xl text-primary">{CITO_PRICE}</strong><span className="ml-2 text-xs font-semibold text-orange-800">€50 voordeel</span></p><p className="text-sm text-gray-600">Training, beide boekjes,<br />een hapje en een drankje</p></div></div>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 text-xs sm:text-sm text-gray-500"><CheckCircle2 size={16} className="shrink-0 text-primary mt-0.5" />{CITO_CANCEL}</p>
      </section>

      {/* ------------------------------------------------ inschrijven */}
      <section id="inschrijven" className="cito-section cito-soft-section py-16 sm:py-20 scroll-mt-20" ref={formSectionRef}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <CitoSteps activeStep={0} />

          <div className="cito-booking rounded-3xl border p-6 sm:p-10">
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

      <section aria-label="De training in het kort" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div aria-label="Inbegrepen bij de training" className="mt-7 grid sm:grid-cols-3 gap-4">
            {[
              { icon: Users, title: 'Maximaal 6 kinderen', text: 'Een kleine klas met tijd voor persoonlijke uitleg en vragen.' },
              { icon: Clock, title: `${CITO_DURATION} samen oefenen`, text: 'De uitleg direct toepassen en de stappen zelf proberen.' },
              { icon: BookOpenCheck, title: 'Twee boekjes voor thuis', text: 'Een opgavenboekje en ezelsbruggetjes om op terug te vallen.' },
            ].map((card) => <div key={card.title} className="cito-benefit-card rounded-2xl border bg-white p-5"><card.icon size={22} className="text-primary mb-3" aria-hidden="true" /><h2 className="text-base font-bold text-gray-900">{card.title}</h2><p className="mt-2 text-sm text-gray-600 leading-relaxed">{card.text}</p></div>)}
        </div>
        <nav aria-label="Op deze pagina" className="cito-section-nav mt-7 flex flex-wrap gap-x-6 gap-y-3 rounded-xl border px-5 py-4 text-sm font-semibold text-gray-600">
          <a href="#voor-wie">Voor wie?</a><a href="#aanpak">Onze aanpak</a><a href="#materiaal">De boekjes</a><a href="#trainingsdata">Data & locatie</a><a href="#faq">Vragen van ouders</a>
        </nav>
      </section>

      <section id="voor-wie" className="cito-section max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid lg:grid-cols-5 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-2">
            <SectionHeading eyebrow="Herkenbaar?" title="Uw kind kan de stof, maar loopt vast op de vraag" intro="Soms zit de moeilijkheid in het kiezen van een eerste stap. Tijdens de training maken we die aanpak samen zichtbaar." />
            <p className="mt-4 text-sm text-gray-500 leading-relaxed">Voor {CITO_TARGET_GROUP.toLowerCase()}. Geef bij het aanmelden aan in welke groep uw kind zit en wat het lastig vindt.</p>
            <a href={`mailto:${CONTACT_EMAIL}?subject=Past%20de%20Cito-training%20bij%20mijn%20kind%3F`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">Bespreek wat uw kind nodig heeft <ArrowRight size={16} /></a>
          </div>
          <div className="lg:col-span-3 space-y-4">
            {[
              { icon: Search, title: '“Wat moet ik hier precies doen?”', text: 'We oefenen met de vraag rustig lezen en de belangrijke informatie herkennen. Uw kind leert eerst te bepalen wat het moet uitzoeken.' },
              { icon: Lightbulb, title: '“Ik weet niet waar ik moet beginnen.”', text: 'Een stappenplan maakt de volgorde duidelijk. We doen een aanpak voor en laten uw kind die daarna zelf toepassen.' },
              { icon: CheckCircle2, title: '“Ik ben klaar… maar klopt het ook?”', text: 'We nemen het controleren mee in het oefenen. Past het antwoord bij de vraag? En heeft uw kind alle informatie gebruikt?' },
            ].map((item) => <article key={item.title} className="cito-card flex items-start gap-4 rounded-2xl border bg-white p-5 sm:p-6"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-primary"><item.icon size={22} aria-hidden="true" /></span><div><h3 className="font-bold text-gray-900">{item.title}</h3><p className="mt-2 text-sm sm:text-base text-gray-600 leading-relaxed">{item.text}</p></div></article>)}
          </div>
        </div>
      </section>

      <section id="aanpak" className="cito-section cito-soft-section py-16 sm:py-20">
        <div id="leren" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl"><SectionHeading eyebrow="Zo werken we" title="Van samen begrijpen naar zelf proberen" intro="We maken de denkstappen duidelijk en geven uw kind de ruimte om ermee te oefenen. Fouten en vragen laten zien welke uitleg nog nodig is." /></div>
          <div className="mt-9 grid md:grid-cols-3 gap-5">
            {[
              { title: 'Samen begrijpen', text: 'We bekijken de vraag en leggen de aanpak stap voor stap uit. Uw kind kan aangeven waar het de draad kwijtraakt.' },
              { title: 'Zelf oefenen', text: 'Uw kind probeert de stappen in het opgavenboekje. We kijken mee en geven uitleg wanneer het vastloopt.' },
              { title: 'Thuis verder', text: 'Beide boekjes gaan mee naar huis. Zo kan uw kind de aanpak nog eens opzoeken en verder oefenen.' },
            ].map((item, index) => <article key={item.title} className="cito-step rounded-2xl border bg-white p-6 sm:p-7"><span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 font-bold text-primary">0{index + 1}</span><h3 className="mt-5 text-lg font-bold text-gray-900">{item.title}</h3><p className="mt-3 text-gray-600 leading-relaxed">{item.text}</p></article>)}
          </div>
          <div className="cito-example mt-8 grid lg:grid-cols-2 gap-6 lg:gap-10 rounded-3xl border p-6 sm:p-8">
            <div>
              <p className="cito-eyebrow text-xs font-bold uppercase tracking-wider">Een klein voorbeeld</p>
              <h3 className="mt-3 text-xl font-bold text-gray-900">Hoe wordt een vraag overzichtelijk?</h3>
              <p className="mt-3 text-gray-600 leading-relaxed">Bij een verhaalsom halen we eerst de gegevens uit de tekst. Daarna kiezen we een tussenstap en controleren we of het antwoord logisch is.</p>
              <p className="mt-3 text-sm text-gray-500">Een eenvoudig rekenvoorbeeld ter illustratie van de aanpak.</p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <p className="font-semibold text-gray-900 leading-relaxed">Drie schriften kosten samen €12. Elk schrift kost evenveel. Wat kosten vijf schriften?</p>
              <details className="cito-example-answer mt-5 border-t border-gray-100 pt-4">
                <summary className="cursor-pointer font-semibold text-primary">Bekijk de denkstappen</summary>
                <ol className="mt-4 space-y-3 text-sm text-gray-600 leading-relaxed list-decimal pl-5">
                  <li><strong className="text-gray-900">Begrijpen:</strong> we weten de prijs van drie schriften en zoeken de prijs van vijf.</li>
                  <li><strong className="text-gray-900">Oplossen:</strong> eerst één schrift: €12 ÷ 3 = €4. Daarna vijf: 5 × €4 = €20.</li>
                  <li><strong className="text-gray-900">Controleren:</strong> vijf schriften kosten meer dan drie; 3 × €4 geeft weer de bekende €12.</li>
                </ol>
              </details>
            </div>
          </div>
          <div className="mt-8"><button type="button" onClick={goToDates} className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3.5 font-bold text-white hover:bg-primaryHover">Bekijk de trainingsmomenten <ArrowRight size={18} /></button></div>
        </div>
      </section>

      <section aria-labelledby="begeleider" className="cito-section max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="cito-surface grid sm:grid-cols-5 gap-6 sm:gap-8 lg:gap-12 items-center rounded-3xl bg-white border p-6 sm:p-8">
          <img src={loainaFoto} alt="Loaina van The Classlou" width="955" height="1188" loading="lazy" className="sm:col-span-2 w-full max-w-sm h-auto rounded-2xl" />
          <div className="sm:col-span-3 min-w-0">
            <p className="cito-eyebrow text-sm font-bold uppercase tracking-wider">Maak kennis met The Classlou</p>
            <h2 id="begeleider" className="mt-2 text-2xl sm:text-3xl font-extrabold text-gray-900">Hoi, ik ben Loaina</h2>
            <p className="mt-3 text-gray-600 leading-relaxed">Ik heb een vwo-achtergrond met een bèta-dubbelprofiel en geef sinds de derde klas bijles. Bij The Classlou staat begrijpelijke uitleg centraal: stap voor stap oefenen en ruimte om vragen te stellen.</p>
            <p className="mt-3 text-gray-600 leading-relaxed">Twijfelt u of deze training past bij uw kind? Vertel ons in welke groep uw kind zit en waar het tegenaan loopt.</p>
            <a href={`mailto:${CONTACT_EMAIL}?subject=Past%20de%20Cito-training%20bij%20mijn%20kind%3F`} className="mt-4 inline-flex items-center gap-2 font-semibold text-primary underline underline-offset-4"><Mail size={18} /> Stel je vraag over de training</a>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ materialen */}
      <section id="materiaal" className="cito-section cito-soft-section py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="De materialen"
            title="Ook na de training iets om op terug te vallen"
            intro="Uw kind oefent tijdens de training én gaat verder met materiaal waarmee het thuis zelfstandig aan de slag kan."
          />
          <div className="mt-9 grid lg:grid-cols-2 gap-6 lg:gap-9 items-center">
          <figure>
            <img src={boekjesFoto} width="1536" height="1024" alt="3D-impressie van het The Classlou opgavenboekje en ezelbruggetjesboekje met de originele covers voor groep 7" loading="lazy" className="w-full h-auto rounded-2xl border border-gray-200 shadow-md" />
            <figcaption className="mt-3 text-sm text-center text-gray-600">Het opgavenboekje en het ezelbruggetjesboekje · impressie groep 7 · beide inbegrepen</figcaption>
          </figure>
          <div className="space-y-5">
            <article className="cito-surface rounded-2xl border p-6">
              <div className="flex items-center gap-3"><BookOpenCheck size={23} className="shrink-0 text-primary" aria-hidden="true" /><h3 className="text-xl font-bold text-gray-900">Het opgavenboekje</h3></div>
              <ul className="mt-4 space-y-3 text-sm">
                <Bullet>Opgaven om de uitgelegde stappen direct toe te passen.</Bullet>
                <Bullet>Zelf oefenen met het lezen, oplossen en controleren van een vraag.</Bullet>
                <Bullet>Na de training thuis verder met hetzelfde materiaal.</Bullet>
              </ul>
            </article>
            <article className="cito-surface rounded-2xl border p-6">
              <div className="flex items-center gap-3"><Lightbulb size={23} className="shrink-0 text-primary" aria-hidden="true" /><h3 className="text-xl font-bold text-gray-900">Het ezelsbruggetjesboekje</h3></div>
              <ul className="mt-4 space-y-3 text-sm">
                <Bullet>Korte geheugensteuntjes bij de stappenplannen.</Bullet>
                <Bullet>De aanpak opnieuw opzoeken wanneer uw kind even vastloopt.</Bullet>
                <Bullet>Handig om de uitleg voor een toets nog eens door te nemen.</Bullet>
              </ul>
            </article>
          </div>
          </div>
          <div className="mt-8 grid md:grid-cols-2 gap-4 items-start">
            <details className="cito-surface rounded-2xl border p-5 sm:p-6">
              <summary className="cursor-pointer font-semibold text-primary">Bekijk het ezelsbruggetjesboekje van binnen</summary>
              <p className="mt-3 text-sm text-gray-600">Begrijpend lezen: een geheugensteuntje, uitleg, voorbeeld, valkuil en een oefening om zelf te proberen. Voorbeeld uit groep 7.</p>
              <a href={ezelVoorbeeld} target="_blank" rel="noreferrer" className="mt-4 block text-sm font-semibold text-primary underline underline-offset-4">
                <img src={ezelVoorbeeld} width="1273" height="1800" alt="Voorbeeldpagina Begrijpend lezen: bewijs woont in de tekst, met aanpak, voorbeeld en oefening" loading="lazy" className="mb-3 w-full h-auto rounded-lg border border-gray-100" />
                Open de pagina op groot formaat
              </a>
            </details>
            <details className="cito-surface rounded-2xl border p-5 sm:p-6">
              <summary className="cursor-pointer font-semibold text-primary">Bekijk een pagina met Cito-opgaven</summary>
              <p className="mt-3 text-sm text-gray-600">Vijf meerkeuzevragen over spelling uit het opgavenboekje voor groep 7. Zo ziet het oefenen er in het boekje uit.</p>
              <a href={opgavenVoorbeeld} target="_blank" rel="noreferrer" className="mt-4 block text-sm font-semibold text-primary underline underline-offset-4">
                <img src={opgavenVoorbeeld} width="1308" height="1800" alt="Voorbeeld Cito-opgaven groep 7: vijf spellingvragen met antwoordmogelijkheden A tot en met D" loading="lazy" className="mb-3 w-full h-auto rounded-lg border border-gray-100" />
                Open de pagina op groot formaat
              </a>
            </details>
          </div>
          <p className="mt-6 text-center text-gray-600">Beide boekjes, een hapje en een drankje zitten bij de prijs in. Uw kind neemt de boekjes na de training mee naar huis.</p>
        </div>
      </section>

      {/* ------------------------------------------------ praktisch */}
      <section id="praktisch" className="cito-section py-16 sm:py-20">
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
              <div key={item.label} className="cito-card rounded-2xl border p-5 sm:p-6">
                <div className="flex items-center gap-2 text-primary font-semibold text-sm uppercase tracking-wide">
                  {item.icon} {item.label}
                </div>
                <p className="mt-2 text-gray-800 leading-relaxed">{item.value}</p>
              </div>
            ))}
          </div>

          <div id="trainingsdata" className="cito-dates mt-12 rounded-3xl border p-5 sm:p-8 scroll-mt-24">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <CalendarCheck className="text-primary" size={22} /> Beschikbare trainingsmomenten
            </h3>
            <p className="mt-2 text-gray-600">Kies één training van 3 uur. Locatie: Antoniushuis Noord, Kamperfoelieweg 207, Amsterdam.</p>
            <ul className="mt-5 grid sm:grid-cols-2 gap-3">
              {CITO_TRAINING_SLOTS.map((s) => (
                <li key={s.id} className="cito-date-card rounded-2xl border p-4 sm:p-5 flex items-start gap-3">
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

      {/* ------------------------------------------------ faq */}
      <section id="faq" className="cito-section py-16 sm:py-20">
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
              <div key={faq.q} className="cito-faq-item border rounded-2xl overflow-hidden">
                <button
                  type="button"
                  id={`faq-question-${i}`}
                  aria-expanded={openFaq === i}
                  aria-controls={`faq-answer-${i}`}
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full px-5 py-4 text-left flex justify-between items-center gap-4 bg-gray-50 hover:bg-white transition-colors"
                >
                  <span className="font-semibold text-gray-900">{faq.q}</span>
                  {openFaq === i ? <ChevronUp size={20} className="text-primary shrink-0" /> : <ChevronDown size={20} className="text-gray-500 shrink-0" />}
                </button>
                <div id={`faq-answer-${i}`} aria-labelledby={`faq-question-${i}`} hidden={openFaq !== i} className="px-5 py-4 bg-white text-gray-600 leading-relaxed border-t border-gray-100">{faq.a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ afsluitende cta */}
      <section className="cito-section px-4 sm:px-6 lg:px-8 pb-16">
        <div className="cito-surface max-w-6xl mx-auto rounded-3xl border p-7 sm:p-12 text-center">
          <p className="cito-eyebrow text-sm font-bold uppercase tracking-wider mb-3">Samen een volgende stap</p>
          <h2 className="max-w-2xl mx-auto text-2xl sm:text-3xl font-extrabold">Geef uw kind de ruimte om met vertrouwen te oefenen</h2>
          <p className="mt-4 max-w-xl mx-auto text-gray-600 text-lg leading-relaxed">
            Boek een plek voor de training van {CITO_DURATION}. Uw kind leert de stappenplannen en krijgt beide boekjes mee.
          </p>
          <button
            type="button"
            onClick={goToForm}
            className="mt-7 inline-flex items-center gap-2 px-7 py-3.5 font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-md"
          >
            Kies je training <ArrowRight size={20} />
          </button>
          <p className="mt-6 text-gray-600 text-sm leading-relaxed">
            Vragen? Mail ons op{' '}
            <a className="underline font-semibold text-primary" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
            {WHATSAPP_LINK && (
              <>
                {' '}
                of stuur een bericht via{' '}
                <a className="inline-flex items-center gap-1 underline font-semibold text-primary" href={WHATSAPP_LINK}>
                  <MessageCircle size={14} aria-hidden="true" /> WhatsApp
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
      </div>
    </CitoShell>
  );
};

export default CitoPage;
