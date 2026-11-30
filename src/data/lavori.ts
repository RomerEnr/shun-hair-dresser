/**
 * Lavori del salone (presi dal profilo Instagram, ritagliati e ricodificati).
 * Regola: nessun volto visibile. Foto e video sono stati ritagliati per
 * mostrare solo i capelli (di spalle, dall'alto o da vicino).
 *
 * - foto / prima-dopo: immagini in src/assets/lavori (ottimizzate da astro:assets)
 * - video: clip mp4 4:5 senza audio + poster in public/lavori
 */
import type { ImageMetadata } from 'astro';

/** Ruta di un file in public/ che rispetta la base del sito (es. GitHub Pages). */
const pub = (p: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + p;

import primaLisci from '../assets/lavori/prima-lisci.jpg';
import dopoOnde from '../assets/lavori/dopo-onde.jpg';
import balayageBiondo from '../assets/lavori/balayage-biondo.jpg';
import riflessiRame from '../assets/lavori/riflessi-rame.jpg';
import platinoUomo from '../assets/lavori/platino-uomo.jpg';

export type Categoria = 'Donna' | 'Uomo';

type Base = {
  id: string;
  titolo: string;
  categoria: Categoria;
  instagramUrl: string;
};

export type LavoroFoto = Base & {
  kind: 'foto';
  files: [ImageMetadata];
  alt: string;
};

export type LavoroVideo = Base & {
  kind: 'video';
  /** Percorso pubblico del clip mp4 (H.264, 720×900, muto). */
  files: [string];
  poster: string;
  alt: string;
};

export type LavoroPrimaDopo = Base & {
  kind: 'prima-dopo';
  /** [prima, dopo] */
  files: [ImageMetadata, ImageMetadata];
  alt: [string, string];
};

export type Lavoro = LavoroFoto | LavoroVideo | LavoroPrimaDopo;

const ig = (path: string) => `https://www.instagram.com/${path}/`;

export const lavori: Lavoro[] = [
  {
    id: 'prima-dopo-onde',
    kind: 'prima-dopo',
    titolo: 'Castano con onde',
    categoria: 'Donna',
    files: [primaLisci, dopoOnde],
    alt: [
      'Prima: capelli lunghi castani, lisci e spenti, visti di spalle sulla poltrona del salone.',
      'Dopo: gli stessi capelli castano scuro con riflessi caldi e onde morbide, visti di spalle davanti all’insegna.',
    ],
    instagramUrl: ig('p/DO1S1AJDDus'),
  },
  {
    id: 'balayage-castano',
    kind: 'video',
    titolo: 'Balayage castano',
    categoria: 'Donna',
    files: [pub('/lavori/balayage-castano.mp4')],
    poster: pub('/lavori/balayage-castano-poster.jpg'),
    alt: 'Capelli lunghi castani con balayage caramello e onde, ripresi di spalle e da vicino.',
    instagramUrl: ig('reel/DO9D1ErDYyp'),
  },
  {
    id: 'balayage-biondo',
    kind: 'foto',
    titolo: 'Balayage biondo',
    categoria: 'Donna',
    files: [balayageBiondo],
    alt: 'Capelli biondi con balayage e onde morbide, visti di spalle davanti a un muro di mattoni.',
    instagramUrl: ig('p/DSxmMvOjdLT'),
  },
  {
    id: 'pixie-argento',
    kind: 'video',
    titolo: 'Pixie argento',
    categoria: 'Donna',
    files: [pub('/lavori/pixie-argento.mp4')],
    poster: pub('/lavori/pixie-argento-poster.jpg'),
    alt: 'Taglio corto pixie color argento, ripreso dall’alto e da dietro.',
    instagramUrl: ig('reel/DPgk53sDLz8'),
  },
  {
    id: 'riflessi-rame',
    kind: 'foto',
    titolo: 'Riflessi rame',
    categoria: 'Donna',
    files: [riflessiRame],
    alt: 'Capelli castani lunghi con riflessi ramati e onde, visti di spalle.',
    instagramUrl: ig('p/DPykq_7DMyR'),
  },
  {
    id: 'onde-castane',
    kind: 'video',
    titolo: 'Onde morbide',
    categoria: 'Donna',
    files: [pub('/lavori/onde-castane.mp4')],
    poster: pub('/lavori/onde-castane-poster.jpg'),
    alt: 'Capelli lunghissimi castano scuro con onde morbide che si muovono, ripresi di spalle.',
    instagramUrl: ig('p/DO1S1AJDDus'),
  },
  {
    id: 'platino-uomo',
    kind: 'foto',
    titolo: 'Platino corto',
    categoria: 'Uomo',
    files: [platinoUomo],
    alt: 'Taglio corto uomo decolorato platino, ciuffi spettinati visti dall’alto, sotto l’insegna del negozio.',
    instagramUrl: ig('p/DOy2300DS72'),
  },
  {
    id: 'rame-onde',
    kind: 'video',
    titolo: 'Rame in movimento',
    categoria: 'Donna',
    files: [pub('/lavori/rame-onde.mp4')],
    poster: pub('/lavori/rame-onde-poster.jpg'),
    alt: 'Primo piano di capelli castani con riflessi rame e onde, ripresi di spalle.',
    instagramUrl: ig('p/DPykq_7DMyR'),
  },
];

/** Messaggio WhatsApp precompilato che cita il lavoro. */
export const messaggioPrenota = (l: Lavoro) =>
  `Ciao! Ho visto il lavoro "${l.titolo}" sul vostro sito e vorrei prenotare un look simile. Quando avete un posto libero?`;
