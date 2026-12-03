// A number in the instrument's dot-matrix face. Punctuation and signs are set in the text face, where Doto's
// glyphs read badly ("." looked like "+").
export function DotNum({ children, className = '' }: { children: string; className?: string }) {
  const parts = children.split(/([.,%+−$])/).filter(Boolean);
  return (
    <span className={`dotnum ${className}`}>
      {parts.map((p, i) => (/^[.,%+−$]$/.test(p) ? <span key={i} className="pt">{p}</span> : p))}
    </span>
  );
}
