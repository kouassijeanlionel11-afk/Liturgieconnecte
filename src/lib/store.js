// État de l'appli et synchronisation. Le format est celui de la première version
// (même table « kv », mêmes clés) : les deux versions peuvent fonctionner ensemble.
import { useSyncExternalStore } from 'react';
import { supabase } from './supabase.js';
import { fmt, addDays, weekStart, pd, today0 } from './dates.js';
import { demoState } from './demo.js';

export const POSTES = [
  ['cer', 'Cérémoniaire', 1], ['thu', 'Thuriféraire', 1], ['pc', 'Porte-croix', 1],
  ['cero', 'Céroféraires', 2], ['acs', 'Acolytes supérieurs', 2], ['aci', 'Acolytes inférieurs', 2],
];
const KEYS = { live: 'liturgieconnecte-v1', demo: 'liturgieconnecte-demo' };
const GLOB = ['servants', 'masses', 'fixed'];

export const DEF = () => ({
  servants: [], caps: {}, specials: {}, assign: {}, labels: {}, fixed: [],
  masses: [
    { id: 'm1', label: 'Messe du matin', days: [1, 2, 3, 4, 5], time: '06:00' },
    { id: 'm2', label: 'Messe du soir', days: [1, 2, 3, 4, 5], time: '19:00' },
    { id: 'm3', label: 'Messe du samedi soir', days: [6], time: '19:00' },
    { id: 'm4', label: 'Messe dominicale', days: [0], time: '07:00' },
    { id: 'm5', label: 'Messe dominicale', days: [0], time: '09:00' },
    { id: 'm6', label: 'Messe dominicale', days: [0], time: '18:00' },
  ],
});

function normalize(s) {
  const d = DEF();
  s = s && typeof s === 'object' ? s : d;
  for (const k of ['servants', 'masses', 'fixed']) if (!Array.isArray(s[k])) s[k] = k === 'masses' ? d.masses : [];
  for (const k of ['caps', 'specials', 'assign', 'labels']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  for (const k in s.assign) if (Array.isArray(s.assign[k])) s.assign[k] = {};
  return s;
}

// ——— état partagé
const st = { S: DEF(), mode: null, status: 'local', statusMsg: '', email: '', v: 0 };
const subs = new Set();
const emit = () => { st.v++; subs.forEach((f) => f()); };
export function useStore() {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => st.v);
  return st;
}
export const getS = () => st.S;

function persist() { try { localStorage.setItem(KEYS[st.mode || 'demo'], JSON.stringify(st.S)); } catch (e) { /* stockage plein ou bloqué */ } }
/** Toute modification passe par ici : enregistre, synchronise, prévient l'interface. */
export function commit(fn) { fn(st.S); persist(); emit(); syncSoon(); }

// ——— lecture
export function services(d) {
  const S = st.S, k = fmt(d);
  const a = S.masses.filter((m) => m.days.includes(d.getDay())).map((m) => ({
    key: k + '|' + m.id, label: S.labels[k + '|' + m.id] ?? m.label, time: m.time, sp: false,
    pos: m.postes ?? !m.days.every((j) => j >= 1 && j <= 5),
  }));
  const b = (S.specials[k] || []).map((m) => ({ key: k + '|' + m.id, label: S.labels[k + '|' + m.id] ?? m.label, time: m.time, sp: true, id: m.id, date: k, pos: m.postes ?? true }));
  return a.concat(b).sort((x, y) => x.time.localeCompare(y.time));
}
export const capOf = (key, p) => st.S.caps[key + '~' + p[0]] ?? p[2];
export const assigned = (key, post) => (st.S.assign[key] || {})[post] || [];
export const allAssigned = (key) => Object.values(st.S.assign[key] || {}).flat();
export function fill(s) {
  if (!s.pos) { const n = allAssigned(s.key).length; return { n, of: null }; }
  return { n: POSTES.reduce((a, p) => a + Math.min(assigned(s.key, p[0]).length, capOf(s.key, p)), 0), of: POSTES.reduce((a, p) => a + capOf(s.key, p), 0) };
}
/** Nombre de services par servant : total et sur le mois `monthKey` (AAAA-MM). */
export function counts(monthKey = fmt(today0()).slice(0, 7)) {
  const c = {};
  for (const k in st.S.assign) {
    const dt = k.split('|')[0];
    for (const p in st.S.assign[k]) for (const n of st.S.assign[k][p]) { (c[n] = c[n] || { t: 0, m: 0 }).t++; if (dt.startsWith(monthKey)) c[n].m++; }
  }
  return c;
}

// ——— écritures
export const act = {
  assign: (key, post, name) => commit((S) => { const a = (S.assign[key] = S.assign[key] || {}); if (!(a[post] || []).includes(name)) a[post] = [...(a[post] || []), name]; }),
  unassign: (key, post, name) => commit((S) => {
    const a = S.assign[key]; if (!a) return;
    a[post] = (a[post] || []).filter((x) => x !== name);
    if (!a[post].length) delete a[post];
    if (!Object.keys(a).length) delete S.assign[key];
  }),
  setCap: (key, post, v) => commit((S) => { S.caps[key + '~' + post] = Math.max(0, Math.min(8, v)); }),
  setLabel: (key, v) => commit((S) => { if (v.trim()) S.labels[key] = v.trim(); else delete S.labels[key]; }),
  addSpecial: (date, label, time, postes) => commit((S) => { (S.specials[date] = S.specials[date] || []).push({ id: 's' + Date.now(), label: label || 'Messe spéciale', time: time || '10:00', postes }); }),
  delSpecial: (date, id) => commit((S) => {
    S.specials[date] = (S.specials[date] || []).filter((x) => x.id !== id);
    if (!S.specials[date].length) delete S.specials[date];
    const k = date + '|' + id;
    delete S.assign[k]; delete S.labels[k];
    for (const c of Object.keys(S.caps)) if (c.startsWith(k + '~')) delete S.caps[c];
  }),
  setSpecialTime: (date, id, t) => commit((S) => { const m = (S.specials[date] || []).find((x) => x.id === id); if (m) m.time = t; }),
  addServant: (n) => commit((S) => { if (!S.servants.includes(n)) { S.servants.push(n); S.servants.sort((a, b) => a.localeCompare(b, 'fr')); } }),
  delServant: (n) => commit((S) => { S.servants = S.servants.filter((x) => x !== n); }),
  addFixed: (n, date, t, yearly) => commit((S) => { S.fixed.push({ id: 'f' + Date.now(), n, date, t, yearly }); }),
  delFixed: (id) => commit((S) => { S.fixed = S.fixed.filter((x) => x.id !== id); }),
  setMass: (id, patch) => commit((S) => { const m = S.masses.find((x) => x.id === id); if (m) Object.assign(m, patch); }),
  addMass: () => commit((S) => { S.masses.push({ id: 'm' + Date.now(), label: 'Nouvelle messe', days: [0], time: '10:00', postes: true }); }),
  delMass: (id) => commit((S) => { S.masses = S.masses.filter((m) => m.id !== id); }),
  copyPrevWeek: (ws) => commit((S) => {
    const isRegular = (k) => S.masses.some((m) => m.id === k.split('|')[1].split('~')[0]);
    for (let i = 0; i < 7; i++) {
      const kf = fmt(addDays(ws, i - 7)), kt = fmt(addDays(ws, i));
      for (const o of ['assign', 'labels', 'caps']) {
        for (const k of Object.keys(S[o])) if (k.startsWith(kt + '|') && isRegular(k)) delete S[o][k];
        for (const k of Object.keys(S[o])) if (k.startsWith(kf + '|') && isRegular(k)) S[o][kt + k.slice(kf.length)] = JSON.parse(JSON.stringify(S[o][k]));
      }
    }
  }),
  importAll: (o) => commit((S) => { const n = normalize(o); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, n); }),
};

// ——— modes
const MODE_KEY = 'liturgieconnecte-mode';
export function startDemo() {
  try { localStorage.setItem(MODE_KEY, 'demo'); } catch (e) { /* rien */ }
  st.mode = 'demo'; st.status = 'local'; st.email = '';
  let saved = null; try { saved = JSON.parse(localStorage.getItem(KEYS.demo)); } catch (e) { /* rien */ }
  st.S = normalize(saved && saved.servants?.length ? saved : demoState());
  persist(); emit();
}
export function resetDemo() { st.S = normalize(demoState()); persist(); emit(); }
export function leave() {
  try { localStorage.removeItem(MODE_KEY); } catch (e) { /* rien */ }
  if (st.mode === 'live') { supabase.removeAllChannels(); supabase.auth.signOut(); }
  st.mode = null; st.status = 'local'; online = false; lastFlat = {}; emit();
}

// ——— synchronisation Supabase (port fidèle de la première version)
let online = false, lastFlat = {}, pushT = null, retry = 0;
const setStatus = (s, msg = '') => { st.status = s; st.statusMsg = msg; emit(); };
function flat() {
  const S = st.S, o = { masses: S.masses, fixed: S.fixed || [] };
  S.servants.forEach((n) => { o['servant:' + n] = 1; });
  for (const n of ['assign', 'labels', 'caps']) for (const k in S[n]) o[n + ':' + k] = S[n][k];
  for (const k in S.specials) if (S.specials[k].length) o['specials:' + k] = S.specials[k];
  return o;
}
function unflat(o) {
  const s = { servants: [...(o.servants || [])], masses: o.masses || DEF().masses, fixed: o.fixed || [], specials: {}, assign: {}, labels: {}, caps: {} };
  for (const k in o) {
    if (k.startsWith('servant:')) { s.servants.push(k.slice(8)); continue; }
    const i = k.indexOf(':');
    if (i > 0 && s[k.slice(0, i)]) s[k.slice(0, i)][k.slice(i + 1)] = o[k];
  }
  s.servants = [...new Set(s.servants)].sort((a, b) => a.localeCompare(b, 'fr'));
  return normalize(s);
}
const snap = (o) => { const r = {}; for (const k in o) r[k] = JSON.stringify(o[k]); return r; };
function setKey(k, v) {
  const S = st.S;
  if (k.startsWith('servant:')) { const n = k.slice(8); if (!S.servants.includes(n)) { S.servants.push(n); S.servants.sort((a, b) => a.localeCompare(b, 'fr')); } return; }
  if (GLOB.includes(k)) S[k] = v; else { const i = k.indexOf(':'); (S[k.slice(0, i)] = S[k.slice(0, i)] || {})[k.slice(i + 1)] = v; }
}
function delKey(k) {
  const S = st.S;
  if (k.startsWith('servant:')) S.servants = S.servants.filter((x) => x !== k.slice(8));
  else if (k === 'masses') S.masses = DEF().masses;
  else if (k === 'fixed') S.fixed = [];
  else { const i = k.indexOf(':'); if (S[k.slice(0, i)]) delete S[k.slice(0, i)][k.slice(i + 1)]; }
}
function syncSoon() { if (st.mode !== 'live' || !online) return; clearTimeout(pushT); setStatus('sync'); pushT = setTimeout(push, 500); }
async function push() {
  pushT = null;
  const cur = flat(), s = snap(cur), up = [], del = [];
  for (const k in s) if (s[k] !== lastFlat[k]) up.push({ key: k, value: cur[k], updated_at: new Date().toISOString() });
  for (const k in lastFlat) if (!(k in s)) del.push(k);
  if (!up.length && !del.length) { setStatus('on'); return; }
  const r1 = up.length ? await supabase.from('kv').upsert(up) : {}, r2 = del.length ? await supabase.from('kv').delete().in('key', del) : {};
  if (r1.error || r2.error) { setStatus('err', (r1.error || r2.error).message); setTimeout(push, 10000); return; }
  up.forEach((r) => { lastFlat[r.key] = JSON.stringify(r.value); });
  del.forEach((k) => { delete lastFlat[k]; });
  setStatus('on');
}
async function startSync() {
  setStatus('sync');
  const { data, error } = await supabase.from('kv').select('key,value');
  if (error) { setStatus('err', error.message); if (++retry < 4) setTimeout(startSync, 8000); return; }
  retry = 0;
  const o = {}; data.forEach((r) => { o[r.key] = r.value; });
  lastFlat = snap(o);
  st.S = data.length ? unflat(o) : normalize(st.S);
  online = true; persist(); setStatus('on');
  if (!data.length) await push();
  supabase.channel('kv-live').on('postgres_changes', { event: '*', schema: 'public', table: 'kv' }, (ev) => {
    const isDel = ev.eventType === 'DELETE', row = isDel ? ev.old : ev.new;
    if (!row || !row.key) return;
    if (isDel) { if (!(row.key in lastFlat)) return; delete lastFlat[row.key]; delKey(row.key); }
    else { const j = JSON.stringify(row.value); if (lastFlat[row.key] === j) return; lastFlat[row.key] = j; setKey(row.key, row.value); }
    persist(); emit();
  }).subscribe();
}
async function enterLive(email) {
  st.mode = 'live'; st.email = email || '';
  let cache = null; try { cache = JSON.parse(localStorage.getItem(KEYS.live)); } catch (e) { /* rien */ }
  st.S = normalize(cache || DEF());
  emit();
  await startSync();
}
export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.status === 400 ? 'E-mail ou mot de passe incorrect.' : 'Connexion impossible : ' + error.message);
  try { localStorage.removeItem(MODE_KEY); } catch (e) { /* rien */ }
  await enterLive(data.user.email);
}
/** Reprend une session déjà ouverte sur cet appareil. */
export async function resume() {
  const { data } = await supabase.auth.getSession();
  if (data.session) { await enterLive(data.session.user.email); return true; }
  let m = null; try { m = localStorage.getItem(MODE_KEY); } catch (e) { /* rien */ }
  if (m === 'demo') { startDemo(); return true; }
  return false;
}

export function exportJSON() { return JSON.stringify(st.S, null, 2); }
export const weekOf = (d) => weekStart(d);
export { pd };
