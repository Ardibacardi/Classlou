import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  GraduationCap, 
  Users, 
  Video, 
  MapPin, 
  CheckCircle2, 
  Menu, 
  X, 
  Star, 
  ChevronDown, 
  ChevronUp,
  Mail,
  Phone,
  Instagram,
  Send,
  ArrowRight,
  MessageCircle
} from 'lucide-react';
import { NAV_LINKS, REVIEWS, FAQS, SUBJECTS, LEVELS_INFO, FEATURES } from './constants';
import { FormData } from './types';
import loainaFoto from "./assets/loainafoto.jpeg";
import { WHATSAPP_LINK } from './citoConfig';
import boekjesFoto from "./assets/classlou-boekjes-3d.png";
import bijlesSfeer from "./assets/bijles-pexels-andrea.jpg";

function App() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);
  const [activeSection, setActiveSection] = useState('');
  const [formData, setFormData] = useState<FormData>({
    studentFirstName: '',
    studentLastName: '',
    parentFirstName: '',
    parentLastName: '',
    email: '',
    phone: '',
    address: '',
    postalCode: '',
    city: '',
    schoolInfo: '',
    subjects: '',
    locaPreference: '',
    typePreference: '',
    availability: '',
    time: '', 
    comments: ''
  });
  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  useEffect(() => {
    const scrollToHash = () => {
      const hash = window.location.hash;
      if (!hash) return;
  
      const id = hash.replace("#", "");
      const el = document.getElementById(id);
      if (!el) return;
  
      // give React a moment to render the section
      setTimeout(() => {
        el.scrollIntoView({ behavior: "smooth" });
      }, 100);
    };
  
    scrollToHash();
    window.addEventListener("hashchange", scrollToHash);
    return () => window.removeEventListener("hashchange", scrollToHash);
  }, []);

  // Scroll Spy to update active navigation link
  useEffect(() => {
    const handleScroll = () => {
      const sections = NAV_LINKS.map(link => link.href.substring(1));
      
      let current = '';
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          // Check if section is somewhat in view (top third of screen)
          if (rect.top <= 150 && rect.bottom >= 150) {
            current = '#' + section;
          }
        }
      }
      if (current !== activeSection) {
        setActiveSection(current);
      }
      
    };

    

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeSection]);

  useEffect(() => {
    const root = document.querySelector('.classlou-home');
    if (!root || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const elements = root.querySelectorAll('[data-reveal]');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    root.classList.add('home-motion');
    elements.forEach((element) => observer.observe(element));
    return () => { observer.disconnect(); root.classList.remove('home-motion'); };
  }, []);

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus('submitting');
    
    try {
      // Using FormSubmit.co for backend-less email submission
      const response = await fetch("https://formsubmit.co/ajax/theclasslou@gmail.com", {
        method: "POST",
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          _subject: `Nieuwe Bijles Aanmelding: ${formData.studentFirstName} ${formData.studentLastName}`,
          _template: "table", // Formats email as a nice table
          ...formData
        })
      });

      if (response.ok) {
        window.location.href = "/succes.html";
        return;
      } else {
        console.error("Submission failed");
        setFormStatus('error');
      }
    } catch (error) {
      console.error("Error:", error);
      setFormStatus('error');
    }
  };

  return (
    <div className="classlou-home min-h-screen bg-background text-gray-800 font-sans">
      <style>{`
        .classlou-home { background: radial-gradient(ellipse at 10% 3%, #e9e5ff 0, transparent 30%), radial-gradient(ellipse at 95% 10%, #fff0df 0, transparent 25%), #f8f9fd; }
        .classlou-home #home > div:first-child { border-color: #ddd6fe; box-shadow: 0 24px 70px -35px #4c1d9560, 0 2px 8px #312e8108; }
        .classlou-home #home h1 { color: #242046; }
        .classlou-home #home h1 span { background: linear-gradient(110deg, #3730a3, #7c3aed 65%, #a855f7); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .home-portrait { position: relative; isolation: isolate; overflow: hidden; background: linear-gradient(135deg, #ddd6fe, #eeeaff 52%, #ffedd5); }
        .home-portrait::before, .home-portrait::after { content: ''; position: absolute; z-index: -1; width: 280px; height: 280px; border-radius: 50%; pointer-events: none; }
        .home-portrait::before { top: -100px; right: -80px; background: #8b5cf62b; box-shadow: 0 0 80px #8b5cf625; animation: classlou-glow 14s ease-in-out infinite alternate; }
        .home-portrait::after { bottom: -150px; left: -100px; width: 380px; height: 380px; border: 1px solid #ffffffa6; box-shadow: 0 0 0 38px #ffffff35, 0 0 0 76px #ffffff20; }
        .home-portrait img { box-shadow: 0 18px 45px -22px #312e8180; border: 1px solid #ffffffb3; }
        .classlou-home #home a:first-child, .classlou-home #home a[href='#aanbod'] { box-shadow: 0 8px 22px -10px #4f46e5a0; }
        .classlou-home a, .classlou-home button { transition: background-color .25s, box-shadow .25s, transform .25s; }
        .home-offer { position: relative; box-shadow: 0 10px 28px -20px #312e8170; transition: transform .3s ease, box-shadow .3s ease; }
        .home-offer::before { content: ''; height: 3px; position: absolute; top: 0; left: 24px; right: 24px; border-radius: 0 0 10px 10px; background: linear-gradient(90deg, #4f46e5, #a78bfa); }
        .home-offer:nth-child(2) { background: linear-gradient(150deg, #fff, #fff7ed); border-color: #fed7aa; }
        .home-offer:nth-child(2)::before { background: linear-gradient(90deg, #fb923c, #fdba74); }
        .home-offer:nth-child(3) { background: linear-gradient(150deg, #eeeaff, #faf5ff); }
        .classlou-home #about { background: linear-gradient(135deg, #fff 25%, #f0edff); }
        .classlou-home #services { background: linear-gradient(180deg, #f8f9fd, #eeebff); }
        .classlou-home #rates { background: linear-gradient(135deg, #fff, #faf7ff); }
        .classlou-home #contact { background: linear-gradient(135deg, #fff, #fff7ed); }
        .classlou-home [id] { scroll-margin-top: 88px; }
        .home-motion [data-reveal] { opacity: 0; transform: translateY(18px); transition: opacity .65s ease, transform .65s ease; }
        .home-motion [data-reveal].is-visible { opacity: 1; transform: translateY(0); }
        @keyframes classlou-glow { to { transform: translate(-35px, 30px) scale(1.12); } }
        @media (hover: hover) { .home-offer:hover { transform: translateY(-5px); box-shadow: 0 20px 38px -22px #4c1d9580; } }
        @media (prefers-reduced-motion: reduce) { .home-portrait::before { animation: none; } .classlou-home *, .classlou-home *::before { transition: none !important; scroll-behavior: auto !important; } .home-motion [data-reveal] { opacity: 1; transform: none; } }
      `}</style>
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-md shadow-sm z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex-shrink-0 flex items-center cursor-pointer" onClick={() => window.scrollTo(0,0)}>
              <span className="text-2xl font-bold text-primary">The Classlou</span>
            </div>
            
            {/* Desktop Menu */}
            <div className="hidden lg:flex space-x-6">
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === link.href;
                const isButton = link.label === 'Inschrijven';
                
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    className={`text-sm font-medium transition-all duration-200 
                      ${isButton 
                        ? 'bg-primary text-white px-4 py-2 rounded-full hover:bg-primaryHover hover:scale-105 shadow-md' 
                        : isActive 
                          ? 'text-primary border-b-2 border-primary pb-1' 
                          : 'text-gray-600 hover:text-primary'
                      }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </div>

            {/* Mobile Menu Button */}
            <div className="lg:hidden flex items-center">
              <button
                aria-label={isMenuOpen ? 'Menu sluiten' : 'Menu openen'}
                aria-expanded={isMenuOpen}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-gray-600 hover:text-primary focus:outline-none p-2"
              >
                {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden bg-white shadow-lg border-t animate-fade-in">
            <div className="px-4 pt-2 pb-6 space-y-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={() => setIsMenuOpen(false)}
                  className={`block px-3 py-3 rounded-md text-base font-medium transition-colors
                    ${link.label === 'Inschrijven' 
                    ? 'bg-primary text-white text-center mt-4 shadow-md' 
                    : 'text-gray-700 hover:text-primary hover:bg-gray-50'
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section id="home" className="pt-24 sm:pt-28 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
        <div className="grid lg:grid-cols-2 overflow-hidden rounded-3xl bg-white border border-indigo-100 shadow-sm">
          <div className="p-6 sm:p-10 lg:p-12 self-center">
            <p className="text-sm font-bold text-primary mb-4">The Classlou · bijles met aandacht</p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">Meer begrijpen.<br /><span className="text-primary">Met vertrouwen verder.</span></h1>
            <p className="mt-5 text-base sm:text-lg text-gray-600 leading-relaxed">Loopt je kind vast op school? Samen maken we de lesstof overzichtelijk, oefenen we stap voor stap en bouwen we aan meer zelfvertrouwen.</p>
            <p className="mt-3 text-sm text-gray-500">Bijles voor vmbo, havo en vwo · Cito- en doorstroomtoetstraining voor groep 5–8</p>
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <a href="#aanbod" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primaryHover text-white font-bold px-6 py-3.5 transition-colors">Vind passende begeleiding <ArrowRight size={18} /></a>
              <a href="#contact" className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-100 text-primary font-semibold px-5 py-3.5 hover:bg-indigo-50 transition-colors">Stel je vraag <Mail size={18} /></a>
            </div>
          </div>
          <figure className="home-portrait bg-indigo-50 p-6 sm:p-8 flex flex-col items-center justify-center">
            <img src={bijlesSfeer} alt="Sfeerbeeld van een kind dat met persoonlijke uitleg samen met een begeleider oefent" width="1125" height="750" fetchPriority="high" className="w-full h-auto rounded-2xl" />
            <figcaption className="mt-4 text-center"><p className="font-bold text-primary">Samen oefenen. Stap voor stap verder.</p><p className="mt-1 text-sm text-gray-600">Duidelijke uitleg, geduld en ruimte voor vragen.</p><a href="https://www.pexels.com/photo/focused-students-doing-homework-at-home-3769995/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs text-gray-500 underline underline-offset-2">Sfeerfoto: Andrea Piacquadio / Pexels</a></figcaption>
          </figure>
        </div>
        <ul className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-3">
          {FEATURES.map((feature, idx) => <li key={idx} className="inline-flex items-center gap-2 text-sm text-gray-600"><CheckCircle2 size={16} className="text-primary shrink-0" />{feature}</li>)}
        </ul>
      </section>

      <section id="aanbod" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 scroll-mt-24">
        <div className="mb-6"><p className="text-sm font-bold text-secondary uppercase tracking-wide">Wat past bij jouw kind?</p><h2 className="mt-2 text-2xl sm:text-3xl font-bold text-gray-900">Kies de begeleiding die nodig is</h2></div>
        <div className="grid md:grid-cols-3 gap-5">
          <article data-reveal className="home-offer rounded-2xl border border-indigo-100 bg-white p-6 flex flex-col">
            <BookOpen size={28} className="text-primary mb-5" /><h3 className="text-xl font-bold text-gray-900">Bijles op maat</h3>
            <p className="mt-3 text-gray-600 leading-relaxed">Extra uitleg bij een lastig vak, overzicht in de lesstof en oefenen in het tempo van de leerling.</p>
            <p className="mt-4 text-sm font-semibold text-primary">Vmbo · havo · vwo</p>
            <a href="#services" className="mt-auto pt-6 inline-flex items-center gap-2 text-primary font-bold underline underline-offset-4">Bekijk de bijlessen <ArrowRight size={16} /></a>
          </article>
          <article data-reveal className="home-offer rounded-2xl border border-indigo-100 bg-white p-6 flex flex-col">
            <GraduationCap size={28} className="text-primary mb-5" /><h3 className="text-xl font-bold text-gray-900">Toets- & examenvoorbereiding</h3>
            <p className="mt-3 text-gray-600 leading-relaxed">Gericht aan de slag met samenvattingen, oefenopgaven en oude examens. Met aandacht voor wat nog lastig is.</p>
            <p className="mt-4 text-sm font-semibold text-primary">Structuur, uitleg en samen oefenen</p>
            <a href="#contact" className="mt-auto pt-6 inline-flex items-center gap-2 text-primary font-bold underline underline-offset-4">Bespreek de mogelijkheden <ArrowRight size={16} /></a>
          </article>
          <article data-reveal className="home-offer rounded-2xl border border-indigo-200 bg-indigo-50 overflow-hidden flex flex-col">
            <img src={boekjesFoto} alt="De twee Classlou-boekjes voor de Cito-training" width="1536" height="1024" loading="lazy" className="w-full h-40 object-cover" />
            <div className="p-6 flex flex-col flex-1"><h3 className="text-xl font-bold text-gray-900">Cito- & doorstroomtoets</h3><p className="mt-3 text-gray-600 leading-relaxed">Een training van 3 uur, met maximaal 6 kinderen en twee boekjes om thuis verder te oefenen.</p><p className="mt-4 text-sm font-semibold text-primary">Groep 5–8 · Amsterdam Noord</p><a href="/cito.html" className="mt-auto pt-6 inline-flex items-center gap-2 text-primary font-bold underline underline-offset-4">Bekijk de training <ArrowRight size={16} /></a></div>
          </article>
        </div>
        <p className="mt-5 text-sm text-gray-500">Twijfel je over de juiste keuze? <a href="#contact" className="text-primary font-semibold underline underline-offset-4">Vertel waar je kind tegenaan loopt.</a></p>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-reveal className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Het gezicht achter The Classlou</h2>
            <p className="mt-4 text-lg text-gray-600">Persoonlijke begeleiding begint met weten bij wie je terechtkomt.</p>
          </div>

          <div className="space-y-24">
      {/* Person 1: Loaina */}
      <div data-reveal className="grid md:grid-cols-2 gap-12 items-center">
        <div className="relative group">
          <div className="max-w-sm mx-auto aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl border-4 border-white group-hover:shadow-primary/20 transition-shadow duration-500">
            <img
              src={loainaFoto}
              alt="Loaina"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute -bottom-6 -right-6 bg-secondary p-6 rounded-xl shadow-xl hidden md:block transform rotate-3 transition-transform group-hover:rotate-0">
            <p className="text-white font-bold text-lg">"Geduldig & Helder"</p>
          </div>
        </div>

        <div>
          <h3 className="text-xl text-primary font-semibold mb-4">
            Hoi, ik ben Loaina!
          </h3>
          <p className="text-gray-600 mb-4 leading-relaxed text-lg">
          Ik heb een VWO beta dubbelprofiel achtergrond en geef al sinds de derde klas
          bijles in alle vakken. Voor mij is kennis delen
          een krachtige manier om anderen te helpen. Het
          bijdragen aan de maatschappij en het onderstrepen
          van het belang van educatie staan voorop in mijn
          motivatie.
          </p>
          <p className="text-gray-600 mb-8 leading-relaxed text-lg">
          Samen bouwen we aan een omgeving
          waarin kennis wordt gedeeld en versterkt.
          </p>
          <blockquote className="border-l-4 border-secondary pl-6 italic text-gray-800 bg-orange-50 py-4 pr-4 rounded-r-lg shadow-sm">
            "Ik help graag leerlingen om hun cijfers te verbeteren en weer grip
            te krijgen op school."
          </blockquote>
        </div>
      </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-reveal className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Diensten & Bijlessen</h2>
            <p className="mt-4 text-lg text-gray-600">Voor elk niveau en elk doel een passende oplossing.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 mb-12">
            {/* Subjects */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center mb-6 text-primary">
                <BookOpen size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Vakken</h3>
              <ul className="space-y-3">
                {SUBJECTS.map((subject) => (
                  <li key={subject.name} className="flex items-center text-gray-600">
                    <span className="w-2 h-2 bg-secondary rounded-full mr-3"></span>
                    {subject.name}
                  </li>
                ))}
              </ul>
            </div>

            {/* Levels */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mb-6 text-secondary">
                <GraduationCap size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Niveaus</h3>
              <ul className="space-y-3">
                {LEVELS_INFO.map((level) => (
                  <li key={level} className="flex items-center text-gray-600">
                    <span className="w-2 h-2 bg-primary rounded-full mr-3"></span>
                    {level}
                  </li>
                ))}
              </ul>
            </div>

            {/* Method */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mb-6 text-green-600">
                <CheckCircle2 size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Werkwijze</h3>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-start">
                  <CheckCircle2 size={18} className="mr-2 mt-1 text-green-500 shrink-0" />
                  <span>Intakegesprek & Doelen bepalen</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 size={18} className="mr-2 mt-1 text-green-500 shrink-0" />
                  <span>Wekelijkse of flexibele lessen</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 size={18} className="mr-2 mt-1 text-green-500 shrink-0" />
                  <span>Toets- en examenvoorbereiding</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle2 size={18} className="mr-2 mt-1 text-green-500 shrink-0" />
                  <span>1-op-1 of in kleine groepjes</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="flex items-center p-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-primary/30 transition-colors">
              <Video className="text-primary mr-4" size={32} />
              <div>
                <h4 className="font-bold text-lg">Online Bijles</h4>
                <p className="text-gray-600 text-sm">Via Teams of Zoom, vanuit je eigen huis.</p>
              </div>
            </div>
            <div className="flex items-center p-6 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-secondary/30 transition-colors">
              <MapPin className="text-secondary mr-4" size={32} />
              <div>
                <h4 className="font-bold text-lg">Fysiek Bijles</h4>
                <p className="text-gray-600 text-sm">Op locatie in regio Amsterdam.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Rates Section */}
      <section id="rates" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div data-reveal className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900">Tarieven</h2>
            <p className="mt-4 text-lg text-gray-600">Heldere prijzen, geen verrassingen.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mb-12">
            {/* 1-on-1 */}
            <div className="relative bg-gray-50 p-8 rounded-2xl border border-gray-200 hover:border-secondary/30 hover:shadow-lg transition-all duration-300">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">1-op-1 Bijles</h3>
              <p className="text-gray-500 mb-6">Maximale persoonlijke aandacht</p>
              <div className="flex items-baseline mb-8">
                <span className="text-5xl font-extrabold text-gray-900">€55</span>
                <span className="text-gray-500 ml-2 font-medium">/ uur</span>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center text-gray-600">
                  <CheckCircle2 size={20} className="text-secondary mr-3 flex-shrink-0" />
                  Volledige focus op de leerling
                </li>
                <li className="flex items-center text-gray-600">
                  <CheckCircle2 size={20} className="text-secondary mr-3 flex-shrink-0" />
                  Tempo aangepast aan niveau
                </li>
                <li className="flex items-center text-gray-600">
                  <CheckCircle2 size={20} className="text-secondary mr-3 flex-shrink-0" />
                  Fysiek of Online (zelfde prijs)
                </li>
              </ul>
              <a href="#register" className="block w-full text-center bg-white text-gray-900 font-bold py-4 rounded-xl border border-gray-200 hover:bg-white hover:shadow-md transition-all">
              Kies 1-op-1
              </a>
            </div>

            {/* Group */}
              <div className="relative bg-white p-8 rounded-2xl shadow-2xl border-2 border-primary/10 ring-1 ring-primary/5 transform hover:-translate-y-1 transition-all duration-300">
              <div className="absolute top-0 right-0 bg-primary text-white text-xs font-bold px-4 py-2 rounded-bl-xl rounded-tr-xl uppercase tracking-wide shadow-md">
                Meest Gekozen
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Groepsbijles</h3>
              <p className="text-gray-500 mb-6">Leren met studiegenoten (max 3-6)</p>
              <div className="flex items-baseline mb-8">
                <span className="text-5xl font-extrabold text-gray-900">€20</span>
                <span className="text-gray-500 ml-2 font-medium">/ uur p.p.</span>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center text-gray-700 font-medium">
                  <CheckCircle2 size={20} className="text-primary mr-3 flex-shrink-0" />
                  Samen leren en motiveren
                </li>
                <li className="flex items-center text-gray-700 font-medium">
                  <CheckCircle2 size={20} className="text-primary mr-3 flex-shrink-0" />
                  Voordeliger tarief
                </li>
                <li className="flex items-center text-gray-700 font-medium">
                  <CheckCircle2 size={20} className="text-primary mr-3 flex-shrink-0" />
                  Fysiek of Online 
                </li>
              </ul>
              <a href="#register" className="block w-full text-center bg-primary text-white font-bold py-4 rounded-xl hover:bg-primaryHover transition-colors shadow-lg shadow-primary/20">
              Kies Groep
              </a>
            </div>

            {/* Examen training */}
            <div className="relative bg-gray-50 p-8 rounded-2xl border border-gray-200 hover:border-secondary/30 hover:shadow-lg transition-all duration-300">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Examen Training</h3>
              <p className="text-gray-500 mb-6">Gericht. Effectief. Resultaat.</p>
              <div className="flex items-baseline mb-8">
                <span className="text-5xl font-extrabold text-gray-900">€250</span>
                <span className="text-gray-500 ml-2 font-medium">/ training</span>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center text-gray-600">
                  <CheckCircle2 size={20} className="text-secondary mr-3 flex-shrink-0" />
                  Gericht oefenen met echte examenopgaven
                </li>
                <li className="flex items-center text-gray-600">
                  <CheckCircle2 size={20} className="text-secondary mr-3 flex-shrink-0" />
                  Slimme strategieën voor hogere scores
                </li>
                <li className="flex items-center text-gray-600">
                  <CheckCircle2 size={20} className="text-secondary mr-3 flex-shrink-0" />
                  Persoonlijke uitleg van lastige stof
                </li>
              </ul>
              <a href="#register" className="block w-full text-center bg-white text-gray-900 font-bold py-4 rounded-xl border border-gray-200 hover:bg-white hover:shadow-md transition-all">
                Kies Examen Training
              </a>
            </div>
            
               
{/* Cito Training */}
            <div className="relative bg-white p-8 rounded-2xl shadow-2xl border-2 border-primary/10 ring-1 ring-primary/5 transform hover:-translate-y-1 transition-all duration-300">
              <div className="absolute top-0 right-0 bg-primary text-white text-xs font-bold px-4 py-2 rounded-bl-xl rounded-tr-xl uppercase tracking-wide shadow-md">
              Meest Gekozen
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Cito Training</h3>
              <p className="text-gray-500 mb-6">Met vertrouwen naar de Cito-toets</p>
              <div className="flex items-baseline mb-8">
                <span className="text-5xl font-extrabold text-gray-900">€150</span>
                <span className="text-gray-500 ml-2 font-medium">/ training</span>
              </div>
              <ul className="space-y-4 mb-8">
                <li className="flex items-center text-gray-700 font-medium">
                  <CheckCircle2 size={20} className="text-primary mr-3 flex-shrink-0" />
                  Oefenen met Cito vragen
                </li>
                <li className="flex items-center text-gray-700 font-medium">
                  <CheckCircle2 size={20} className="text-primary mr-3 flex-shrink-0" />
                  Focus op taal en rekenen
                </li>
                <li className="flex items-center text-gray-700 font-medium">
                  <CheckCircle2 size={20} className="text-primary mr-3 flex-shrink-0" />
                  Praktische toetstips en zelfvertrouwen
                </li>
              </ul>
              <a href="/cito.html" className="block w-full text-center bg-primary text-white font-bold py-4 rounded-xl hover:bg-primaryHover transition-colors shadow-lg shadow-primary/20">
                Kies Cito Training
              </a>
            </div>


          </div>

          <div className="bg-indigo-50 rounded-xl p-6 max-w-4xl mx-auto">
            <h4 className="font-bold text-primary mb-3">Handig om te weten:</h4>
            <ul className="grid md:grid-cols-3 gap-4 text-sm text-gray-700">
              <li className="flex items-center"><span className="w-2 h-2 bg-secondary rounded-full mr-2 flex-shrink-0"></span>Betaling via Tikkie, Bank of Contant</li>
              <li className="flex items-center"><span className="w-2 h-2 bg-secondary rounded-full mr-2 flex-shrink-0"></span>Strippenkaarten beschikbaar</li>
              <li className="flex items-center"><span className="w-2 h-2 bg-secondary rounded-full mr-2 flex-shrink-0"></span>Gratis annuleren tot 48u vooraf</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Reviews Section */}
      <section id="reviews" className="py-20 bg-gradient-to-br from-indigo-900 to-primary text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12">Ervaringen</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {REVIEWS.map((review) => (
              <div key={review.id} className="bg-white/10 backdrop-blur-lg p-8 rounded-2xl border border-white/20 hover:bg-white/20 transition-colors">
                <div className="flex text-secondary mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={16} fill="currentColor" />
                  ))}
                </div>
                <p className="text-lg italic mb-6 leading-relaxed">"{review.text}"</p>
                <p className="font-bold text-indigo-200 flex items-center">
                  <div className="w-8 h-8 bg-indigo-400/30 rounded-full flex items-center justify-center mr-3 text-sm">
                    {review.author.charAt(0)}
                  </div>
                  {review.author}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-900">Veelgestelde Vragen</h2>
          <div className="space-y-4">
            {FAQS.map((faq, index) => (
              <div key={index} className="border border-gray-200 rounded-xl overflow-hidden hover:border-primary/30 transition-colors">
                <button
                  className="w-full px-6 py-5 text-left flex justify-between items-center bg-gray-50 hover:bg-white transition-all"
                  onClick={() => toggleFAQ(index)}
                >
                  <span className="font-semibold text-gray-900">{faq.question}</span>
                  {openFAQ === index ? <ChevronUp size={20} className="text-primary" /> : <ChevronDown size={20} className="text-gray-500" />}
                </button>
                {openFAQ === index && (
                  <div className="px-6 py-5 bg-white text-gray-600 border-t border-gray-100 leading-relaxed animate-fade-in">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Registration Section */}
      <section id="register" className="py-20 bg-gray-50">
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12 border border-gray-100">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold text-gray-900">Inschrijven</h2>
        <p className="mt-2 text-gray-600">
          Vul het formulier in, dan neem ik zo snel mogelijk contact op.
        </p>
      </div>

      {formStatus === 'error' ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center animate-fade-in mb-6">
          <p className="text-red-800 font-bold mb-2">
            Er ging iets mis bij het versturen.
          </p>
          <p className="text-red-600 mb-4">
            Probeer het opnieuw of stuur direct een mail.
          </p>

          <div className="flex gap-4 justify-center">
            <button
              onClick={() => setFormStatus('idle')}
              className="px-4 py-2 bg-white border border-red-200 text-red-700 rounded-lg"
            >
              Probeer opnieuw
            </button>

            <a
              href={`mailto:theclasslou@gmail.com?subject=Aanmelding via Website&body=${encodeURIComponent(
                "Ik wil me graag aanmelden. " + JSON.stringify(formData)
              )}`}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Open Mail App
            </a>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">

          {/* STUDENT */}
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Voornaam Leerling *
              </label>
              <input
                type="text"
                name="studentFirstName"
                required
                value={formData.studentFirstName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Achternaam Leerling *
              </label>
              <input
                type="text"
                name="studentLastName"
                required
                value={formData.studentLastName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* PARENT */}
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Voornaam Ouder/Verzorger
              </label>
              <input
                type="text"
                name="parentFirstName"
                placeholder="Verplicht bij <18 jaar"
                value={formData.parentFirstName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Achternaam Ouder/Verzorger
              </label>
              <input
                type="text"
                name="parentLastName"
                placeholder="Verplicht bij <18 jaar"
                value={formData.parentLastName}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* ADDRESS */}
          <div className="grid md:grid-cols-2 gap-8">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Adres *
              </label>
              <input
                type="text"
                name="address"
                required
                placeholder="Straat + huisnummer"
                value={formData.address}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Postcode *
              </label>
              <input
                type="text"
                name="postalCode"
                required
                placeholder="Bijv. 1234 AB"
                value={formData.postalCode}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Stad *
              </label>
              <input
                type="text"
                name="city"
                required
                placeholder="Bijv. Amsterdam"
                value={formData.city}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* EMAIL + PHONE */}
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                E-mailadres *
              </label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Telefoonnummer *
              </label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* SCHOOL + SUBJECTS */}
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                School + Leerjaar *
              </label>
              <input
                type="text"
                name="schoolInfo"
                required
                placeholder="Bijv. Comenius College, 3 HAVO"
                value={formData.schoolInfo}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Vak(ken) *
              </label>
              <input
                type="text"
                name="subjects"
                required
                placeholder="Bijv. Wiskunde B"
                value={formData.subjects}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </div>

          {/* LOCATION + TYPE */}
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Voorkeur *
              </label>
              <select
                name="locaPreference"
                value={formData.locaPreference}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50"
              >
                <option value="">Kies leslocatie</option>
                <option value="Online">Online</option>
                <option value="Fysiek">Fysiek</option>
                <option value="Geen voorkeur">Geen voorkeur</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Voorkeur Bijles *
              </label>
              <select
                name="typePreference"
                value={formData.typePreference}
                onChange={handleInputChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50"
              >
                <option value="">Kies type les</option>
                <option value="1-op-1 Bijles">1-op-1</option>
                <option value="Groepsles">Groepsles</option>
                <option value="Examen Training">Examen Training</option>
                <option value="Cito Training">Cito Training</option>
              </select>
            </div>
          </div>

          {/* COMMENTS */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Extra opmerkingen
            </label>
            <textarea
              name="comments"
              rows={3}
              value={formData.comments}
              onChange={handleInputChange}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50"
            />
          </div>

          <button
            type="submit"
            disabled={formStatus === "submitting"}
            className="w-full flex items-center justify-center px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg"
          >
            {formStatus === "submitting"
              ? "Versturen..."
              : "Verstuur Aanmelding"}
          </button>

        </form>
      )}
    </div>
  </div>
</section>

      {/* Contact Section */}
      <section id="contact" className="py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">Contact</h2>
              <p className="text-gray-600 mb-8 text-lg">
                Heb je nog vragen of wil je eerst even overleggen? Neem gerust contact op.
              </p>
              
              <div className="space-y-8">
                <div className="flex items-center group">
                  <div className="w-14 h-14 bg-indigo-50 rounded-xl flex items-center justify-center text-primary mr-5 group-hover:bg-primary group-hover:text-white transition-colors">
                    <Mail size={26} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">E-mail</p>
                    <a href="mailto:theclasslou@gmail.com" className="text-xl text-gray-900 font-medium hover:text-primary transition-colors">Theclasslou@gmail.com</a>
                  </div>
                </div>

                <div className="flex items-center group">
                  <div className="w-14 h-14 bg-indigo-50 rounded-xl flex items-center justify-center text-primary mr-5 group-hover:bg-primary group-hover:text-white transition-colors">
                    <MapPin size={26} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Regio</p>
                    <p className="text-xl text-gray-900 font-medium">Amsterdam & Online</p>
                  </div>
                </div>

                <div className="flex items-center group">
                  <div className="w-14 h-14 bg-indigo-50 rounded-xl flex items-center justify-center text-primary mr-5 group-hover:bg-primary group-hover:text-white transition-colors">
                    <Instagram size={26} />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 font-bold uppercase tracking-wider">Socials</p>
                    <a href="https://instagram.com/theclasslou" target="_blank" rel="noreferrer" className="text-xl text-gray-900 font-medium hover:text-primary transition-colors">@theclasslou</a>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-3xl p-10 flex flex-col justify-center items-center text-center border border-gray-100 shadow-sm">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Klaar om te starten?</h3>
              <p className="text-gray-600 mb-8 text-lg">
                Wacht niet te lang. Vol = vol.
              </p>
              <a href="#register" className="inline-flex items-center px-8 py-4 border border-transparent text-lg font-bold rounded-full text-white bg-secondary hover:bg-orange-500 transition-all transform hover:scale-105 shadow-lg hover:shadow-xl">
                Schrijf je nu in
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-8">
          <div>
            <span className="text-2xl font-bold text-white tracking-tight">The Classlou</span>
            <p className="mt-4 text-sm leading-relaxed">
              Professionele bijles met persoonlijke aandacht voor VMBO, HAVO en VWO.
            </p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-sm">Snelle Links</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#services" className="hover:text-white transition-colors hover:translate-x-1 inline-block">Diensten</a></li>
              <li><a href="#rates" className="hover:text-white transition-colors hover:translate-x-1 inline-block">Tarieven</a></li>
              <li><a href="#reviews" className="hover:text-white transition-colors hover:translate-x-1 inline-block">Ervaringen</a></li>
              <li><a href="#faq" className="hover:text-white transition-colors hover:translate-x-1 inline-block">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider text-sm">Juridisch</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="hover:text-white transition-colors">Privacyverklaring</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Algemene Voorwaarden</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-gray-800 text-center text-sm">
          &copy; {new Date().getFullYear()} The Classlou. Alle rechten voorbehouden.
        </div>
      </footer>
      <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" aria-label="Stel je vraag via WhatsApp aan The Classlou" className="fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-green-700 hover:bg-green-800 px-5 py-3 text-white font-semibold shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-700"><MessageCircle size={22} aria-hidden="true" />WhatsApp</a>
    </div>
  );
} 

export default App;
