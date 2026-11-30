// Calendrier liturgique simplifié (rite romain) : temps, couleur du jour et fêtes de la paroisse.
// Indicatif : il ne remplace pas l'ordo du diocèse.
import { addDays, fmt, pd, today0, dtime } from './dates.js';

export const COLORS = {
  vert: { hex: '#2F7D4F', name: 'vert' },
  violet: { hex: '#6B3FA0', name: 'violet' },
  blanc: { hex: '#C9A227', name: 'blanc' },
  rouge: { hex: '#B3261E', name: 'rouge' },
  rose: { hex: '#C8508A', name: 'rose' },
};

export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

// Mêmes fêtes que la première version de l'appli (champ « fixed » pour celles de la paroisse).
export const FEASTS = [
  { n: 'Sainte Marie, Mère de Dieu', f: [1, 1], t: '09:00', c: 'blanc' },
  { n: 'Mercredi des Cendres', e: -46, t: '19:00', c: 'violet' },
  { n: 'Dimanche des Rameaux', e: -7, t: '09:00', c: 'rouge' },
  { n: 'Jeudi saint', e: -3, t: '19:00', c: 'blanc' },
  { n: 'Vendredi saint', e: -2, t: '15:00', c: 'rouge' },
  { n: 'Veillée pascale', e: -1, t: '20:00', c: 'blanc' },
  { n: 'Pâques', e: 0, t: '09:00', c: 'blanc' },
  { n: 'Ascension', e: 39, t: '09:00', c: 'blanc' },
  { n: 'Pentecôte', e: 49, t: '09:00', c: 'rouge' },
  { n: 'Fête de saint Marc', f: [4, 25], t: '09:00', c: 'rouge' },
  { n: 'Assomption', f: [8, 15], t: '09:00', c: 'blanc' },
  { n: 'Toussaint', f: [11, 1], t: '09:00', c: 'blanc' },
  { n: 'Commémoration des défunts', f: [11, 2], t: '18:00', c: 'violet' },
  { n: 'Immaculée Conception', f: [12, 8], t: '18:00', c: 'blanc' },
  { n: 'Veillée de Noël', f: [12, 24], t: '22:00', c: 'blanc' },
  { n: 'Noël', f: [12, 25], t: '09:00', c: 'blanc' },
];
const occ = (f, y) => (f.f ? new Date(y, f.f[0] - 1, f.f[1]) : addDays(easter(y), f.e));

function adventStart(y) {
  const xmas = new Date(y, 11, 25);
  const a4 = addDays(xmas, -(xmas.getDay() === 0 ? 7 : xmas.getDay()));
  return addDays(a4, -21);
}
function baptism(y) {
  const j6 = new Date(y, 0, 6);
  return addDays(j6, 7 - j6.getDay() || 7);
}
const ORD = ['1er', '2e', '3e', '4e', '5e', '6e'];

/** Temps liturgique et couleur d'un jour. */
export function season(d) {
  const y = d.getFullYear(), k = fmt(d), E = easter(y), t = d.getTime();
  const at = (x) => x.getTime();
  const a1 = adventStart(y), ash = addDays(E, -46), pent = addDays(E, 49);
  const sunday = d.getDay() === 0;
  // Fêtes à couleur propre
  for (const f of FEASTS) if (fmt(occ(f, y)) === k) {
    const name = f.n === 'Veillée pascale' ? 'Samedi saint' : f.n;
    return { label: name, color: f.n === 'Veillée pascale' ? 'violet' : f.c };
  }
  if (k === fmt(addDays(a1, -7))) return { label: 'Christ, Roi de l’univers', color: 'blanc' };
  if (k === fmt(addDays(pent, 7))) return { label: 'Sainte Trinité', color: 'blanc' };
  if (t >= at(a1) && t < at(new Date(y, 11, 25))) {
    const w = Math.floor((t - at(a1)) / 6048e5);
    if (sunday) return { label: `${ORD[w]} dimanche de l’Avent`, color: w === 2 ? 'rose' : 'violet' };
    return { label: 'Temps de l’Avent', color: 'violet' };
  }
  if ((d.getMonth() === 11 && d.getDate() >= 25) || t <= at(baptism(y))) {
    if (k === fmt(baptism(y))) return { label: 'Baptême du Seigneur', color: 'blanc' };
    return { label: 'Temps de Noël', color: 'blanc' };
  }
  if (t > at(ash) && t < at(addDays(E, -7))) {
    const w = Math.floor((t - at(addDays(ash, 4))) / 6048e5);
    if (sunday) return { label: `${ORD[w]} dimanche de Carême`, color: w === 3 ? 'rose' : 'violet' };
    return { label: 'Temps du Carême', color: 'violet' };
  }
  if (t > at(addDays(E, -7)) && t < at(addDays(E, -3))) return { label: 'Semaine sainte', color: 'violet' };
  if (t > at(E) && t < at(pent)) {
    const w = Math.floor((t - at(E)) / 6048e5);
    if (sunday) return { label: `${ORD[w] || (w + 1) + 'e'} dimanche de Pâques`, color: 'blanc' };
    return { label: 'Temps pascal', color: 'blanc' };
  }
  return { label: 'Temps ordinaire', color: 'vert' };
}

export function feastsOn(d, fixed = []) {
  const k = fmt(d), y = d.getFullYear(), r = [];
  FEASTS.forEach((f) => { if (fmt(occ(f, y)) === k) r.push(f.n); });
  fixed.forEach((f) => { const b = pd(f.date); if (f.yearly ? b.getMonth() === d.getMonth() && b.getDate() === d.getDate() : f.date === k) r.push(f.n); });
  return r;
}

export function upcoming(fixed = []) {
  const t0 = today0(), y = t0.getFullYear(), L = [];
  FEASTS.forEach((f) => { for (const yy of [y, y + 1]) { const d = occ(f, yy); if (d >= t0) { L.push({ n: f.n, d, t: f.t, c: f.c }); break; } } });
  fixed.forEach((f) => {
    const b = pd(f.date);
    if (f.yearly) { for (const yy of [y, y + 1]) { const d = new Date(yy, b.getMonth(), b.getDate()); if (d >= t0) { L.push({ n: f.n, d, t: f.t, id: f.id }); break; } } }
    else if (b >= t0) L.push({ n: f.n, d: b, t: f.t, id: f.id });
  });
  const now = Date.now();
  return L.filter((x) => dtime(x.d, x.t).getTime() > now - 3 * 36e5).sort((a, b) => dtime(a.d, a.t) - dtime(b.d, b.t));
}
