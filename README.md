# Shun Barber Shop & Hair Dresser · web

Web de una sola página (en italiano) para Shun, Corso Acqui 181/C, Alessandria.
Astro (salida estática) + Tailwind CSS v4 + fuentes autoalojadas con Fontsource.

## Cómo arrancarlo

Requiere Node 22.

```bash
npm install
npm run dev       # desarrollo en http://localhost:4321
npm run build     # genera la web estática en dist/
npm run preview   # sirve dist/ para revisarla
```

## Dónde están los datos

Todo el contenido del negocio está en **`src/data/site.ts`**: teléfono, WhatsApp
(con el mensaje precargado), Instagram, dirección, enlaces de Google Maps,
carácter del sello, servicios, precios y horarios. Los textos de cada sección
están en `src/components/`.

Tokens de diseño (colores, fuentes) en `src/styles/global.css` (`@theme`).

## Placeholders pendientes

Busca `TODO` en `src/data/site.ts`. Ahora mismo faltan:

| Qué | Dónde | Qué hacer |
| --- | --- | --- |
| Servicios reales | `services` | Sustituir la lista y poner `servicesArePlaceholder = false` |
| Precios reales | `prices` | Sustituir y poner `pricesArePlaceholder = false` |
| Horarios reales | `hours` | Sustituir y poner `hoursArePlaceholder = false`; después añadir `openingHoursSpecification` en `src/components/JsonLd.astro` |
| Carácter chino del sello | `sealCharacter` | Ver más abajo |
| Dominio | `url` | Poner la URL final (`https://...`). Mientras esté vacío no se generan `canonical`, `og:url` ni `og:image` |

Mientras cada bandera `...ArePlaceholder` sea `true`, la página muestra una nota
visible del tipo «Prezzi di esempio, da confermare».

## Foto del hero

Ya está puesta. Son dos recortes de la misma foto, servidos con `<picture>` en
`src/components/Hero.astro`:

- `src/assets/hero-desktop.jpg`: 16:9, para pantallas de 768 px o más.
- `src/assets/hero-mobile.jpg`: 9:16, la misma foto recompuesta sobre negro para móvil.

Para cambiarla, sustituye los dos archivos manteniendo el nombre. El velo oscuro
(`.hero-veil`) mantiene legible el titular.

## Carácter del sello

El sello rojo (`src/components/Seal.astro`) lee `sealCharacter` de `src/data/site.ts`.
Mientras esté vacío muestra una «S» en Playfair cursiva. Cuando el dueño confirme
el carácter de «Shun», escríbelo ahí (un solo carácter, p. ej. `sealCharacter: '…'`).

El favicon (`public/favicon.svg`) es una versión fija con la «S»: si se confirma
el carácter, conviene rehacerlo a mano con el mismo diseño.
