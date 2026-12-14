"use client";

import { cn } from "@/lib/utils/cn";
import { Skeleton } from "./Skeleton";
import { EmptyTableState } from "./EmptyState";
import { ErrorTableRow } from "./ErrorState";

interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  emptyTitle: string;
  emptyDescription?: string;
  emptyAction?: { label: string; onClick: () => void };
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  rowClassName?: (row: T) => string;
  striped?: boolean;
  hoverable?: boolean;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  emptyTitle,
  emptyDescription,
  emptyAction,
  loading,
  error,
  onRetry,
  rowClassName,
  striped = false,
  hoverable = true,
  className,
}: DataTableProps<T>) {
  if (loading) {
    return <TableSkeleton columns={columns.length} />;
  }

  if (error) {
    return <ErrorTableRow message={error} onRetry={onRetry} colSpan={columns.length} />;
  }

  if (data.length === 0) {
    return <EmptyTableState title={emptyTitle} description={emptyDescription} action={emptyAction} />;
  }

  return (
    <div className={cn("table-container overflow-x-auto", className)}>
      <table className="w-full">
        <thead>
          <tr className="h-10 border-b border-mr-border text-left">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "px-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle",
                  col.align === "center" && "text-center",
                  col.align === "right" && "text-right",
                  col.headerClassName
                )}
                scope="col"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr
              key={keyExtractor(row)}
              className={cn(
                "h-[52px] border-b border-mr-border transition-colors last:border-0",
                striped && "even:bg-mr-surface-subtle/40",
                hoverable && "hover:bg-mr-surface-subtle/60",
                rowClassName?.(row)
              )}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={cn(
                    "px-4 align-middle",
                    col.align === "center" && "text-center",
                    col.align === "right" && "text-right",
                    col.className
                  )}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableSkeleton({ columns }: { columns: number }) {
  return (
    <div className="table-container overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="h-10 border-b border-mr-border">
            {Array.from({ length: columns }, (_, i) => (
              <th key={i} className="px-4 text-left">
                <Skeleton variant="text" width="80%" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }, (_, row) => (
            <tr key={row} className="h-[52px] border-b border-mr-border last:border-0">
              {Array.from({ length: columns }, (_, col) => (
                <td key={col} className="px-4">
                  <Skeleton variant="text" width={col === 0 ? "100%" : "60%"} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage?: number;
  totalItems?: number;
  className?: string;
}

export function Pagination({ currentPage, totalPages, onPageChange, itemsPerPage = 25, totalItems, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems || currentPage * itemsPerPage);

  const pages = [];
  const maxVisiblePages = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
  const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

  if (endPage - startPage + 1 < maxVisiblePages) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1);
  }

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i);
  }

  return (
    <nav className={cn("flex items-center justify-between gap-4 px-4 py-3 border-t border-mr-border", className)} aria-label="Pagination">
      <div className="text-sm text-mr-text-muted">
        {totalItems ? (
          <>Showing {startItem}–{endItem} of {totalItems}</>
        ) : (
          <>Page {currentPage} of {totalPages}</>
        )}
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(1)}
          disabled={currentPage === 1}
          className="p-1.5 rounded-md text-mr-text-muted hover:text-mr-text disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="First page"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="p-1.5 rounded-md text-mr-text-muted hover:text-mr-text disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous page"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        {startPage > 1 && (
          <>
            <button onClick={() => onPageChange(1)} className="px-2 py-1 text-sm text-mr-text-muted hover:text-mr-text transition-colors">1</button>
            {startPage > 2 && <span className="px-2 text-sm text-mr-text-subtle">…</span>}
          </>
        )}
        {pages.map((page) => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={cn(
              "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
              currentPage === page
                ? "bg-mr-text text-mr-text-inverse"
                : "text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle"
            )}
            aria-current={currentPage === page ? "page" : undefined}
          >
            {page}
          </button>
        ))}
        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <span className="px-2 text-sm text-mr-text-subtle">…</span>}
            <button onClick={() => onPageChange(totalPages)} className="px-2 py-1 text-sm text-mr-text-muted hover:text-mr-text transition-colors">{totalPages}</button>
          </>
        )}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="p-1.5 rounded-md text-mr-text-muted hover:text-mr-text disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Next page"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <button
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage === totalPages}
          className="p-1.5 rounded-md text-mr-text-muted hover:text-mr-text disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Last page"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </nav>
  );
}