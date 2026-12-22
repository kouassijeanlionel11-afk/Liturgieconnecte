import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ListChecks, CalendarDays, Users, BarChart3, Settings2, LoaderCircle } from 'lucide-react';
import { useStore, startDemo, login, resume } from './lib/store.js';
import { weekStart, today0, addDays, longDate } from './lib/dates.js';
import { season, COLORS } from './lib/liturgy.js';
import { EASE, SPRING } from './ui.jsx';
import Week from './pages/Week.jsx';
import Calendar from './pages/Calendar.jsx';
import Servants from './pages/Servants.jsx';
import Equity from './pages/Equity.jsx';
import Settings from './pages/Settings.jsx';
import Verse from './Verse.jsx';

const TABS = [
  ['semaine', 'Semaine', ListChecks], ['calendrier', 'Calendrier', CalendarDays], ['servants', 'Servants', Users],
  ['equite', 'Équité', BarChart3], ['reglages', 'Réglages', Settings2],
];

function Entry() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const se = season(today0());
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await login(email, pw); } catch (x) { setErr(x.message); setBusy(false); }
  }
  const ws = weekStart(today0());
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  return (
    <div className="entry">
      <motion.main className="entry-in" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <section className="stack g24 entry-intro">
          <img src="/logo.png" alt="Sceau du groupe des servants de messe, paroisse Saint Marc des Toits-Rouges" width="112" height="112" />
          <div className="stack g8">
            <h1 className="book entry-title">Liturgieconnecté</h1>
            <p className="ink2" style={{ fontSize: 17, lineHeight: '26px', maxWidth: '34ch' }}>Le tableau de service des servants de messe de la paroisse Saint Marc des Toits-Rouges</p>
          </div>
          <figure className="entry-week" aria-label={`Cette semaine, ${se.label}`}>
            <figcaption className="small ink2">Cette semaine, {se.label.charAt(0).toLowerCase() + se.label.slice(1)}</figcaption>
            <div className="entry-days">
              {week.map((d) => {
                const c = season(d).color, today = d.getTime() === today0().getTime();
                return (
                  <div key={d.getTime()} className={'ed' + (today ? ' today' : '')} title={`${longDate(d)}, ${season(d).label}`}>
                    <i style={{ background: COLORS[c].hex }} />
                    <span className="tiny muted">{['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][d.getDay()]}</span>
                    <span className="book num" style={{ fontSize: 18 }}>{d.getDate()}</span>
                  </div>
                );
              })}
            </div>
          </figure>
          <div style={{ maxWidth: 440, width: '100%' }}><Verse /></div>
        </section>
        <section className="stack g16" style={{ width: '100%', maxWidth: 400 }}>
        <form className="card pad-l stack g16" onSubmit={submit}>
          <h2 className="t-sec">Connexion des responsables</h2>
          <label className="field"><span className="label">E-mail</span><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field"><span className="label">Mot de passe</span><input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
          {err && <p className="alert" role="alert">{err}</p>}
          <button className="btn btn-brand" disabled={busy}>{busy ? <><LoaderCircle size={18} className="spin" />Connexion…</> : 'Se connecter'}</button>
        </form>
        <div className="stack g8">
          <button className="btn btn-line" onClick={startDemo}>Essayer avec des données de test</button>
          <p className="small muted">Le mode démo garde tout dans ce navigateur. Rien n’est envoyé au planning de la paroisse.</p>
        </div>
        </section>
      </motion.main>
    </div>
  );
}

function Status() {
  const st = useStore();
  if (st.mode === 'demo') return <span className="status ink2"><i className="dot" style={{ background: 'var(--muted)' }} />Mode démo</span>;
  const M = { on: ['Synchronisé', 'var(--ok)'], sync: ['Enregistrement…', 'var(--brand)'], err: ['Hors ligne', 'var(--err)'], local: ['Connexion…', 'var(--muted)'] }[st.status];
  return <span className="status" style={{ color: M[1] }} title={st.statusMsg || undefined}><i className="dot" style={{ background: M[1] }} />{M[0]}</span>;
}

export default function App() {
  const st = useStore();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState(() => (TABS.some((t) => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'semaine'));
  const [ws, setWs] = useState(() => weekStart(today0()));
  useEffect(() => { resume().finally(() => setReady(true)); }, []);
  useEffect(() => {
    const on = () => { const h = location.hash.slice(1); if (TABS.some((t) => t[0] === h)) setTab(h); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (t) => { if (t !== tab) location.hash = t; setTab(t); window.scrollTo({ top: 0 }); };

  if (!ready) return <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}><img src="/logo.png" alt="" width="64" height="64" style={{ opacity: 0.6 }} /></div>;
  if (!st.mode) return <Entry />;

  const page = {
    semaine: <Week ws={ws} setWs={setWs} />,
    calendrier: <Calendar ws={ws} openWeek={(d) => { setWs(weekStart(d)); go('semaine'); }} />,
    servants: <Servants />,
    equite: <Equity />,
    reglages: <Settings />,
  }[tab];

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <button onClick={() => go('semaine')} className="row g8" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }} aria-label="Liturgieconnecté, semaine en cours">
            <img src="/logo.png" alt="" width="36" height="36" />
            <span style={{ fontWeight: 500 }}>Liturgieconnecté</span>
          </button>
          <nav className="nav-desk" aria-label="Navigation principale">
            {TABS.map(([k, l]) => (
              <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
                {tab === k && <motion.i layoutId="navd" className="thumb" transition={SPRING} />}<span>{l}</span>
              </button>
            ))}
          </nav>
          <span style={{ marginLeft: 'auto' }}><Status /></span>
        </div>
      </header>
      <main className="main">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25, ease: EASE }}>
            {page}
          </motion.div>
        </AnimatePresence>
      </main>
      <nav className="tabbar" aria-label="Navigation principale">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
            {tab === k && <motion.i layoutId="navm" className="thumb" transition={SPRING} />}
            <Icon size={22} strokeWidth={1.5} aria-hidden="true" /><span>{l}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ListChecks, CalendarDays, Users, BarChart3, Settings2, LoaderCircle } from 'lucide-react';
import { useStore, startDemo, login, resume } from './lib/store.js';
import { weekStart, today0, addDays, longDate } from './lib/dates.js';
import { season, COLORS } from './lib/liturgy.js';
import { EASE, SPRING } from './ui.jsx';
import Week from './pages/Week.jsx';
import Calendar from './pages/Calendar.jsx';
import Servants from './pages/Servants.jsx';
import Equity from './pages/Equity.jsx';
import Settings from './pages/Settings.jsx';

const TABS = [
  ['semaine', 'Semaine', ListChecks], ['calendrier', 'Calendrier', CalendarDays], ['servants', 'Servants', Users],
  ['equite', 'Équité', BarChart3], ['reglages', 'Réglages', Settings2],
];

function Entry() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const se = season(today0());
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await login(email, pw); } catch (x) { setErr(x.message); setBusy(false); }
  }
  const ws = weekStart(today0());
  const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  return (
    <div className="entry">
      <motion.main className="entry-in" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
        <section className="stack g24 entry-intro">
          <img src="/logo.png" alt="Sceau du groupe des servants de messe, paroisse Saint Marc des Toits-Rouges" width="112" height="112" />
          <div className="stack g8">
            <h1 className="book entry-title">Liturgieconnecté</h1>
            <p className="ink2" style={{ fontSize: 17, lineHeight: '26px', maxWidth: '34ch' }}>Le tableau de service des servants de messe de la paroisse Saint Marc des Toits-Rouges</p>
          </div>
          <figure className="entry-week" aria-label={`Cette semaine, ${se.label}`}>
            <figcaption className="small ink2">Cette semaine, {se.label.charAt(0).toLowerCase() + se.label.slice(1)}</figcaption>
            <div className="entry-days">
              {week.map((d) => {
                const c = season(d).color, today = d.getTime() === today0().getTime();
                return (
                  <div key={d.getTime()} className={'ed' + (today ? ' today' : '')} title={`${longDate(d)}, ${season(d).label}`}>
                    <i style={{ background: COLORS[c].hex }} />
                    <span className="tiny muted">{['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'][d.getDay()]}</span>
                    <span className="book num" style={{ fontSize: 18 }}>{d.getDate()}</span>
                  </div>
                );
              })}
            </div>
          </figure>
        </section>
        <section className="stack g16" style={{ width: '100%', maxWidth: 400 }}>
        <form className="card pad-l stack g16" onSubmit={submit}>
          <h2 className="t-sec">Connexion des responsables</h2>
          <label className="field"><span className="label">E-mail</span><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field"><span className="label">Mot de passe</span><input className="input" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
          {err && <p className="alert" role="alert">{err}</p>}
          <button className="btn btn-brand" disabled={busy}>{busy ? <><LoaderCircle size={18} className="spin" />Connexion…</> : 'Se connecter'}</button>
        </form>
        <div className="stack g8">
          <button className="btn btn-line" onClick={startDemo}>Essayer avec des données de test</button>
          <p className="small muted">Le mode démo garde tout dans ce navigateur. Rien n’est envoyé au planning de la paroisse.</p>
        </div>
        </section>
      </motion.main>
    </div>
  );
}

function Status() {
  const st = useStore();
  if (st.mode === 'demo') return <span className="status ink2"><i className="dot" style={{ background: 'var(--muted)' }} />Mode démo</span>;
  const M = { on: ['Synchronisé', 'var(--ok)'], sync: ['Enregistrement…', 'var(--brand)'], err: ['Hors ligne', 'var(--err)'], local: ['Connexion…', 'var(--muted)'] }[st.status];
  return <span className="status" style={{ color: M[1] }} title={st.statusMsg || undefined}><i className="dot" style={{ background: M[1] }} />{M[0]}</span>;
}

export default function App() {
  const st = useStore();
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState(() => (TABS.some((t) => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'semaine'));
  const [ws, setWs] = useState(() => weekStart(today0()));
  useEffect(() => { resume().finally(() => setReady(true)); }, []);
  useEffect(() => {
    const on = () => { const h = location.hash.slice(1); if (TABS.some((t) => t[0] === h)) setTab(h); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (t) => { if (t !== tab) location.hash = t; setTab(t); window.scrollTo({ top: 0 }); };

  if (!ready) return <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}><img src="/logo.png" alt="" width="64" height="64" style={{ opacity: 0.6 }} /></div>;
  if (!st.mode) return <Entry />;

  const page = {
    semaine: <Week ws={ws} setWs={setWs} />,
    calendrier: <Calendar ws={ws} openWeek={(d) => { setWs(weekStart(d)); go('semaine'); }} />,
    servants: <Servants />,
    equite: <Equity />,
    reglages: <Settings />,
  }[tab];

  return (
    <>
      <header className="top">
        <div className="wrap top-in">
          <button onClick={() => go('semaine')} className="row g8" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer' }} aria-label="Liturgieconnecté, semaine en cours">
            <img src="/logo.png" alt="" width="36" height="36" />
            <span style={{ fontWeight: 500 }}>Liturgieconnecté</span>
          </button>
          <nav className="nav-desk" aria-label="Navigation principale">
            {TABS.map(([k, l]) => (
              <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
                {tab === k && <motion.i layoutId="navd" className="thumb" transition={SPRING} />}<span>{l}</span>
              </button>
            ))}
          </nav>
          <span style={{ marginLeft: 'auto' }}><Status /></span>
        </div>
      </header>
      <main className="main">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25, ease: EASE }}>
            {page}
          </motion.div>
        </AnimatePresence>
      </main>
      <nav className="tabbar" aria-label="Navigation principale">
        {TABS.map(([k, l, Icon]) => (
          <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
            {tab === k && <motion.i layoutId="navm" className="thumb" transition={SPRING} />}
            <Icon size={22} strokeWidth={1.5} aria-hidden="true" /><span>{l}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
