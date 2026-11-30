import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { FileDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore, counts } from '../lib/store.js';
import { fmt, today0, monthName } from '../lib/dates.js';
import { exportBilan } from '../lib/share.js';
import { Segmented, EASE, useToast } from '../ui.jsx';

export default function Equity() {
  const st = useStore();
  const toast = useToast();
  const [period, setPeriod] = useState('m');
  const [mo, setMo] = useState(() => { const t = today0(); return new Date(t.getFullYear(), t.getMonth(), 1); });
  const monthKey = fmt(mo).slice(0, 7);
  const c = useMemo(() => counts(monthKey), [st.v, monthKey]);
  const M = period === 'm';
  const val = (n, f) => c[n]?.[M ? f.replace('x', 'm') : f.replace('x', 't')] || 0;
  // m/t : services, am/at : absences, rm/rt : remplacements
  const rows = st.S.servants.map((n) => ({ n, v: val(n, 'x'), abs: c[n]?.[M ? 'am' : 'at'] || 0, rep: c[n]?.[M ? 'rm' : 'rt'] || 0 }))
    .sort((a, b) => b.v - a.v || a.n.localeCompare(b.n, 'fr'));
  const total = rows.reduce((a, r) => a + r.v, 0), absences = rows.reduce((a, r) => a + r.abs, 0);
  const never = rows.filter((r) => !r.v && !r.abs), served = rows.filter((r) => r.v || r.abs), max = Math.max(1, ...served.map((r) => r.v));
  const repeated = rows.filter((r) => r.abs >= (M ? 2 : 3)).sort((a, b) => b.abs - a.abs);
  const mName = monthName(mo).split(' ')[0];

  async function bilan() {
    try {
      await exportBilan(monthKey, monthName(mo), rows.filter((r) => r.v || r.abs).map((r) => ({ n: r.n, served: r.v, rep: r.rep, abs: r.abs })));
      toast('Bilan du mois téléchargé');
    } catch (e) { toast(e.message || 'Le bilan n’a pas pu être créé.', true); }
  }

  return (
    <div className="wrap stack g20" style={{ maxWidth: 760 }}>
      <div className="stack g4">
        <h1 className="book t-page">Équité</h1>
        <p className="ink2">Les services réellement assurés, d’après le registre de présence.</p>
      </div>
      <div className="row g12 wrapflex between">
        <Segmented label="Période" value={period} onChange={setPeriod} options={[{ value: 'm', label: mName }, { value: 't', label: 'Depuis le début' }]} />
        {M && (
          <div className="row g8">
            <button className="icon" aria-label="Mois précédent" onClick={() => setMo(new Date(mo.getFullYear(), mo.getMonth() - 1, 1))}><ChevronLeft size={18} strokeWidth={1.75} /></button>
            <button className="icon" aria-label="Mois suivant" onClick={() => setMo(new Date(mo.getFullYear(), mo.getMonth() + 1, 1))}><ChevronRight size={18} strokeWidth={1.75} /></button>
            <button className="btn btn-line" onClick={bilan}><FileDown size={18} strokeWidth={1.75} />Bilan du mois</button>
          </div>
        )}
      </div>
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        <div className="card pad"><p className="small muted">Services assurés</p><p className="num" style={{ fontSize: 28, fontWeight: 500 }}>{total}</p></div>
        <div className="card pad"><p className="small muted">Absences pointées</p><p className="num" style={{ fontSize: 28, fontWeight: 500 }}>{absences}</p></div>
        <div className="card pad"><p className="small muted">Jamais programmés</p><p className="num" style={{ fontSize: 28, fontWeight: 500 }}>{never.length}</p></div>
      </div>

      {repeated.length > 0 && (
        <section className="card pad-l stack g8" style={{ borderColor: 'rgb(179 38 30 / 0.25)' }} aria-labelledby="rep">
          <h2 id="rep" className="t-sec">Absences répétées</h2>
          <p className="small ink2">À suivre avec l’enfant ou ses parents.</p>
          <ul className="stack g4">
            {repeated.map((r) => <li key={r.n} className="row between g12"><span>{r.n}</span><span className="num" style={{ color: 'var(--err)', fontWeight: 600 }}>{r.abs} absences</span></li>)}
          </ul>
        </section>
      )}

      {served.length === 0 ? <div className="card pad-l ink2">Aucun service enregistré sur cette période.</div> : (
        <div className="card pad-l stack g16">
          {served.map((r, i) => (
            <div key={r.n} className="stack g4">
              <div className="row between g12">
                <span>{r.n}</span>
                <span className="small ink2 num" style={{ textAlign: 'right' }}>
                  <b style={{ color: 'var(--ink)', fontWeight: 600 }}>{r.v} service{r.v > 1 ? 's' : ''}</b>
                  {r.rep ? `, dont ${r.rep} remplacement${r.rep > 1 ? 's' : ''}` : ''}
                  {r.abs ? <span style={{ color: 'var(--err)' }}>{`, ${r.abs} absence${r.abs > 1 ? 's' : ''}`}</span> : ''}
                </span>
              </div>
              <div className="bar"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: r.v / max }} transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 6) * 0.04 }} style={{ background: i === 0 ? 'var(--brand)' : '#A89F94' }} /></div>
            </div>
          ))}
        </div>
      )}
      {never.length > 0 && (
        <section className="stack g8">
          <h2 className="t-sec">Pas encore programmés {M ? `en ${mName.toLowerCase()}` : ''}</h2>
          <p className="ink2 small">{never.map((r) => r.n).join(', ')}</p>
        </section>
      )}
    </div>
  );
}
