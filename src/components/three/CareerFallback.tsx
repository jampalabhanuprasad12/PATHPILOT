/** Lightweight static fallback for reduced-motion users and slow devices. No Three.js. */
export function CareerSceneStatic() {
  return (
    <svg viewBox="0 0 700 320" className="h-[320px] w-full sm:h-[420px]" role="img" aria-label="Illustration of a career path rising through eight milestones">
      <defs>
        <linearGradient id="pp-path" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#5B8CFF" /><stop offset="1" stopColor="#A78BFA" /></linearGradient>
      </defs>
      <path d="M30 260 C 140 250, 120 170, 220 190 S 330 90, 420 130 S 540 60, 670 55" fill="none" stroke="url(#pp-path)" strokeWidth="3" strokeDasharray="7 8" />
      {[[30,260],[145,190],[220,190],[320,120],[420,130],[530,80],[600,90],[670,55]].map(([cx, cy], i) => (
        <g key={i}><circle cx={cx} cy={cy} r={i === 7 ? 13 : 8} fill={i % 2 ? '#4DD8E8' : '#5B8CFF'} stroke="#0B1020" strokeWidth="3" />{i === 7 && <circle cx={cx} cy={cy} r="21" fill="none" stroke="#A78BFA" strokeOpacity=".4" />}</g>
      ))}
    </svg>
  );
}
