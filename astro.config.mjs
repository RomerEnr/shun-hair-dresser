// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// BASE_PATH: subruta donde se sirve la web (p. ej. /shun-hair-dresser en GitHub Pages).
// En local queda vacía y la web vive en la raíz.
const base = process.env.BASE_PATH || '/';

// https://astro.build/config
export default defineConfig({
  base,
  vite: {
    plugins: [tailwindcss()]
  }
});
