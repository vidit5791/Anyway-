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
      <span className="brand-monogram">G</span>
      {!compact && <span className="brand-word">Gridline</span>}
    </span>
  );
}
