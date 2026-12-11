import Link from 'next/link';
import Image from 'next/image';

export interface ColumnDef<T> {
  header: string;
  accessor: (row: T, index: number) => React.ReactNode;
  className?: string;
  headerClassName?: string;
}

interface ArticleDataTableProps<T> {
  columns: ColumnDef<T>[];
  rows: T[];
  highlightAbbr?: string;
  getAbbr?: (row: T) => string;
  caption?: string;
  maxRows?: number;
}

export default function ArticleDataTable<T>({
  columns,
  rows,
  highlightAbbr,
  getAbbr,
  caption,
  maxRows,
}: ArticleDataTableProps<T>) {
  const displayRows = maxRows ? rows.slice(0, maxRows) : rows;

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-800">
      <table className="w-full text-sm bg-[#0f172a]">
        {caption && (
          <caption className="text-left text-[11px] text-gray-600 px-4 py-2 caption-bottom">
            {caption}
          </caption>
        )}
        <thead>
          <tr className="bg-[#1a1f3a] border-b border-gray-800">
            {columns.map((col, i) => (
              <th
                key={i}
                className={`px-4 py-3 text-left text-[10px] font-semibold tracking-widest text-gray-500 uppercase ${col.headerClassName ?? ''}`}
                style={{ fontFamily: 'var(--font-barlow), sans-serif' }}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.map((row, i) => {
            const abbr = getAbbr ? getAbbr(row) : undefined;
            const isHighlighted = !!abbr && abbr === highlightAbbr;
            return (
              <tr
                key={i}
                className={`border-b border-gray-800/60 transition-colors ${
                  isHighlighted
                    ? 'bg-blue-900/20'
                    : 'hover:bg-[#1a1f3a]/60'
                }`}
              >
                {columns.map((col, j) => (
                  <td
                    key={j}
                    className={`px-4 py-3 text-gray-300 ${col.className ?? ''}`}
                  >
                    {col.accessor(row, i)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Team cell helper ───────────────────────────────────────────────────────────

interface TeamCellProps {
  abbr: string;
  name: string;
  logo?: string;
}

export function TeamCell({ abbr, name, logo }: TeamCellProps) {
  return (
    <Link
      href={`/team/${abbr}`}
      className="flex items-center gap-2 hover:text-white transition-colors group"
    >
      {logo ? (
        <Image width={24} height={24} src={logo} alt={abbr} className="w-6 h-6 object-contain flex-shrink-0" />
      ) : (
        <span className="w-6 h-6 flex-shrink-0" />
      )}
      <span className="text-xs font-semibold text-gray-400 group-hover:text-white transition-colors">
        {name}
      </span>
    </Link>
  );
}
