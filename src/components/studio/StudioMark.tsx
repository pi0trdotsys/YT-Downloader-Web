/** Znak NullPointer Studio; bierze kolor z otaczającego tekstu. */
export function StudioMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="136 122 240 180"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path
        strokeWidth="14"
        d="M190 130q-22 0-22 22v38q0 22-22 22 22 0 22 22v38q0 22 22 22M322 130q22 0 22 22v38q0 22 22 22-22 0-22 22v38q0 22-22 22"
      />
      <path strokeWidth="13" d="M204 275V155l104 120V155" />
      <circle cx="308" cy="285" r="10" fill="currentColor" stroke="none" />
    </svg>
  );
}
