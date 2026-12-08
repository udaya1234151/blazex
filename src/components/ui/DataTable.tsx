"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
} from "lucide-react";
import { cn, exportToCsv } from "@/lib/utils";

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  exportValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  getRowId: (row: T) => string;
  searchPlaceholder?: string;
  searchKeys?: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  pageSize?: number;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  bulkActions?: React.ReactNode;
  filterSlot?: React.ReactNode;
  csvFilename?: string;
}

export function DataTable<T>({
  data,
  columns,
  getRowId,
  searchPlaceholder = "Search records...",
  searchKeys,
  loading = false,
  emptyTitle = "No records found",
  emptyDescription = "Try adjusting your search or filter criteria.",
  pageSize = 10,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  bulkActions,
  filterSlot,
  csvFilename = "blazex-export.csv",
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = data;
    if (q && searchKeys) {
      list = list.filter((row) => searchKeys(row).toLowerCase().includes(q));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getter = col.sortValue;
        list = [...list].sort((a, b) => {
          const av = getter(a);
          const bv = getter(b);
          if (av < bv) return sortDir === "asc" ? -1 : 1;
          if (av > bv) return sortDir === "asc" ? 1 : -1;
          return 0;
        });
      }
    }
    return list;
  }, [data, search, searchKeys, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const allPagedSelected =
    paged.length > 0 && paged.every((r) => selectedIds.includes(getRowId(r)));

  const toggleAllPaged = () => {
    if (!onSelectionChange) return;
    if (allPagedSelected) {
      const pagedIds = new Set(paged.map(getRowId));
      onSelectionChange(selectedIds.filter((id) => !pagedIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...paged.map(getRowId)]);
      onSelectionChange(Array.from(merged));
    }
  };

  const toggleOne = (id: string) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((x) => x !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const handleExport = () => {
    const exportCols = columns.filter((c) => c.exportValue || c.sortValue);
    const headers = exportCols.map((c) => c.header);
    const rows = filtered.map((r) =>
      exportCols.map((c) =>
        c.exportValue ? c.exportValue(r) : c.sortValue ? c.sortValue(r) : ""
      )
    );
    exportToCsv(csvFilename, headers, rows);
  };

  return (
    <div className="glass-card rounded-2xl border border-white/10 overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {searchKeys && (
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px] max-w-sm">
              <Search className="h-4 w-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="w-full rounded-xl bg-black/50 border border-white/10 pl-9 pr-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-blaze-500/60"
              />
            </div>
          )}
          {filterSlot}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && bulkActions}
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.02]">
              {selectable && (
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={allPagedSelected}
                    onChange={toggleAllPaged}
                    className="h-4 w-4 rounded border-white/20 bg-black accent-blaze-600"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 whitespace-nowrap",
                    col.className
                  )}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-white transition"
                    >
                      {col.header}
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.06]">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {selectable && (
                    <td className="p-4">
                      <div className="h-4 w-4 bg-white/10 rounded animate-pulse" />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className="p-4">
                      <div className="h-4 w-24 bg-white/10 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paged.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="py-12 px-4 text-center"
                >
                  <p className="text-sm font-semibold text-white">{emptyTitle}</p>
                  <p className="text-xs text-zinc-500 mt-1">{emptyDescription}</p>
                </td>
              </tr>
            ) : (
              paged.map((row) => {
                const id = getRowId(row);
                const checked = selectedIds.includes(id);
                return (
                  <tr
                    key={id}
                    className={cn(
                      "hover:bg-white/[0.03] transition-colors",
                      checked && "bg-blaze-600/[0.07]"
                    )}
                  >
                    {selectable && (
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOne(id)}
                          className="h-4 w-4 rounded border-white/20 bg-black accent-blaze-600"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "py-3.5 px-4 text-sm text-zinc-200",
                          col.className
                        )}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
        <span>
          Showing{" "}
          <strong className="text-white">
            {filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
          </strong>
          –
          <strong className="text-white">
            {Math.min(safePage * pageSize, filtered.length)}
          </strong>{" "}
          of <strong className="text-white">{filtered.length}</strong>
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg p-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-40 transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-2 font-mono">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg p-1.5 bg-white/5 hover:bg-white/10 disabled:opacity-40 transition"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
