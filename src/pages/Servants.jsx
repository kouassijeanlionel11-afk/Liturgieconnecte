import { useMemo, useState } from 'react';
import { Trash2, Search } from 'lucide-react';
import { useStore, counts, act } from '../lib/store.js';
import { useToast } from '../ui.jsx';

export default function Servants() {
  const st = useStore();
  const toast = useToast();
  const [name, setName] = useState('');
  const [q, setQ] = useState('');
  const c = useMemo(() => counts(), [st.v]);
  const list = st.S.servants.filter((n) => !q.trim() || n.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = useMemo(() => {
    const g = {};
    list.forEach((n) => { const l = n.normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase(); (g[l] = g[l] || []).push(n); });
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [list.join('|')]);
  const active = st.S.servants.filter((n) => c[n]?.m).length;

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
              {ns.map((n) => (
                <div key={n} className="row g12" style={{ minHeight: 52, padding: '0 8px 0 16px', borderTop: '1px solid var(--line)' }}>
                  <span className="grow">{n}</span>
                  <span className="small muted num">{c[n]?.m ? `${c[n].m} ce mois-ci` : 'Aucun ce mois-ci'}</span>
                  <button className="icon bare" aria-label={`Retirer ${n} de la liste`} onClick={() => { if (confirm(`Retirer ${n} de la liste des servants ? Ses services passés restent dans l’historique.`)) { act.delServant(n); toast(`${n} retiré`); } }}><Trash2 size={16} strokeWidth={1.75} /></button>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
