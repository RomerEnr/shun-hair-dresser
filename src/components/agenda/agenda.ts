// @ts-nocheck
/**
 * Agenda di Shun: prototipo dimostrativo, tutto nel browser.
 * Stato in localStorage (se disponibile), dati di esempio generati con un seme
 * fisso a partire dalla data di oggi (ora di Roma). Nessun backend.
 *
 * Parametri URL per aprire direttamente una schermata (utili per gli screenshot):
 *   ?vista=oggi | calendario | numeri | cliente | nuovo | appuntamento
 *   &giorno=AAAA-MM-GG   giorno mostrato in Oggi
 *   &servizio=colore     (solo cliente) servizio preselezionato
 *   &passo=1..4          (solo cliente) passo del flusso, predefinito 3
 * Funziona anche con l'hash: /agenda#calendario
 */
// Dati dal sito (src/data/site.ts), serializzati dalla pagina in #agenda-data.
const DATA = JSON.parse(document.getElementById('agenda-data').textContent);
const prices = DATA.prices, openingHours = DATA.openingHours, site = DATA.site;

/* ================= dati dal sito ================= */
const CAP = 6, PX = 1.8, KEY = 'shun-agenda-demo-v1';
// Durate indicative per servizio (minuti); non sono nel listino del sito.
const DUR = { 'Taglio': 30, 'Taglio e barba': 45, 'Barba': 20, 'Rasatura tradizionale': 30, 'Taglio bambino': 20, 'Piega': 30, 'Taglio e piega': 45, 'Colore': 90, 'Colpi di sole': 120, 'Trattamento': 30 };
// Peso nei dati di esempio: in realtà è soprattutto lavoro colore donna.
const WEIGHT = { 'Piega': 14, 'Taglio e piega': 16, 'Colore': 22, 'Colpi di sole': 10, 'Trattamento': 4, 'Taglio uomo': 10, 'Taglio e barba': 8, 'Barba': 4, 'Rasatura tradizionale': 3, 'Taglio bambino': 5 };
function slug(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

const SVC = [];
prices.forEach(function (gr) {
  gr.items.forEach(function (it) {
    const g = /bambin/i.test(it.name) ? 'Bambino' : gr.title;
    const n = g === 'Uomo' && it.name === 'Taglio' ? 'Taglio uomo' : it.name;
    const m = /(\d+)/.exec(it.price);
    SVC.push({ id: slug(n), n: n, g: g, d: DUR[it.name] || 30, p: m ? +m[1] : 0, pl: it.price });
  });
});
const SV = {}; SVC.forEach(function (s) { SV[s.id] = s; });
const GROUPS = ['Donna', 'Uomo', 'Bambino'].filter(function (g) { return SVC.some(function (s) { return s.g === g; }); });
const SHORTEST = SVC.slice().sort(function (a, b) { return a.d - b.d; })[0];
const DEFAULT_SVC = SV['taglio-e-piega'] || SVC[0];

const NAMES = {
  Donna: ['Giulia R.', 'Francesca M.', 'Chiara B.', 'Elena C.', 'Sara P.', 'Martina G.', 'Valentina T.', 'Alessia F.', 'Federica L.', 'Paola D.', 'Roberta S.', 'Silvia N.', 'Laura V.', 'Anna Z.', 'Marta C.', 'Cristina B.', 'Daniela P.', 'Monica R.', 'Ilaria G.', 'Beatrice M.', 'Simona A.', 'Erika V.', 'Lucia F.', 'Noemi T.'],
  Uomo: ['Marco F.', 'Luca B.', 'Andrea G.', 'Davide R.', 'Matteo S.', 'Simone P.', 'Paolo C.', 'Stefano M.', 'Fabio L.', 'Riccardo T.', 'Alessandro D.'],
  Bambino: ['Tommaso B.', 'Leonardo M.', 'Edoardo R.', 'Gabriele C.', 'Pietro S.']
};
const WD = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const WDS = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
const MO = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/* ================= utilità data (fuso Europe/Rome) ================= */
function pad(n) { return (n < 10 ? '0' : '') + n; }
function NOW() {
  try {
    const p = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { key: p.year + '-' + p.month + '-' + p.day, min: (+p.hour % 24) * 60 + (+p.minute) };
  } catch (e) {
    const d = new Date();
    return { key: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), min: d.getHours() * 60 + d.getMinutes() };
  }
}
function toD(k) { const a = k.split('-'); return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])); }
function toK(D) { return D.getUTCFullYear() + '-' + pad(D.getUTCMonth() + 1) + '-' + pad(D.getUTCDate()); }
function addD(k, n) { const D = toD(k); D.setUTCDate(D.getUTCDate() + n); return toK(D); }
function dow(k) { return toD(k).getUTCDay(); }
function diff(a, b) { return Math.round((toD(b) - toD(a)) / 864e5); }
function dnum(k) { return +k.slice(8); }
function mon(k) { return MO[+k.slice(5, 7) - 1]; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function longDate(k) { return WD[dow(k)] + ' ' + dnum(k) + ' ' + mon(k); }
function hm(m) { return Math.floor(m / 60) + ':' + pad(m % 60); }
function toMin(s) { const a = s.split(':'); return +a[0] * 60 + +a[1]; }
function today() { return NOW().key; }
function isKey(k) { return typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k) && !isNaN(toD(k)); }
/** Apertura e chiusura del giorno dagli orari del sito (prima e ultima fascia). */
function baseHours(k) {
  const iv = openingHours[dow(k) === 0 ? 7 : dow(k)];
  if (!iv || !iv.length) return null;
  return [toMin(iv[0].open), toMin(iv[iv.length - 1].close)];
}
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function euro(n) { return '€ ' + n.toLocaleString('it-IT'); }
function price(s) { return s.pl; }
function plural(n, a, b) { return n === 1 ? a : b; }
function fmt1(n) { return n.toLocaleString('it-IT', { maximumFractionDigits: 1 }); }
let reduced = false;
try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

/* ================= seme deterministico ================= */
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }
function pickSvc(r) {
  let tot = 0; SVC.forEach(function (s) { tot += WEIGHT[s.n] || 3; });
  let x = r() * tot;
  for (let i = 0; i < SVC.length; i++) { x -= WEIGHT[SVC[i].n] || 3; if (x < 0) return SVC[i]; }
  return SVC[0];
}
function fakePhone(r) {
  function dg(n) { let s = ''; for (let i = 0; i < n; i++) s += Math.floor(r() * 10); return s; }
  return '+39 3' + pick(r, ['33', '35', '38', '40', '47', '49', '20', '28', '66', '92']) + ' ' + dg(3) + ' ' + dg(4);
}
function seedState() {
  const r = rng(181), N = NOW(), T = N.key, start = T.slice(0, 8) + '01', end = addD(T, 21);
  const blocked = {};
  let b = addD(T, 12);
  while (!baseHours(b) || dow(b) === 6) b = addD(b, 1);
  blocked[b] = { r: 'Chiuso per formazione', s: 'Corso' };
  const appts = [];
  let id = 1, fullDay = addD(T, 1);
  while (!baseHours(fullDay) || blocked[fullDay]) fullDay = addD(fullDay, 1);
  for (let k = start; k <= end; k = addD(k, 1)) {
    const h = baseHours(k); if (!h || blocked[k]) continue;
    const off = diff(T, k);
    let target;
    if (off === 0) target = 4;
    else if (k === fullDay) target = CAP;
    else if (off < 0) target = pick(r, [3, 4, 5, 5, 6, 6, 6]);
    else if (off <= 7) target = pick(r, [2, 3, 4, 5, 6, 6]);
    else target = pick(r, [0, 1, 2, 2, 3, 3, 4]);
    if (dow(k) === 6 && off !== 0 && k !== fullDay) target = Math.min(CAP, target + 1);
    const full = target >= CAP, used = {};
    let t = h[0] + pick(r, full ? [0, 0, 15] : [0, 15, 30, 60]);
    for (let i = 0; i < target; i++) {
      let s = pickSvc(r);
      if (t + s.d > h[1]) s = SHORTEST;
      if (t + s.d > h[1]) break;
      let nm, tries = 0;
      do { nm = pick(r, NAMES[s.g] || NAMES.Donna); tries++; } while (used[nm] && tries < 12);
      used[nm] = 1;
      appts.push({ id: 's' + (id++), k: k, t: t, s: s.id, n: nm, ph: fakePhone(r), src: r() < 0.42 ? 'sito' : 'mano', done: off < 0 || (off === 0 && t + s.d <= N.min) });
      t += s.d + pick(r, full ? [0, 0, 0, 15, 15, 30] : [0, 15, 30, 45, 60, 90]);
    }
  }
  return { v: 1, seeded: T, appts: appts, blocked: blocked, n: 0 };
}

/* ================= stato ================= */
let noSave = false; // stati dimostrativi da URL (cliente-ok, avviso): non toccano i dati salvati
function save(s) { if (noSave) return; try { window.localStorage.setItem(KEY, JSON.stringify(s || S)); } catch (e) { /* storage non disponibile: resta in memoria */ } }
function load() {
  let s = null;
  try { const raw = window.localStorage.getItem(KEY); if (raw) s = JSON.parse(raw); } catch (e) { s = null; }
  const T = today();
  const ok = s && s.v === 1 && Array.isArray(s.appts) && s.blocked && typeof s.blocked === 'object' &&
    typeof s.seeded === 'string' && s.seeded.slice(0, 7) === T.slice(0, 7) && diff(s.seeded, T) <= 6 &&
    s.appts.every(function (a) { return a && SV[a.s] && isKey(a.k) && typeof a.t === 'number'; });
  if (!ok) { s = seedState(); save(s); }
  return s;
}
let S = load();
let ui = { view: 'oggi', day: today(), calMonth: today().slice(0, 7), blockMode: false, flash: null, fresh: null };
let still = false; // stato aperto da URL: niente transizioni al primo frame

/* ================= logica agenda ================= */
function isClosed(k) { return !baseHours(k) || !!S.blocked[k]; }
function dayAppts(k, excl) {
  return S.appts.filter(function (a) { return a.k === k && a.id !== excl; }).sort(function (a, b) { return a.t - b.t; });
}
function gaps(k, excl) {
  const h = baseHours(k); if (!h || S.blocked[k]) return [];
  const out = [];
  let cur = h[0];
  dayAppts(k, excl).forEach(function (a) { if (a.t > cur) out.push([cur, a.t]); cur = Math.max(cur, a.t + SV[a.s].d); });
  if (cur < h[1]) out.push([cur, h[1]]);
  return out;
}
/** Orari d'inizio in cui il servizio ci sta per intero, senza sovrapposizioni. */
function fitTimes(k, dur, excl) {
  const h = baseHours(k); if (!h || S.blocked[k]) return [];
  const list = dayAppts(k, excl), cand = {};
  for (let t = h[0]; t <= h[1]; t += 15) cand[t] = 1;
  list.forEach(function (a) { cand[a.t + SV[a.s].d] = 1; });
  return Object.keys(cand).map(Number).sort(function (a, b) { return a - b; }).filter(function (t) {
    if (t < h[0] || t + dur > h[1]) return false;
    return list.every(function (a) { return t + dur <= a.t || t >= a.t + SV[a.s].d; });
  });
}
function status(k) {
  if (!baseHours(k)) return { closed: true, why: 'Domenica, chiuso', short: 'Chiuso' };
  if (S.blocked[k]) return { closed: true, blocked: true, why: S.blocked[k].r, short: S.blocked[k].s };
  const n = dayAppts(k).length;
  let maxGap = 0;
  gaps(k).forEach(function (g) { maxGap = Math.max(maxGap, g[1] - g[0]); });
  return { n: n, full: n >= CAP || maxGap < 30, noGap: n < CAP && maxGap < 30 };
}
function shortName(raw) {
  const p = raw.trim().replace(/\s+/g, ' ').split(' ');
  const f = cap(p[0].toLowerCase());
  return p.length > 1 ? f + ' ' + p[p.length - 1].charAt(0).toUpperCase() + '.' : f;
}
function findA(id) { for (let i = 0; i < S.appts.length; i++) if (S.appts[i].id === id) return S.appts[i]; return null; }
function newId() { S.n = (S.n || 0) + 1; return 'u' + Date.now().toString(36) + S.n; }

/* ================= render: comuni ================= */
const $ = function (s) { return document.querySelector(s); };
const ICON = {
  l: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  r: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  plus: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  phone: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2Z"/></svg>',
  chat: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1L4 20Z"/></svg>',
  move: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M14 7l5 5-5 5"/></svg>',
  check: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  x: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};
function pips(n, cls) {
  let h = '<span class="pips ' + (cls || '') + '" aria-hidden="true">';
  for (let i = 0; i < CAP; i++) h += '<i class="pip' + (i < n ? ' on' : '') + '"></i>';
  return h + '</span>';
}
function counterText(st) {
  if (st.n >= CAP) return '<strong>' + st.n + ' di ' + CAP + '</strong> · Pieno';
  if (st.noGap) return '<strong>' + st.n + ' di ' + CAP + '</strong> · Pieno, nessuno spazio da 30\'';
  const f = CAP - st.n;
  return '<strong>' + st.n + ' di ' + CAP + '</strong> · ' + f + ' ' + plural(f, 'posto libero', 'posti liberi');
}
function foot() {
  return '<div class="foot"><span>Prototipo · i dati restano su questo dispositivo</span><button type="button" class="textbtn" data-act="reset">Ripristina demo</button></div>';
}
const VIEW_PARAM = { oggi: 'oggi', cal: 'calendario', num: 'numeri' };
function syncUrl() {
  if (still) return; // aperto da link: l'URL resta quello richiesto
  try {
    const u = new URL(window.location.href);
    u.hash = '';
    u.search = '?vista=' + VIEW_PARAM[ui.view];
    window.history.replaceState(null, '', u.pathname + u.search);
  } catch (e) {}
}
function render() {
  const v = ui.view, html = v === 'oggi' ? renderOggi() : v === 'cal' ? renderCal() : renderNum();
  $('#view').innerHTML = html + foot();
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
    if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (ui.flash) {
    const el = document.querySelector('[data-id="' + ui.flash + '"]');
    ui.flash = null;
    if (el) {
      el.classList.add('flash');
      try {
        if (still) {
          // scorrimento minimo: il blocco appena sopra la barra in basso, resta visibile più contesto
          const over = el.getBoundingClientRect().bottom - (window.innerHeight - 90);
          if (over > 0) window.scrollBy(0, over);
        } else el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      } catch (e) {}
    }
  }
}

/* ================= Oggi ================= */
function renderOggi() {
  const k = ui.day, T = today(), d = diff(T, k), st = status(k), h = baseHours(k);
  const rel = d === 0 ? 'Oggi' : d === 1 ? 'Domani' : d === -1 ? 'Ieri' : d > 0 ? 'Tra ' + d + ' giorni' : (-d) + ' giorni fa';
  let o = '<div class="daynav">' +
    '<button class="icon" type="button" data-act="prev" aria-label="Giorno precedente">' + ICON.l + '</button>' +
    '<div class="mid"><span class="label">' + rel + '</span>' +
    (d !== 0 ? '<button type="button" class="textbtn" data-act="gotoday">Torna a oggi</button>' : '') + '</div>' +
    '<button class="icon" type="button" data-act="next" aria-label="Giorno successivo">' + ICON.r + '</button></div>' +
    '<h1 class="dayh">' + cap(WD[dow(k)]) + ' <em>' + dnum(k) + ' ' + mon(k) + '</em></h1>';
  if (st.closed) {
    o += '<div class="closed"><p class="big">Chiuso</p><p>' + esc(st.why) + '</p>' +
      (st.blocked ? '<button type="button" class="textbtn" data-act="unblock" data-k="' + k + '">Sblocca giorno</button>' : '') + '</div>';
    return o;
  }
  o += '<div class="counter">' + pips(st.n, 'lg') + '<p>' + counterText(st) + '</p></div>' +
    '<p class="hours">Aperto ' + hm(h[0]) + '–' + hm(h[1]) + '</p>' +
    '<button type="button" class="btn lacquer newbtn" data-act="new">' + ICON.plus + 'Nuovo appuntamento</button>';
  const N = NOW(), past = d < 0, nowMin = d === 0 ? N.min : (d < 0 ? 1e9 : -1);
  let tl = '<div class="tlw"><div class="tl" style="height:' + Math.round((h[1] - h[0]) * PX) + 'px">';
  const marks = [h[0]];
  for (let m = Math.ceil(h[0] / 60) * 60; m <= h[1]; m += 60) if (m !== h[0]) marks.push(m);
  if (marks[marks.length - 1] !== h[1]) marks.push(h[1]);
  marks.forEach(function (m) { tl += '<div class="hr" style="top:' + Math.round((m - h[0]) * PX) + 'px"><span>' + hm(m) + '</span></div>'; });
  const list = dayAppts(k);
  list.forEach(function (a) {
    const s = SV[a.s], top = (a.t - h[0]) * PX, ht = s.d * PX, short = s.d < 35;
    const tag = a.id === ui.fresh ? '<span class="tag web src">nuovo · dal sito</span>' : a.src === 'sito' ? '<span class="tag web src">dal sito</span>' : '<span class="tag src">a mano</span>';
    const lab = esc(a.n) + ', ' + s.n + ', ' + hm(a.t) + '–' + hm(a.t + s.d) + ', ' + (a.src === 'sito' ? 'prenotato dal sito' : 'aggiunto a mano') + (a.done ? ', fatto' : '') + (a.id === ui.fresh ? ', nuovo' : '');
    tl += '<button type="button" class="ap' + (short ? ' short' : '') + (a.done ? ' done' : '') + (a.id === ui.fresh ? ' fresh' : '') + '" data-act="appt" data-id="' + a.id + '" aria-label="' + lab + '" style="top:' + (top + 1).toFixed(1) + 'px;height:' + (ht - 2).toFixed(1) + 'px">' +
      (short ? '<span class="t">' + hm(a.t) + '</span><span class="nm">' + esc(a.n) + ' <span class="mt">· ' + s.n + '</span></span>'
             : '<span class="nm">' + esc(a.n) + '</span><span class="mt">' + s.n + ' · ' + hm(a.t) + '–' + hm(a.t + s.d) + '</span>') +
      tag + '</button>';
  });
  gaps(k).forEach(function (g) {
    let s0 = g[0];
    const e = g[1];
    if (e - s0 < 20) return;
    const isPast = past || e <= nowMin;
    if (!isPast && s0 < nowMin) s0 = Math.ceil(nowMin / 15) * 15;
    const top = (g[0] - h[0]) * PX, ht = (e - g[0]) * PX;
    const pos = 'top:' + (top + 1).toFixed(1) + 'px;height:' + (ht - 2).toFixed(1) + 'px';
    if (isPast || e - s0 < 20) {
      tl += '<div class="gap past" style="' + pos + '">' + (ht > 26 ? 'Libero ' + hm(g[0]) + '–' + hm(e) : '') + '</div>';
    } else {
      tl += '<button type="button" class="gap" data-act="gap" data-t="' + s0 + '" style="' + pos + '" aria-label="Libero dalle ' + hm(s0) + ' alle ' + hm(e) + ', aggiungi appuntamento">' +
        'Libero ' + hm(s0) + '–' + hm(e) + '&nbsp;·&nbsp;<u>Aggiungi</u></button>';
    }
  });
  if (d === 0 && N.min >= h[0] && N.min <= h[1]) tl += '<div class="now" style="top:' + ((N.min - h[0]) * PX).toFixed(1) + 'px"><span>ora ' + hm(N.min) + '</span></div>';
  tl += '</div></div>';
  o += tl;
  if (!list.length && d >= 0) o += '<div class="dayfoot"><span></span><button type="button" class="textbtn" data-act="block" data-k="' + k + '">Blocca questo giorno</button></div>';
  return o;
}

/* ================= Calendario ================= */
function renderCal() {
  const ym = ui.calMonth, y = +ym.slice(0, 4), m = +ym.slice(5, 7), first = ym + '-01', T = today();
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  let o = '<div class="monthnav"><button class="icon" type="button" data-act="mprev" aria-label="Mese precedente">' + ICON.l + '</button>' +
    '<h1>' + cap(MO[m - 1]) + ' <em>' + y + '</em></h1>' +
    '<button class="icon" type="button" data-act="mnext" aria-label="Mese successivo">' + ICON.r + '</button></div>' +
    '<div class="calbar"><p class="hint" aria-live="polite">' + (ui.blockMode ? 'Tocca un giorno per bloccarlo o sbloccarlo.' : 'Tocca un giorno per aprirlo.') + '</p>' +
    '<button type="button" class="ghost" data-act="bmode" aria-pressed="' + ui.blockMode + '">' + (ui.blockMode ? 'Fatto' : 'Gestisci chiusure') + '</button></div>' +
    '<div class="wds" aria-hidden="true"><span>L</span><span>M</span><span>M</span><span>G</span><span>V</span><span>S</span><span>D</span></div>' +
    '<div class="cal' + (ui.blockMode ? ' blockmode' : '') + '" role="group" aria-label="' + cap(MO[m - 1]) + ' ' + y + '">';
  const lead = (dow(first) + 6) % 7;
  for (let i = 0; i < lead; i++) o += '<span class="blank" aria-hidden="true"></span>';
  for (let dd = 1; dd <= dim; dd++) {
    const k = ym + '-' + pad(dd), st = status(k);
    let cls = 'dc', inner, lab = longDate(k);
    if (k < T) cls += ' past';
    if (k === T) cls += ' today';
    if (k === ui.day) cls += ' sel';
    if (!baseHours(k)) cls += ' sun';
    if (st.closed) {
      cls += ' off';
      inner = '<span class="cs">' + esc(st.short) + '</span>';
      lab += ', ' + st.why.toLowerCase();
    } else {
      if (st.full) cls += ' full';
      let gp = '<span class="pg" aria-hidden="true">';
      for (let j = 0; j < CAP; j++) gp += '<i class="pip' + (j < st.n ? ' on' : '') + '"></i>';
      inner = gp + '</span>' + (st.full ? '<span class="cs">Pieno</span>' : '');
      lab += ', ' + st.n + ' di ' + CAP + (st.full ? ', pieno' : ', ' + (CAP - st.n) + ' ' + plural(CAP - st.n, 'posto libero', 'posti liberi'));
    }
    const disabled = ui.blockMode && !baseHours(k);
    o += '<button type="button" class="' + cls + '" data-act="cday" data-k="' + k + '" aria-label="' + lab + '"' +
      (k === T ? ' aria-current="date"' : '') + (disabled ? ' disabled' : '') + '><span class="dn">' + dd + '</span>' + inner + '</button>';
  }
  const tail = (7 - (lead + dim) % 7) % 7;
  for (let i = 0; i < tail; i++) o += '<span class="blank" aria-hidden="true"></span>';
  o += '</div><div class="legend"><span><i class="pip" aria-hidden="true"></i>posto libero</span>' +
    '<span><i class="pip on" aria-hidden="true"></i>appuntamento</span><span>max ' + CAP + ' al giorno</span></div>';
  return o;
}

/* ================= Numeri ================= */
function renderNum() {
  const T = today(), mon0 = addD(T, -((dow(T) + 6) % 7)), ym = T.slice(0, 7);
  const days = [];
  let wkTot = 0, wkEur = 0;
  for (let i = 0; i < 6; i++) {
    const k = addD(mon0, i), l = dayAppts(k);
    days.push({ k: k, n: l.length, closed: isClosed(k) });
    wkTot += l.length; l.forEach(function (a) { wkEur += SV[a.s].p; });
  }
  const W = 320, H = 170, base = 130, sc = 100 / CAP, bw = 28, gx = 34, step = (W - gx) / 6;
  let svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Appuntamenti questa settimana: ' +
    days.map(function (d) { return WDS[dow(d.k)] + ' ' + (d.closed ? 'chiuso' : d.n); }).join(', ') + '">';
  svg += '<line x1="' + gx + '" x2="' + W + '" y1="' + (base - 100) + '" y2="' + (base - 100) + '" stroke="rgb(239 232 220 / .36)" stroke-dasharray="3 4"/>';
  svg += '<text class="ax" x="0" y="' + (base - 97) + '">MAX ' + CAP + '</text>';
  svg += '<text class="ax" x="0" y="' + (base + 3) + '">0</text>';
  svg += '<line x1="' + gx + '" x2="' + W + '" y1="' + base + '" y2="' + base + '" stroke="rgb(239 232 220 / .36)"/>';
  days.forEach(function (d, i) {
    const x = gx + i * step + (step - bw) / 2, hgt = d.n * sc, fut = d.k > T, isT = d.k === T;
    if (d.closed) {
      svg += '<text class="vl dim" x="' + (x + bw / 2) + '" y="' + (base - 8) + '" text-anchor="middle">–</text>';
    } else if (d.n) {
      svg += fut ? '<rect x="' + (x + 0.5) + '" y="' + (base - hgt + 0.5) + '" width="' + (bw - 1) + '" height="' + (hgt - 0.5) + '" fill="none" stroke="#efe8dc"/>'
                 : '<rect x="' + x + '" y="' + (base - hgt) + '" width="' + bw + '" height="' + hgt + '" fill="#efe8dc"/>';
      svg += '<text class="vl' + (fut ? ' dim' : '') + '" x="' + (x + bw / 2) + '" y="' + (base - hgt - 7) + '" text-anchor="middle">' + d.n + '</text>';
    }
    const hl = isT ? ' style="fill:#efe8dc"' : '';
    svg += '<text class="ax" x="' + (x + bw / 2) + '" y="' + (base + 18) + '" text-anchor="middle"' + hl + '>' + WDS[dow(d.k)].toUpperCase() + '</text>';
    svg += '<text class="ax" x="' + (x + bw / 2) + '" y="' + (base + 32) + '" text-anchor="middle"' + hl + '>' + dnum(d.k) + '</text>';
    if (isT) svg += '<line x1="' + (x + 6) + '" x2="' + (x + bw - 6) + '" y1="' + (base + 37) + '" y2="' + (base + 37) + '" stroke="#efe8dc"/>';
  });
  svg += '</svg>';

  const mA = S.appts.filter(function (a) { return a.k.slice(0, 7) === ym; });
  let eur = 0, web = 0;
  const gc = { Donna: 0, Uomo: 0, Bambino: 0 };
  mA.forEach(function (a) { const s = SV[a.s]; eur += s.p; gc[s.g] = (gc[s.g] || 0) + 1; if (a.src === 'sito') web++; });
  const tot = mA.length || 1;
  function pct(n) { return Math.round(n / tot * 100) + '%'; }
  const sum = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0], horizon = addD(T, 21);
  const y = +ym.slice(0, 4), m = +ym.slice(5, 7), dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  for (let dd = 1; dd <= dim; dd++) {
    const k2 = ym + '-' + pad(dd); if (k2 > horizon || isClosed(k2)) continue;
    const w = dow(k2); sum[w] += dayAppts(k2).length; cnt[w]++;
  }
  const avgs = [1, 2, 3, 4, 5, 6].filter(function (w) { return cnt[w]; }).map(function (w) { return { w: w, a: sum[w] / cnt[w] }; });
  const best = avgs.reduce(function (b, x) { return x.a > b.a ? x : b; }, avgs[0] || { w: 6, a: 0 });
  const openDays = cnt.reduce(function (a, b) { return a + b; }, 0);

  return '<h1 class="dayh" style="margin-top:1.25rem">I tuoi <em>numeri</em></h1>' +
    '<p class="hint" style="margin-top:.5rem">' + cap(MO[m - 1]) + ' ' + y + ' · calcolati dall\'agenda</p>' +
    '<section class="sec" aria-labelledby="h-wk"><span class="label">Questa settimana</span><h2 id="h-wk">' + wkTot + ' ' + plural(wkTot, 'appuntamento', 'appuntamenti') + ' <em>· stima ' + euro(wkEur) + '</em></h2>' + svg +
    '<p class="note">Barre piene: giorni passati e oggi. Barre vuote: prenotazioni già fissate per i prossimi giorni.</p></section>' +
    '<section class="sec" aria-labelledby="h-mo"><span class="label" id="h-mo">' + cap(MO[m - 1]) + '</span><div class="big2">' +
    '<div class="stat"><div class="v num">' + mA.length + '</div><p>appuntamenti nel mese, ' + (openDays ? fmt1(mA.length / openDays) : 0) + ' in media al giorno</p></div>' +
    '<div class="stat"><div class="v num">' + euro(eur) + '<small>stima</small></div><p>somma dei prezzi di listino, i "da" contati al minimo</p></div></div></section>' +
    '<section class="sec" aria-labelledby="h-gr"><span class="label">Clienti</span><h2 id="h-gr">Donna, uomo, <em>bambino</em></h2>' +
    '<div class="stack" aria-hidden="true">' + GROUPS.map(function (g, i) { return gc[g] ? '<i class="d' + (i + 1) + '" style="flex:' + gc[g] + '"></i>' : ''; }).join('') + '</div><ul class="rows">' +
    GROUPS.map(function (g, i) { return '<li><i class="sw d' + (i + 1) + '" aria-hidden="true"></i>' + g + '<span class="ct"><b>' + gc[g] + '</b> · ' + pct(gc[g]) + '</span></li>'; }).join('') + '</ul></section>' +
    '<section class="sec" aria-labelledby="h-src"><span class="label">Come arrivano</span><h2 id="h-src">Dal sito o <em>a mano</em></h2>' +
    '<div class="stack" aria-hidden="true">' + (web ? '<i class="d1" style="flex:' + web + '"></i>' : '') + (mA.length - web ? '<i class="d3" style="flex:' + (mA.length - web) + '"></i>' : '') + '</div><ul class="rows">' +
    '<li><i class="sw d1" aria-hidden="true"></i>Dal sito, da sole<span class="ct"><b>' + web + '</b> · ' + pct(web) + '</span></li>' +
    '<li><i class="sw d3" aria-hidden="true"></i>A mano, da WhatsApp o telefono<span class="ct"><b>' + (mA.length - web) + '</b> · ' + pct(mA.length - web) + '</span></li></ul>' +
    '<p class="note">Ogni prenotazione dal sito è un messaggio in meno a cui rispondere mentre lavori.</p></section>' +
    '<section class="sec" aria-labelledby="h-bd"><span class="label">Il giorno più pieno</span><h2 id="h-bd">Il <em>' + WD[best.w] + '</em></h2>' +
    '<p class="lead">In media <em>' + fmt1(best.a) + '</em> appuntamenti, su ' + CAP + ' posti.</p><div class="wklist">' +
    avgs.map(function (x) {
      return '<div class="wkrow' + (x.w === best.w ? ' top' : '') + '"><span>' + cap(WD[x.w]) + '</span><span class="bar" aria-hidden="true"><i style="width:' + Math.round(x.a / CAP * 100) + '%"></i></span><span class="ct">' + fmt1(x.a) + '</span></div>';
    }).join('') + '</div></section>';
}

/* ================= sheet ================= */
const sheet = $('#sheet'), scrim = $('#scrim');
let sheetOpen = false, lastFocus = null, sheetCtx = null, closeTimer = 0;
function setInert(on) {
  ['#app', '#tabs'].forEach(function (s) {
    const el = $(s); el.inert = on;
    if (on) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden');
  });
}
function openSheet(title, html, opts) {
  opts = opts || {};
  clearTimeout(closeTimer);
  sheet.classList.toggle('full', !!opts.full);
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = html;
  $('#sheetBody').scrollTop = 0;
  $('#sheetBack').hidden = !opts.back;
  $('#sheetHead').classList.toggle('withback', !!opts.back);
  if (!sheetOpen) {
    lastFocus = document.activeElement;
    if (opts.instant) { sheet.classList.add('instant'); scrim.classList.add('instant'); }
    sheet.hidden = false; scrim.hidden = false;
    void sheet.offsetHeight;
    sheet.classList.add('open'); scrim.classList.add('open');
    document.body.classList.add('ag-lock');
    setInert(true);
    sheetOpen = true;
    if (opts.instant) requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.remove('instant'); scrim.classList.remove('instant'); }); });
  }
  const f = opts.focus ? sheet.querySelector(opts.focus) : null;
  (f || $('#sheetTitle')).focus({ preventScroll: true });
}
function closeSheet() {
  if (!sheetOpen) return;
  const booked = sheetCtx && sheetCtx.type === 'client' && cf && cf.booked ? cf.booked : null;
  sheetOpen = false; sheetCtx = null;
  if (booked) cf = null;
  sheet.classList.remove('open'); scrim.classList.remove('open');
  document.body.classList.remove('ag-lock');
  setInert(false);
  closeTimer = setTimeout(function () { if (!sheetOpen) { sheet.hidden = true; scrim.hidden = true; } }, reduced ? 0 : 340);
  const lf = lastFocus; lastFocus = null;
  if (lf && document.body.contains(lf) && lf.focus && lf !== document.body) { try { lf.focus({ preventScroll: true }); } catch (e) {} }
  else $('#view').focus({ preventScroll: true });
  if (booked) announce(booked);
}
document.addEventListener('keydown', function (e) {
  if (!sheetOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
  if (e.key === 'Tab') {
    const f = Array.prototype.filter.call(sheet.querySelectorAll('button:not([disabled]),a[href],input,select'), function (x) { return x.offsetParent !== null; });
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === $('#sheetTitle'))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
});

/* ================= toast ================= */
let toastT = 0, toastFn = null;
function toast(label, text, action, fn, sticky) {
  $('#toastL').textContent = label; $('#toastT').textContent = text;
  const b = $('#toastA'); b.hidden = !action; b.textContent = action || ''; toastFn = fn || null;
  const t = $('#toast'); t.classList.remove('show'); void t.offsetHeight; t.classList.add('show');
  clearTimeout(toastT); if (!sticky) toastT = setTimeout(hideToast, action ? 7000 : 5200);
}
function hideToast() { $('#toast').classList.remove('show'); toastFn = null; }
$('#toastA').addEventListener('click', function () { const f = toastFn; hideToast(); if (f) f(); });
$('#toast').addEventListener('click', function (e) { if (e.target.id !== 'toastA') hideToast(); });

/* ================= dettaglio appuntamento ================= */
function dayWord(k) { const d = diff(today(), k); return d === 0 ? 'di oggi' : d === 1 ? 'di domani' : 'di ' + longDate(k); }
function openAppt(id, confirming, opts) {
  const a = findA(id); if (!a) return;
  const s = SV[a.s], first = a.n.split(' ')[0], digits = a.ph.replace(/\D/g, '');
  const msg = 'Ciao ' + first + ', ti ricordo l\'appuntamento ' + dayWord(a.k) + ' alle ' + hm(a.t) + ' da ' + site.shortName + '.';
  sheetCtx = { type: 'appt', id: id };
  let h = '<p class="label dt">' + cap(longDate(a.k)) + ' · ' + hm(a.t) + '–' + hm(a.t + s.d) + '</p>' +
    '<h3 class="who">' + esc(a.n) + '</h3>' +
    '<dl class="facts"><div><dt>Servizio</dt><dd>' + s.n + ' · ' + s.g + '</dd></div>' +
    '<div><dt>Durata</dt><dd>' + s.d + ' minuti</dd></div>' +
    '<div><dt>Prezzo</dt><dd>' + price(s) + '</dd></div>' +
    '<div><dt>Telefono</dt><dd class="num">' + esc(a.ph) + '</dd></div>' +
    '<div><dt>Arrivato</dt><dd>' + (a.src === 'sito' ? '<span class="tag web">dal sito</span>' : '<span class="tag">a mano</span>') + '</dd></div>' +
    '<div><dt>Stato</dt><dd>' + (a.done ? 'Fatto' : 'Da fare') + '</dd></div></dl>';
  if (confirming) {
    h += '<div class="confirm" role="group" aria-labelledby="cf-q"><p id="cf-q">Annullare l\'appuntamento di ' + esc(first) + ' alle ' + hm(a.t) + '? Il posto torna libero, anche sul sito.</p>' +
      '<div class="acts flat"><button type="button" class="btn" data-act="cancel-yes" data-id="' + a.id + '">Sì, annulla</button>' +
      '<button type="button" class="btn" data-act="cancel-no" data-id="' + a.id + '">No, tienilo</button></div></div>';
  } else {
    const hasPhone = digits.length >= 8;
    h += '<div class="acts">' +
      (hasPhone ? '<a class="btn" href="tel:' + esc(a.ph.replace(/\s/g, '')) + '">' + ICON.phone + 'Chiama</a>' +
        '<a class="btn" href="https://wa.me/' + digits + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">' + ICON.chat + 'WhatsApp</a>' : '') +
      '<button type="button" class="btn" data-act="move" data-id="' + a.id + '">' + ICON.move + 'Sposta</button>' +
      '<button type="button" class="btn" data-act="done" data-id="' + a.id + '" aria-pressed="' + !!a.done + '">' + ICON.check + (a.done ? 'Da fare' : 'Segna fatto') + '</button>' +
      '<button type="button" class="btn wide" data-act="cancel" data-id="' + a.id + '">' + ICON.x + 'Annulla appuntamento</button></div>' +
      (hasPhone ? '<p class="note">WhatsApp si apre con il promemoria già scritto: «' + esc(msg) + '»</p>' : '');
  }
  openSheet(a.n, h, { focus: confirming ? '[data-act="cancel-no"]' : null, instant: opts && opts.instant });
}

/* ================= form nuovo / sposta ================= */
function openForm(opts) {
  const a = opts.id ? findA(opts.id) : null;
  sheetCtx = { type: 'form', id: opts.id || null, wantT: opts.t != null ? opts.t : (a ? a.t : null) };
  const T = today();
  let k = opts.k || (a ? a.k : ui.day);
  if (k < T) k = T;
  const sv = a ? a.s : DEFAULT_SVC.id;
  const opt = GROUPS.map(function (g) {
    return '<optgroup label="' + g + '">' + SVC.filter(function (s) { return s.g === g; }).map(function (s) {
      return '<option value="' + s.id + '"' + (s.id === sv ? ' selected' : '') + '>' + s.n + ' · ' + s.d + '\'</option>';
    }).join('') + '</optgroup>';
  }).join('');
  const h = '<form id="f-own" novalidate>' +
    '<label class="fld"><span class="label">Nome</span><input name="name" autocomplete="off" autocapitalize="words" value="' + (a ? esc(a.n) : '') + '" placeholder="Es. Giulia Rossi"></label>' +
    '<label class="fld"><span class="label">Telefono</span><input name="phone" type="tel" inputmode="tel" autocomplete="off" value="' + (a && a.ph !== '—' ? esc(a.ph) : '') + '" placeholder="+39 333 123 4567"></label>' +
    '<label class="fld"><span class="label">Servizio</span><select name="svc">' + opt + '</select></label>' +
    '<div class="two"><label class="fld"><span class="label">Giorno</span><input name="day" type="date" min="' + T + '" value="' + k + '"></label>' +
    '<label class="fld"><span class="label">Ora</span><select name="time"></select></label></div>' +
    '<p class="err" id="f-err" aria-live="polite"></p>' +
    '<button type="submit" class="btn lacquer">' + (a ? 'Sposta appuntamento' : 'Aggiungi in agenda') + '</button>' +
    '<p class="note">' + (a ? 'Il vecchio orario torna libero.' : 'Comparirà in agenda come «a mano».') + ' Ti propongo solo gli orari in cui il servizio ci sta davvero.</p></form>';
  openSheet(a ? 'Sposta ' + a.n : 'Nuovo appuntamento', h, { back: !!a, instant: opts.instant });
  fillTimes();
}
function fillTimes() {
  const f = $('#f-own'); if (!f) return;
  const k = f.day.value, s = SV[f.svc.value], sel = f.time, err = $('#f-err'), btn = f.querySelector('[type=submit]');
  const cur = sel.value ? +sel.value : sheetCtx.wantT;
  sel.innerHTML = ''; err.textContent = '';
  if (!isKey(k)) { sel.innerHTML = '<option value="">—</option>'; err.textContent = 'Scegli un giorno.'; btn.disabled = true; return; }
  const st = status(k);
  if (st.closed) { sel.innerHTML = '<option value="">—</option>'; err.textContent = cap(longDate(k)) + ': ' + st.why.toLowerCase() + '.'; btn.disabled = true; return; }
  let times = fitTimes(k, s.d, sheetCtx.id);
  if (k === today()) { const nm = NOW().min; times = times.filter(function (t) { return t >= nm; }); }
  if (k < today()) times = [];
  if (!times.length) { sel.innerHTML = '<option value="">—</option>'; err.textContent = 'Nessun orario libero per ' + s.n.toLowerCase() + ' (' + s.d + '\') in questo giorno.'; btn.disabled = true; return; }
  sel.innerHTML = times.map(function (t) { return '<option value="' + t + '">' + hm(t) + '</option>'; }).join('');
  if (cur != null && times.indexOf(cur) > -1) sel.value = String(cur);
  else if (cur != null) { const near = times.filter(function (t) { return t >= cur; })[0]; if (near != null) sel.value = String(near); }
  btn.disabled = false;
  const n = dayAppts(k, sheetCtx.id).length;
  if (n >= CAP) err.textContent = 'Questo giorno ha già ' + n + ' appuntamenti: puoi aggiungerlo lo stesso, online risulta pieno.';
}
function submitOwn(f) {
  const name = f.name.value.trim(), err = $('#f-err');
  f.name.setAttribute('aria-invalid', 'false');
  if (name.length < 2) { err.textContent = 'Scrivi almeno il nome.'; f.name.setAttribute('aria-invalid', 'true'); f.name.focus(); return; }
  const k = f.day.value, t = +f.time.value, s = SV[f.svc.value];
  if (!f.time.value || fitTimes(k, s.d, sheetCtx.id).indexOf(t) < 0) { err.textContent = 'Quell\'orario non è più libero.'; fillTimes(); return; }
  const ph = f.phone.value.trim() || '—';
  const nm = /\.$/.test(name) ? name : shortName(name);
  let a;
  const moved = !!sheetCtx.id;
  if (moved) {
    a = findA(sheetCtx.id); a.k = k; a.t = t; a.s = s.id; a.n = nm; a.ph = ph; a.done = false;
  } else {
    a = { id: newId(), k: k, t: t, s: s.id, n: nm, ph: ph, src: 'mano', done: false };
    S.appts.push(a);
  }
  save();
  closeSheet();
  ui.view = 'oggi'; ui.day = k; ui.flash = a.id; render(); syncUrl();
  toast(moved ? 'Appuntamento spostato' : 'Aggiunto in agenda', a.n + ', ' + s.n + ', ' + WDS[dow(k)] + ' ' + dnum(k) + ' · ' + hm(t));
}

/* ================= prova come cliente ================= */
let cf = null;
function clientSlots(k, s) {
  if (isClosed(k) || k < today()) return [];
  if (dayAppts(k).length >= CAP) return [];
  const gs = {}; gaps(k).forEach(function (g) { gs[g[0]] = 1; });
  let times = fitTimes(k, s.d).filter(function (t) { return t % 30 === 0 || gs[t]; });
  if (k === today()) { const nm = NOW().min + 30; times = times.filter(function (t) { return t >= nm; }); }
  return times;
}
function firstBookableDay(s, from) {
  const T = from || today();
  for (let i = 0; i < 30; i++) { const k = addD(T, i); if (clientSlots(k, s).length) return k; }
  return null;
}
function niceSlot(ts) { return ts.filter(function (t) { return t % 30 === 0; })[0] || ts[0]; }
const EXAMPLE = { name: 'Giorgia Ferraris', phone: '+39 333 482 1190' };
/** preset: { step: 1..4, svc, fill, instant } (usato dai parametri URL) */
function openClient(preset) {
  cf = { step: 1 };
  if (preset) {
    const s = SV[preset.svc] || SV['colore'] || DEFAULT_SVC;
    const step = Math.min(4, Math.max(1, preset.step || 2));
    if (step >= 2) { cf.svc = s.id; cf.step = 2; cf.day = firstBookableDay(s); }
    if (step >= 3 && cf.day) { cf.time = niceSlot(clientSlots(cf.day, s)); cf.step = 3; cf.name = EXAMPLE.name; cf.phone = EXAMPLE.phone; }
    if (step >= 4 && cf.day) { cf.booked = bookFromSite(cf.day, cf.time, s, EXAMPLE.name, EXAMPLE.phone); cf.step = 4; }
  }
  renderClient(null, preset && preset.instant);
}
function bookFromSite(k, t, s, name, ph) {
  const a = { id: newId(), k: k, t: t, s: s.id, n: shortName(name), ph: ph, src: 'sito', done: false };
  S.appts.push(a); save();
  render();
  return a;
}
function renderClient(focusSel, instant) {
  const steps = ['Servizio', 'Giorno e ora', 'Dati'], s = cf.svc ? SV[cf.svc] : null;
  const prevStrip = $('#cl-strip'), keepScroll = prevStrip ? prevStrip.scrollLeft : null;
  let h = '<p class="preview-note"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19"/><path d="M11 18.5h2"/></svg>Anteprima: così lo vede una cliente sul tuo sito</p>' +
    '<div class="cl-brand"><p class="sig">' + esc(site.shortName) + '</p><span class="label">' + esc(site.tagline) + ' · ' + esc(site.address.street) + '</span></div>';
  if (cf.step < 4) {
    h += '<ol class="steps">' + steps.map(function (x, i) {
      return '<li' + (i + 1 === cf.step ? ' aria-current="step"' : '') + (i + 1 < cf.step ? ' class="did"' : '') + '>' + x + '</li>';
    }).join('') + '</ol>';
  }
  if (cf.step === 1) {
    h += '<h3 class="cl-h">Cosa <em>prenoti?</em></h3>';
    GROUPS.forEach(function (g) {
      h += '<div class="grp"><span class="label">' + g + '</span>' + SVC.filter(function (x) { return x.g === g; }).map(function (x) {
        return '<button type="button" class="opt" data-act="cf-svc" data-id="' + x.id + '"><span>' + x.n + '</span><span class="meta">' + x.d + ' min · ' + price(x) + '</span></button>';
      }).join('') + '</div>';
    });
  } else if (cf.step === 2) {
    h += '<h3 class="cl-h">Quando <em>vieni?</em></h3><p class="cl-sum">' + s.n + ' · ' + s.d + ' minuti · ' + price(s) + ' · <button type="button" class="linkish" data-act="cf-goto" data-step="1">cambia</button></p>' +
      '<div class="strip" id="cl-strip" role="group" aria-label="Prossimi giorni">';
    const T = today();
    for (let i = 0; i < 14; i++) {
      const k = addD(T, i), st = status(k), sl = st.closed ? [] : clientSlots(k, s);
      if (i === 0 && !sl.length && !st.full) continue; // oggi è già finita: non la mostro come "pieno"
      const lab = st.closed ? 'Chiuso' : sl.length ? sl.length + ' ' + plural(sl.length, 'orario', 'orari') : 'Pieno';
      h += '<button type="button" class="dayopt" data-act="cf-day" data-k="' + k + '" aria-pressed="' + (k === cf.day) + '"' + (sl.length ? '' : ' disabled') +
        ' aria-label="' + cap(longDate(k)) + ': ' + lab.toLowerCase() + '"><span class="w">' + (i === 0 ? 'oggi' : i === 1 ? 'domani' : WDS[dow(k)]) + '</span><span class="n">' + dnum(k) + '</span><span class="s">' + lab + '</span></button>';
    }
    h += '</div>';
    if (!cf.day) {
      h += '<p class="empty">Nessun posto libero nei prossimi giorni per questo servizio.</p>';
    } else {
      const times = clientSlots(cf.day, s);
      h += '<p class="cl-day">' + cap(longDate(cf.day)) + '</p>';
      if (!times.length) h += '<p class="empty">Questo giorno si è appena riempito. Scegline un altro.</p>';
      const am = times.filter(function (t) { return t < 780; }), pm = times.filter(function (t) { return t >= 780; });
      [['Mattina', am], ['Pomeriggio', pm]].forEach(function (p) {
        if (!p[1].length) return;
        h += '<div class="tgroup"><span class="label">' + p[0] + '</span><div class="times">' + p[1].map(function (t) {
          return '<button type="button" class="chip" data-act="cf-time" data-t="' + t + '" aria-pressed="' + (cf.time === t) + '">' + hm(t) + '</button>';
        }).join('') + '</div></div>';
      });
    }
    h += '<p class="note">I giorni pieni e le chiusure si aggiornano da soli con l\'agenda di ' + esc(site.shortName) + '.</p>';
  } else if (cf.step === 3) {
    h += '<h3 class="cl-h">Quasi <em>fatto</em></h3>' +
      '<div class="recap"><p class="rs">' + s.n + '</p><p class="rm">' + cap(longDate(cf.day)) + ' · ore ' + hm(cf.time) + ' · ' + s.d + ' minuti · ' + price(s) + '</p>' +
      '<button type="button" class="linkish" data-act="cf-goto" data-step="2">Cambia giorno o orario</button></div>' +
      '<form id="f-cl" novalidate>' +
      '<label class="fld"><span class="label">Nome e cognome</span><input name="name" autocomplete="off" autocapitalize="words" value="' + esc(cf.name || '') + '" placeholder="Es. Giulia Rossi"></label>' +
      '<label class="fld"><span class="label">Cellulare</span><input name="phone" type="tel" inputmode="tel" autocomplete="off" value="' + esc(cf.phone || '') + '" placeholder="+39 333 123 4567"></label>' +
      '<p class="err" id="c-err" aria-live="polite"></p>' +
      '<button type="submit" class="btn lacquer">Conferma prenotazione</button>' +
      '<p class="note">Per spostare o annullare basta un messaggio a ' + esc(site.shortName) + ' su WhatsApp.</p></form>';
  } else {
    const a = cf.booked, bs = SV[a.s];
    h += '<div class="okbox"><span class="okmark" aria-hidden="true"></span>' +
      '<h3 class="cl-h">Prenotazione <em>confermata</em></h3>' +
      '<p class="cl-sum">Grazie ' + esc(a.n.split(' ')[0]) + ', ti aspettiamo.</p></div>' +
      '<dl class="facts"><div><dt>Servizio</dt><dd>' + bs.n + '</dd></div>' +
      '<div><dt>Giorno</dt><dd>' + cap(longDate(a.k)) + '</dd></div>' +
      '<div><dt>Ora</dt><dd>' + hm(a.t) + ' · ' + bs.d + ' minuti</dd></div>' +
      '<div><dt>Prezzo</dt><dd>' + price(bs) + '</dd></div>' +
      '<div><dt>Dove</dt><dd>' + esc(site.address.street) + '<br>' + esc(site.address.city) + ', ' + esc(site.address.area) + '</dd></div></dl>' +
      '<p class="note">Per spostare o annullare basta un messaggio a ' + esc(site.shortName) + ' su WhatsApp.</p>' +
      '<button type="button" class="btn finish" data-act="close">Torna alla tua agenda</button>';
  }
  sheetCtx = { type: 'client' };
  openSheet(cf.step === 4 ? 'Fatto' : 'Prenota online', h, { full: true, back: cf.step === 2 || cf.step === 3, focus: focusSel, instant: instant });
  const strip = $('#cl-strip');
  if (strip) {
    if (keepScroll != null) strip.scrollLeft = keepScroll;
    const sel = strip.querySelector('[aria-pressed="true"]');
    if (sel && (sel.offsetLeft < strip.scrollLeft || sel.offsetLeft + sel.offsetWidth > strip.scrollLeft + strip.clientWidth)) strip.scrollLeft = sel.offsetLeft - 16;
  }
}
function submitClient(f) {
  const name = f.name.value.trim(), ph = f.phone.value.trim(), err = $('#c-err'), s = SV[cf.svc];
  cf.name = name; cf.phone = ph;
  f.name.setAttribute('aria-invalid', 'false'); f.phone.setAttribute('aria-invalid', 'false');
  if (name.length < 2) { err.textContent = 'Scrivi il tuo nome.'; f.name.setAttribute('aria-invalid', 'true'); f.name.focus(); return; }
  if (ph.replace(/\D/g, '').length < 8) { err.textContent = 'Serve un numero di cellulare valido.'; f.phone.setAttribute('aria-invalid', 'true'); f.phone.focus(); return; }
  if (clientSlots(cf.day, s).indexOf(cf.time) < 0) { err.textContent = 'Quest\'orario è appena stato preso. Scegline un altro.'; return; }
  cf.booked = bookFromSite(cf.day, cf.time, s, name, ph);
  cf.step = 4;
  renderClient('.finish');
}
/** Dopo la conferma: torna all'agenda, evidenzia l'appuntamento e mostra l'avviso. */
function announce(a, sticky) {
  const s = SV[a.s];
  ui.view = 'oggi'; ui.day = a.k; ui.flash = a.id; ui.fresh = a.id;
  render(); syncUrl();
  toast('Nuova prenotazione dal sito', a.n + ', ' + s.n + ', ' + WDS[dow(a.k)] + ' ' + dnum(a.k) + ' · ' + hm(a.t), null, null, sticky);
}

/* ================= azioni ================= */
function setBlocked(k, on) {
  if (on) {
    const n = dayAppts(k).length;
    if (n) { toast('Non posso bloccarlo', cap(longDate(k)) + ' ha ' + n + ' ' + plural(n, 'appuntamento', 'appuntamenti') + ': spostali prima.'); return false; }
    S.blocked[k] = { r: 'Ferie', s: 'Ferie' };
  } else delete S.blocked[k];
  save(); return true;
}
function goView(v) { ui.view = v; if (v === 'cal') ui.calMonth = ui.day.slice(0, 7); render(); syncUrl(); window.scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
const ACT = {
  tab: function (b) { goView(b.dataset.v); },
  prev: function () { ui.day = addD(ui.day, -1); render(); },
  next: function () { ui.day = addD(ui.day, 1); render(); },
  gotoday: function () { ui.day = today(); render(); },
  new: function () { openForm({ k: ui.day }); },
  gap: function (b) { openForm({ k: ui.day, t: +b.dataset.t }); },
  appt: function (b) { openAppt(b.dataset.id); },
  move: function (b) { openForm({ id: b.dataset.id }); },
  done: function (b) { const a = findA(b.dataset.id); a.done = !a.done; save(); render(); openAppt(a.id); },
  cancel: function (b) { openAppt(b.dataset.id, true); },
  'cancel-no': function (b) { openAppt(b.dataset.id); },
  'cancel-yes': function (b) {
    const a = findA(b.dataset.id); if (!a) return;
    S.appts = S.appts.filter(function (x) { return x.id !== a.id; }); save();
    closeSheet(); render();
    toast('Appuntamento annullato', a.n + ', ' + SV[a.s].n + ', ' + hm(a.t), 'Ripristina', function () { S.appts.push(a); save(); render(); });
  },
  back: function () {
    if (sheetCtx && sheetCtx.type === 'client' && cf) { cf.step = Math.max(1, cf.step - 1); renderClient(); }
    else if (sheetCtx && sheetCtx.type === 'form' && sheetCtx.id) openAppt(sheetCtx.id);
  },
  close: function () { closeSheet(); },
  client: function () { openClient(); },
  'cf-svc': function (b) { cf.svc = b.dataset.id; cf.day = firstBookableDay(SV[cf.svc]); cf.time = null; cf.step = 2; renderClient(); },
  'cf-day': function (b) { cf.day = b.dataset.k; cf.time = null; cf.step = 2; renderClient('[data-k="' + cf.day + '"]'); },
  'cf-time': function (b) { cf.time = +b.dataset.t; cf.step = 3; renderClient(); },
  'cf-goto': function (b) { cf.step = +b.dataset.step; renderClient(); },
  mprev: function () { let y = +ui.calMonth.slice(0, 4), m = +ui.calMonth.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } ui.calMonth = y + '-' + pad(m); render(); },
  mnext: function () { let y = +ui.calMonth.slice(0, 4), m = +ui.calMonth.slice(5, 7) + 1; if (m > 12) { m = 1; y++; } ui.calMonth = y + '-' + pad(m); render(); },
  bmode: function () { ui.blockMode = !ui.blockMode; render(); const x = document.querySelector('[data-act="bmode"]'); if (x) x.focus(); },
  cday: function (b) {
    const k = b.dataset.k;
    if (ui.blockMode) {
      if (!baseHours(k)) return;
      const was = !!S.blocked[k];
      if (setBlocked(k, !was)) { render(); toast(was ? 'Giorno sbloccato' : 'Giorno bloccato', cap(longDate(k)) + (was ? ' torna prenotabile.' : ': chiuso anche sul sito.')); }
      const x = document.querySelector('[data-k="' + k + '"]'); if (x) x.focus();
      return;
    }
    ui.day = k; goView('oggi');
  },
  block: function (b) { if (setBlocked(b.dataset.k, true)) { render(); toast('Giorno bloccato', cap(longDate(b.dataset.k)) + ': chiuso anche sul sito.'); } },
  unblock: function (b) { setBlocked(b.dataset.k, false); render(); toast('Giorno sbloccato', cap(longDate(b.dataset.k)) + ' torna prenotabile.'); },
  reset: function () {
    try { window.localStorage.removeItem(KEY); } catch (e) {}
    S = seedState(); save();
    ui = { view: ui.view, day: today(), calMonth: today().slice(0, 7), blockMode: false, flash: null, fresh: null };
    render(); window.scrollTo(0, 0); toast('Demo ripristinata', 'Agenda tornata ai dati di esempio.');
  }
};
document.addEventListener('click', function (e) {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const fn = ACT[b.dataset.act]; if (fn) { e.preventDefault(); fn(b, e); }
});
document.addEventListener('submit', function (e) {
  if (e.target.id === 'f-own') { e.preventDefault(); submitOwn(e.target); }
  else if (e.target.id === 'f-cl') { e.preventDefault(); submitClient(e.target); }
});
document.addEventListener('change', function (e) {
  if (e.target.form && e.target.form.id === 'f-own' && (e.target.name === 'svc' || e.target.name === 'day')) fillTimes();
});

/* ================= avvio (con parametri URL) ================= */
function boot() {
  let q = null;
  try { q = new URLSearchParams(window.location.search); } catch (e) {}
  const get = function (n) { return q ? q.get(n) : null; };
  const v = (get('vista') || window.location.hash.replace('#', '') || '').toLowerCase();
  if (v) {
    // Schermata aperta da link: tutto fermo al primo frame (screenshot), le transizioni tornano al primo tocco.
    still = true;
    document.documentElement.classList.add('ag-still');
    const wake = function () { still = false; document.documentElement.classList.remove('ag-still'); };
    window.addEventListener('pointerdown', wake, { once: true, capture: true });
    window.addEventListener('keydown', wake, { once: true, capture: true });
  }
  const g = get('giorno');
  if (isKey(g)) { ui.day = g; ui.calMonth = g.slice(0, 7); }
  ui.view = v === 'calendario' ? 'cal' : v === 'numeri' ? 'num' : 'oggi';
  render();
  const svc = get('servizio');
  if (v === 'cliente-servizio') openClient({ step: 1, instant: true });
  else if (v === 'cliente' || v === 'cliente-orario') openClient({ svc: svc, step: 2, instant: true });
  else if (v === 'cliente-dati') openClient({ svc: svc, step: 3, instant: true });
  else if (v === 'cliente-ok') { noSave = true; openClient({ svc: svc, step: 4, instant: true }); }
  else if (v === 'avviso') {
    noSave = true;
    const s = SV[svc] || SV['colore'] || DEFAULT_SVC, k = firstBookableDay(s);
    if (k) announce(bookFromSite(k, niceSlot(clientSlots(k, s)), s, EXAMPLE.name, EXAMPLE.phone), true);
  } else if (v === 'nuovo') openForm({ k: ui.day, instant: true });
  else if (v === 'appuntamento') {
    let k = ui.day, l = [];
    for (let i = 0; i < 14 && !(l = dayAppts(k)).length; i++) k = addD(k, 1);
    if (l.length) { if (k !== ui.day) { ui.day = k; render(); } openAppt((l.find(function (a) { return !a.done; }) || l[0]).id, false, { instant: true }); }
  }
}
boot();
// aggiorna la linea "ora" ogni minuto
setInterval(function () { if (!sheetOpen && ui.view === 'oggi' && ui.day === today()) render(); }, 60000);
