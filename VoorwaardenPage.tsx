import React from 'react';
import BusinessDetails, { BUSINESS } from './BusinessDetails';
import { CITO_CANCEL, CITO_DURATION, CITO_PRICE, CONTACT_EMAIL, WHATSAPP_LINK } from './citoConfig';

const sectionClass = 'scroll-mt-24 border-t border-indigo-100 pt-7 mt-7';
const headingClass = 'text-xl font-bold text-indigo-950 mb-3';
const linkClass = 'text-primary underline underline-offset-4';

const VoorwaardenPage: React.FC = () => (
  <div className="min-h-screen bg-[#f7f5ff] text-gray-800 leading-relaxed">
    <header className="border-b border-indigo-100 bg-white">
      <div className="max-w-4xl mx-auto px-5 py-5 flex flex-wrap items-center justify-between gap-4">
        <a href="/" className="text-xl font-bold text-primary">The Classlou</a>
        <a href="/cito.html" className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-white hover:bg-primaryHover">Naar het aanmeldformulier</a>
      </div>
    </header>
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <article className="rounded-3xl border border-indigo-100 bg-white p-6 sm:p-10 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Bedrijfsgegevens en afspraken</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-indigo-950 leading-tight">Algemene voorwaarden</h1>
        <p className="mt-3 text-gray-600">Hier vindt u de gegevens van The Classlou en de afspraken over aanmelden, betalen, de training en annuleren. Bijgewerkt op 16 december 2026.</p>
        <nav aria-label="Op deze pagina" className="mt-6 rounded-2xl bg-indigo-50 p-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a href="#bedrijfsgegevens" className={linkClass}>Bedrijfsgegevens</a>
          <a href="#aanbod" className={linkClass}>Training en aanmelden</a>
          <a href="#betalen" className={linkClass}>Betalen</a>
          <a href="#annuleren" className={linkClass}>Annuleren en bedenktijd</a>
          <a href="#klachten" className={linkClass}>Contact en klachten</a>
        </nav>

        <section id="bedrijfsgegevens" className={sectionClass}>
          <h2 className={headingClass}>1. Bedrijfsgegevens</h2>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
            <dt className="font-semibold">Handelsnaam</dt><dd>{BUSINESS.name}</dd>
            <dt className="font-semibold">KvK-nummer</dt><dd>{BUSINESS.kvk}</dd>
            <dt className="font-semibold">Btw-id</dt><dd>{BUSINESS.vatId}</dd>
            <dt className="font-semibold">Bedrijfsadres</dt><dd>{BUSINESS.street}, {BUSINESS.postalCode} {BUSINESS.city}, Nederland</dd>
            <dt className="font-semibold">E-mail</dt><dd><a className={linkClass} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></dd>
            <dt className="font-semibold">Telefoon</dt><dd><a className={linkClass} href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneLabel}</a></dd>
            <dt className="font-semibold">Btw-regeling</dt><dd>{BUSINESS.taxNote}</dd>
          </dl>
          <p className="mt-4 text-sm text-gray-600">Het bedrijfsadres is niet automatisch de leslocatie. De locatie van uw training staat bij het trainingsmoment in het aanmeldformulier en in uw boekingsgegevens.</p>
        </section>

        <section id="aanbod" className={sectionClass}>
          <h2 className={headingClass}>2. Training en aanmelden</h2>
          <p>De Cito-training is bedoeld voor kinderen in groep 5 tot en met 8 van de basisschool. Een training duurt {CITO_DURATION} en vindt plaats in een groep van maximaal 6 kinderen. Uw kind oefent met vragen, stappenplannen en ezelsbruggetjes. Twee boekjes voor thuis, een hapje en een drankje zijn inbegrepen.</p>
          <p className="mt-3">U meldt uw kind aan als ouder of verzorger. Controleer vóór het betalen de gegevens, de gekozen datum, tijd, locatie en het totaalbedrag. Na ontvangst van de betaling ontvangt u een bevestiging van de boeking. De aanmelding is voor één training en is geen abonnement.</p>
          <p className="mt-3">De begeleiding is gericht op oefenen en leren. Een bepaalde toetsscore, schooladvies of ander leerresultaat kan niet worden gegarandeerd.</p>
          <p className="mt-3">Voor andere diensten, zoals bijles of examentraining, gelden de beschrijving en tarieven op de betreffende aanbodpagina en de afspraken die vóór uw akkoord schriftelijk met u worden gemaakt. Deze Cito-voorwaarden vervangen die specifieke afspraken niet.</p>
        </section>

        <section id="betalen" className={sectionClass}>
          <h2 className={headingClass}>3. Prijs, betaling en uitvoering</h2>
          <p>De totaalprijs van één Cito-training is <strong>{CITO_PRICE} in euro (EUR)</strong>, inclusief de twee boekjes, een hapje en een drankje. {BUSINESS.taxNote} Er worden voor de beschreven training geen extra boekings- of betaalkosten berekend.</p>
          <p className="mt-3">U betaalt vooraf via de beveiligde betaalpagina van Mollie. De betaalpagina toont de beschikbare betaalmethoden. Als deze betaalroute niet beschikbaar is, kan The Classlou een ING-betaalverzoek aanbieden. Een melding dat u heeft betaald via ING is nog geen betaalbevestiging: The Classlou controleert eerst de ontvangst.</p>
          <p className="mt-3">De training wordt uitgevoerd op het gekozen moment en de daarbij vermelde locatie. De boekjes worden bij de fysieke training uitgereikt om mee naar huis te nemen; daarvoor zijn geen verzendkosten van toepassing. Er worden via deze aanmeldroute geen losse producten verkocht of verzonden. Voor online begeleiding worden de uitvoering en de verstrekking van het materiaal vooraf met u afgestemd.</p>
          <p className="mt-3">Kan The Classlou de geboekte training niet uitvoeren, dan nemen we contact met u op. U kunt akkoord gaan met een alternatief moment of kiezen voor terugbetaling van de niet uitgevoerde training.</p>
        </section>

        <section id="annuleren" className={sectionClass}>
          <h2 className={headingClass}>4. Annuleren, verzetten en bedenktijd</h2>
          <p><strong>{CITO_CANCEL}.</strong> Meld dit via e-mail, telefoon, WhatsApp of het online herroepingsformulier en vermeld uw naam en, als u die heeft, uw boekingsreferentie.</p>
          <p className="mt-3">Bij een online gesloten overeenkomst heeft u in beginsel 14 dagen wettelijke bedenktijd, gerekend vanaf de dag na het sluiten van de overeenkomst. Binnen die termijn kunt u zonder reden herroepen. De afspraak over 72 uur beperkt uw wettelijke rechten niet.</p>
          <p className="mt-3">Wilt u dat de training binnen de bedenktijd plaatsvindt, dan is daarvoor een afzonderlijk uitdrukkelijk verzoek en akkoord nodig. Alleen het kiezen van een datum of accepteren van deze voorwaarden is geen afstand van uw herroepingsrecht. Als u uitdrukkelijk heeft verzocht om uitvoering binnen de bedenktijd en daarna herroept, kan uitsluitend een wettelijk toegestane evenredige vergoeding voor de al uitgevoerde dienst verschuldigd zijn. Het recht vervalt na volledige uitvoering alleen als u daarmee vooraf uitdrukkelijk heeft ingestemd en heeft erkend dat het herroepingsrecht dan vervalt.</p>
          <p className="mt-3">Buiten de bedenktijd en binnen 72 uur voor de training nemen we uw annulering of verzoek tot verzetten in behandeling. Eventuele annuleringskosten moeten redelijk en aantoonbaar zijn, met aftrek van kosten die The Classlou bespaart. Er geldt geen automatisch vast annuleringspercentage.</p>
          <a href="/herroepen.html" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 font-bold text-white hover:bg-primaryHover">Overeenkomst herroepen</a>
          <p className="mt-3 text-sm">U kunt ook een duidelijke verklaring sturen naar <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a> of naar het bedrijfsadres hierboven. Vermeld uw naam, uw contactgegevens en welke boeking u wilt herroepen. Een reden opgeven is niet verplicht.</p>
        </section>

        <section id="terugbetaling" className={sectionClass}>
          <h2 className={headingClass}>5. Terugbetaling en materiaal</h2>
          <p>Heeft u recht op terugbetaling, dan betaalt The Classlou het verschuldigde bedrag terug binnen 14 dagen na ontvangst van uw annulering of herroeping. We gebruiken dezelfde betaalwijze als waarmee u betaalde, tenzij u uitdrukkelijk instemt met een andere manier. Voor de terugbetaling rekenen we geen extra kosten.</p>
          <p className="mt-3">Heeft u bij herroeping al fysieke boekjes ontvangen, neem dan contact met ons op over het teruggeven ervan. U kunt die binnen 14 dagen na uw herroeping teruggeven of terugsturen naar het bedrijfsadres. The Classlou draagt de standaard retourkosten. Dit verandert niets aan uw wettelijke rechten.</p>
        </section>

        <section id="klachten" className={sectionClass}>
          <h2 className={headingClass}>6. Vragen, klachten en uw gegevens</h2>
          <p>Heeft u een vraag of bent u niet tevreden? Neem contact op via <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>{CONTACT_EMAIL}</a>, telefonisch via <a href={`tel:${BUSINESS.phone}`} className={linkClass}>{BUSINESS.phoneLabel}</a> of via <a href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" className={linkClass}>WhatsApp</a>. Beschrijf wat er is gebeurd en vermeld zo mogelijk de boekingsreferentie, zodat we met u naar een oplossing kunnen zoeken.</p>
          <p className="mt-3">In de <a href="/privacy.html" className={linkClass}>privacyverklaring</a> leest u hoe de gegevens uit uw aanmelding en betaling worden verwerkt. Stuur via het opmerkingenveld of WhatsApp geen banklogin, identiteitsbewijs of medische gegevens.</p>
        </section>
      </article>
    </main>
    <footer className="border-t border-indigo-100 bg-white text-gray-600">
      <div className="max-w-4xl mx-auto px-5 py-9"><BusinessDetails /></div>
    </footer>
  </div>
);

export default VoorwaardenPage;
