import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, FileDown, MessageCircle, Copy, Plus, X, Pencil, Trash2, Search, Minus, Check, ClipboardCheck, UserCheck, SlidersHorizontal } from 'lucide-react';
import { useStore, getS, services, capOf, assigned, allAssigned, fill, counts, act, reg, absentOn, presenceOf, isPast, supervisionOf, needsSupervision, POSTES } from '../lib/store.js';
import { addDays, fmt, longDate, weekTitle, hm, today0, dtime, weekStart } from '../lib/dates.js';
import { season, feastsOn, upcoming, COLORS } from '../lib/liturgy.js';
import { exportPdf, shareWhatsapp } from '../lib/share.js';
import { Stripe, Bar, Sheet, useToast, EASE } from '../ui.jsx';
import Verse from '../Verse.jsx';

// ——— Panneau de choix d'un servant
function Picker({ target, onClose }) {
  const st = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  useEffect(() => { setQ(''); }, [target?.key, target?.post]);
  const c = useMemo(() => counts(target ? target.date.slice(0, 7) : undefined), [st.v, target?.date]);
  if (!target) return <Sheet open={false} onClose={onClose} />;
  const replacing = target.mode === 'replace';
  const here = replacing ? [] : target.post === 'liste' ? allAssigned(target.key) : assigned(target.key, target.post);
  const inMass = allAssigned(target.key);
  const reps = Object.values(st.P.pres[target.key] || {}).map((r) => r.rep).filter(Boolean);
  const full = !replacing && target.cap != null && here.length >= target.cap;
  const qq = q.trim().toLowerCase();
  const all = st.S.servants
    .filter((n) => !inMass.includes(n) && !reps.includes(n) && (!qq || n.toLowerCase().includes(qq)))
    .sort((a, b) => (qq ? 0 : (c[a]?.m || 0) - (c[b]?.m || 0)) || a.localeCompare(b, 'fr'));
  // Les servants absents ce jour-là passent en fin de liste, sans pouvoir être choisis.
  const list = all.filter((n) => !absentOn(n, target.date));
  const away = all.filter((n) => absentOn(n, target.date));
  const choose = (n) => {
    if (replacing) { reg.mark(target.key, target.servant, 'absent', n); toast(`${n} remplace ${target.servant}`); onClose(); return; }
    act.assign(target.key, target.post, n);
    if (target.cap != null && here.length + 1 >= target.cap) { toast(`${n} affecté : ${target.postLabel.toLowerCase()}`); onClose(); }
    else setQ('');
  };
  const addNew = () => {
    const n = q.trim().replace(/\s+/g, ' ');
    act.addServant(n); choose(n); toast(`${n} ajouté à la liste des servants`);
  };
  const exact = st.S.servants.some((n) => n.toLowerCase() === qq);
  return (
    <Sheet open onClose={onClose} labelId="pick-title" title={target.postLabel} subtitle={`${target.when}, ${target.massLabel}`}>
      {here.length > 0 && (
        <div className="row g8 wrapflex" style={{ marginBottom: 12 }}>
          {here.map((n) => (
            <span key={n} className="slot"><span>{n}</span><button aria-label={`Retirer ${n}`} onClick={() => act.unassign(target.key, target.post === 'liste' ? Object.keys(st.S.assign[target.key] || {}).find((p) => assigned(target.key, p).includes(n)) : target.post, n)}><X size={16} strokeWidth={1.5} /></button></span>
          ))}
          {target.cap != null && <span className="small muted num">{here.length} sur {target.cap}</span>}
        </div>
      )}
      <label style={{ position: 'relative', display: 'block', marginBottom: 8 }}>
        <span className="sr">Rechercher un servant</span>
        <Search size={18} strokeWidth={1.5} color="var(--muted)" style={{ position: 'absolute', left: 12, top: 13 }} aria-hidden="true" />
        <input className="input" style={{ paddingLeft: 40 }} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Rechercher parmi ${st.S.servants.length} servants`} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0]) choose(list[0]); else if (qq && !exact) addNew(); } }} disabled={full} />
      </label>
      {full ? <p className="ink2" style={{ padding: '12px 4px' }}>Toutes les places de ce poste sont prises. Retirez un nom ou ajoutez une place.</p> : (<>
        <p className="small muted" style={{ fontWeight: 500, padding: '4px 4px 6px' }}>{qq ? `${list.length} résultat${list.length > 1 ? 's' : ''}` : 'Ont le moins servi ce mois-ci'}</p>
        <div style={{ overflowY: 'auto', margin: '0 -4px', minHeight: 120 }}>
          {list.slice(0, 80).map((n, i) => (
            <button key={n} className={'pick' + (i === 0 && qq ? ' hot' : '')} onClick={() => choose(n)}>
              <span className="grow">{n}</span>
              <span className="small muted num">{(c[n]?.m || 0) === 0 ? 'Aucun service' : `${c[n].m} service${c[n].m > 1 ? 's' : ''}`}</span>
              {i === 0 && qq && <span className="kbd" aria-hidden="true">Entrée</span>}
            </button>
          ))}
          {list.length > 80 && <p className="small muted" style={{ padding: 12 }}>Tapez un nom pour affiner la liste.</p>}
          {away.length > 0 && (<>
            <p className="small muted" style={{ fontWeight: 500, padding: '12px 4px 6px' }}>Absents ce jour-là</p>
            {away.slice(0, 20).map((n) => { const a = absentOn(n, target.date); return (
              <div key={n} className="pick" style={{ cursor: 'default', color: 'var(--muted)' }} aria-disabled="true">
                <span className="grow">{n}</span><span className="small">{a.reason || 'Absence prévue'}</span>
              </div>
            ); })}
          </>)}
          {qq && !exact && (
            <button className="pick" onClick={addNew}><Plus size={18} strokeWidth={1.5} /><span className="grow">Ajouter « {q.trim()} » aux servants</span></button>
          )}
          {!st.S.servants.length && !qq && <p className="ink2" style={{ padding: 12 }}>Aucun servant pour le moment. Tapez un nom pour l’ajouter.</p>}
        </div>
      </>)}
    </Sheet>
  );
}

// ——— Un nom affecté, avec son pointage éventuel
function Name({ massKey, n, date, label, onRemove }) {
  const pr = presenceOf(massKey, n), away = !pr && absentOn(n, date);
  const absent = pr?.status === 'absent';
  return (
    <motion.span className="slot" style={absent ? { background: 'var(--err-soft)' } : undefined} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18, ease: EASE }}>
      {pr?.status === 'present' && <Check size={14} strokeWidth={2} color="var(--ok)" aria-label="présent" style={{ flex: 'none' }} />}
      <span style={absent ? { textDecoration: 'line-through', color: 'var(--ink-2)' } : undefined}>{n}</span>
      {absent && <span className="small" style={{ color: 'var(--err)' }}>{pr.rep ? `remplacé par ${pr.rep}` : 'absent'}</span>}
      {away && <span className="tiny" style={{ color: 'var(--err)' }}>absence prévue</span>}
      <button aria-label={label} onClick={onRemove}><X size={16} strokeWidth={1.5} /></button>
    </motion.span>
  );
}

const rowsOf = (s) => (s.pos ? POSTES.flatMap((p) => assigned(s.key, p[0]).map((n) => ({ n, post: p[1] }))) : allAssigned(s.key).map((n) => ({ n, post: null })));

// ——— Pointage après la messe
function Pointage({ s, day, onPick, onDone }) {
  useStore();
  const rows = rowsOf(s);
  const when = longDate(day);
  if (!rows.length) return <p className="small ink2">Personne n’était prévu à cette messe.</p>;
  const btn = (on, tone) => ({ minHeight: 40, padding: '0 12px', background: on ? tone : 'var(--card)', color: on ? '#fff' : 'var(--ink-2)', borderColor: on ? tone : 'var(--line-2)' });
  return (
    <div className="stack">
      {rows.map(({ n, post }) => {
        const pr = presenceOf(s.key, n);
        return (
          <div key={n} className="row g8 wrapflex between" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
            <div className="stack grow" style={{ minWidth: 140 }}><span>{n}</span>{post && <span className="tiny muted">{post}</span>}</div>
            <div className="row g4" role="group" aria-label={`Présence de ${n}`}>
              <button className="btn" aria-pressed={pr?.status === 'present'} style={btn(pr?.status === 'present', 'var(--ok)')} onClick={() => reg.mark(s.key, n, pr?.status === 'present' ? null : 'present')}>Présent</button>
              <button className="btn" aria-pressed={pr?.status === 'absent'} style={btn(pr?.status === 'absent', 'var(--err)')} onClick={() => reg.mark(s.key, n, pr?.status === 'absent' ? null : 'absent', pr?.rep || null)}>Absent</button>
            </div>
            {pr?.status === 'absent' && (
              <div className="row g8" style={{ flexBasis: '100%' }}>
                {pr.rep
                  ? <span className="slot"><span>Remplacé par {pr.rep}</span><button aria-label={`Retirer ${pr.rep} comme remplaçant`} onClick={() => reg.mark(s.key, n, 'absent', null)}><X size={16} strokeWidth={1.5} /></button></span>
                  : <button className="slot-empty" onClick={() => onPick({ mode: 'replace', key: s.key, servant: n, postLabel: `Remplaçant de ${n}`, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.5} />Qui l’a remplacé ?</button>}
              </div>
            )}
          </div>
        );
      })}
      <div className="row g8 wrapflex" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
        <button className="btn btn-line" onClick={() => reg.markAll(s.key, rows.map((r) => r.n))}>Les autres sont présents</button>
        <button className="btn btn-brand" onClick={onDone}>Terminer le pointage</button>
      </div>
    </div>
  );
}

function presenceSummary(s) {
  const rows = rowsOf(s);
  let p = 0, a = 0;
  rows.forEach(({ n }) => { const r = presenceOf(s.key, n); if (r?.status === 'present') p++; else if (r?.status === 'absent') a++; });
  const u = rows.length - p - a;
  if (!rows.length) return null;
  if (u === rows.length) return { text: 'Présences non pointées', done: false };
  return { text: [p && `${p} présent${p > 1 ? 's' : ''}`, a && `${a} absent${a > 1 ? 's' : ''}`, u && `${u} à pointer`].filter(Boolean).join(', '), done: u === 0 };
}

// ——— Choix des responsables qui supervisent une messe
function SupSheet({ target, onClose }) {
  const st = useStore();
  const toast = useToast();
  const [sel, setSel] = useState([]);
  const [nn, setNn] = useState('');
  useEffect(() => { setSel(target ? supervisionOf(target.key) : []); setNn(''); }, [target?.key]);
  const toggle = (n) => setSel((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x, n]));
  function addResp(e) {
    e.preventDefault();
    const n = nn.trim().replace(/\s+/g, ' ');
    if (!n) return;
    reg.addResp(n); setSel((x) => (x.includes(n) ? x : [...x, n])); setNn('');
  }
  const save = () => { reg.setSupervision(target.key, sel); toast(sel.length ? `Supervision : ${sel.join(', ')}` : 'Supervision retirée'); onClose(); };
  return (
    <Sheet open={!!target} onClose={onClose} labelId="sup-title" title="Supervision" subtitle={target ? `${target.when}, ${target.massLabel}` : ''}>
      {target && (
        <div className="stack g16">
          {st.P.resp.length === 0
            ? <p className="ink2 small">Aucun responsable dans la liste. Ajoutez le premier ci-dessous.</p>
            : (
              <div className="row g8 wrapflex" role="group" aria-label="Responsables qui supervisent">
                {st.P.resp.map((n) => {
                  const on = sel.includes(n);
                  return <button key={n} type="button" className="btn" aria-pressed={on} onClick={() => toggle(n)} style={{ background: on ? 'var(--ink)' : 'var(--card)', color: on ? '#fff' : 'var(--ink)', borderColor: on ? 'var(--ink)' : 'var(--line-2)' }}>{on && <Check size={16} strokeWidth={2} />}{n}</button>;
                })}
              </div>
            )}
          <form className="row g8" onSubmit={addResp}>
            <label className="grow"><span className="sr">Nom d’un nouveau responsable</span><input className="input" value={nn} onChange={(e) => setNn(e.target.value)} placeholder="Ajouter un responsable" /></label>
            <button className="btn btn-line">Ajouter</button>
          </form>
          <button className="btn btn-brand" onClick={save}>{sel.length ? `Confier la supervision (${sel.length})` : 'Aucune supervision pour cette messe'}</button>
        </div>
      )}
    </Sheet>
  );
}

// ——— Une messe : l'heure à gauche, comme une ligne du tableau de service
function Mass({ s, day, onPick, onSup, feast }) {
  const toast = useToast();
  const [editPlaces, setEditPlaces] = useState(false);
  const [editLabel, setEditLabel] = useState(false);
  const [checking, setChecking] = useState(false);
  const [label, setLabel] = useState(s.label);
  const f = fill(s);
  const when = longDate(day);
  const past = isPast(s.key, s.time);
  const sum = past ? presenceSummary(s) : null;
  const full = f.of != null ? f.n >= f.of : f.n > 0;
  const sup = supervisionOf(s.key), need = needsSupervision(s, day, feast);
  const openSup = () => onSup({ key: s.key, when, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}` });
  return (
    <motion.article layout="position" className="mass" transition={{ duration: 0.3, ease: EASE }}>
      <div className="mass-time">
        {s.sp
          ? <input type="time" className="input num" aria-label="Heure de la messe spéciale" style={{ width: 96, minHeight: 36, padding: '4px 8px' }} value={s.time} onChange={(e) => act.setSpecialTime(s.date, s.id, e.target.value)} />
          : <span className="book mass-hour num">{hm(s.time)}</span>}
        <span className="small num" style={{ color: full ? 'var(--ok)' : 'var(--muted)' }}>
          {f.of != null ? (full ? 'Complet' : `${f.n} sur ${f.of}`) : f.n ? `${f.n} servant${f.n > 1 ? 's' : ''}` : 'Personne'}
        </span>
      </div>
      <div className="mass-body">
        <div className="row g8" style={{ alignItems: 'flex-start' }}>
          <div className="grow stack g4">
            {editLabel ? (
              <form className="row g4" onSubmit={(e) => { e.preventDefault(); act.setLabel(s.key, label); setEditLabel(false); }}>
                <input className="input" autoFocus value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Intitulé de la messe" style={{ minHeight: 36, padding: '4px 8px' }} />
                <button className="icon bare" aria-label="Enregistrer l’intitulé"><Check size={18} strokeWidth={1.5} /></button>
              </form>
            ) : <h3 className="mass-title">{s.label}</h3>}
            <div className="row g12 wrapflex small">
              {s.sp && <span className="muted">Messe spéciale</span>}
              {sup.length > 0 && <button className="meta-btn" onClick={openSup} aria-label={`Supervision : ${sup.join(', ')}. Modifier`}><UserCheck size={16} strokeWidth={1.5} />Supervision <b>{sup.join(', ')}</b></button>}
              {!sup.length && need && <button className="meta-btn todo" onClick={openSup}><UserCheck size={16} strokeWidth={1.5} />Désigner la supervision</button>}
            </div>
          </div>
          <div className="row" style={{ gap: 2 }}>
            {s.pos && <button className="icon bare sm" aria-pressed={editPlaces} aria-label="Modifier le nombre de places" title="Nombre de places" onClick={() => setEditPlaces(!editPlaces)} style={editPlaces ? { background: 'var(--raised)' } : undefined}><SlidersHorizontal size={16} strokeWidth={1.5} /></button>}
            <button className="icon bare sm" aria-label="Renommer cette messe" title="Renommer" onClick={() => { setLabel(s.label); setEditLabel(!editLabel); }}><Pencil size={16} strokeWidth={1.5} /></button>
            {s.sp && <button className="icon bare sm" aria-label="Supprimer cette messe spéciale" title="Supprimer" onClick={() => { if (confirm(`Supprimer « ${s.label} » et ses affectations ?`)) { act.delSpecial(s.date, s.id); toast('Messe spéciale supprimée'); } }}><Trash2 size={16} strokeWidth={1.5} /></button>}
          </div>
        </div>
        {f.of != null && !full && <Bar value={f.n / Math.max(1, f.of)} quiet />}
        {checking ? <Pointage s={s} day={day} onPick={onPick} onDone={() => { setChecking(false); toast('Pointage enregistré'); }} /> : s.pos ? (
          <div className="posts">
            {POSTES.map((p) => {
              const a = assigned(s.key, p[0]), cap = capOf(s.key, p);
              if (cap === 0 && !a.length && !editPlaces) return null;
              return [
                <div key={p[0] + 'l'} className="pl">
                  <span>{p[1]}</span>
                  {editPlaces && (
                    <span className="stepper" aria-label={`Places pour ${p[1]}`}>
                      <button aria-label="Une place de moins" onClick={() => act.setCap(s.key, p[0], cap - 1)}><Minus size={14} strokeWidth={1.5} /></button>
                      <span className="small num" style={{ minWidth: 20, textAlign: 'center' }}>{cap}</span>
                      <button aria-label="Une place de plus" onClick={() => act.setCap(s.key, p[0], cap + 1)}><Plus size={14} strokeWidth={1.5} /></button>
                    </span>
                  )}
                </div>,
                <div key={p[0] + 'v'} className="row g8 wrapflex">
                  <AnimatePresence initial={false}>
                    {a.map((n) => <Name key={n} massKey={s.key} n={n} date={fmt(day)} label={`Retirer ${n} du poste ${p[1]}`} onRemove={() => act.unassign(s.key, p[0], n)} />)}
                  </AnimatePresence>
                  {a.length < cap && <button className="slot-empty" onClick={() => onPick({ key: s.key, post: p[0], postLabel: p[1], cap, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.5} />{cap - a.length > 1 ? `${cap - a.length} places` : 'À pourvoir'}</button>}
                </div>,
              ];
            })}
          </div>
        ) : (
          <div className="row g8 wrapflex">
            <AnimatePresence initial={false}>
              {Object.entries(getS().assign[s.key] || {}).flatMap(([p, ns]) => ns.map((n) => <Name key={n} massKey={s.key} n={n} date={fmt(day)} label={`Retirer ${n}`} onRemove={() => act.unassign(s.key, p, n)} />))}
            </AnimatePresence>
            <button className="slot-empty" onClick={() => onPick({ key: s.key, post: 'liste', postLabel: 'Servants de la messe', cap: null, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.5} />Ajouter</button>
          </div>
        )}
        {past && sum && !checking && (
          <div className="row g12 between wrapflex mass-foot">
            <span className="small" style={{ color: sum.done ? 'var(--ok)' : 'var(--ink-2)' }}>{sum.text}</span>
            <button className="btn btn-ghost sm" onClick={() => setChecking(true)}><ClipboardCheck size={16} strokeWidth={1.5} />{sum.done ? 'Modifier le pointage' : 'Pointer les présences'}</button>
          </div>
        )}
      </div>
    </motion.article>
  );
}

// ——— Prochaine célébration : le signet du missel, à la couleur du jour
function Next({ goTo }) {
  const { S } = useStore();
  const toast = useToast();
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(i); }, []);
  const n = upcoming(S.fixed)[0];
  if (!n) return null;
  const ms = dtime(n.d, n.t) - Date.now();
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  const col = n.c || season(n.d).color;
  function program() {
    const k = fmt(n.d);
    if (!services(n.d).some((s) => s.time === n.t)) { act.addSpecial(k, n.n, n.t, true); toast(`Messe « ${n.n} » ajoutée au ${longDate(n.d).toLowerCase()}`); }
    goTo(n.d);
  }
  return (
    <section className="signet-card" aria-labelledby="next-title">
      <i className="signet" aria-hidden="true" style={{ '--c': COLORS[col].hex }} />
      <p className="small muted">Prochaine célébration</p>
      <h2 id="next-title" className="book" style={{ fontSize: 26, lineHeight: 1.15, paddingRight: 40 }}>{n.n}</h2>
      <p className="small ink2">{longDate(n.d)} à {hm(n.t)}, {COLORS[col].name}</p>
      <p className="book num countdown" aria-label={ms <= 0 ? 'En cours' : `Dans ${d} jours, ${h} heures et ${m} minutes`}>
        {ms <= 0 ? 'En cours' : <>{d}<small> j </small>{h}<small> h </small>{String(m).padStart(2, '0')}<small> min</small></>}
      </p>
      <button className="btn btn-line" onClick={program}>Programmer cette messe</button>
    </section>
  );
}

// ——— Ajout d'une messe spéciale
function AddSpecial({ day, onClose }) {
  const toast = useToast();
  const [label, setLabel] = useState('');
  const [time, setTime] = useState('10:00');
  const [pos, setPos] = useState(true);
  return (
    <Sheet open={!!day} onClose={onClose} labelId="sp-title" title="Ajouter une messe" subtitle={day ? longDate(day) : ''}>
      {day && (
        <form className="stack g16" onSubmit={(e) => { e.preventDefault(); act.addSpecial(fmt(day), label.trim(), time, pos); toast('Messe ajoutée'); onClose(); }}>
          <label className="field"><span className="label">Intitulé</span><input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Par exemple : messe de la fête patronale" /></label>
          <label className="field"><span className="label">Heure</span><input className="input num" type="time" value={time} onChange={(e) => setTime(e.target.value)} required style={{ maxWidth: 160 }} /></label>
          <label className="check"><input type="checkbox" checked={pos} onChange={(e) => setPos(e.target.checked)} />Avec postes (cérémoniaire, thuriféraire…)</label>
          <button className="btn btn-brand">Ajouter la messe</button>
        </form>
      )}
    </Sheet>
  );
}

const SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export default function Week({ ws, setWs }) {
  const st = useStore();
  const toast = useToast();
  const [pick, setPick] = useState(null);
  const [addDay, setAddDay] = useState(null);
  const [supFor, setSupFor] = useState(null);
  const [busy, setBusy] = useState(false);
  const t0 = today0();
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const dayFill = (d) => services(d).reduce((a, s) => { const f = fill(s); return { ok: a.ok + (f.of != null ? (f.n >= f.of ? 1 : 0) : f.n ? 1 : 0), all: a.all + 1 }; }, { ok: 0, all: 0 });
  const todo = days.reduce((a, d) => a + services(d).reduce((x, s) => { const f = fill(s); return x + (f.of != null ? f.of - f.n : f.n ? 0 : 1); }, 0), 0);
  const go = (d) => { setWs(weekStart(d)); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const jump = (d) => document.getElementById('d' + fmt(d))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  async function pdf() {
    setBusy(true);
    try { await exportPdf(ws, addDays(ws, 6), weekTitle(ws), `servants-${fmt(ws)}.pdf`); toast('PDF de la semaine téléchargé'); }
    catch (e) { toast(e.message || 'Le PDF n’a pas pu être créé.', true); }
    setBusy(false);
  }

  return (
    <div className="wrap week">
      <aside className="week-rail">
        <div className="stack g8">
          <p className="small muted">{season(addDays(ws, 2)).label}</p>
          <h1 className="book week-title">{weekTitle(ws)}</h1>
          <p className="small ink2">{todo === 0 ? 'Toutes les messes sont pourvues' : `${todo} place${todo > 1 ? 's' : ''} à pourvoir`}</p>
        </div>
        <div className="row g8">
          <button className="icon" aria-label="Semaine précédente" onClick={() => setWs(addDays(ws, -7))}><ChevronLeft size={18} strokeWidth={1.5} /></button>
          <button className="btn btn-line grow" onClick={() => setWs(weekStart(t0))}>Cette semaine</button>
          <button className="icon" aria-label="Semaine suivante" onClick={() => setWs(addDays(ws, 7))}><ChevronRight size={18} strokeWidth={1.5} /></button>
        </div>
        <nav className="dayindex" aria-label="Jours de la semaine">
          {days.map((d) => {
            const se = season(d), df = dayFill(d), isToday = fmt(d) === fmt(t0);
            return (
              <button key={fmt(d)} onClick={() => jump(d)} className={isToday ? 'today' : undefined} aria-label={`${longDate(d)}, ${df.ok} messes pourvues sur ${df.all}`}>
                <i style={{ background: COLORS[se.color].hex }} aria-hidden="true" />
                <span className="di-day">{SHORT[d.getDay()]}</span>
                <span className="di-num num">{d.getDate()}</span>
                <span className="di-fill num" style={{ color: df.all && df.ok === df.all ? 'var(--ok)' : 'var(--muted)' }}>{df.all ? `${df.ok}/${df.all}` : '—'}</span>
              </button>
            );
          })}
        </nav>
        <div className="stack g8 rail-actions">
          <button className="btn btn-brand" onClick={pdf} disabled={busy}><FileDown size={18} strokeWidth={1.5} />PDF de la semaine</button>
          <div className="row g8">
            <button className="btn btn-line grow" onClick={() => shareWhatsapp(ws)}><MessageCircle size={18} strokeWidth={1.5} />WhatsApp</button>
            <button className="btn btn-line grow" onClick={() => { if (confirm('Remplacer la programmation de cette semaine par celle de la semaine précédente ? Les messes spéciales ne sont pas copiées.')) { act.copyPrevWeek(ws); toast('Semaine précédente recopiée'); } }}><Copy size={18} strokeWidth={1.5} />Recopier</button>
          </div>
        </div>
      </aside>

      <div className="week-main">
        <Verse />
        <Next goTo={go} />
        {!st.S.servants.length && (
          <div className="card pad-l stack g8"><p style={{ fontWeight: 500 }}>Commencez par ajouter vos servants</p><p className="ink2">Ajoutez-les depuis l’onglet Servants, ou tapez un nom directement en remplissant un poste.</p></div>
        )}
        {days.map((d) => {
          const sv = services(d), se = season(d), fe = feastsOn(d, st.S.fixed).filter((x) => x !== se.label), isToday = fmt(d) === fmt(t0), past = d < t0;
          return (
            <section key={fmt(d)} id={'d' + fmt(d)} className="day" style={{ opacity: past ? 0.7 : 1 }} aria-labelledby={'h' + fmt(d)}>
              <header className="day-head">
                <Stripe color={se.color} />
                <div className="grow stack">
                  <h2 id={'h' + fmt(d)} className="book t-day">{longDate(d)}</h2>
                  <span className="small muted">{isToday ? 'Aujourd’hui, ' + se.label.charAt(0).toLowerCase() + se.label.slice(1) : se.label}{fe.length ? `, ${fe.join(', ')}` : ''}</span>
                </div>
                <button className="btn btn-ghost sm" onClick={() => setAddDay(d)} aria-label={`Ajouter une messe le ${longDate(d)}`}><Plus size={16} strokeWidth={1.5} />Messe</button>
              </header>
              {sv.length ? <div className="stack g8">{sv.map((s) => <Mass key={s.key} s={s} day={d} onPick={setPick} onSup={setSupFor} feast={feastsOn(d, st.S.fixed).length > 0} />)}</div>
                : <p className="small muted" style={{ paddingLeft: 16 }}>Aucune messe ce jour</p>}
            </section>
          );
        })}
      </div>

      <Picker target={pick} onClose={() => setPick(null)} />
      <AddSpecial day={addDay} onClose={() => setAddDay(null)} />
      <SupSheet target={supFor} onClose={() => setSupFor(null)} />
    </div>
  );
}
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, FileDown, MessageCircle, Copy, Plus, X, Pencil, Trash2, Search, Minus, Check, ClipboardCheck, UserCheck, SlidersHorizontal } from 'lucide-react';
import { useStore, getS, services, capOf, assigned, allAssigned, fill, counts, act, reg, absentOn, presenceOf, isPast, supervisionOf, needsSupervision, POSTES } from '../lib/store.js';
import { addDays, fmt, longDate, weekTitle, hm, today0, dtime, weekStart } from '../lib/dates.js';
import { season, feastsOn, upcoming, COLORS } from '../lib/liturgy.js';
import { exportPdf, shareWhatsapp } from '../lib/share.js';
import { Stripe, Bar, Sheet, useToast, EASE } from '../ui.jsx';

// ——— Panneau de choix d'un servant
function Picker({ target, onClose }) {
  const st = useStore();
  const toast = useToast();
  const [q, setQ] = useState('');
  useEffect(() => { setQ(''); }, [target?.key, target?.post]);
  const c = useMemo(() => counts(target ? target.date.slice(0, 7) : undefined), [st.v, target?.date]);
  if (!target) return <Sheet open={false} onClose={onClose} />;
  const replacing = target.mode === 'replace';
  const here = replacing ? [] : target.post === 'liste' ? allAssigned(target.key) : assigned(target.key, target.post);
  const inMass = allAssigned(target.key);
  const reps = Object.values(st.P.pres[target.key] || {}).map((r) => r.rep).filter(Boolean);
  const full = !replacing && target.cap != null && here.length >= target.cap;
  const qq = q.trim().toLowerCase();
  const all = st.S.servants
    .filter((n) => !inMass.includes(n) && !reps.includes(n) && (!qq || n.toLowerCase().includes(qq)))
    .sort((a, b) => (qq ? 0 : (c[a]?.m || 0) - (c[b]?.m || 0)) || a.localeCompare(b, 'fr'));
  // Les servants absents ce jour-là passent en fin de liste, sans pouvoir être choisis.
  const list = all.filter((n) => !absentOn(n, target.date));
  const away = all.filter((n) => absentOn(n, target.date));
  const choose = (n) => {
    if (replacing) { reg.mark(target.key, target.servant, 'absent', n); toast(`${n} remplace ${target.servant}`); onClose(); return; }
    act.assign(target.key, target.post, n);
    if (target.cap != null && here.length + 1 >= target.cap) { toast(`${n} affecté : ${target.postLabel.toLowerCase()}`); onClose(); }
    else setQ('');
  };
  const addNew = () => {
    const n = q.trim().replace(/\s+/g, ' ');
    act.addServant(n); choose(n); toast(`${n} ajouté à la liste des servants`);
  };
  const exact = st.S.servants.some((n) => n.toLowerCase() === qq);
  return (
    <Sheet open onClose={onClose} labelId="pick-title" title={target.postLabel} subtitle={`${target.when}, ${target.massLabel}`}>
      {here.length > 0 && (
        <div className="row g8 wrapflex" style={{ marginBottom: 12 }}>
          {here.map((n) => (
            <span key={n} className="slot"><span>{n}</span><button aria-label={`Retirer ${n}`} onClick={() => act.unassign(target.key, target.post === 'liste' ? Object.keys(st.S.assign[target.key] || {}).find((p) => assigned(target.key, p).includes(n)) : target.post, n)}><X size={16} strokeWidth={1.5} /></button></span>
          ))}
          {target.cap != null && <span className="small muted num">{here.length} sur {target.cap}</span>}
        </div>
      )}
      <label style={{ position: 'relative', display: 'block', marginBottom: 8 }}>
        <span className="sr">Rechercher un servant</span>
        <Search size={18} strokeWidth={1.5} color="var(--muted)" style={{ position: 'absolute', left: 12, top: 13 }} aria-hidden="true" />
        <input className="input" style={{ paddingLeft: 40 }} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Rechercher parmi ${st.S.servants.length} servants`} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0]) choose(list[0]); else if (qq && !exact) addNew(); } }} disabled={full} />
      </label>
      {full ? <p className="ink2" style={{ padding: '12px 4px' }}>Toutes les places de ce poste sont prises. Retirez un nom ou ajoutez une place.</p> : (<>
        <p className="small muted" style={{ fontWeight: 500, padding: '4px 4px 6px' }}>{qq ? `${list.length} résultat${list.length > 1 ? 's' : ''}` : 'Ont le moins servi ce mois-ci'}</p>
        <div style={{ overflowY: 'auto', margin: '0 -4px', minHeight: 120 }}>
          {list.slice(0, 80).map((n, i) => (
            <button key={n} className={'pick' + (i === 0 && qq ? ' hot' : '')} onClick={() => choose(n)}>
              <span className="grow">{n}</span>
              <span className="small muted num">{(c[n]?.m || 0) === 0 ? 'Aucun service' : `${c[n].m} service${c[n].m > 1 ? 's' : ''}`}</span>
              {i === 0 && qq && <span className="kbd" aria-hidden="true">Entrée</span>}
            </button>
          ))}
          {list.length > 80 && <p className="small muted" style={{ padding: 12 }}>Tapez un nom pour affiner la liste.</p>}
          {away.length > 0 && (<>
            <p className="small muted" style={{ fontWeight: 500, padding: '12px 4px 6px' }}>Absents ce jour-là</p>
            {away.slice(0, 20).map((n) => { const a = absentOn(n, target.date); return (
              <div key={n} className="pick" style={{ cursor: 'default', color: 'var(--muted)' }} aria-disabled="true">
                <span className="grow">{n}</span><span className="small">{a.reason || 'Absence prévue'}</span>
              </div>
            ); })}
          </>)}
          {qq && !exact && (
            <button className="pick" onClick={addNew}><Plus size={18} strokeWidth={1.5} /><span className="grow">Ajouter « {q.trim()} » aux servants</span></button>
          )}
          {!st.S.servants.length && !qq && <p className="ink2" style={{ padding: 12 }}>Aucun servant pour le moment. Tapez un nom pour l’ajouter.</p>}
        </div>
      </>)}
    </Sheet>
  );
}

// ——— Un nom affecté, avec son pointage éventuel
function Name({ massKey, n, date, label, onRemove }) {
  const pr = presenceOf(massKey, n), away = !pr && absentOn(n, date);
  const absent = pr?.status === 'absent';
  return (
    <motion.span className="slot" style={absent ? { background: 'var(--err-soft)' } : undefined} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18, ease: EASE }}>
      {pr?.status === 'present' && <Check size={14} strokeWidth={2} color="var(--ok)" aria-label="présent" style={{ flex: 'none' }} />}
      <span style={absent ? { textDecoration: 'line-through', color: 'var(--ink-2)' } : undefined}>{n}</span>
      {absent && <span className="small" style={{ color: 'var(--err)' }}>{pr.rep ? `remplacé par ${pr.rep}` : 'absent'}</span>}
      {away && <span className="tiny" style={{ color: 'var(--err)' }}>absence prévue</span>}
      <button aria-label={label} onClick={onRemove}><X size={16} strokeWidth={1.5} /></button>
    </motion.span>
  );
}

const rowsOf = (s) => (s.pos ? POSTES.flatMap((p) => assigned(s.key, p[0]).map((n) => ({ n, post: p[1] }))) : allAssigned(s.key).map((n) => ({ n, post: null })));

// ——— Pointage après la messe
function Pointage({ s, day, onPick, onDone }) {
  useStore();
  const rows = rowsOf(s);
  const when = longDate(day);
  if (!rows.length) return <p className="small ink2">Personne n’était prévu à cette messe.</p>;
  const btn = (on, tone) => ({ minHeight: 40, padding: '0 12px', background: on ? tone : 'var(--card)', color: on ? '#fff' : 'var(--ink-2)', borderColor: on ? tone : 'var(--line-2)' });
  return (
    <div className="stack">
      {rows.map(({ n, post }) => {
        const pr = presenceOf(s.key, n);
        return (
          <div key={n} className="row g8 wrapflex between" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
            <div className="stack grow" style={{ minWidth: 140 }}><span>{n}</span>{post && <span className="tiny muted">{post}</span>}</div>
            <div className="row g4" role="group" aria-label={`Présence de ${n}`}>
              <button className="btn" aria-pressed={pr?.status === 'present'} style={btn(pr?.status === 'present', 'var(--ok)')} onClick={() => reg.mark(s.key, n, pr?.status === 'present' ? null : 'present')}>Présent</button>
              <button className="btn" aria-pressed={pr?.status === 'absent'} style={btn(pr?.status === 'absent', 'var(--err)')} onClick={() => reg.mark(s.key, n, pr?.status === 'absent' ? null : 'absent', pr?.rep || null)}>Absent</button>
            </div>
            {pr?.status === 'absent' && (
              <div className="row g8" style={{ flexBasis: '100%' }}>
                {pr.rep
                  ? <span className="slot"><span>Remplacé par {pr.rep}</span><button aria-label={`Retirer ${pr.rep} comme remplaçant`} onClick={() => reg.mark(s.key, n, 'absent', null)}><X size={16} strokeWidth={1.5} /></button></span>
                  : <button className="slot-empty" onClick={() => onPick({ mode: 'replace', key: s.key, servant: n, postLabel: `Remplaçant de ${n}`, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.5} />Qui l’a remplacé ?</button>}
              </div>
            )}
          </div>
        );
      })}
      <div className="row g8 wrapflex" style={{ paddingTop: 12, borderTop: '1px solid var(--line)' }}>
        <button className="btn btn-line" onClick={() => reg.markAll(s.key, rows.map((r) => r.n))}>Les autres sont présents</button>
        <button className="btn btn-brand" onClick={onDone}>Terminer le pointage</button>
      </div>
    </div>
  );
}

function presenceSummary(s) {
  const rows = rowsOf(s);
  let p = 0, a = 0;
  rows.forEach(({ n }) => { const r = presenceOf(s.key, n); if (r?.status === 'present') p++; else if (r?.status === 'absent') a++; });
  const u = rows.length - p - a;
  if (!rows.length) return null;
  if (u === rows.length) return { text: 'Présences non pointées', done: false };
  return { text: [p && `${p} présent${p > 1 ? 's' : ''}`, a && `${a} absent${a > 1 ? 's' : ''}`, u && `${u} à pointer`].filter(Boolean).join(', '), done: u === 0 };
}

// ——— Choix des responsables qui supervisent une messe
function SupSheet({ target, onClose }) {
  const st = useStore();
  const toast = useToast();
  const [sel, setSel] = useState([]);
  const [nn, setNn] = useState('');
  useEffect(() => { setSel(target ? supervisionOf(target.key) : []); setNn(''); }, [target?.key]);
  const toggle = (n) => setSel((x) => (x.includes(n) ? x.filter((y) => y !== n) : [...x, n]));
  function addResp(e) {
    e.preventDefault();
    const n = nn.trim().replace(/\s+/g, ' ');
    if (!n) return;
    reg.addResp(n); setSel((x) => (x.includes(n) ? x : [...x, n])); setNn('');
  }
  const save = () => { reg.setSupervision(target.key, sel); toast(sel.length ? `Supervision : ${sel.join(', ')}` : 'Supervision retirée'); onClose(); };
  return (
    <Sheet open={!!target} onClose={onClose} labelId="sup-title" title="Supervision" subtitle={target ? `${target.when}, ${target.massLabel}` : ''}>
      {target && (
        <div className="stack g16">
          {st.P.resp.length === 0
            ? <p className="ink2 small">Aucun responsable dans la liste. Ajoutez le premier ci-dessous.</p>
            : (
              <div className="row g8 wrapflex" role="group" aria-label="Responsables qui supervisent">
                {st.P.resp.map((n) => {
                  const on = sel.includes(n);
                  return <button key={n} type="button" className="btn" aria-pressed={on} onClick={() => toggle(n)} style={{ background: on ? 'var(--ink)' : 'var(--card)', color: on ? '#fff' : 'var(--ink)', borderColor: on ? 'var(--ink)' : 'var(--line-2)' }}>{on && <Check size={16} strokeWidth={2} />}{n}</button>;
                })}
              </div>
            )}
          <form className="row g8" onSubmit={addResp}>
            <label className="grow"><span className="sr">Nom d’un nouveau responsable</span><input className="input" value={nn} onChange={(e) => setNn(e.target.value)} placeholder="Ajouter un responsable" /></label>
            <button className="btn btn-line">Ajouter</button>
          </form>
          <button className="btn btn-brand" onClick={save}>{sel.length ? `Confier la supervision (${sel.length})` : 'Aucune supervision pour cette messe'}</button>
        </div>
      )}
    </Sheet>
  );
}

// ——— Une messe : l'heure à gauche, comme une ligne du tableau de service
function Mass({ s, day, onPick, onSup, feast }) {
  const toast = useToast();
  const [editPlaces, setEditPlaces] = useState(false);
  const [editLabel, setEditLabel] = useState(false);
  const [checking, setChecking] = useState(false);
  const [label, setLabel] = useState(s.label);
  const f = fill(s);
  const when = longDate(day);
  const past = isPast(s.key, s.time);
  const sum = past ? presenceSummary(s) : null;
  const full = f.of != null ? f.n >= f.of : f.n > 0;
  const sup = supervisionOf(s.key), need = needsSupervision(s, day, feast);
  const openSup = () => onSup({ key: s.key, when, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}` });
  return (
    <motion.article layout="position" className="mass" transition={{ duration: 0.3, ease: EASE }}>
      <div className="mass-time">
        {s.sp
          ? <input type="time" className="input num" aria-label="Heure de la messe spéciale" style={{ width: 96, minHeight: 36, padding: '4px 8px' }} value={s.time} onChange={(e) => act.setSpecialTime(s.date, s.id, e.target.value)} />
          : <span className="book mass-hour num">{hm(s.time)}</span>}
        <span className="small num" style={{ color: full ? 'var(--ok)' : 'var(--muted)' }}>
          {f.of != null ? (full ? 'Complet' : `${f.n} sur ${f.of}`) : f.n ? `${f.n} servant${f.n > 1 ? 's' : ''}` : 'Personne'}
        </span>
      </div>
      <div className="mass-body">
        <div className="row g8" style={{ alignItems: 'flex-start' }}>
          <div className="grow stack g4">
            {editLabel ? (
              <form className="row g4" onSubmit={(e) => { e.preventDefault(); act.setLabel(s.key, label); setEditLabel(false); }}>
                <input className="input" autoFocus value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Intitulé de la messe" style={{ minHeight: 36, padding: '4px 8px' }} />
                <button className="icon bare" aria-label="Enregistrer l’intitulé"><Check size={18} strokeWidth={1.5} /></button>
              </form>
            ) : <h3 className="mass-title">{s.label}</h3>}
            <div className="row g12 wrapflex small">
              {s.sp && <span className="muted">Messe spéciale</span>}
              {sup.length > 0 && <button className="meta-btn" onClick={openSup} aria-label={`Supervision : ${sup.join(', ')}. Modifier`}><UserCheck size={16} strokeWidth={1.5} />Supervision <b>{sup.join(', ')}</b></button>}
              {!sup.length && need && <button className="meta-btn todo" onClick={openSup}><UserCheck size={16} strokeWidth={1.5} />Désigner la supervision</button>}
            </div>
          </div>
          <div className="row" style={{ gap: 2 }}>
            {s.pos && <button className="icon bare sm" aria-pressed={editPlaces} aria-label="Modifier le nombre de places" title="Nombre de places" onClick={() => setEditPlaces(!editPlaces)} style={editPlaces ? { background: 'var(--raised)' } : undefined}><SlidersHorizontal size={16} strokeWidth={1.5} /></button>}
            <button className="icon bare sm" aria-label="Renommer cette messe" title="Renommer" onClick={() => { setLabel(s.label); setEditLabel(!editLabel); }}><Pencil size={16} strokeWidth={1.5} /></button>
            {s.sp && <button className="icon bare sm" aria-label="Supprimer cette messe spéciale" title="Supprimer" onClick={() => { if (confirm(`Supprimer « ${s.label} » et ses affectations ?`)) { act.delSpecial(s.date, s.id); toast('Messe spéciale supprimée'); } }}><Trash2 size={16} strokeWidth={1.5} /></button>}
          </div>
        </div>
        {f.of != null && !full && <Bar value={f.n / Math.max(1, f.of)} quiet />}
        {checking ? <Pointage s={s} day={day} onPick={onPick} onDone={() => { setChecking(false); toast('Pointage enregistré'); }} /> : s.pos ? (
          <div className="posts">
            {POSTES.map((p) => {
              const a = assigned(s.key, p[0]), cap = capOf(s.key, p);
              if (cap === 0 && !a.length && !editPlaces) return null;
              return [
                <div key={p[0] + 'l'} className="pl">
                  <span>{p[1]}</span>
                  {editPlaces && (
                    <span className="stepper" aria-label={`Places pour ${p[1]}`}>
                      <button aria-label="Une place de moins" onClick={() => act.setCap(s.key, p[0], cap - 1)}><Minus size={14} strokeWidth={1.5} /></button>
                      <span className="small num" style={{ minWidth: 20, textAlign: 'center' }}>{cap}</span>
                      <button aria-label="Une place de plus" onClick={() => act.setCap(s.key, p[0], cap + 1)}><Plus size={14} strokeWidth={1.5} /></button>
                    </span>
                  )}
                </div>,
                <div key={p[0] + 'v'} className="row g8 wrapflex">
                  <AnimatePresence initial={false}>
                    {a.map((n) => <Name key={n} massKey={s.key} n={n} date={fmt(day)} label={`Retirer ${n} du poste ${p[1]}`} onRemove={() => act.unassign(s.key, p[0], n)} />)}
                  </AnimatePresence>
                  {a.length < cap && <button className="slot-empty" onClick={() => onPick({ key: s.key, post: p[0], postLabel: p[1], cap, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.5} />{cap - a.length > 1 ? `${cap - a.length} places` : 'À pourvoir'}</button>}
                </div>,
              ];
            })}
          </div>
        ) : (
          <div className="row g8 wrapflex">
            <AnimatePresence initial={false}>
              {Object.entries(getS().assign[s.key] || {}).flatMap(([p, ns]) => ns.map((n) => <Name key={n} massKey={s.key} n={n} date={fmt(day)} label={`Retirer ${n}`} onRemove={() => act.unassign(s.key, p, n)} />))}
            </AnimatePresence>
            <button className="slot-empty" onClick={() => onPick({ key: s.key, post: 'liste', postLabel: 'Servants de la messe', cap: null, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.5} />Ajouter</button>
          </div>
        )}
        {past && sum && !checking && (
          <div className="row g12 between wrapflex mass-foot">
            <span className="small" style={{ color: sum.done ? 'var(--ok)' : 'var(--ink-2)' }}>{sum.text}</span>
            <button className="btn btn-ghost sm" onClick={() => setChecking(true)}><ClipboardCheck size={16} strokeWidth={1.5} />{sum.done ? 'Modifier le pointage' : 'Pointer les présences'}</button>
          </div>
        )}
      </div>
    </motion.article>
  );
}

// ——— Prochaine célébration : le signet du missel, à la couleur du jour
function Next({ goTo }) {
  const { S } = useStore();
  const toast = useToast();
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(i); }, []);
  const n = upcoming(S.fixed)[0];
  if (!n) return null;
  const ms = dtime(n.d, n.t) - Date.now();
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  const col = n.c || season(n.d).color;
  function program() {
    const k = fmt(n.d);
    if (!services(n.d).some((s) => s.time === n.t)) { act.addSpecial(k, n.n, n.t, true); toast(`Messe « ${n.n} » ajoutée au ${longDate(n.d).toLowerCase()}`); }
    goTo(n.d);
  }
  return (
    <section className="signet-card" aria-labelledby="next-title">
      <i className="signet" aria-hidden="true" style={{ '--c': COLORS[col].hex }} />
      <p className="small muted">Prochaine célébration</p>
      <h2 id="next-title" className="book" style={{ fontSize: 26, lineHeight: 1.15, paddingRight: 40 }}>{n.n}</h2>
      <p className="small ink2">{longDate(n.d)} à {hm(n.t)}, {COLORS[col].name}</p>
      <p className="book num countdown" aria-label={ms <= 0 ? 'En cours' : `Dans ${d} jours, ${h} heures et ${m} minutes`}>
        {ms <= 0 ? 'En cours' : <>{d}<small> j </small>{h}<small> h </small>{String(m).padStart(2, '0')}<small> min</small></>}
      </p>
      <button className="btn btn-line" onClick={program}>Programmer cette messe</button>
    </section>
  );
}

// ——— Ajout d'une messe spéciale
function AddSpecial({ day, onClose }) {
  const toast = useToast();
  const [label, setLabel] = useState('');
  const [time, setTime] = useState('10:00');
  const [pos, setPos] = useState(true);
  return (
    <Sheet open={!!day} onClose={onClose} labelId="sp-title" title="Ajouter une messe" subtitle={day ? longDate(day) : ''}>
      {day && (
        <form className="stack g16" onSubmit={(e) => { e.preventDefault(); act.addSpecial(fmt(day), label.trim(), time, pos); toast('Messe ajoutée'); onClose(); }}>
          <label className="field"><span className="label">Intitulé</span><input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Par exemple : messe de la fête patronale" /></label>
          <label className="field"><span className="label">Heure</span><input className="input num" type="time" value={time} onChange={(e) => setTime(e.target.value)} required style={{ maxWidth: 160 }} /></label>
          <label className="check"><input type="checkbox" checked={pos} onChange={(e) => setPos(e.target.checked)} />Avec postes (cérémoniaire, thuriféraire…)</label>
          <button className="btn btn-brand">Ajouter la messe</button>
        </form>
      )}
    </Sheet>
  );
}

const SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export default function Week({ ws, setWs }) {
  const st = useStore();
  const toast = useToast();
  const [pick, setPick] = useState(null);
  const [addDay, setAddDay] = useState(null);
  const [supFor, setSupFor] = useState(null);
  const [busy, setBusy] = useState(false);
  const t0 = today0();
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const dayFill = (d) => services(d).reduce((a, s) => { const f = fill(s); return { ok: a.ok + (f.of != null ? (f.n >= f.of ? 1 : 0) : f.n ? 1 : 0), all: a.all + 1 }; }, { ok: 0, all: 0 });
  const todo = days.reduce((a, d) => a + services(d).reduce((x, s) => { const f = fill(s); return x + (f.of != null ? f.of - f.n : f.n ? 0 : 1); }, 0), 0);
  const go = (d) => { setWs(weekStart(d)); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const jump = (d) => document.getElementById('d' + fmt(d))?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  async function pdf() {
    setBusy(true);
    try { await exportPdf(ws, addDays(ws, 6), weekTitle(ws), `servants-${fmt(ws)}.pdf`); toast('PDF de la semaine téléchargé'); }
    catch (e) { toast(e.message || 'Le PDF n’a pas pu être créé.', true); }
    setBusy(false);
  }

  return (
    <div className="wrap week">
      <aside className="week-rail">
        <div className="stack g8">
          <p className="small muted">{season(addDays(ws, 2)).label}</p>
          <h1 className="book week-title">{weekTitle(ws)}</h1>
          <p className="small ink2">{todo === 0 ? 'Toutes les messes sont pourvues' : `${todo} place${todo > 1 ? 's' : ''} à pourvoir`}</p>
        </div>
        <div className="row g8">
          <button className="icon" aria-label="Semaine précédente" onClick={() => setWs(addDays(ws, -7))}><ChevronLeft size={18} strokeWidth={1.5} /></button>
          <button className="btn btn-line grow" onClick={() => setWs(weekStart(t0))}>Cette semaine</button>
          <button className="icon" aria-label="Semaine suivante" onClick={() => setWs(addDays(ws, 7))}><ChevronRight size={18} strokeWidth={1.5} /></button>
        </div>
        <nav className="dayindex" aria-label="Jours de la semaine">
          {days.map((d) => {
            const se = season(d), df = dayFill(d), isToday = fmt(d) === fmt(t0);
            return (
              <button key={fmt(d)} onClick={() => jump(d)} className={isToday ? 'today' : undefined} aria-label={`${longDate(d)}, ${df.ok} messes pourvues sur ${df.all}`}>
                <i style={{ background: COLORS[se.color].hex }} aria-hidden="true" />
                <span className="di-day">{SHORT[d.getDay()]}</span>
                <span className="di-num num">{d.getDate()}</span>
                <span className="di-fill num" style={{ color: df.all && df.ok === df.all ? 'var(--ok)' : 'var(--muted)' }}>{df.all ? `${df.ok}/${df.all}` : '—'}</span>
              </button>
            );
          })}
        </nav>
        <div className="stack g8 rail-actions">
          <button className="btn btn-brand" onClick={pdf} disabled={busy}><FileDown size={18} strokeWidth={1.5} />PDF de la semaine</button>
          <div className="row g8">
            <button className="btn btn-line grow" onClick={() => shareWhatsapp(ws)}><MessageCircle size={18} strokeWidth={1.5} />WhatsApp</button>
            <button className="btn btn-line grow" onClick={() => { if (confirm('Remplacer la programmation de cette semaine par celle de la semaine précédente ? Les messes spéciales ne sont pas copiées.')) { act.copyPrevWeek(ws); toast('Semaine précédente recopiée'); } }}><Copy size={18} strokeWidth={1.5} />Recopier</button>
          </div>
        </div>
      </aside>

      <div className="week-main">
        <Next goTo={go} />
        {!st.S.servants.length && (
          <div className="card pad-l stack g8"><p style={{ fontWeight: 500 }}>Commencez par ajouter vos servants</p><p className="ink2">Ajoutez-les depuis l’onglet Servants, ou tapez un nom directement en remplissant un poste.</p></div>
        )}
        {days.map((d) => {
          const sv = services(d), se = season(d), fe = feastsOn(d, st.S.fixed).filter((x) => x !== se.label), isToday = fmt(d) === fmt(t0), past = d < t0;
          return (
            <section key={fmt(d)} id={'d' + fmt(d)} className="day" style={{ opacity: past ? 0.7 : 1 }} aria-labelledby={'h' + fmt(d)}>
              <header className="day-head">
                <Stripe color={se.color} />
                <div className="grow stack">
                  <h2 id={'h' + fmt(d)} className="book t-day">{longDate(d)}</h2>
                  <span className="small muted">{isToday ? 'Aujourd’hui, ' + se.label.charAt(0).toLowerCase() + se.label.slice(1) : se.label}{fe.length ? `, ${fe.join(', ')}` : ''}</span>
                </div>
                <button className="btn btn-ghost sm" onClick={() => setAddDay(d)} aria-label={`Ajouter une messe le ${longDate(d)}`}><Plus size={16} strokeWidth={1.5} />Messe</button>
              </header>
              {sv.length ? <div className="stack g8">{sv.map((s) => <Mass key={s.key} s={s} day={d} onPick={setPick} onSup={setSupFor} feast={feastsOn(d, st.S.fixed).length > 0} />)}</div>
                : <p className="small muted" style={{ paddingLeft: 16 }}>Aucune messe ce jour</p>}
            </section>
          );
        })}
      </div>

      <Picker target={pick} onClose={() => setPick(null)} />
      <AddSpecial day={addDay} onClose={() => setAddDay(null)} />
      <SupSheet target={supFor} onClose={() => setSupFor(null)} />
    </div>
  );
}
