// Données de test du mode démo. Noms inventés ; rien n'est envoyé à Supabase.
import { fmt, addDays, monday, today0 } from './dates.js';

const NAMES = [
  'Abou Kader', 'Adou Josué', 'Aka Prince', 'Amani Emmanuel', 'Assi Bertin', 'Bamba Ibrahim', 'Bi Tra Wilfried', 'Brou Ange',
  'Coulibaly Fabrice', 'Dago Désiré', 'Diomandé Joël', 'Ehui Hermann', 'Gnagne Yannick', 'Gbané Samuel', 'Kassi Junior', 'Kouadio Marc',
  'Kouamé Paul', 'Koné Daniel', 'Kra Éric', 'Loukou Thierry', 'Mensah Gaël', 'N’Dri Christian', 'N’Guessan Stéphane', 'Ouattara Moïse',
  'Sery Arnaud', 'Soro Jonathan', 'Tanoh Rodrigue', 'Touré Aristide', 'Yao Franck', 'Yapi Landry', 'Zadi Hervé', 'Zoro Benjamin',
];
const POSTS = [['cer', 1], ['thu', 1], ['pc', 1], ['cero', 2], ['acs', 2], ['aci', 2]];

export function demoState() {
  const S = {
    servants: [...NAMES].sort((a, b) => a.localeCompare(b, 'fr')),
    masses: [
      { id: 'm1', label: 'Messe du matin', days: [1, 2, 3, 4, 5], time: '06:00' },
      { id: 'm2', label: 'Messe du soir', days: [1, 2, 3, 4, 5], time: '19:00' },
      { id: 'm3', label: 'Messe du samedi soir', days: [6], time: '19:00' },
      { id: 'm4', label: 'Messe dominicale', days: [0], time: '07:00' },
      { id: 'm5', label: 'Messe dominicale', days: [0], time: '09:00' },
      { id: 'm6', label: 'Messe dominicale', days: [0], time: '18:00' },
    ],
    fixed: [], caps: {}, specials: {}, assign: {}, labels: {},
  };
  // Générateur pseudo-aléatoire fixe : la démo est la même à chaque ouverture.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const ws = monday(today0()), used = {};
  const take = (k) => {
    for (let tries = 0; tries < 50; tries++) {
      const n = NAMES[Math.floor(rnd() * NAMES.length)];
      if (!(used[k] || []).includes(n)) { (used[k] = used[k] || []).push(n); return n; }
    }
    return NAMES[0];
  };
  // Trois semaines passées entièrement programmées, la semaine en cours à moitié.
  for (let w = -3; w <= 0; w++) {
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, w * 7 + i), k = fmt(d), dow = d.getDay();
      if (w === 0 && i > 2 && dow !== 0) continue;
      for (const m of S.masses) {
        if (!m.days.includes(dow)) continue;
        const key = k + '|' + m.id, pos = !m.days.every((j) => j >= 1 && j <= 5);
        if (pos) {
          const a = {};
          for (const [p, c] of POSTS) {
            const n = w === 0 && rnd() < 0.3 ? c - 1 : c;
            for (let x = 0; x < n; x++) (a[p] = a[p] || []).push(take(key));
            if (!a[p]?.length) delete a[p];
          }
          S.assign[key] = a;
        } else if (rnd() < 0.85) {
          S.assign[key] = { liste: [take(key), take(key)] };
        }
      }
    }
  }
  const sp = fmt(addDays(ws, 12));
  S.specials[sp] = [{ id: 'sdemo', label: 'Messe de rentrée des servants', time: '16:00', postes: true }];
  S.fixed.push({ id: 'fdemo', n: 'Fête des servants de messe', date: fmt(addDays(ws, 26)), t: '09:00', yearly: true });

  // Registre : les semaines passées sont pointées, avec quelques absences et remplacements.
  const pres = {}, limit = fmt(ws);
  for (const key of Object.keys(S.assign)) {
    if (key.split('|')[0] >= limit) continue;
    const inMass = Object.values(S.assign[key]).flat();
    const m = {};
    for (const n of inMass) {
      const r = rnd();
      if (r < 0.08) {
        const rep = NAMES.find((x) => !inMass.includes(x) && !Object.values(m).some((v) => v.rep === x) && rnd() < 0.2) || null;
        m[n] = { status: 'absent', rep };
      } else m[n] = { status: 'present', rep: null };
    }
    pres[key] = m;
  }
  const abs = [
    { id: 'a1', servant: 'Kassi Junior', from: fmt(addDays(ws, 2)), to: fmt(addDays(ws, 9)), reason: 'Examens' },
    { id: 'a2', servant: 'Koné Daniel', from: fmt(addDays(ws, 14)), to: fmt(addDays(ws, 20)), reason: 'Voyage en famille' },
  ];
  // Supervision : pas les matins de semaine ; un responsable, deux à la grand-messe du dimanche.
  const resp = ['Akissi Marthe', 'N’Goran Paulin', 'Tia Bernadette'];
  const sup = {};
  let turn = 0;
  for (const key of Object.keys(S.assign)) {
    const [k, id] = key.split('|');
    const m = S.masses.find((x) => x.id === id);
    const d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)), dow = d.getDay();
    if (!m || (dow >= 1 && dow <= 5 && m.time < '12:00')) continue;
    if (k >= fmt(addDays(ws, 3)) && rnd() < 0.5) continue;
    sup[key] = id === 'm5' ? [resp[turn % 3], resp[(turn + 1) % 3]] : [resp[turn % 3]];
    turn++;
  }
  return { S, P: { pres, abs, sup, resp } };
}
