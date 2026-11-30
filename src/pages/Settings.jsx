import { Trash2, Plus, Download, Upload, LogOut, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useStore, act, reg, supCounts, exportJSON, leave, resetDemo } from '../lib/store.js';
import { JOURS, fmt, today0 } from '../lib/dates.js';
import { useToast } from '../ui.jsx';

function Responsables() {
  const st = useStore();
  const toast = useToast();
  const [n, setN] = useState('');
  const c = supCounts();
  function add(e) {
    e.preventDefault();
    const v = n.trim().replace(/\s+/g, ' ');
    if (!v) return;
    if (st.P.resp.includes(v)) { toast(`${v} est déjà dans la liste.`, true); return; }
    reg.addResp(v); setN(''); toast(`${v} ajouté aux responsables`);
  }
  return (
    <section className="stack g12" aria-labelledby="rs">
      <div className="stack g4">
        <h2 id="rs" className="t-sec">Responsables de supervision</h2>
        <p className="small ink2">Ils sont proposés pour superviser chaque messe. Par défaut, les messes du matin en semaine n’ont pas de supervision, sauf messe spéciale ou jour de fête.</p>
      </div>
      <form className="row g8" onSubmit={add}>
        <label className="grow"><span className="sr">Nom du responsable</span><input className="input" value={n} onChange={(e) => setN(e.target.value)} placeholder="Nom du responsable" /></label>
        <button className="btn btn-brand">Ajouter</button>
      </form>
      {st.P.resp.length > 0 && (
        <ul className="card list" style={{ overflow: 'hidden' }}>
          {st.P.resp.map((r) => (
            <li key={r} className="row g12" style={{ minHeight: 52, padding: '0 8px 0 16px' }}>
              <span className="grow">{r}</span>
              <span className="small muted num">{c[r] ? `${c[r]} messe${c[r] > 1 ? 's' : ''} ce mois-ci` : 'Aucune ce mois-ci'}</span>
              <button className="icon bare" aria-label={`Retirer ${r} des responsables`} onClick={() => { if (confirm(`Retirer ${r} de la liste des responsables ? Les supervisions déjà enregistrées restent.`)) reg.delResp(r); }}><Trash2 size={16} strokeWidth={1.75} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Settings() {
  const st = useStore();
  const toast = useToast();

  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportJSON()], { type: 'application/json' }));
    a.download = `liturgieconnecte-${fmt(today0())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Sauvegarde téléchargée');
  }
  function upload(e) {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    f.text().then((t) => {
      const o = JSON.parse(t);
      if (!o.masses || !o.servants) throw new Error();
      if (!confirm('Remplacer toutes les données actuelles par celles du fichier ?' + (st.mode === 'live' ? ' Le changement sera partagé avec tous les responsables.' : ''))) return;
      act.importAll(o); toast('Données importées');
    }).catch(() => toast('Ce fichier n’est pas une sauvegarde Liturgieconnecté.', true));
  }

  return (
    <div className="wrap stack g32" style={{ maxWidth: 760 }}>
      <h1 className="book t-page">Réglages</h1>

      <section className="stack g12" aria-labelledby="ms">
        <div className="stack g4">
          <h2 id="ms" className="t-sec">Messes de chaque semaine</h2>
          <p className="small ink2">Elles sont proposées automatiquement. Pour une messe exceptionnelle, utilisez « Messe » sur la journée concernée.</p>
        </div>
        {st.S.masses.map((m) => (
          <div key={m.id} className="card pad stack g12">
            <div className="row g8 wrapflex">
              <label className="grow" style={{ minWidth: 180 }}><span className="sr">Intitulé</span><input className="input" defaultValue={m.label} onBlur={(e) => e.target.value.trim() && e.target.value !== m.label && act.setMass(m.id, { label: e.target.value.trim() })} /></label>
              <label><span className="sr">Heure</span><input className="input num" type="time" value={m.time} onChange={(e) => act.setMass(m.id, { time: e.target.value })} style={{ width: 120 }} /></label>
              <button className="icon bare" aria-label={`Supprimer ${m.label} de ${m.time}`} onClick={() => { if (confirm(`Ne plus proposer « ${m.label} » de ${m.time.replace(':', 'H')} chaque semaine ?`)) act.delMass(m.id); }}><Trash2 size={16} strokeWidth={1.75} /></button>
            </div>
            <div className="row g8 wrapflex">
              {[1, 2, 3, 4, 5, 6, 0].map((j) => {
                const on = m.days.includes(j);
                return <button key={j} type="button" aria-pressed={on} onClick={() => act.setMass(m.id, { days: on ? m.days.filter((x) => x !== j) : [...m.days, j] })} className="btn" style={{ minHeight: 36, padding: '0 10px', background: on ? 'var(--ink)' : 'var(--card)', color: on ? '#fff' : 'var(--ink-2)', borderColor: on ? 'var(--ink)' : 'var(--line-2)' }}>{JOURS[j].slice(0, 3)}</button>;
              })}
              <label className="check" style={{ marginLeft: 8 }}><input type="checkbox" checked={m.postes ?? !m.days.every((j) => j >= 1 && j <= 5)} onChange={(e) => act.setMass(m.id, { postes: e.target.checked })} />Avec postes</label>
            </div>
          </div>
        ))}
        <button className="btn btn-line" style={{ alignSelf: 'flex-start' }} onClick={act.addMass}><Plus size={18} strokeWidth={1.75} />Nouvelle messe chaque semaine</button>
      </section>

      <Responsables />

      <section className="stack g12" aria-labelledby="bk">
        <div className="stack g4">
          <h2 id="bk" className="t-sec">Sauvegarde</h2>
          <p className="small ink2">{st.mode === 'live' ? 'Les données sont enregistrées en ligne et partagées entre les responsables. Un fichier de sauvegarde reste utile de temps en temps.' : 'En mode démo, les données restent dans ce navigateur.'}</p>
        </div>
        <div className="row g8 wrapflex">
          <button className="btn btn-line" onClick={download}><Download size={18} strokeWidth={1.75} />Télécharger une sauvegarde</button>
          <label className="btn btn-line" style={{ cursor: 'pointer' }}><Upload size={18} strokeWidth={1.75} />Restaurer un fichier<input type="file" accept=".json,application/json" onChange={upload} hidden /></label>
        </div>
      </section>

      <section className="stack g12" aria-labelledby="ac">
        <h2 id="ac" className="t-sec">Compte</h2>
        <div className="card pad row g12 wrapflex between">
          <p className="ink2">{st.mode === 'live' ? <>Connecté en tant que <b style={{ color: 'var(--ink)' }}>{st.email}</b></> : 'Mode démo, avec des données de test. Rien n’est partagé.'}</p>
          <div className="row g8">
            {st.mode === 'demo' && <button className="btn btn-ghost" onClick={() => { if (confirm('Remettre les données de test à zéro ?')) { resetDemo(); toast('Données de test réinitialisées'); } }}><RotateCcw size={18} strokeWidth={1.75} />Réinitialiser</button>}
            <button className="btn btn-line" onClick={leave}><LogOut size={18} strokeWidth={1.75} />{st.mode === 'live' ? 'Se déconnecter' : 'Quitter la démo'}</button>
          </div>
        </div>
      </section>
    </div>
  );
}
