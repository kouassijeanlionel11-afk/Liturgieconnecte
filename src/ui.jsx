import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { COLORS } from './lib/liturgy.js';

export const EASE = [0.22, 1, 0.36, 1];
export const SPRING = { type: 'spring', stiffness: 520, damping: 42 };

export function Segmented({ value, onChange, options, label }) {
  const id = useId();
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && <motion.i layoutId={id} className="thumb" transition={SPRING} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export const Stripe = ({ color, style }) => <i className="stripe" aria-hidden="true" style={{ background: COLORS[color]?.hex, ...style }} />;
export const Dot = ({ color, size = 8 }) => <i className="dot" aria-hidden="true" style={{ width: size, height: size, background: COLORS[color]?.hex, boxShadow: color === 'blanc' ? 'inset 0 0 0 1px rgb(31 27 22 / .15)' : undefined }} />;

export function Bar({ value, quiet }) {
  return <div className="bar" aria-hidden="true"><motion.i initial={false} animate={{ scaleX: Math.max(0, Math.min(1, value)) }} transition={{ duration: 0.45, ease: EASE }} style={quiet ? { background: '#A89F94' } : undefined} /></div>;
}

/** Panneau qui monte du bas (téléphone) ou fenêtre centrée (ordinateur). */
export function Sheet({ open, onClose, title, subtitle, children, labelId }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const t = setTimeout(() => ref.current?.querySelector('input,button:not([data-close])')?.focus(), 60);
    return () => { document.removeEventListener('keydown', onKey); clearTimeout(t); prev?.focus?.(); };
  }, [open, onClose]);
  const desk = typeof window !== 'undefined' && window.matchMedia('(min-width: 720px)').matches;
  return (
    <AnimatePresence>
      {open && (<>
        <motion.div key="scrim" className="scrim" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
        <motion.div key="sheet" ref={ref} className="sheet" role="dialog" aria-modal="true" aria-labelledby={labelId}
          initial={desk ? { opacity: 0, y: 'calc(-50% + 12px)', x: '-50%' } : { y: '100%' }}
          animate={desk ? { opacity: 1, y: '-50%', x: '-50%' } : { y: 0 }}
          exit={desk ? { opacity: 0, y: 'calc(-50% + 12px)', x: '-50%' } : { y: '100%' }}
          transition={{ duration: 0.32, ease: EASE }}>
          <i className="grab" aria-hidden="true" />
          <div className="row g12" style={{ alignItems: 'flex-start', marginBottom: 12 }}>
            <div className="grow stack g4">
              <h2 id={labelId} className="book t-day">{title}</h2>
              {subtitle && <p className="small muted">{subtitle}</p>}
            </div>
            <button className="icon bare" data-close onClick={onClose} aria-label="Fermer"><X size={20} strokeWidth={1.5} /></button>
          </div>
          {children}
        </motion.div>
      </>)}
    </AnimatePresence>
  );
}

// ——— messages éphémères
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((text, err = false) => {
    const id = Math.random();
    setList((l) => [...l, { id, text, err }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), err ? 5000 : 2600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} className={'toast' + (t.err ? ' err' : '')} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.2, ease: EASE }}>{t.text}</motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function Empty({ title, children }) {
  return <div className="card pad-l stack g8"><p style={{ fontWeight: 500 }}>{title}</p><div className="ink2">{children}</div></div>;
}
