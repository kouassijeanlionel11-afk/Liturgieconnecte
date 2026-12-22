// Verset du jour : l'acclamation à l'Évangile de la messe du jour, lue chez l'AELF
// (Association épiscopale liturgique pour les pays francophones, https://www.aelf.org).
// Le texte n'est jamais copié dans l'appli : il est demandé à l'AELF à l'ouverture, puis gardé
// dans le navigateur pour la journée (donc lisible hors connexion le reste du jour).
import { fmt, today0, addDays } from './dates.js';

const ZONE = 'afrique';
const PREFIX = 'aelf-verset-v1:';
const inflight = new Map();

export const aelfUrl = (k) => `https://www.aelf.org/${k}/${ZONE}/messe`;

/** Texte brut d'un extrait HTML de l'AELF. DOMParser n'exécute rien et ne charge rien. */
function plain(html, { dropBold = false } = {}) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  doc.querySelectorAll('script, style, template').forEach((n) => n.remove());
  if (dropBold) doc.querySelectorAll('strong, b').forEach((n) => n.remove());
  doc.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
  doc.querySelectorAll('p').forEach((p) => p.append('\n'));
  return (doc.body.textContent || '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim();
}

/** Choisit le verset dans la réponse de l'AELF : acclamation à l'Évangile, sinon refrain du psaume. */
export function pickVerse(json) {
  const messes = [...(json?.messes || [])].sort((a, b) => (b.nom === 'Messe du jour') - (a.nom === 'Messe du jour'));
  const lectures = messes.flatMap((m) => m.lectures || []);
  const gospelRef = lectures.find((l) => l.type === 'evangile')?.ref || '';
  for (const l of lectures) {
    if (!l.verset_evangile) continue;
    // Les « Alléluia » et formules de louange sont en gras chez l'AELF : on garde le verset seul.
    let text = plain(l.verset_evangile, { dropBold: true });
    if (!text) text = plain(l.verset_evangile).split('\n').filter((x) => !/allélu/i.test(x)).join('\n').trim();
    if (text) return { text, ref: l.ref_verset || '', kind: 'acclamation', gospelRef };
  }
  const ps = lectures.find((l) => l.refrain_psalmique);
  if (ps) {
    const text = plain(ps.refrain_psalmique);
    if (text) return { text, ref: ps.ref_refrain || '', kind: 'refrain', gospelRef };
  }
  return null;
}

function readCache(k) {
  try { const v = JSON.parse(localStorage.getItem(PREFIX + k)); return v && v.text ? v : null; } catch { return null; }
}
function writeCache(k, v) {
  try {
    localStorage.setItem(PREFIX + k, JSON.stringify(v));
    const oldest = fmt(addDays(today0(), -10));
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith(PREFIX) && key.slice(PREFIX.length) < oldest) localStorage.removeItem(key);
    }
  } catch { /* stockage plein ou refusé : le verset s'affichera quand même */ }
}

async function load(k) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(`https://api.aelf.org/v1/messes/${k}/${ZONE}`, { signal: ctl.signal });
    if (!r.ok) throw new Error(`AELF ${r.status}`);
    const v = pickVerse(await r.json());
    if (!v) throw new Error('Aucun verset pour ce jour');
    const out = { ...v, date: k };
    writeCache(k, out);
    return out;
  } finally { clearTimeout(timer); }
}

/** Verset d'un jour (objet Date). Rejette si l'AELF est injoignable et que rien n'est en mémoire. */
export function verseOfDay(date) {
  const k = fmt(date);
  const cached = readCache(k);
  if (cached) return Promise.resolve(cached);
  if (!inflight.has(k)) inflight.set(k, load(k).finally(() => inflight.delete(k)));
  return inflight.get(k);
}
