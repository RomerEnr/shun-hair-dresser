/**
 * Tutti i dati del negozio in un unico posto.
 * Cerca "TODO" per trovare i contenuti ancora da confermare con il cliente.
 */

const phoneE164 = '+393922909703';
const whatsappMessage =
  'Ciao! Vorrei prenotare un appuntamento da Shun. Quando avete un posto libero?';

/** Link WhatsApp (wa.me) con messaggio precompilato. */
export const whatsappUrl = (message: string = whatsappMessage) =>
  `https://wa.me/${phoneE164.replace('+', '')}?text=${encodeURIComponent(message)}`;

export const site = {
  name: 'Shun Barber Shop & Hair Dresser',
  shortName: 'Shun',
  tagline: 'Barber Shop & Hair Dresser',

  // TODO: Partita IVA del salone (11 cifre, es. '01234567890'), obbligatoria nel
  // sito. Finché è null il footer mostra la nota "P. IVA da inserire". Non inventarla.
  vatNumber: null as string | null,

  // TODO: dominio definitivo (es. 'https://www.dominio.it'). Finché è vuoto non si
  // generano canonical, og:url né og:image (richiedono URL assoluti).
  url: '',

  seo: {
    title: 'Shun · Parrucchiere donna e barbiere uomo ad Alessandria',
    description:
      'Parrucchiere donna e barbiere uomo in Corso Acqui 181/C, zona Cristo, Alessandria. Prenota su WhatsApp o al telefono: +39 392 290 9703.',
  },

  address: {
    street: 'Corso Acqui 181/C',
    postalCode: '15121',
    city: 'Alessandria',
    region: 'AL',
    country: 'IT',
    area: 'zona Cristo',
  },

  phone: {
    display: '+39 392 290 9703',
    e164: phoneE164,
    tel: `tel:${phoneE164}`,
  },

  whatsapp: {
    message: whatsappMessage,
    url: whatsappUrl(whatsappMessage),
  },

  instagram: {
    handle: 'shun_hair_dresser_barber_shop',
    url: 'https://www.instagram.com/shun_hair_dresser_barber_shop/',
  },

  maps: {
    url: 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent('Corso Acqui 181/C, 15121 Alessandria'),
    // La mappa nella pagina è un'immagine statica: se cambia l'indirizzo,
    // rigenerarla con web/scripts/make-map.py (coordinate in cima al file).
  },
};

/** Voci del menu (barra in alto e barra fissa su desktop). */
export const navLinks = [
  { href: '#lavori', label: 'Lavori' },
  { href: '#servizi', label: 'Servizi' },
  { href: '#salone', label: 'Il salone' },
  { href: '#orari', label: 'Orari' },
];

/* ------------------------------------------------------------------ */
/* Servizi                                                             */
/* ------------------------------------------------------------------ */

// TODO: servizi di esempio. Sostituire con l'elenco reale del salone e poi
// mettere a false.
export const servicesArePlaceholder = true;

export const services = {
  uomo: {
    title: 'Uomo',
    intro: 'Tagli classici e moderni, sfumature pulite, barba curata a forbice e rasoio.',
    items: [
      'Taglio classico',
      'Sfumatura',
      'Barba e contorni',
      'Rasatura tradizionale',
      'Taglio bambino',
    ],
  },
  donna: {
    title: 'Donna',
    intro: 'Taglio, piega e colore pensati sul tuo viso e sul tuo modo di portare i capelli.',
    items: [
      'Taglio e piega',
      'Piega',
      'Colore',
      'Colpi di sole e schiariture',
      'Trattamenti ristrutturanti',
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Listino prezzi                                                      */
/* ------------------------------------------------------------------ */

// TODO: prezzi di esempio, NON reali. Sostituire con il listino del salone e
// poi mettere a false (sparisce la nota "Prezzi di esempio").
export const pricesArePlaceholder = true;

/**
 * Prezzo di una voce:
 *   '€ 15'          prezzo fisso
 *   'da € 35'       prezzo di partenza ("da" in piccolo)
 *   'su richiesta'  senza cifra (es. colori su misura): in piccolo, senza "€"
 */
export type Price = `€ ${number}` | `da € ${number}` | 'su richiesta';

export type PriceItem = { name: string; note?: string; price: Price };

export const prices: { title: string; items: PriceItem[] }[] = [
  {
    title: 'Uomo',
    items: [
      { name: 'Taglio', note: 'Forbice o macchinetta, con shampoo', price: '€ 15' },
      { name: 'Taglio e barba', note: 'Taglio completo e barba rifinita', price: '€ 22' },
      { name: 'Barba', note: 'Regolazione e contorni', price: '€ 10' },
      { name: 'Rasatura tradizionale', note: 'Panno caldo e rasoio', price: '€ 15' },
      { name: 'Taglio bambino', note: 'Fino a 10 anni', price: '€ 12' },
    ],
  },
  {
    title: 'Donna',
    items: [
      { name: 'Piega', note: 'Shampoo e messa in piega', price: 'da € 18' },
      { name: 'Taglio e piega', note: 'Consulenza, taglio e piega', price: 'da € 35' },
      { name: 'Colore', note: 'Tinta completa', price: 'da € 40' },
      { name: 'Colpi di sole', note: 'Schiariture e riflessi', price: 'da € 60' },
      { name: 'Trattamento', note: 'Ristrutturante o idratante', price: 'da € 15' },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Orari                                                               */
/* ------------------------------------------------------------------ */

// Orari reali (dal profilo Instagram del salone, confermati).
export const hoursArePlaceholder = false;

/** Fascia di apertura, ora di Roma, formato 24h 'HH:MM'. */
export type Interval = { open: string; close: string };
/** 1 = lunedì … 7 = domenica (ISO 8601). */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * Orario per giorno. Array vuoto = chiuso.
 * Per una pausa pranzo basta mettere due fasce, es.
 *   [{ open: '09:00', close: '13:00' }, { open: '15:00', close: '19:30' }]
 */
export const openingHours: Record<Weekday, Interval[]> = {
  1: [{ open: '09:00', close: '19:30' }],
  2: [{ open: '09:00', close: '19:30' }],
  3: [{ open: '09:00', close: '19:30' }],
  4: [{ open: '09:00', close: '19:30' }],
  5: [{ open: '09:00', close: '19:30' }],
  6: [{ open: '09:30', close: '20:00' }],
  7: [],
};

/**
 * Righe mostrate nella pagina (e nel JSON-LD). I giorni di una riga devono
 * avere lo stesso orario: viene mostrato quello del primo giorno.
 */
export const hoursRows: { label: string; days: Weekday[] }[] = [
  { label: 'Lunedì – Venerdì', days: [1, 2, 3, 4, 5] },
  { label: 'Sabato', days: [6] },
  { label: 'Domenica', days: [7] },
];

/** '09:00' → '9:00' */
export const formatTime = (t: string) => t.replace(/^0(\d)/, '$1');
