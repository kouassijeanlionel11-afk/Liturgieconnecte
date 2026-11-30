import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useStore, counts } from '../lib/store.js';
import { fmt, today0, monthName } from '../lib/dates.js';
import { Segmented, EASE } from '../ui.jsx';

export default function Equity() {
  const st = useStore();
  const [period, setPeriod] = useState('m');
  const t0 = today0();
  const c = useMemo(() => counts(fmt(t0).slice(0, 7)), [st.v]);
  const key = period === 'm' ? 'm' : 't';
  const rows = st.S.servants.map((n) => ({ n, v: c[n]?.[key] || 0 })).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n, 'fr'));
  const total = rows.reduce((a, r) => a + r.v, 0), never = rows.filter((r) => !r.v), served = rows.filter((r) => r.v), max = served[0]?.v || 1;
  const month = monthName(t0).split(' ')[0];

  return (
    <div className="wrap stack g20" style={{ maxWidth: 760 }}>
      <div className="stack g4">
        <h1 className="book t-page">Équité</h1>
        <p className="ink2">Qui a servi, et combien de fois, pour mieux répartir.</p>
      </div>
      <Segmented label="Période" value={period} onChange={setPeriod} options={[{ value: 'm', label: month }, { value: 't', label: 'Depuis le début' }]} />
      <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        <div className="card pad"><p className="small muted">Services assurés</p><p className="num" style={{ fontSize: 28, fontWeight: 500 }}>{total}</p></div>
        <div className="card pad"><p className="small muted">Servants programmés</p><p className="num" style={{ fontSize: 28, fontWeight: 500 }}>{served.length}</p></div>
        <div className="card pad"><p className="small muted">Jamais programmés</p><p className="num" style={{ fontSize: 28, fontWeight: 500 }}>{never.length}</p></div>
      </div>
      {served.length === 0 ? <div className="card pad-l ink2">Aucun service enregistré sur cette période.</div> : (
        <div className="card pad-l stack g16">
          {served.map((r, i) => (
            <div key={r.n} className="stack g4">
              <div className="row between g12"><span>{r.n}</span><span className="num ink2">{r.v}</span></div>
              <div className="bar"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: r.v / max }} transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 6) * 0.04 }} style={{ background: i === 0 ? 'var(--brand)' : '#A89F94' }} /></div>
            </div>
          ))}
        </div>
      )}
      {never.length > 0 && (
        <section className="stack g8">
          <h2 className="t-sec">Pas encore programmés {period === 'm' ? `en ${month.toLowerCase()}` : ''}</h2>
          <p className="ink2 small">{never.map((r) => r.n).join(', ')}</p>
        </section>
      )}
    </div>
  );
}
