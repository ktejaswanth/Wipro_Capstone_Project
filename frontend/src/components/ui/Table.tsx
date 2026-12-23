import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from './Button';

export interface Column<T> {
  header: ReactNode;
  cell: (row: T) => ReactNode;
  align?: 'right' | 'center';
  className?: string;
}

const alignment = { right: 'text-right', center: 'text-center' };

export function Table<T>({ columns, rows, rowKey, onRowClick }: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map((column, index) => (
              <th
                key={index}
                className={cn('whitespace-nowrap px-4 py-3 text-left text-xs font-semibold text-muted',
                  column.align && alignment[column.align], column.className)}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn('border-b border-line/70 last:border-0 hover:bg-surface-2/60', onRowClick && 'cursor-pointer')}
            >
              {columns.map((column, index) => (
                <td
                  key={index}
                  className={cn('px-4 py-3 align-middle', column.align && alignment[column.align],
                    column.align === 'right' && 'tabular-nums', column.className)}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, totalPages, totalElements, onChange }: {
  page: number;
  totalPages: number;
  totalElements: number;
  onChange: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-muted">
      <span>{totalElements} records</span>
      <div className="flex items-center gap-1">
        <IconButton label="Previous page" icon={ChevronLeft} disabled={page <= 0} onClick={() => onChange(page - 1)}
          className="disabled:opacity-30" />
        <span>Page {page + 1} of {Math.max(totalPages, 1)}</span>
        <IconButton label="Next page" icon={ChevronRight} disabled={page >= totalPages - 1}
          onClick={() => onChange(page + 1)} className="disabled:opacity-30" />
      </div>
    </div>
  );
}
