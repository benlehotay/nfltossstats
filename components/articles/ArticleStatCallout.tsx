interface ArticleStatCalloutProps {
  value: string;
  label: string;
  context?: string;
  accentColor?: string;
}

export default function ArticleStatCallout({
  value,
  label,
  context,
  accentColor = '#3b82f6',
}: ArticleStatCalloutProps) {
  return (
    <div
      className="bg-[#1a1f3a] rounded-xl border border-gray-800 p-6 flex flex-col mb-8"
      style={{ borderTopWidth: '3px', borderTopColor: accentColor }}
    >
      <div
        className="font-bold leading-none mb-2"
        style={{
          fontSize: 'clamp(3rem, 8vw, 5rem)',
          fontFamily: 'var(--font-bebas), var(--font-barlow), sans-serif',
          color: accentColor,
        }}
      >
        {value}
      </div>
      <div className="text-white text-base font-semibold mb-2">{label}</div>
      {context && (
        <div className="text-gray-500 text-xs leading-relaxed">{context}</div>
      )}
    </div>
  );
}
