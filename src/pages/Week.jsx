import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, FileDown, MessageCircle, Copy, Plus, X, Pencil, Trash2, Search, Minus, Check } from 'lucide-react';
import { useStore, getS, services, capOf, assigned, allAssigned, fill, counts, act, POSTES } from '../lib/store.js';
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
  const here = target.post === 'liste' ? allAssigned(target.key) : assigned(target.key, target.post);
  const inMass = allAssigned(target.key);
  const full = target.cap != null && here.length >= target.cap;
  const qq = q.trim().toLowerCase();
  const list = st.S.servants
    .filter((n) => !inMass.includes(n) && (!qq || n.toLowerCase().includes(qq)))
    .sort((a, b) => (qq ? 0 : (c[a]?.m || 0) - (c[b]?.m || 0)) || a.localeCompare(b, 'fr'));
  const choose = (n) => {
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
            <span key={n} className="slot"><span>{n}</span><button aria-label={`Retirer ${n}`} onClick={() => act.unassign(target.key, target.post === 'liste' ? Object.keys(st.S.assign[target.key] || {}).find((p) => assigned(target.key, p).includes(n)) : target.post, n)}><X size={16} strokeWidth={1.75} /></button></span>
          ))}
          {target.cap != null && <span className="small muted num">{here.length} sur {target.cap}</span>}
        </div>
      )}
      <label style={{ position: 'relative', display: 'block', marginBottom: 8 }}>
        <span className="sr">Rechercher un servant</span>
        <Search size={18} strokeWidth={1.75} color="var(--muted)" style={{ position: 'absolute', left: 12, top: 13 }} aria-hidden="true" />
        <input className="input" style={{ paddingLeft: 40 }} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Rechercher parmi ${st.S.servants.length} servants`} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0]) choose(list[0]); else if (qq && !exact) addNew(); } }} disabled={full} />
      </label>
      {full ? <p className="ink2" style={{ padding: '12px 4px' }}>Toutes les places de ce poste sont prises. Retirez un nom ou ajoutez une place.</p> : (<>
        <p className="small muted" style={{ fontWeight: 600, padding: '4px 4px 6px' }}>{qq ? `${list.length} résultat${list.length > 1 ? 's' : ''}` : 'Ont le moins servi ce mois-ci'}</p>
        <div style={{ overflowY: 'auto', margin: '0 -4px', minHeight: 120 }}>
          {list.slice(0, 80).map((n, i) => (
            <button key={n} className={'pick' + (i === 0 && qq ? ' hot' : '')} onClick={() => choose(n)}>
              <span className="grow">{n}</span>
              <span className="small muted num">{(c[n]?.m || 0) === 0 ? 'Aucun service' : `${c[n].m} service${c[n].m > 1 ? 's' : ''}`}</span>
              {i === 0 && qq && <span className="kbd" aria-hidden="true">Entrée</span>}
            </button>
          ))}
          {list.length > 80 && <p className="small muted" style={{ padding: 12 }}>Tapez un nom pour affiner la liste.</p>}
          {qq && !exact && (
            <button className="pick" onClick={addNew}><Plus size={18} strokeWidth={1.75} /><span className="grow">Ajouter « {q.trim()} » aux servants</span></button>
          )}
          {!st.S.servants.length && !qq && <p className="ink2" style={{ padding: 12 }}>Aucun servant pour le moment. Tapez un nom pour l’ajouter.</p>}
        </div>
      </>)}
    </Sheet>
  );
}

// ——— Une messe
function Mass({ s, day, onPick }) {
  const toast = useToast();
  const [editPlaces, setEditPlaces] = useState(false);
  const [editLabel, setEditLabel] = useState(false);
  const [label, setLabel] = useState(s.label);
  const f = fill(s);
  const when = longDate(day);
  return (
    <motion.article layout="position" className="card pad stack g12" transition={{ duration: 0.3, ease: EASE }}>
      <div className="row g8" style={{ alignItems: 'flex-start' }}>
        <div className="grow stack">
          <div className="row g8 wrapflex" style={{ alignItems: 'baseline' }}>
            {s.sp ? <input type="time" className="input num" aria-label="Heure de la messe spéciale" style={{ width: 112, minHeight: 36, padding: '4px 8px', fontWeight: 600 }} value={s.time} onChange={(e) => act.setSpecialTime(s.date, s.id, e.target.value)} />
              : <b className="num" style={{ fontWeight: 600 }}>{hm(s.time)}</b>}
            {editLabel ? (
              <form className="row g4 grow" onSubmit={(e) => { e.preventDefault(); act.setLabel(s.key, label); setEditLabel(false); }}>
                <input className="input" autoFocus value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Intitulé de la messe" style={{ minHeight: 36, padding: '4px 8px' }} />
                <button className="icon bare" aria-label="Enregistrer l’intitulé"><Check size={18} strokeWidth={1.75} /></button>
              </form>
            ) : <span style={{ fontWeight: 600 }}>{s.label}</span>}
          </div>
          {s.sp && <span className="tiny muted">Messe spéciale</span>}
        </div>
        <span className="small num" style={{ color: f.of ? (f.n >= f.of ? 'var(--ok)' : 'var(--ink-2)') : f.n ? 'var(--ok)' : 'var(--muted)', fontWeight: 600, whiteSpace: 'nowrap', paddingTop: 2 }}>
          {f.of ? `${f.n} sur ${f.of}` : f.n ? `${f.n} servant${f.n > 1 ? 's' : ''}` : 'Personne'}
        </span>
        <button className="icon bare" style={{ width: 32, height: 32 }} aria-label="Renommer cette messe" onClick={() => { setLabel(s.label); setEditLabel(!editLabel); }}><Pencil size={16} strokeWidth={1.75} /></button>
        {s.sp && <button className="icon bare" style={{ width: 32, height: 32 }} aria-label="Supprimer cette messe spéciale" onClick={() => { if (confirm(`Supprimer « ${s.label} » et ses affectations ?`)) { act.delSpecial(s.date, s.id); toast('Messe spéciale supprimée'); } }}><Trash2 size={16} strokeWidth={1.75} /></button>}
      </div>
      {f.of != null && <Bar value={f.n / Math.max(1, f.of)} />}
      {s.pos ? (<>
        <div className="posts">
          {POSTES.map((p) => {
            const a = assigned(s.key, p[0]), cap = capOf(s.key, p);
            if (cap === 0 && !a.length && !editPlaces) return null;
            return [
              <div key={p[0] + 'l'} className="pl">
                <span className="small ink2">{p[1]}</span>
                {editPlaces && (
                  <span className="stepper" aria-label={`Places pour ${p[1]}`}>
                    <button aria-label="Une place de moins" onClick={() => act.setCap(s.key, p[0], cap - 1)}><Minus size={14} /></button>
                    <span className="small num" style={{ minWidth: 20, textAlign: 'center' }}>{cap}</span>
                    <button aria-label="Une place de plus" onClick={() => act.setCap(s.key, p[0], cap + 1)}><Plus size={14} /></button>
                  </span>
                )}
              </div>,
              <div key={p[0] + 'v'} className="row g8 wrapflex">
                <AnimatePresence initial={false}>
                  {a.map((n) => (
                    <motion.span key={n} className="slot" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18, ease: EASE }}>
                      <span>{n}</span><button aria-label={`Retirer ${n} du poste ${p[1]}`} onClick={() => act.unassign(s.key, p[0], n)}><X size={16} strokeWidth={1.75} /></button>
                    </motion.span>
                  ))}
                </AnimatePresence>
                {a.length < cap && <button className="slot-empty" onClick={() => onPick({ key: s.key, post: p[0], postLabel: p[1], cap, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.75} />{cap - a.length > 1 ? `${cap - a.length} places` : 'À pourvoir'}</button>}
              </div>,
            ];
          })}
        </div>
        <button className="link small" style={{ alignSelf: 'flex-start' }} onClick={() => setEditPlaces(!editPlaces)}>{editPlaces ? 'Terminer' : 'Modifier le nombre de places'}</button>
      </>) : (
        <div className="row g8 wrapflex">
          <AnimatePresence initial={false}>
            {Object.entries(getS().assign[s.key] || {}).flatMap(([p, ns]) => ns.map((n) => (
              <motion.span key={n} className="slot" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.18, ease: EASE }}>
                <span>{n}</span><button aria-label={`Retirer ${n}`} onClick={() => act.unassign(s.key, p, n)}><X size={16} strokeWidth={1.75} /></button>
              </motion.span>
            )))}
          </AnimatePresence>
          <button className="slot-empty" onClick={() => onPick({ key: s.key, post: 'liste', postLabel: 'Servants de la messe', cap: null, massLabel: `${hm(s.time)}, ${s.label.toLowerCase()}`, when, date: fmt(day) })}><Plus size={16} strokeWidth={1.75} />Ajouter</button>
        </div>
      )}
    </motion.article>
  );
}

// ——— Prochaine célébration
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
    <section className="card" style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, padding: '20px 20px 20px 28px' }}>
      <i aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, background: COLORS[col].hex }} />
      <div className="row g16 wrapflex between" style={{ alignItems: 'flex-end' }}>
        <div className="stack g4">
          <p className="small muted">Prochaine célébration</p>
          <h2 className="book" style={{ fontSize: 24, lineHeight: 1.15 }}>{n.n}</h2>
          <p className="ink2">{longDate(n.d)} à {hm(n.t)}, {COLORS[col].name}</p>
        </div>
        <div className="stack g8" style={{ alignItems: 'flex-start' }}>
          <p className="num" style={{ fontSize: 28, fontWeight: 500, letterSpacing: '-0.01em' }} aria-label={`Dans ${d} jours et ${h} heures`}>{ms <= 0 ? 'En cours' : `${d} j ${h} h ${String(m).padStart(2, '0')} min`}</p>
          <button className="btn btn-line" onClick={program}>Programmer cette messe</button>
        </div>
      </div>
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

export default function Week({ ws, setWs }) {
  const st = useStore();
  const toast = useToast();
  const [pick, setPick] = useState(null);
  const [addDay, setAddDay] = useState(null);
  const [busy, setBusy] = useState(false);
  const t0 = today0();
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const todo = days.reduce((a, d) => a + services(d).reduce((x, s) => { const f = fill(s); return x + (f.of != null ? f.of - f.n : f.n ? 0 : 1); }, 0), 0);
  const go = (d) => { setWs(weekStart(d)); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  async function pdf() {
    setBusy(true);
    try { await exportPdf(ws, addDays(ws, 6), weekTitle(ws), `servants-${fmt(ws)}.pdf`); toast('PDF de la semaine téléchargé'); }
    catch (e) { toast(e.message || 'Le PDF n’a pas pu être créé.', true); }
    setBusy(false);
  }

  return (
    <div className="wrap stack g24">
      <div className="stack g12">
        <p className="small muted">{season(addDays(ws, 2)).label}</p>
        <div className="row g12 between wrapflex" style={{ alignItems: 'flex-end' }}>
          <div className="stack g4">
            <h1 className="book t-page">{weekTitle(ws)}</h1>
            <p className="ink2 small">{todo === 0 ? 'Toutes les messes sont pourvues.' : `${todo} place${todo > 1 ? 's' : ''} à pourvoir cette semaine`}</p>
          </div>
          <div className="row g8">
            <button className="icon" aria-label="Semaine précédente" onClick={() => setWs(addDays(ws, -7))}><ChevronLeft size={18} strokeWidth={1.75} /></button>
            <button className="btn btn-line" onClick={() => setWs(weekStart(t0))}>Aujourd’hui</button>
            <button className="icon" aria-label="Semaine suivante" onClick={() => setWs(addDays(ws, 7))}><ChevronRight size={18} strokeWidth={1.75} /></button>
          </div>
        </div>
        <div className="row g8 wrapflex">
          <button className="btn btn-brand" onClick={pdf} disabled={busy}><FileDown size={18} strokeWidth={1.75} />PDF de la semaine</button>
          <button className="btn btn-line" onClick={() => shareWhatsapp(ws)}><MessageCircle size={18} strokeWidth={1.75} />WhatsApp</button>
          <button className="btn btn-ghost" onClick={() => { if (confirm('Remplacer la programmation de cette semaine par celle de la semaine précédente ? Les messes spéciales ne sont pas copiées.')) { act.copyPrevWeek(ws); toast('Semaine précédente recopiée'); } }}><Copy size={18} strokeWidth={1.75} />Copier la semaine précédente</button>
        </div>
      </div>

      <Next goTo={go} />

      {!st.S.servants.length && (
        <div className="card pad-l stack g8"><p style={{ fontWeight: 600 }}>Commencez par ajouter vos servants</p><p className="ink2">Ajoutez-les depuis l’onglet Servants, ou tapez un nom directement en remplissant un poste.</p></div>
      )}

      {days.map((d) => {
        const sv = services(d), se = season(d), fe = feastsOn(d, st.S.fixed).filter((x) => x !== se.label), isToday = fmt(d) === fmt(t0), past = d < t0;
        return (
          <section key={fmt(d)} className="stack g12" style={{ opacity: past ? 0.72 : 1 }} aria-labelledby={'d' + fmt(d)}>
            <div className="row g12" style={{ alignItems: 'stretch' }}>
              <Stripe color={se.color} />
              <div className="grow stack">
                <h2 id={'d' + fmt(d)} className="book t-day">{longDate(d)}</h2>
                <span className="small muted">{isToday ? 'Aujourd’hui, ' + se.label.charAt(0).toLowerCase() + se.label.slice(1) : se.label}{fe.length ? `, ${fe.join(', ')}` : ''}</span>
              </div>
              <button className="btn btn-ghost" style={{ alignSelf: 'center' }} onClick={() => setAddDay(d)} aria-label={`Ajouter une messe le ${longDate(d)}`}><Plus size={18} strokeWidth={1.75} /><span className="small">Messe</span></button>
            </div>
            {sv.length ? <div className="stack g8">{sv.map((s) => <Mass key={s.key} s={s} day={d} onPick={setPick} />)}</div>
              : <p className="small muted" style={{ paddingLeft: 16 }}>Aucune messe ce jour.</p>}
          </section>
        );
      })}

      <Picker target={pick} onClose={() => setPick(null)} />
      <AddSpecial day={addDay} onClose={() => setAddDay(null)} />
    </div>
  );
}
