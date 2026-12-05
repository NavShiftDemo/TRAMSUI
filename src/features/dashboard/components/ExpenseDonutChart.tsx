import React, { useState } from 'react';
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
  '#C4F000',
  '#16A36A',
  '#159BD0',
  '#E69A24',
  'rgb(var(--trams-text))',
  '#747A70',
];

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = ({
  categories,
  totalAmount,
  totalCount,
}) => {
  const [hoveredId, setHoveredId] = useState<number | null>(null);

  const safeTotal = totalAmount > 0 ? totalAmount : categories.reduce((acc, c) => acc + c.totalAmount, 0);
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const segments = categories.map((cat, idx) => {
    const fraction = safeTotal > 0 ? cat.totalAmount / safeTotal : 0;
    const dashLength = Math.max(0, fraction * circumference);
    const gap = categories.length > 1 ? Math.min(3, dashLength * 0.25) : 0;
    const strokeDasharray = `${Math.max(1, dashLength - gap)} ${circumference}`;
    const strokeDashoffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;

    return {
      ...cat,
      sharePct: Math.round(fraction * 100),
      color: SLICE_COLORS[idx % SLICE_COLORS.length],
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const activeItem = segments.find((s) => s.expenseCategoryId === hoveredId);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      {/* SVG Donut Visualization */}
      <div className="md:col-span-5 flex flex-col items-center justify-center">
        <div className="relative w-44 h-44 flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90 overflow-visible"
            role="img"
            aria-label="Expense category breakdown donut chart"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="rgb(var(--trams-subtle))"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => {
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
                  opacity={isDimmed ? 0.35 : 1}
                  className="transition-all duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredId(seg.expenseCategoryId)}
                  onMouseLeave={() => setHoveredId(null)}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-secondary truncate max-w-[110px]">
              {activeItem ? activeItem.categoryName : 'Total Spend'}
            </span>
            <span className="text-base font-bold text-ink tabular-nums mt-0.5">
              {formatCurrency(activeItem ? activeItem.totalAmount : safeTotal)}
            </span>
            <span className="text-[11px] text-secondary tabular-nums">
              {activeItem ? `${activeItem.sharePct}% (${activeItem.count})` : `${totalCount} entries`}
            </span>
          </div>
        </div>
      </div>

      {/* Category Breakdown Legend */}
      <div className="md:col-span-7 space-y-2.5">
        {segments.map((seg) => {
          const isHovered = hoveredId === seg.expenseCategoryId;
          return (
            <div
              key={seg.expenseCategoryId}
              onMouseEnter={() => setHoveredId(seg.expenseCategoryId)}
              onMouseLeave={() => setHoveredId(null)}
              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border transition-colors cursor-default ${
                isHovered
                  ? 'bg-accent-soft border-accent-border'
                  : 'bg-elevated border-line hover:border-line-strong'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-line"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-xs font-medium text-ink truncate">{seg.categoryName}</span>
                <span className="text-[11px] text-secondary tabular-nums shrink-0">
                  ({seg.count})
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                <span className="text-xs font-semibold text-ink">
                  {formatCurrency(seg.totalAmount)}
                </span>
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-surface border border-line text-secondary w-11 text-center">
                  {seg.sharePct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
