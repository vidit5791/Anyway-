type BrandMarkProps = {
  compact?: boolean;
  large?: boolean;
};

export function BrandMark({ compact = false, large = false }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={`brand-lockup${large ? " brand-lockup-large" : ""}${compact ? " brand-lockup-compact" : ""}`}
    >
      <img className="brand-monogram" src="/images/gridline-mark.png" alt="" width={28} height={28} />
      {!compact && <span className="brand-word">Gridline</span>}
    </span>
  );
}
