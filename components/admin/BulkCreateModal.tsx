"use client";

import { ClipboardEvent, useMemo, useState } from "react";
import { AxiosError } from "axios";
import toast from "react-hot-toast";
import { ArrowDownToLine, Loader2, Plus, Trash2, X } from "lucide-react";
import { useBulkCreate } from "@/hooks/overview/actions";
import { BulkResource, BulkRowError } from "@/services/overview";

export interface BulkColumn {
  key: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  /** "list" shows suggestions but accepts any typed or pasted text */
  type?: "text" | "number" | "email" | "select" | "list";
  options?: { value: string; label: string }[];
  width?: string;
}

interface Props {
  resource: BulkResource;
  title: string;
  intro: string;
  columns: BulkColumn[];
  onClose: () => void;
  onDone?: (created: number) => void;
  /** Values to start every new row with, e.g. the group being filtered */
  defaults?: Record<string, string>;
  /** Rows to start with instead of empty ones */
  initialRows?: Record<string, string>[];
}

type Row = Record<string, string>;

const START_ROWS = 5;

/**
 * A small spreadsheet for adding many rows at once. Admins can type, or copy
 * cells from Excel and paste them into any cell: the pasted block fills the
 * grid from that cell, adding rows as needed. Nothing is saved unless every
 * row is valid; problems are shown on the row they belong to.
 */
export default function BulkCreateModal({
  resource,
  title,
  intro,
  columns,
  onClose,
  onDone,
  defaults,
  initialRows,
}: Props) {
  const blankRow = useMemo(() => {
    const r: Row = {};
    columns.forEach((c) => (r[c.key] = defaults?.[c.key] ?? ""));
    return r;
  }, [columns, defaults]);

  const [rows, setRows] = useState<Row[]>(() =>
    initialRows?.length
      ? initialRows.map((r) => ({ ...blankRow, ...r }))
      : Array.from({ length: START_ROWS }, () => ({ ...blankRow }))
  );
  const [rowErrors, setRowErrors] = useState<Record<number, Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const { mutateAsync, isPending } = useBulkCreate(resource);

  const isEmpty = (r: Row) =>
    columns.every((c) => !(r[c.key] ?? "").trim() || (r[c.key] ?? "") === (defaults?.[c.key] ?? ""));

  const setCell = (i: number, key: string, value: string) => {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  };

  const normalise = (col: BulkColumn, raw: string) => {
    const value = raw.trim();
    if (col.type === "select" && col.options) {
      const hit = col.options.find(
        (o) => o.value.toLowerCase() === value.toLowerCase() || o.label.toLowerCase() === value.toLowerCase()
      );
      return hit ? hit.value : value;
    }
    return value;
  };

  const handlePaste = (e: ClipboardEvent<HTMLElement>, rowIndex: number, colIndex: number) => {
    const text = e.clipboardData.getData("text");
    if (!text.includes("\t") && !text.includes("\n")) return; // single value: normal paste
    e.preventDefault();
    const lines = text.replace(/\r/g, "").split("\n");
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    setRows((prev) => {
      const next = prev.map((r) => ({ ...r }));
      lines.forEach((line, li) => {
        const target = rowIndex + li;
        while (next.length <= target) next.push({ ...blankRow });
        line.split("\t").forEach((cell, ci) => {
          const col = columns[colIndex + ci];
          if (col) next[target][col.key] = normalise(col, cell);
        });
      });
      return next;
    });
  };

  const fillDown = (key: string) => {
    const first = rows.find((r) => (r[key] ?? "").trim())?.[key];
    if (!first) {
      toast.error("Type a value in the first row, then fill it down.");
      return;
    }
    setRows((prev) => prev.map((r) => (isEmpty(r) || (r[key] ?? "").trim() ? r : { ...r, [key]: first })));
  };

  const submit = async () => {
    setFormError(null);
    setRowErrors({});
    // Send only rows with something in them; remember where each came from
    const sent: { index: number; row: Row }[] = [];
    rows.forEach((r, index) => {
      if (!isEmpty(r)) sent.push({ index, row: r });
    });
    if (!sent.length) {
      setFormError("Add at least one row.");
      return;
    }
    const missing: Record<number, Record<string, string>> = {};
    sent.forEach(({ index, row }) => {
      columns.forEach((c) => {
        if (c.required && !(row[c.key] ?? "").trim()) {
          missing[index] = { ...(missing[index] || {}), [c.key]: "Required." };
        }
      });
    });
    if (Object.keys(missing).length) {
      setRowErrors(missing);
      setFormError("Some rows are missing required values.");
      return;
    }
    try {
      const result = await mutateAsync(sent.map((s) => s.row));
      toast.success(`${result.created} added`);
      onDone?.(result.created);
      onClose();
    } catch (err) {
      const data = (err as AxiosError<{ detail?: string; errors?: BulkRowError[] }>).response?.data;
      const mapped: Record<number, Record<string, string>> = {};
      data?.errors?.forEach((e) => {
        const original = sent[e.row - 1];
        if (original) mapped[original.index] = e.errors;
      });
      setRowErrors(mapped);
      setFormError(data?.detail || "Nothing was saved. Please try again.");
    }
  };

  const filled = rows.filter((r) => !isEmpty(r)).length;
  const cellClass =
    "w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-blue focus:border-primary-blue bg-white";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-start justify-between gap-4 bg-gray-50">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-0.5 max-w-3xl">{intro}</p>
            <p className="text-[11px] text-gray-400 mt-1">
              Tip: copy rows from Excel and paste into the first cell. Codes are generated for you when left blank.
            </p>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-200/60 rounded text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        {columns.filter((c) => c.type === "list" && c.options?.length).map((c) => (
          <datalist key={c.key} id={`bulk-${resource}-${c.key}`}>
            {c.options!.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </datalist>
        ))}

        <div className="overflow-auto flex-1 p-4">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-left text-gray-500">
                <th className="w-8 pb-2 font-semibold">#</th>
                {columns.map((c) => (
                  <th key={c.key} className="pb-2 pr-2 font-semibold whitespace-nowrap" style={{ width: c.width }}>
                    <span>
                      {c.label}
                      {c.required && <span className="text-primary-red"> *</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => fillDown(c.key)}
                      title="Copy the first value down to every row"
                      className="ml-1 inline-flex align-middle text-gray-300 hover:text-primary-blue"
                    >
                      <ArrowDownToLine className="w-3 h-3" />
                    </button>
                  </th>
                ))}
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const errs = rowErrors[i];
                return (
                  <tr key={i} className={`align-top ${errs ? "bg-red-50/60" : ""}`}>
                    <td className="py-1 pr-2 text-gray-400 pt-2.5">{i + 1}</td>
                    {columns.map((c, ci) => (
                      <td key={c.key} className="py-1 pr-2">
                        {c.type === "select" ? (
                          <select
                            value={row[c.key] ?? ""}
                            onChange={(e) => setCell(i, c.key, e.target.value)}
                            onPaste={(e) => handlePaste(e, i, ci)}
                            className={cellClass}
                          >
                            <option value="">{c.placeholder || "—"}</option>
                            {c.options?.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={c.type === "number" ? "number" : c.type === "email" ? "email" : "text"}
                            list={c.type === "list" ? `bulk-${resource}-${c.key}` : undefined}
                            value={row[c.key] ?? ""}
                            placeholder={c.placeholder}
                            onChange={(e) => setCell(i, c.key, e.target.value)}
                            onPaste={(e) => handlePaste(e, i, ci)}
                            className={`${cellClass} ${errs?.[c.key] ? "border-red-400" : ""}`}
                          />
                        )}
                        {errs?.[c.key] && <p className="text-[10px] text-red-600 mt-0.5">{errs[c.key]}</p>}
                      </td>
                    ))}
                    <td className="py-1 pt-2">
                      <button
                        type="button"
                        onClick={() => setRows((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev))}
                        className="text-gray-300 hover:text-primary-red"
                        title="Remove row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.some((_, i) => rowErrors[i] && Object.keys(rowErrors[i]).some((k) => !columns.find((c) => c.key === k))) && (
            <div className="mt-3 text-[11px] text-red-600 space-y-0.5">
              {rows.map((_, i) =>
                Object.entries(rowErrors[i] || {})
                  .filter(([k]) => !columns.find((c) => c.key === k))
                  .map(([k, v]) => (
                    <p key={`${i}-${k}`}>
                      Row {i + 1}: {v}
                    </p>
                  ))
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, ...Array.from({ length: 5 }, () => ({ ...blankRow }))])}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary-blue hover:underline"
          >
            <Plus className="w-3.5 h-3.5" /> Add 5 more rows
          </button>
        </div>

        <div className="p-4 border-t border-gray-100 flex items-center justify-between gap-3 bg-gray-50">
          <p className={`text-xs ${formError ? "text-red-600 font-medium" : "text-gray-500"}`}>
            {formError || `${filled} row${filled === 1 ? "" : "s"} ready. Empty rows are skipped.`}
          </p>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded">
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-primary-blue hover:bg-primary-blue/95 text-white rounded text-xs font-semibold disabled:opacity-60"
            >
              {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Add {filled || ""} {filled === 1 ? "row" : "rows"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
