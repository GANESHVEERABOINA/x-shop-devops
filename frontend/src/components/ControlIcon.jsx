const paths = {
  close: 'M6 6l12 12M18 6 6 18',
  minus: 'M5 12h14',
  plus: 'M5 12h14M12 5v14',
};

export default function ControlIcon({ name = 'close', className = 'inline-block h-4 w-4 shrink-0' }) {
  return (
    <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d={paths[name]} />
    </svg>
  );
}
