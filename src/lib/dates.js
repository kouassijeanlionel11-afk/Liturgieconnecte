export const pad = (n) => String(n).padStart(2, '0');
export const fmt = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const pd = (s) => { const [y, m, d] = s.split('-'); return new Date(+y, +m - 1, +d); };
export const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
export const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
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
  const a = ws.toLocaleDateString('fr-FR', { day: 'numeric', ...(ws.getMonth() !== we.getMonth() ? { month: 'short' } : {}) }).replace(/^1(?=\s|$)/, '1er');
  return `Semaine du ${a} au ${shortDate(we)}`;
}
