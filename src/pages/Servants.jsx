import { useMemo, useState } from 'react';
import { Trash2, Search, CalendarX2 } from 'lucide-react';
import { useStore, counts, act, reg } from '../lib/store.js';
import { fmt, today0, pd, shortDate } from '../lib/dates.js';
import { useToast, Sheet } from '../ui.jsx';

const range = (a) => (a.from === a.to ? `le ${shortDate(pd(a.from))}` : `du ${shortDate(pd(a.from))} au ${shortDate(pd(a.to))}`);

function AbsenceForm({ servant, onClose }) {
  const st = useStore();
  const toast = useToast();
  const t = fmt(today0());
  const [f, setF] = useState({ servant: servant || '', from: t, to: t, reason: '' });
  const open = servant !== null;
  function submit(e) {
    e.preventDefault();
    const n = f.servant.trim();
    if (!st.S.servants.includes(n)) { toast('Choisissez un servant de la liste.', true); return; }
    if (!f.from) { toast('Indiquez la date de début.', true); return; }
    const to = f.to && f.to >= f.from ? f.to : f.from;
    reg.addAbsence(n, f.from, to, f.reason.trim());
    toast(`Absence de ${n} enregistrée`);
    onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} labelId="abs-title" title="Déclarer une absence" subtitle="Le servant ne sera plus proposé sur ces dates.">
      {open && (
        <form className="stack g16" onSubmit={submit}>
          <label className="field"><span className="label">Servant</span>
            <input className="input" list="servants-list" value={f.servant} onChange={(e) => setF({ ...f, servant: e.target.value })} placeholder="Nom du servant" autoComplete="off" />
            <datalist id="servants-list">{st.S.servants.map((n) => <option key={n} value={n} />)}</datalist>
          </label>
          <div className="row g12 wrapflex">
            <label className="field"><span className="label">Du</span><input className="input" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: f.to < e.target.value ? e.target.value : f.to })} /></label>
            <label className="field"><span className="label">Au</span><input className="input" type="date" min={f.from} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></label>
          </div>
          <label className="field"><span className="label">Motif, facultatif</span><input className="input" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Par exemple : examens, voyage, malade" maxLength={200} /></label>
          <button className="btn btn-brand">Enregistrer l’absence</button>
        </form>
      )}
    </Sheet>
  );
}

export default function Servants() {
  const st = useStore();
  const toast = useToast();
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const [absFor, setAbsFor] = useState(null);
  const c = useMemo(() => counts(), [st.v]);
  const t = fmt(today0());
  const list = st.S.servants.filter((n) => !q.trim() || n.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = useMemo(() => {
    const g = {};
    list.forEach((n) => { const l = n.normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase(); (g[l] = g[l] || []).push(n); });
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [list.join('|')]);
  const active = st.S.servants.filter((n) => c[n]?.m).length;
  const coming = st.P.abs.filter((a) => a.to >= t);
  const awayNow = (n) => st.P.abs.find((a) => a.servant === n && a.to >= t);

  function add(e) {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return;
    if (st.S.servants.includes(n)) { toast(`${n} est déjà dans la liste.`, true); return; }
    act.addServant(n); setName(''); toast(`${n} ajouté`);
  }

  return (
    <div className="wrap stack g20" style={{ maxWidth: 760 }}>
      <div className="stack g4">
        <h1 className="book t-page">Servants</h1>
        <p className="ink2 num">{st.S.servants.length} inscrits, {active} programmés ce mois-ci</p>
      </div>

      <section className="stack g12" aria-labelledby="abs">
        <div className="row between g12 wrapflex">
          <h2 id="abs" className="t-sec">Absences prévues</h2>
          <button className="btn btn-line" onClick={() => setAbsFor('')}><CalendarX2 size={18} strokeWidth={1.75} />Déclarer une absence</button>
        </div>
        {coming.length === 0 ? <p className="small ink2">Aucune absence prévue. Quand un parent prévient, notez-la ici : le servant ne sera plus proposé sur ces dates.</p> : (
          <ul className="card list" style={{ overflow: 'hidden' }}>
            {coming.map((a) => (
              <li key={a.id} className="row g12" style={{ minHeight: 56, padding: '8px 8px 8px 16px' }}>
                <div className="grow stack">
                  <span style={{ fontWeight: 500 }}>{a.servant}</span>
                  <span className="small muted">{range(a)}{a.reason ? `, ${a.reason}` : ''}</span>
                </div>
                {a.from <= t && <span className="small" style={{ color: 'var(--err)', fontWeight: 600 }}>En cours</span>}
                <button className="icon bare" aria-label={`Supprimer l’absence de ${a.servant}`} onClick={() => { reg.delAbsence(a.id); toast('Absence supprimée'); }}><Trash2 size={16} strokeWidth={1.75} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="stack g12" aria-labelledby="liste">
        <h2 id="liste" className="t-sec">Liste des servants</h2>
        <form className="row g8" onSubmit={add}>
          <label className="grow"><span className="sr">Nom du nouveau servant</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom du nouveau servant" /></label>
          <button className="btn btn-brand">Ajouter</button>
        </form>
        <label style={{ position: 'relative', display: 'block' }}>
          <span className="sr">Rechercher un servant</span>
          <Search size={18} strokeWidth={1.75} color="var(--muted)" style={{ position: 'absolute', left: 12, top: 13 }} aria-hidden="true" />
          <input className="input soft" style={{ paddingLeft: 40 }} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" />
        </label>
        {list.length === 0 ? (
          <div className="card pad-l ink2">{st.S.servants.length ? 'Aucun servant ne correspond à cette recherche.' : 'Aucun servant pour le moment. Ajoutez le premier ci-dessus.'}</div>
        ) : (
          <div className="card" style={{ overflow: 'hidden' }}>
            {groups.map(([l, ns]) => (
              <div key={l}>
                <p className="tiny muted" style={{ padding: '8px 16px 4px', fontWeight: 600, background: 'var(--bg)', borderTop: '1px solid var(--line)' }}>{l}</p>
                {ns.map((n) => {
                  const aw = awayNow(n), x = c[n];
                  return (
                    <div key={n} className="row g8" style={{ minHeight: 52, padding: '4px 8px 4px 16px', borderTop: '1px solid var(--line)' }}>
                      <div className="grow stack">
                        <span>{n}</span>
                        {aw && <span className="tiny" style={{ color: 'var(--err)' }}>Absent {range(aw)}</span>}
                      </div>
                      <span className="small muted num" style={{ textAlign: 'right' }}>
                        {x?.m ? `${x.m} ce mois-ci` : 'Aucun ce mois-ci'}{x?.am ? <><br /><span style={{ color: 'var(--err)' }}>{x.am} absence{x.am > 1 ? 's' : ''}</span></> : null}
                      </span>
                      <button className="icon bare" aria-label={`Déclarer une absence pour ${n}`} title="Déclarer une absence" onClick={() => setAbsFor(n)}><CalendarX2 size={16} strokeWidth={1.75} /></button>
                      <button className="icon bare" aria-label={`Retirer ${n} de la liste`} onClick={() => { if (confirm(`Retirer ${n} de la liste des servants ? Ses services passés restent dans l’historique.`)) { act.delServant(n); toast(`${n} retiré`); } }}><Trash2 size={16} strokeWidth={1.75} /></button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>
      <AbsenceForm key={absFor ?? 'closed'} servant={absFor} onClose={() => setAbsFor(null)} />
    </div>
  );
}
