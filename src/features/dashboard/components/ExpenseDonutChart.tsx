import React, { useEffect, useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { formatCurrency } from '@/utils';

export interface DonutCategoryItem {
  expenseCategoryId: number;
  categoryName: string;
  count: number;
  totalAmount: number;
}

interface ExpenseDonutChartProps {
  categories: DonutCategoryItem[];
  totalAmount: number;
  totalCount: number;
}

const SLICE_COLORS = [
  '#CCF500',
  '#10C481',
  '#14B8A6',
  '#8B6CFF',
  '#F5A623',
  '#F25C62',
];

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = ({
  categories,
  totalAmount,
  totalCount,
}) => {
  const { t, enqueueStrings } = useTranslation();
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const categoryKey = categories.map((c) => c.categoryName).join('\0');

  useEffect(() => {
    if (categories.length > 0) {
      enqueueStrings(categoryKey.split('\0'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryKey, enqueueStrings]);

  const safeTotal =
    totalAmount > 0 ? totalAmount : categories.reduce((acc, c) => acc + c.totalAmount, 0);
  const size = 168;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const segments = categories.map((cat, idx) => {
    const fraction = safeTotal > 0 ? cat.totalAmount / safeTotal : 0;
    const dashLength = Math.max(0, fraction * circumference);
    const gap = categories.length > 1 && dashLength > 0 ? Math.min(3, dashLength * 0.25) : 0;
    const strokeDasharray =
      dashLength <= 0 ? `0 ${circumference}` : `${Math.max(0.5, dashLength - gap)} ${circumference}`;
    const strokeDashoffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;

    return {
      ...cat,
      hasArc: dashLength > 0,
      sharePct: Math.round(fraction * 100),
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const activeItem = segments.find((s) => s.expenseCategoryId === hoveredId);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* SVG Donut Visualization */}
      <div className="flex flex-col items-center justify-center">
        <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90 overflow-visible"
            role="img"
            aria-label={t('Expense category breakdown donut chart')}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.06)"
              strokeWidth={strokeWidth}
            />
            {segments.filter((seg) => seg.hasArc).map((seg) => {
              const isHovered = hoveredId === seg.expenseCategoryId;
              const isDimmed = hoveredId !== null && !isHovered;
              return (
                <circle
                  key={seg.expenseCategoryId}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  strokeLinecap="butt"
                  opacity={isDimmed ? 0.32 : 1}
                  className="transition-all duration-200 cursor-pointer"
                  onClick={() =>
                    setHoveredId((prev) =>
                      prev === seg.expenseCategoryId ? null : seg.expenseCategoryId
                    )
                  }
                  onMouseEnter={() => setHoveredId(seg.expenseCategoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              );
            })}
          </svg>

          <div className="absolute inset-4 rounded-full bg-[#111512]/90 border border-white/[0.06] flex flex-col items-center justify-center text-center px-3 pointer-events-none">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-secondary truncate max-w-[92px]">
              {activeItem ? t(activeItem.categoryName) : t('Total Spend')}
            </span>
            <span className="text-sm font-bold text-ink tabular-nums mt-0.5">
              {formatCurrency(activeItem ? activeItem.totalAmount : safeTotal)}
            </span>
            <span className="text-[10.5px] text-muted tabular-nums">
              {activeItem
                ? `${activeItem.sharePct}% (${activeItem.count})`
                : `${totalCount} ${t('entries')}`}
            </span>
          </div>
        </div>
      </div>

      {/* Category Breakdown Legend */}
      <div className="w-full space-y-2">
        {segments.map((seg) => {
          const isHovered = hoveredId === seg.expenseCategoryId;
          return (
            <button
              key={seg.expenseCategoryId}
              type="button"
              onClick={() =>
                setHoveredId((prev) =>
                  prev === seg.expenseCategoryId ? null : seg.expenseCategoryId
                )
              }
              onMouseEnter={() => setHoveredId(seg.expenseCategoryId)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(seg.expenseCategoryId)}
              onBlur={() => setHoveredId(null)}
              className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${isHovered
                ? 'bg-accent/10 border-accent/35'
                : 'bg-white/[0.025] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12]'
                }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-medium text-ink truncate">{t(seg.categoryName)}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-semibold text-ink">
                    {formatCurrency(seg.totalAmount)}
                  </span>
                  <span className="text-[10.5px] font-semibold text-secondary min-w-[32px] text-right">
                    {seg.sharePct}%
                  </span>
                </div>
              </div>
              <div className="mt-1.5 h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(4, seg.sharePct)}%`, backgroundColor: seg.color }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
