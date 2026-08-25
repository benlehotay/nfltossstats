'use client';

import { useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { TeamRankEntry } from '@/lib/teamSummary';

interface RankingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  /** Rankings already sorted by rank (index 0 = rank 1) */
  rankings: TeamRankEntry[];
  currentTeam: string;
  getValue: (r: TeamRankEntry) => number;
  formatValue: (r: TeamRankEntry) => string;
}

export default function RankingsModal({
  isOpen,
  onClose,
  title,
  subtitle,
  rankings,
  currentTeam,
  getValue,
  formatValue,
}: RankingsModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement;
    const el = modalRef.current;
    if (el) el.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || !el) return;

      const focusable = el.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last?.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const values = rankings.map(getValue);
  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);
  const range = maxVal - minVal || 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rankings-modal-title"
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="w-full max-w-sm bg-[#0f172a] border border-gray-700/50 rounded-2xl shadow-2xl overflow-hidden outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-3 border-b border-gray-800/50">
          <div>
            <h3 id="rankings-modal-title" className="text-base font-bold text-white">{title}</h3>
            <p className="text-[11px] text-gray-500 mt-0.5">{subtitle}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white transition ml-4 mt-0.5 flex-shrink-0"
            aria-label="Close rankings"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 2L14 14M14 2L2 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* List */}
        <div className="overflow-y-auto" style={{ maxHeight: '65vh' }}>
          {rankings.map((entry, idx) => {
            const rank = idx + 1;
            const isCurrent = entry.abbr === currentTeam;
            const barPct = 12 + ((getValue(entry) - minVal) / range) * 68; // 12–80%

            return (
              <Link
                key={entry.abbr}
                href={`/team/${entry.abbr}`}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-2.5 transition group ${
                  isCurrent
                    ? 'bg-blue-600/10 border-l-2 border-blue-500'
                    : 'hover:bg-[#1a1f3a] border-l-2 border-transparent'
                }`}
              >
                {/* Rank number */}
                <span
                  className={`text-xs font-bold w-5 text-right flex-shrink-0 tabular-nums ${
                    isCurrent ? 'text-blue-400' : 'text-gray-600'
                  }`}
                >
                  {rank}
                </span>

                {/* Logo */}
                {entry.logo_url ? (
                  <Image
                    src={entry.logo_url}
                    alt={entry.abbr}
                    width={24}
                    height={24}
                    className="w-6 h-6 object-contain flex-shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 flex-shrink-0" />
                )}

                {/* Name + bar */}
                <div className="flex-1 min-w-0">
                  <div
                    className={`text-xs font-semibold truncate leading-tight ${
                      isCurrent ? 'text-white' : 'text-gray-300 group-hover:text-white transition'
                    }`}
                  >
                    {entry.name}
                  </div>
                  <div className="mt-1 h-[3px] bg-[#1a1f3a] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isCurrent ? 'bg-blue-500' : 'bg-gray-700 group-hover:bg-gray-500 transition-colors'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>

                {/* Value */}
                <span
                  className={`text-xs font-bold flex-shrink-0 tabular-nums ${
                    isCurrent ? 'text-blue-400' : 'text-gray-400'
                  }`}
                >
                  {formatValue(entry)}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
