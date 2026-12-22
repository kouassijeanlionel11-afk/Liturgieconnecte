import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { verseOfDay, aelfUrl } from './lib/aelf.js';
import { fmt, pd, today0 } from './lib/dates.js';
import { season, COLORS } from './lib/liturgy.js';

/** Verset du jour (AELF), à la couleur liturgique du jour. */
export default function Verse() {
  const [day, setDay] = useState(() => fmt(today0()));
  const [v, setV] = useState(undefined); // undefined : chargement, null : échec
  const [tries, setTries] = useState(0);

  // L'appli peut rester ouverte d'un jour à l'autre : on change de verset à minuit.
  useEffect(() => {
    const check = () => setDay(fmt(today0()));
    document.addEventListener('visibilitychange', check);
    const i = setInterval(check, 5 * 60 * 1000);
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(i); };
  }, []);

  useEffect(() => {
    let off = false;
    setV(undefined);
    verseOfDay(pd(day)).then((r) => { if (!off) setV(r); }).catch(() => { if (!off) setV(null); });
    return () => { off = true; };
  }, [day, tries]);

  const color = COLORS[season(pd(day)).color].hex;
  return (
    <section className="verse" style={{ '--c': color }} aria-labelledby="verse-title" aria-busy={v === undefined}>
      <p id="verse-title" className="small muted">Verset du jour</p>
      {v === undefined && <p className="ink2 verse-wait">Chargement du verset…</p>}
      {v === null && (
        <div className="stack g8" style={{ alignItems: 'flex-start' }}>
          <p className="ink2">Le verset du jour n’a pas pu être chargé.</p>
          <button className="btn btn-line" onClick={() => setTries((n) => n + 1)}><RefreshCw size={16} strokeWidth={1.5} aria-hidden="true" />Réessayer</button>
        </div>
      )}
      {v && (
        <>
          <blockquote className="book verse-text">{'«\u00a0'}{v.text}{'\u00a0»'}</blockquote>
          <p className="small ink2">
            {v.kind === 'acclamation' ? 'Acclamation de l’Évangile' : 'Refrain du psaume'}{v.ref ? `, ${v.ref}` : ''}
            {v.gospelRef ? ` · Évangile du jour : ${v.gospelRef}` : ''}
          </p>
        </>
      )}
      <p className="tiny muted">Texte liturgique © AELF · <a href={aelfUrl(day)} target="_blank" rel="noopener noreferrer">Lire les lectures du jour</a></p>
    </section>
  );
}
