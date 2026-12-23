"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Edit2,
  Layers,
  Loader2,
  Mail,
  ShieldAlert,
  UserCheck,
  Users2,
  X,
  XCircle,
} from "lucide-react";
import { useFetchDepartmentOverview } from "@/hooks/overview/actions";
import UpdateDepartment from "@/forms/departments/UpdateDepartment";
import { EmptyRow, RecentTicketsTable, Section, TicketStatsGrid } from "@/components/admin/OverviewParts";

export default function DepartmentDetailPage() {
  const params = useParams();
  const reference = (params?.reference as string) || "";
  const { data, isLoading, error, refetch } = useFetchDepartmentOverview(reference);
  const [editing, setEditing] = useState(false);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-gray-500 flex flex-col items-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary-blue mb-2" />
        <p className="text-xs">Loading department...</p>
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="p-12 text-center">
        <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-primary-red" />
        <p className="text-sm font-semibold text-gray-800">This department could not be loaded.</p>
        <Link href="/admin/departments" className="text-xs text-primary-blue underline mt-2 inline-block">
          Back to departments
        </Link>
      </div>
    );
  }

  const { department: dept, escalation } = data;
  const inQueue = data.team.filter((m) => m.gets_new_tickets && m.is_active).length;

  return (
    <div className="space-y-6 pb-8">
      <Link href="/admin/departments" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-primary-blue">
        <ArrowLeft className="w-3.5 h-3.5" /> Departments
      </Link>

      {/* Header */}
      <div className="bg-white border border-gray-200 rounded shadow-sm p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded bg-manager-orange/10 text-manager-orange flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-gray-900">{dept.name}</h1>
              <span className="px-1.5 py-0.5 bg-gray-100 text-gray-700 font-mono text-[10px] rounded border border-gray-200">
                {dept.code}
              </span>
              {dept.is_active ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 font-medium">
                  <XCircle className="w-3.5 h-3.5" /> Inactive
                </span>
              )}
            </div>
            {dept.description && <p className="text-xs text-gray-500 mt-1 max-w-2xl">{dept.description}</p>}
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-600">
              <p className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-gray-400" /> Unit: <span className="font-medium">{data.unit.name}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Users2 className="w-3.5 h-3.5 text-gray-400" /> Group:{" "}
                {data.group ? (
                  <Link href={`/admin/groups/${data.group.reference}`} className="font-medium text-primary-blue hover:underline">
                    {data.group.name}
                  </Link>
                ) : (
                  <span className="italic text-amber-600">not linked</span>
                )}
              </p>
              <p className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-gray-400" /> Head:{" "}
                {data.hod ? <span className="font-medium">{data.hod.name}</span> : <span className="italic text-amber-600">none</span>}
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-gray-400" /> Mailbox:{" "}
                {dept.email ? <span className="font-medium">{dept.email}</span> : <span className="italic text-gray-400">not set</span>}
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={() => setEditing(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:bg-gray-50 rounded text-xs font-semibold text-gray-700 self-start"
        >
          <Edit2 className="w-3.5 h-3.5" /> Edit department
        </button>
      </div>

      {data.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded p-4 text-xs text-amber-800">
          <p className="font-semibold mb-1">Setup to finish</p>
          <ul className="list-disc pl-4 space-y-0.5">
            {data.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      <TicketStatsGrid stats={data.stats} />

      <Section
        title="Team"
        subtitle={`${inQueue} ${inQueue === 1 ? "person gets" : "people get"} new tickets. Each new ticket goes to whoever has the fewest open tickets.`}
        action={
          <button onClick={() => setEditing(true)} className="text-xs font-semibold text-primary-blue hover:underline shrink-0">
            Change team
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Gets new tickets</th>
                <th className="py-2.5 px-4 text-right">Open tickets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.team.length === 0 ? (
                <EmptyRow colSpan={4}>Nobody is in this department yet.</EmptyRow>
              ) : (
                data.team.map((m) => (
                  <tr key={m.email} className={`hover:bg-gray-50/70 ${m.is_active ? "" : "opacity-50"}`}>
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-gray-900">{m.name}</span>
                      <p className="text-[11px] text-gray-400">
                        {m.email}
                        {!m.is_active && " · account inactive"}
                      </p>
                    </td>
                    <td className="py-2.5 px-4 text-gray-600">{m.roles.join(", ")}</td>
                    <td className="py-2.5 px-4">
                      {m.gets_new_tickets ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Yes
                        </span>
                      ) : (
                        <span className="text-gray-400">No</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-gray-800">{m.open_tickets}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Section
            title="Services handled"
            subtitle={
              data.group
                ? `Every ${data.group.name} service requested by staff in ${data.unit.name} comes here.`
                : "Link this department to a functional group to receive service requests."
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                    <th className="py-2.5 px-4">Service</th>
                    <th className="py-2.5 px-4">Service lead</th>
                    <th className="py-2.5 px-4">Issue types</th>
                    <th className="py-2.5 px-4">Policy</th>
                    <th className="py-2.5 px-4 text-right">Open here</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.services.length === 0 ? (
                    <EmptyRow colSpan={5}>No services yet.</EmptyRow>
                  ) : (
                    data.services.map((s) => (
                      <tr key={s.reference} className="hover:bg-gray-50/70">
                        <td className="py-2.5 px-4 font-semibold text-gray-900">{s.name}</td>
                        <td className="py-2.5 px-4 text-gray-600">{s.lead ? s.lead.name : <span className="text-gray-400 italic">This HOD</span>}</td>
                        <td className="py-2.5 px-4 text-gray-600">{s.issues_count}</td>
                        <td className="py-2.5 px-4 text-gray-600">{s.escalation_policy ?? <span className="text-gray-400 italic">Department&apos;s</span>}</td>
                        <td className="py-2.5 px-4 text-right font-semibold text-gray-800">{s.open_tickets}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        </div>

        <Section
          title="Escalation"
          subtitle={
            escalation.source === "department"
              ? "This department's own policy."
              : escalation.source === "default"
                ? "Using the default policy."
                : "No escalation policy applies."
          }
        >
          {escalation.policy ? (
            <ol className="p-4 space-y-2 text-xs text-gray-600">
              <li className="font-semibold text-gray-900">{escalation.policy.name}</li>
              {escalation.policy.tiers.map((t) => (
                <li key={t.order} className="flex gap-2">
                  <span className="w-4 h-4 rounded-full bg-manager-orange/10 text-manager-orange text-[10px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {t.order}
                  </span>
                  <span>
                    <span className="font-semibold text-gray-800">{t.trigger}</span>
                    {t.to.length > 0 && ` → ${t.to.join(", ")}`}
                    {t.cc.length > 0 && `; cc ${t.cc.join(", ")}`}
                    {t.escalate && " · mark escalated"}
                    {t.set_priority && ` · raise to ${t.set_priority.toLowerCase()}`}
                    {t.reassign_to && ` · reassign to ${t.reassign_to.toLowerCase()}`}
                  </span>
                </li>
              ))}
              {escalation.service_overrides.length > 0 && (
                <li className="pt-1 text-gray-500">
                  Services with their own policy:{" "}
                  {escalation.service_overrides.map((o) => `${o.service} (${o.policy})`).join(", ")}
                </li>
              )}
            </ol>
          ) : (
            <p className="p-4 text-xs text-gray-500">Tickets here are not escalated automatically.</p>
          )}
          <div className="px-4 pb-4">
            <Link
              href={escalation.policy ? `/manager/escalations/${escalation.policy.reference}` : "/manager/escalations"}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary-blue hover:underline"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Open escalation policy
            </Link>
          </div>
        </Section>
      </div>

      <Section title="Latest tickets" subtitle="The 10 most recent requests handled by this department.">
        <RecentTicketsTable tickets={data.recent_tickets} />
      </Section>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Update department</span>
              <button onClick={() => setEditing(false)} className="p-1 hover:bg-gray-200/60 rounded text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">
              <UpdateDepartment
                department={dept}
                onSuccess={() => {
                  setEditing(false);
                  refetch();
                }}
                onCancel={() => setEditing(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
