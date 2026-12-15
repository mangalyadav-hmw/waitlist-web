export function WhibeLogo({ className = '' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/15 text-lg font-bold shadow-lg ring-1 ring-white/25"
        aria-hidden
      >
        W
      </span>
      <span className="text-2xl font-bold tracking-tight text-white">Whibe</span>
    </div>
  );
}