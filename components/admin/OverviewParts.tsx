"use client";

import Link from "next/link";
import { ReactNode } from "react";
import { RecentTicket, TicketStats } from "@/services/overview";

export function StatCard({
  label,
  value,
  hint,
  tone = "gray",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "gray" | "blue" | "green" | "amber" | "red" | "purple";
}) {
  const colour = {
    gray: "text-gray-900",
    blue: "text-primary-blue",
    green: "text-emerald-600",
    amber: "text-amber-600",
    red: "text-primary-red",
    purple: "text-admin-purple",
  }[tone];
  return (
    <div className="bg-white p-4 rounded border border-gray-200 shadow-sm">
      <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${colour}`}>{value}</p>
      {hint && <p className="text-[11px] text-gray-400 mt-0.5">{hint}</p>}
    </div>
  );
}

export function Section({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
          {subtitle && <p className="text-[11px] text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-6 text-center text-xs text-gray-400">
        {children}
      </td>
    </tr>
  );
}

const STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-amber-50 text-amber-700 border-amber-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  PENDING: "bg-purple-50 text-purple-700 border-purple-200",
  RESOLVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED: "bg-gray-50 text-gray-600 border-gray-200",
  CANCELLED: "bg-gray-50 text-gray-400 border-gray-200",
};
const STATUS_LABEL: Record<string, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  PENDING: "On hold",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};
const PRIORITY_STYLE: Record<string, string> = {
  CRITICAL: "bg-red-100 text-red-800",
  HIGH: "bg-orange-100 text-orange-800",
  MEDIUM: "bg-blue-100 text-blue-800",
  LOW: "bg-gray-100 text-gray-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${STATUS_STYLE[status] || STATUS_STYLE.CLOSED}`}>
      {STATUS_LABEL[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${PRIORITY_STYLE[priority] || PRIORITY_STYLE.LOW}`}>
      {priority}
    </span>
  );
}

export function TicketStatsGrid({ stats }: { stats: TicketStats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <StatCard label="Open tickets" value={stats.open} hint={`${stats.in_progress} in progress, ${stats.on_hold} on hold`} tone="blue" />
      <StatCard
        label="Need attention"
        value={stats.overdue + stats.unassigned}
        hint={`${stats.overdue} past SLA, ${stats.unassigned} unassigned`}
        tone={stats.overdue + stats.unassigned > 0 ? "red" : "green"}
      />
      <StatCard label="Escalated (open)" value={stats.escalated} tone={stats.escalated ? "amber" : "gray"} />
      <StatCard
        label="Last 30 days"
        value={`${stats.resolved_30d} / ${stats.raised_30d}`}
        hint={
          stats.avg_resolution_hours_30d !== null
            ? `resolved / raised · avg ${stats.avg_resolution_hours_30d}h to resolve`
            : "resolved / raised"
        }
        tone="green"
      />
    </div>
  );
}

export function RecentTicketsTable({ tickets, showDepartment = false }: { tickets: RecentTicket[]; showDepartment?: boolean }) {
  const cols = showDepartment ? 7 : 6;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
            <th className="py-2.5 px-4">Ticket</th>
            {showDepartment && <th className="py-2.5 px-4">Handled by</th>}
            <th className="py-2.5 px-4">Requester</th>
            <th className="py-2.5 px-4">Assigned to</th>
            <th className="py-2.5 px-4">Status</th>
            <th className="py-2.5 px-4">Priority</th>
            <th className="py-2.5 px-4">Raised</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {tickets.length === 0 ? (
            <EmptyRow colSpan={cols}>No tickets yet.</EmptyRow>
          ) : (
            tickets.map((t) => (
              <tr key={t.reference} className="hover:bg-gray-50/70">
                <td className="py-2.5 px-4">
                  <Link href={`/tickets/${t.reference}`} className="font-semibold text-primary-blue hover:underline">
                    #{t.ticket_number}
                  </Link>
                  <p className="text-[11px] text-gray-500 line-clamp-1 max-w-xs">
                    {t.subject}
                    {t.is_escalated && <span className="ml-1 text-primary-red font-semibold">Escalated</span>}
                  </p>
                </td>
                {showDepartment && (
                  <td className="py-2.5 px-4 text-gray-600">
                    {t.department_name}
                    <p className="text-[11px] text-gray-400">{t.unit_name}</p>
                  </td>
                )}
                <td className="py-2.5 px-4 text-gray-600">{t.requester_name || "—"}</td>
                <td className="py-2.5 px-4 text-gray-600">
                  {t.assigned_to_name || <span className="text-amber-600 italic">Unassigned</span>}
                </td>
                <td className="py-2.5 px-4">
                  <StatusBadge status={t.status} />
                </td>
                <td className="py-2.5 px-4">
                  <PriorityBadge priority={t.priority} />
                </td>
                <td className="py-2.5 px-4 text-gray-500 whitespace-nowrap">
                  {new Date(t.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
