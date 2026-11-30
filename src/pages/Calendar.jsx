import { useState } from 'react';
import { ChevronLeft, ChevronRight, FileDown, Trash2 } from 'lucide-react';
import { useStore, services, fill, act } from '../lib/store.js';
import { addDays, fmt, monday, monthName, today0, longDate, hm } from '../lib/dates.js';
import { season, feastsOn, upcoming, COLORS } from '../lib/liturgy.js';
import { exportPdf } from '../lib/share.js';
import { Dot, useToast } from '../ui.jsx';

export default function Calendar({ ws, openWeek }) {
  const st = useStore();
  const toast = useToast();
  const t0 = today0();
  const [cm, setCm] = useState(new Date(ws.getFullYear(), ws.getMonth(), 1));
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ n: '', date: '', t: '09:00', yearly: true });
  const first = monday(cm), m = cm.getMonth();
  const cells = [];
  for (let i = 0; i < 42; i++) { const d = addDays(first, i); if (i >= 35 && d.getMonth() !== m) break; cells.push(d); }
  const up = upcoming(st.S.fixed).slice(0, 8);

  async function pdf() {
    setBusy(true);
    try { await exportPdf(cm, new Date(cm.getFullYear(), m + 1, 0), monthName(cm), `servants-${fmt(cm).slice(0, 7)}.pdf`); toast('PDF du mois téléchargé'); }
    catch (e) { toast(e.message || 'Le PDF n’a pas pu être créé.', true); }
    setBusy(false);
  }

  return (
    <div className="wrap stack g24">
      <div className="row g12 between wrapflex" style={{ alignItems: 'flex-end' }}>
        <h1 className="book t-page">{monthName(cm)}</h1>
        <div className="row g8">
          <button className="icon" aria-label="Mois précédent" onClick={() => setCm(new Date(cm.getFullYear(), m - 1, 1))}><ChevronLeft size={18} strokeWidth={1.75} /></button>
          <button className="btn btn-line" onClick={() => setCm(new Date(t0.getFullYear(), t0.getMonth(), 1))}>Ce mois-ci</button>
          <button className="icon" aria-label="Mois suivant" onClick={() => setCm(new Date(cm.getFullYear(), m + 1, 1))}><ChevronRight size={18} strokeWidth={1.75} /></button>
        </div>
      </div>
      <div className="stack g12">
        <p className="small ink2">Le liseré donne la couleur liturgique du jour. Les chiffres comptent les messes pourvues. Touchez un jour pour programmer sa semaine.</p>
        <div className="cal">
          {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((j) => <div key={j} className="h">{j}</div>)}
          {cells.map((d) => {
            const sv = services(d), ok = sv.filter((s) => { const x = fill(s); return x.of != null ? x.n >= x.of : x.n > 0; }).length;
            const fe = feastsOn(d, st.S.fixed), se = season(d);
            const cls = 'cday' + (d.getMonth() !== m ? ' out' : '') + (fmt(d) === fmt(t0) ? ' today' : '') + (fmt(monday(d)) === fmt(ws) ? ' week' : '');
            return (
              <button key={fmt(d)} className={cls} onClick={() => openWeek(d)} aria-label={`${longDate(d)}, ${se.label}, ${ok} messes pourvues sur ${sv.length}${fe.length ? ', ' + fe.join(', ') : ''}`}>
                <i style={{ background: COLORS[se.color].hex }} />
                <b className="num">{d.getDate()}</b>
                {sv.length > 0 && <small className="num">{ok}/{sv.length}</small>}
                {fe.length > 0 && <i aria-hidden="true" style={{ position: 'absolute', right: 6, top: 12, left: 'auto', width: 6, height: 6, borderRadius: '50%', background: 'var(--brand)' }} />}
              </button>
            );
          })}
        </div>
        <div className="row g12 wrapflex small ink2">
          {['vert', 'violet', 'blanc', 'rouge', 'rose'].map((c) => <span key={c} className="row g4"><Dot color={c} />{COLORS[c].name}</span>)}
          <span className="row g4"><i className="dot" style={{ background: 'var(--brand)', width: 6, height: 6 }} />fête</span>
        </div>
        <button className="btn btn-line" style={{ alignSelf: 'flex-start' }} onClick={pdf} disabled={busy}><FileDown size={18} strokeWidth={1.75} />PDF du mois</button>
      </div>

      <section className="stack g12" aria-labelledby="fetes">
        <h2 id="fetes" className="t-sec">Fêtes à venir</h2>
        <ul className="card list" style={{ overflow: 'hidden' }}>
          {up.map((x) => {
            const days = Math.round((x.d - t0) / 864e5);
            return (
              <li key={x.n + fmt(x.d)} className="row g12" style={{ padding: '10px 8px 10px 16px', minHeight: 56 }}>
                <Dot color={x.c || season(x.d).color} />
                <div className="grow stack">
                  <span style={{ fontWeight: 500 }}>{x.n}</span>
                  <span className="small muted">{longDate(x.d)}, {hm(x.t)}</span>
                </div>
                <span className="small num ink2">{days === 0 ? 'Aujourd’hui' : days === 1 ? 'Demain' : `J-${days}`}</span>
                {x.id && <button className="icon bare" aria-label={`Supprimer ${x.n}`} onClick={() => { if (confirm(`Supprimer la fête « ${x.n} » ?`)) act.delFixed(x.id); }}><Trash2 size={16} strokeWidth={1.75} /></button>}
              </li>
            );
          })}
        </ul>
        <details className="card pad">
          <summary style={{ cursor: 'pointer', fontWeight: 500, minHeight: 28 }}>Ajouter une fête de la paroisse</summary>
          <form className="stack g12" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (!f.n.trim() || !f.date) { toast('Indiquez le nom et la date.', true); return; } act.addFixed(f.n.trim(), f.date, f.t, f.yearly); setF({ n: '', date: '', t: '09:00', yearly: true }); toast('Fête ajoutée'); }}>
            <label className="field"><span className="label">Nom</span><input className="input" value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} placeholder="Par exemple : fête patronale" /></label>
            <div className="row g12 wrapflex">
              <label className="field"><span className="label">Date</span><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
              <label className="field"><span className="label">Heure</span><input className="input num" type="time" value={f.t} onChange={(e) => setF({ ...f, t: e.target.value })} /></label>
            </div>
            <label className="check"><input type="checkbox" checked={f.yearly} onChange={(e) => setF({ ...f, yearly: e.target.checked })} />Chaque année</label>
            <button className="btn btn-brand" style={{ alignSelf: 'flex-start' }}>Ajouter la fête</button>
          </form>
        </details>
      </section>
    </div>
  );
}
