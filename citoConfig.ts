// ============================================================================
//  CITO-LANDINGSPAGINA  -  INSTELLINGEN
//  Alles wat hieronder staat, kunt u zelf aanpassen. De pagina neemt het
//  meteen over: sla op, de site wordt automatisch opnieuw gebouwd en geplaatst.
//  Laatst bijgewerkt: 9 december 2026
// ============================================================================

// ---------------------------------------------------------------------------
// 1. BETAALVERZOEK
//    De link van het ING-betaalverzoek. Zolang dit leeg is, toont de pagina
//    "betaalverzoek volgt per e-mail" in plaats van een knop.
// ---------------------------------------------------------------------------
export const ING_PAYMENT_LINK = "https://www.ing.nl/payreq/m/Zca11HZGkwgSSzWyr1xvPFU5UMeyG3SQ";

// ---------------------------------------------------------------------------
// 1b. MOLLIE-BETAALSERVICE
//     De service draait op de VPS en houdt de Mollie API key server-side. De
//     site vraagt daar een betaling aan en stuurt de bezoeker naar Mollie.
//     Zet dit op een leeg lijntje om terug te vallen op alleen de ING-link.
// ---------------------------------------------------------------------------
export const PAY_API_BASE =
  typeof window !== "undefined" && /^(127\.0\.0\.1|localhost)$/.test(window.location.hostname)
    ? "http://127.0.0.1:8484"
    : "https://pay.theclasslou.nl";

export const MOLLIE_METHODS: Array<{ id: string; label: string; note: string }> = [
  { id: "ideal", label: "iDEAL", note: "Betaal direct met uw bank" },
  { id: "creditcard", label: "Creditcard", note: "Visa of Mastercard" },
  { id: "bancontact", label: "Bancontact", note: "Met uw Bancontact-app" },
];

// ---------------------------------------------------------------------------
// 2. PRIJS EN DUUR
// ---------------------------------------------------------------------------
export const CITO_PRICE = "€150";
export const CITO_PRICE_NOTE = "per training, inclusief beide boekjes, een hapje en een drankje";
export const CITO_DURATION = "3 uur";

// ---------------------------------------------------------------------------
// 3. BESCHIKBARE TRAININGSMOMENTEN
//    Zet hier alleen momenten die echt beschikbaar zijn, met de juiste datum
//    en tijd. Voeg gerust momenten toe of laat ze weg.
// ---------------------------------------------------------------------------
export interface TrainingSlot {
  id: string;
  day: string;
  time: string;
  location: string;
  full?: boolean;
}

export const CITO_TRAINING_SLOTS: TrainingSlot[] = [
  { id: "zo-13dec-1315", day: "Zondag 13 december 2026", time: "13:45 - 16:45", location: "Antoniushuis Noord, Kamperfoelieweg 207, Amsterdam" },
  { id: "zo-20dec-1315", full: true, day: "Zondag 20 december 2026", time: "13:45 - 16:45", location: "Antoniushuis Noord, Kamperfoelieweg 207, Amsterdam" },
  { id: "zo-3jan-2027-1315", day: "Zondag 3 januari 2027", time: "13:15 - 16:15", location: "OBA Mosveld (OBA Van der Pek), Mosveld 82, Amsterdam" },
];

// ---------------------------------------------------------------------------
// 4. PRAKTISCHE GEGEVENS
// ---------------------------------------------------------------------------
export const CITO_TARGET_GROUP = "Groep 5, 6, 7 en 8 van de basisschool";
export const CITO_FORMAT = "Een kleine klas van maximaal 6 kinderen";
export const CITO_PHYSICAL_LOCATIONS = [...new Set(CITO_TRAINING_SLOTS.filter((slot) => !/online/i.test(slot.location)).map((slot) => slot.location))];
export const CITO_LOCATIONS = `${CITO_PHYSICAL_LOCATIONS.join('; ')}. Online op afspraak via Teams of Zoom`;
export const CITO_CANCEL = "Kosteloos verzetten of annuleren tot 72 uur voor de training";

// ---------------------------------------------------------------------------
// 5. CONTACT EN AFLEVERING VAN AANMELDINGEN
// ---------------------------------------------------------------------------
export const CONTACT_EMAIL = "theclasslou@gmail.com";
export const FORM_ENDPOINT = "https://formsubmit.co/ajax/theclasslou@gmail.com";
export const WHATSAPP_LINK = "https://wa.me/31628209298?text=Hallo%20The%20Classlou%2C%20ik%20heb%20een%20vraag%20over%20de%20begeleiding."; // optioneel: vul een wa.me-link in voor een WhatsApp-knop

// ---------------------------------------------------------------------------
// 6. TEKSTEN DIE U SNEL WILT KUNNEN WIJZIGEN
// ---------------------------------------------------------------------------
export const HERO_TITLE = "Meer vertrouwen bij Cito-vragen";
export const HERO_INTRO =
  "In 3 uur oefent uw kind met duidelijke stappenplannen en handige ezelsbruggetjes. Inclusief twee boekjes om thuis verder te oefenen.";
