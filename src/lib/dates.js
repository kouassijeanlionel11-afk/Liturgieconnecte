export const pad = (n) => String(n).padStart(2, '0');
export const fmt = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const pd = (s) => { const [y, m, d] = s.split('-'); return new Date(+y, +m - 1, +d); };
export const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
export const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
/** La paroisse programme du samedi au vendredi : la semaine commence le samedi qui précède (ou le jour même). */
export const WEEK_START = 6;
export const weekStart = (d) => addDays(d, -((d.getDay() - WEEK_START + 7) % 7));
/** Jours de la semaine dans l'ordre de la paroisse, en abrégé (Sam, Dim, Lun…). */
export const WEEK_HEADS = Array.from({ length: 7 }, (_, i) => ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][(WEEK_START + i) % 7]);
export const today0 = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
export const sameDay = (a, b) => fmt(a) === fmt(b);
export const hm = (t) => t.replace(/:00$/, 'H').replace(':', 'H');
export const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const longDate = (d) => cap1(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })).replace(/ 1 /, ' 1er ');
export const shortDate = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).replace(/^1 /, '1er ');
export const monthName = (d) => cap1(d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }));
export const JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
export const dtime = (d, t) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), +t.slice(0, 2), +t.slice(3, 5));
export function weekTitle(ws) {
  const we = addDays(ws, 6);
  const day = (d) => d.toLocaleDateString('fr-FR', { weekday: 'long' });
  return `Du ${day(ws)} ${shortDate(ws)} au ${day(we)} ${shortDate(we)}`;
}
