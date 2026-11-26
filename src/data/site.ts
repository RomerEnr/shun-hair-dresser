/**
 * Tutti i dati del negozio in un unico posto.
 * Cerca "TODO" per trovare i contenuti ancora da confermare con il cliente.
 */

const phoneE164 = '+393922909703';
const whatsappMessage =
  'Ciao! Vorrei prenotare un appuntamento da Shun. Quando avete un posto libero?';

export const site = {
  name: 'Shun Barber Shop & Hair Dresser',
  shortName: 'Shun',
  tagline: 'Barber Shop & Hair Dresser',

  // TODO: dominio definitivo (es. 'https://www.dominio.it'). Finché è vuoto non si
  // generano canonical, og:url né og:image (richiedono URL assoluti).
  url: '',

  // TODO: carattere cinese di "Shun" NON ancora confermato dal titolare.
  // Lascialo vuoto finché non c'è conferma: il sigillo mostra una "S" di riserva.
  sealCharacter: '',

  seo: {
    title: 'Shun · Barbiere e parrucchiere uomo e donna ad Alessandria',
    description:
      'Barber shop e parrucchiere uomo e donna in Corso Acqui 181/C, zona Cristo, Alessandria. Prenota su WhatsApp o al telefono: +39 392 290 9703.',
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
    url: `https://wa.me/${phoneE164.replace('+', '')}?text=${encodeURIComponent(whatsappMessage)}`,
  },

  instagram: {
    handle: 'shun_hair_dresser_barber_shop',
    url: 'https://www.instagram.com/shun_hair_dresser_barber_shop/',
  },

  maps: {
    url: 'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent('Corso Acqui 181/C, 15121 Alessandria'),
    embed: 'https://www.google.com/maps?q=' +
      encodeURIComponent('Corso Acqui 181/C, 15121 Alessandria') +
      '&hl=it&output=embed',
  },
};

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

export type PriceItem = { name: string; note?: string; price: string };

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

// TODO: orari di esempio. Sostituire con quelli reali e poi mettere a false.
// Quando è false, aggiungere anche openingHoursSpecification nel JSON-LD
// (src/components/JsonLd.astro).
export const hoursArePlaceholder = true;

export const hours: { days: string; time: string }[] = [
  { days: 'Lunedì', time: 'Chiuso' },
  { days: 'Martedì – Venerdì', time: '9:00 – 19:30' },
  { days: 'Sabato', time: '9:00 – 18:00' },
  { days: 'Domenica', time: 'Chiuso' },
];
