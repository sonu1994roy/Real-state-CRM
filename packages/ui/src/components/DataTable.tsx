'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Columns3,
  Download,
  MoreVertical,
  Rows3,
  Search,
} from 'lucide-react';
import { cn } from '../utils';
import { Button } from './primitives';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';
import { SkeletonTable } from './Skeleton';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  width?: string | number;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  hideable?: boolean;
  defaultHidden?: boolean;
  align?: 'left' | 'right' | 'center';
}

export interface DataTableRowAction<T> {
  view?: (row: T) => void;
  edit?: (row: T) => void;
  delete?: (row: T) => void;
  extra?: Array<{
    label: string;
    onClick: (row: T) => void;
    danger?: boolean;
  }>;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  caption?: string;
  rowHeightMode?: 'standard' | 'twoLine';
  density?: 'comfortable' | 'compact';
  showDensityToggle?: boolean;
  toolbarSearchValue?: string;
  onToolbarSearchChange?: (val: string) => void;
  toolbarSearchPlaceholder?: string;
  toolbarFilters?: ReactNode;
  onExportCsv?: () => void;
  primaryAction?: { label: string; onClick: () => void; icon?: ReactNode };
  rowActions?: DataTableRowAction<T>;
}

export function TruncatedTextCell({
  text,
  maxLength = 42,
  titleLabel = 'Full Details',
}: {
  text?: string | null;
  maxLength?: number;
  titleLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const raw = (text ?? '').trim();
  if (!raw) {
    return <span className="text-[12px] leading-4 text-[var(--pc-text-muted)]">—</span>;
  }
  if (raw.length <= maxLength) {
    return (
      <span title={raw} className="block truncate text-[13px] leading-[18px]">
        {raw}
      </span>
    );
  }
  const shortened = `${raw.slice(0, maxLength).trimEnd()}…`;
  return (
    <>
      <span className="inline-flex max-w-full items-center gap-1" title={raw}>
        <span className="truncate text-[13px] leading-[18px]">{shortened}</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className="shrink-0 text-[12px] font-medium text-[var(--pc-primary)] hover:underline cursor-pointer"
        >
          more
        </button>
      </span>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={titleLabel}
        size="sm"
        footer={
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Close
          </Button>
        }
      >
        <p className="whitespace-pre-wrap text-[14px] leading-5 text-[var(--pc-text)]">{raw}</p>
      </Modal>
    </>
  );
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust filters or add a new record to get started.',
  emptyActionLabel,
  onEmptyAction,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  onRowClick,
  pageSize = 10,
  caption,
  rowHeightMode = 'standard',
  density: initialDensity = 'comfortable',
  showDensityToggle = true,
  toolbarSearchValue,
  onToolbarSearchChange,
  toolbarSearchPlaceholder = 'Search table...',
  toolbarFilters,
  onExportCsv,
  primaryAction,
  rowActions,
}: DataTableProps<T>) {
  const [sortState, setSortState] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(1);
  const [density, setDensity] = useState<'comfortable' | 'compact'>(initialDensity);
  const [columnMenuOpen, setColumnMenuOpen] = useState(false);
  const [openActionRowKey, setOpenActionRowKey] = useState<string | null>(null);
  const [hiddenCols, setHiddenCols] = useState<string[]>(() =>
    columns.filter((c) => c.defaultHidden).map((c) => c.key),
  );

  const visibleColumns = useMemo(
    () => columns.filter((col) => !hiddenCols.includes(col.key)),
    [columns, hiddenCols],
  );

  const sortedData = useMemo(() => {
    if (!sortState) return data;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col?.sortValue) return data;
    const getter = col.sortValue;
    return [...data].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av === bv) return 0;
      const cmp = av < bv ? -1 : 1;
      return sortState.dir === 'asc' ? cmp : -cmp;
    });
  }, [columns, data, sortState]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => sortedData.slice((safePage - 1) * pageSize, safePage * pageSize),
    [pageSize, safePage, sortedData],
  );

  if (loading) {
    return <SkeletonTable rows={5} columns={Math.min(columns.length, 5)} />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-[8px] border border-[var(--pc-danger)]/40 bg-[var(--pc-surface)] p-8 text-center"
      >
        <AlertTriangle className="h-8 w-8 text-[var(--pc-danger)]" aria-hidden="true" />
        <h3 className="mt-3 text-[15px] leading-5 font-semibold text-[var(--pc-text)]">Unable to load data</h3>
        <p className="mt-1 text-[14px] leading-5 text-[var(--pc-text-secondary)]">{error}</p>
        {onRetry ? (
          <Button className="mt-4" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-[8px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-8">
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      </div>
    );
  }

  const allPageKeys = pagedRows.map(rowKey);
  const allSelected =
    allPageKeys.length > 0 && allPageKeys.every((key) => selectedKeys.includes(key));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedKeys.filter((k) => !allPageKeys.includes(k)));
    } else {
      onSelectionChange(Array.from(new Set([...selectedKeys, ...allPageKeys])));
    }
  };

  const toggleRow = (key: string) => {
    if (!onSelectionChange) return;
    if (selectedKeys.includes(key)) {
      onSelectionChange(selectedKeys.filter((k) => k !== key));
    } else {
      onSelectionChange([...selectedKeys, key]);
    }
  };

  const toggleSort = (key: string) => {
    setPage(1);
    setSortState((prev) => {
      if (!prev || prev.key !== key) return { key, dir: 'asc' };
      if (prev.dir === 'asc') return { key, dir: 'desc' };
      return null;
    });
  };

  const formatWidth = (w?: string | number) =>
    typeof w === 'number' ? `${w}px` : w;

  const hasRowActions = Boolean(
    rowActions &&
      (rowActions.view || rowActions.edit || rowActions.delete || (rowActions.extra?.length ?? 0) > 0),
  );

  const rowHeightClass =
    density === 'compact'
      ? 'h-8'
      : rowHeightMode === 'twoLine'
        ? 'h-12'
        : 'h-10';

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-[8px] border border-[var(--pc-border)] bg-[var(--pc-surface)] shadow-none">
      {/* 48px Enterprise Table Toolbar */}
      <div className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-[var(--pc-border)] px-4 py-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {onToolbarSearchChange ? (
            <div className="relative w-full max-w-[320px]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pc-text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={toolbarSearchValue ?? ''}
                onChange={(e) => onToolbarSearchChange(e.target.value)}
                placeholder={toolbarSearchPlaceholder}
                aria-label={toolbarSearchPlaceholder}
                className="h-8 w-full rounded-[6px] border border-[var(--pc-border-strong)] bg-[var(--pc-bg)] pl-8 pr-3 text-[13px] leading-[18px] text-[var(--pc-text)] placeholder:text-[var(--pc-text-muted)] focus:border-[var(--pc-primary)] focus:outline-none"
              />
            </div>
          ) : (
            <span className="text-[12px] leading-4 text-[var(--pc-text-muted)]">
              Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedData.length)}{' '}
              of {sortedData.length}
            </span>
          )}
          {toolbarFilters}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {showDensityToggle ? (
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={density === 'compact'}
              title={density === 'compact' ? 'Switch to comfortable rows (40px)' : 'Switch to compact rows (32px)'}
              onClick={() => setDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'))}
              leftIcon={<Rows3 className="h-4 w-4" aria-hidden="true" />}
            >
              {density === 'compact' ? 'Compact' : 'Standard'}
            </Button>
          ) : null}

          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={columnMenuOpen}
              onClick={() => setColumnMenuOpen((prev) => !prev)}
              leftIcon={<Columns3 className="h-4 w-4" aria-hidden="true" />}
            >
              Columns
            </Button>
            {columnMenuOpen ? (
              <div className="absolute right-0 z-30 mt-1 w-48 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] p-2 shadow-[var(--pc-shadow-overlay)]">
                {columns
                  .filter((c) => c.hideable !== false)
                  .map((col) => {
                    const visible = !hiddenCols.includes(col.key);
                    return (
                      <label
                        key={col.key}
                        className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-[12px] leading-4 text-[var(--pc-text)] hover:bg-[var(--pc-surface-muted)]"
                      >
                        <input
                          type="checkbox"
                          checked={visible}
                          onChange={() =>
                            setHiddenCols((prev) =>
                              visible ? [...prev, col.key] : prev.filter((k) => k !== col.key),
                            )
                          }
                        />
                        <span>{col.header}</span>
                      </label>
                    );
                  })}
              </div>
            ) : null}
          </div>

          {onExportCsv ? (
            <Button
              variant="outline"
              size="md"
              onClick={onExportCsv}
              leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}
            >
              Export
            </Button>
          ) : null}

          {primaryAction ? (
            <Button
              variant="primary"
              size="md"
              onClick={primaryAction.onClick}
              leftIcon={primaryAction.icon}
            >
              {primaryAction.label}
            </Button>
          ) : null}
        </div>
      </div>

      <div
        className="w-full overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)]"
        tabIndex={0}
        role="region"
        aria-label={caption ?? 'Data table'}
      >
        <table
          className="pc-crm-table"
          data-density={density}
          data-row-mode={rowHeightMode}
        >
          {caption ? <caption className="sr-only">{caption}</caption> : null}
          <thead>
            <tr>
              {selectable ? (
                <th scope="col" style={{ width: '40px' }} className="text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all rows on page"
                    checked={allSelected}
                    onChange={toggleAll}
                  />
                </th>
              ) : null}
              {visibleColumns.map((col) => {
                const isSorted = sortState?.key === col.key;
                const alignClass =
                  col.align === 'right'
                    ? 'text-right tabular-nums'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';
                return (
                  <th
                    key={col.key}
                    scope="col"
                    style={col.width ? { width: formatWidth(col.width) } : undefined}
                    className={cn(
                      'text-[var(--pc-text-secondary)] whitespace-nowrap',
                      alignClass,
                    )}
                  >
                    {col.sortable && col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          'inline-flex items-center gap-1 font-semibold hover:text-[var(--pc-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pc-primary)] cursor-pointer',
                          col.align === 'right' && 'flex-row-reverse',
                        )}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortState.dir === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
              {hasRowActions ? (
                <th
                  scope="col"
                  style={{ width: '96px' }}
                  className="sticky right-0 z-20 bg-[var(--pc-surface-muted)] text-right text-[var(--pc-text-secondary)]"
                >
                  Actions
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {pagedRows.map((row) => {
              const key = rowKey(row);
              const selected = selectedKeys.includes(key);
              const menuOpen = openActionRowKey === key;
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors',
                    selected ? 'bg-[#FEF3C7] dark:bg-[#422006]/50' : 'hover:bg-[var(--pc-bg)]',
                    onRowClick && 'cursor-pointer',
                  )}
                >
                  {selectable ? (
                    <td
                      className={cn('text-center', rowHeightClass)}
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select row ${key}`}
                        checked={selected}
                        onChange={() => toggleRow(key)}
                      />
                    </td>
                  ) : null}
                  {visibleColumns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'text-[var(--pc-text)]',
                        rowHeightClass,
                        col.align === 'right' && 'text-right tabular-nums',
                        col.align === 'center' && 'text-center',
                        (!col.align || col.align === 'left') && 'text-left',
                      )}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                  {hasRowActions && rowActions ? (
                    <td
                      className={cn(
                        'sticky right-0 z-10 overflow-visible bg-[var(--pc-surface)] text-right',
                        selected && 'bg-[#FEF3C7] dark:bg-[#422006]/50',
                        rowHeightClass,
                      )}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1">
                        {rowActions.view ? (
                          <button
                            type="button"
                            onClick={() => rowActions.view?.(row)}
                            className="text-[13px] font-medium text-[var(--pc-primary)] hover:underline cursor-pointer"
                          >
                            View
                          </button>
                        ) : rowActions.edit ? (
                          <button
                            type="button"
                            onClick={() => rowActions.edit?.(row)}
                            className="text-[13px] font-medium text-[var(--pc-primary)] hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                        ) : null}

                        {rowActions.edit || rowActions.delete || (rowActions.extra?.length ?? 0) > 0 ? (
                          <div className="relative">
                            <button
                              type="button"
                              aria-label="More row actions"
                              aria-expanded={menuOpen}
                              onClick={() =>
                                setOpenActionRowKey((prev) => (prev === key ? null : key))
                              }
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--pc-text-secondary)] hover:bg-[var(--pc-surface-muted)] cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" aria-hidden="true" />
                            </button>
                            {menuOpen ? (
                              <div className="absolute right-0 z-30 mt-1 w-40 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface)] py-1 text-left shadow-[var(--pc-shadow-overlay)]">
                                {rowActions.view ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionRowKey(null);
                                      rowActions.view?.(row);
                                    }}
                                    className="block w-full px-3 py-1.5 text-[12px] leading-4 text-[var(--pc-text)] hover:bg-[var(--pc-bg)] cursor-pointer"
                                  >
                                    View details
                                  </button>
                                ) : null}
                                {rowActions.edit ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionRowKey(null);
                                      rowActions.edit?.(row);
                                    }}
                                    className="block w-full px-3 py-1.5 text-[12px] leading-4 text-[var(--pc-text)] hover:bg-[var(--pc-bg)] cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                ) : null}
                                {rowActions.extra?.map((ex) => (
                                  <button
                                    key={ex.label}
                                    type="button"
                                    onClick={() => {
                                      setOpenActionRowKey(null);
                                      ex.onClick(row);
                                    }}
                                    className={cn(
                                      'block w-full px-3 py-1.5 text-[12px] leading-4 hover:bg-[var(--pc-bg)] cursor-pointer',
                                      ex.danger ? 'text-[var(--pc-danger)]' : 'text-[var(--pc-text)]',
                                    )}
                                  >
                                    {ex.label}
                                  </button>
                                ))}
                                {rowActions.delete ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionRowKey(null);
                                      rowActions.delete?.(row);
                                    }}
                                    className="block w-full px-3 py-1.5 text-[12px] leading-4 text-[var(--pc-danger)] hover:bg-[var(--pc-danger-soft)] cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 48px Footer: Row Count Left, Pagination Right */}
      <div className="flex h-12 items-center justify-between border-t border-[var(--pc-border)] px-4 text-[12px] leading-4">
        <span className="text-[var(--pc-text-muted)]">
          Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedData.length)}{' '}
          of {sortedData.length} records
        </span>
        {totalPages > 1 ? (
          <div className="flex items-center gap-2">
            <span className="text-[var(--pc-text-muted)]">
              Page {safePage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        ) : (
          <span className="text-[var(--pc-text-muted)]">Page 1 of 1</span>
        )}
      </div>
    </div>
  );
}
