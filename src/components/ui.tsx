import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { AlertTriangle, Check, X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

export function Card({ children, className, as: Tag = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' | 'li' }) {
  return <Tag className={clsx('glass p-5', className)}>{children}</Tag>;
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'blue' | 'violet' | 'green' | 'amber' | 'red'; className?: string }) {
  const tones = {
    neutral: 'border-white/10 bg-white/5 text-slate-300',
    blue: 'border-electric-400/30 bg-electric-500/12 text-blue-200',
    violet: 'border-violet-400/30 bg-violet-500/12 text-violet-200',
    green: 'border-emerald-400/30 bg-emerald-500/12 text-emerald-200',
    amber: 'border-amber-400/30 bg-amber-500/12 text-amber-200',
    red: 'border-rose-400/30 bg-rose-500/12 text-rose-200',
  };
  return <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold', tones[tone], className)}>{children}</span>;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost'; loading?: boolean; size?: 'sm' | 'md' };
export function Button({ variant = 'primary', loading, size = 'md', className, children, disabled, ...props }: ButtonProps) {
  const variantClass = { primary: 'btn-primary', secondary: 'btn-secondary', ghost: 'btn-ghost' }[variant];
  return (
    <button className={clsx(variantClass, size === 'sm' && '!px-3 !py-1.5 !text-xs', className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ProgressBar({ value, label, tone = 'blue' }: { value: number; label?: string; tone?: 'blue' | 'green' | 'violet' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const color = { blue: 'bg-electric-400', green: 'bg-emerald-400', violet: 'bg-violet-400' }[tone];
  return (
    <div>
      {label && <div className="mb-1.5 flex justify-between text-xs text-slate-400"><span>{label}</span><span className="font-semibold text-slate-200">{clamped}%</span></div>}
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100} aria-label={label ?? 'Progress'}>
        <motion.div initial={{ width: 0 }} animate={{ width: `${clamped}%` }} transition={{ duration: useReducedMotion() ? 0 : 0.7 }} className={clsx('h-full rounded-full', color)} />
      </div>
    </div>
  );
}

export function SectionHeading({ kicker, title, description, center }: { kicker?: string; title: string; description?: string; center?: boolean }) {
  return (
    <div className={clsx('mb-8 max-w-2xl', center && 'mx-auto text-center')}>
      {kicker && <p className="kicker mb-3">{kicker}</p>}
      <h2 className="display text-3xl leading-tight text-white sm:text-4xl">{title}</h2>
      {description && <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">{description}</p>}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/5 text-electric-400"><AlertTriangle aria-hidden="true" /></div>
      <h3 className="display text-lg text-white">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, description }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(
      ref.current?.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? [],
    ).filter((element) => !element.hasAttribute('disabled') && element.getAttribute('aria-hidden') !== 'true');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onCloseRef.current(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const items = focusable();
      if (!items.length) { e.preventDefault(); ref.current.focus(); return; }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const active = document.activeElement;
      if (!ref.current.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    // Focus the dialog itself first so screen readers announce the title and description.
    ref.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; previous?.focus(); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1} className="glass-strong max-h-[88vh] w-full max-w-2xl overflow-y-auto p-6 outline-none">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 id={titleId} className="display text-xl text-white">{title}</h2>{description && <p id={descriptionId} className="mt-1 text-sm text-slate-400">{description}</p>}</div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close dialog"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Toast({ message, onDismiss }: { message: string | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, 4000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-xl border border-emerald-400/25 bg-[#101a2e]/95 px-4 py-3 text-sm text-white shadow-glass">
      <Check size={16} className="text-emerald-400" aria-hidden="true" />{message}
      <button onClick={onDismiss} className="ml-2 text-slate-400 hover:text-white" aria-label="Dismiss notification"><X size={14} /></button>
    </div>
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? undefined : { opacity: 0, y: 22 }} whileInView={reduce ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay }}>
      {children}
    </motion.div>
  );
}
