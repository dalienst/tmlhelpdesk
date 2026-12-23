"use client";

import Link from "next/link";
import { useFetchPolicies } from "@/hooks/escalations/actions";
import { useParams } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit2,
  Loader2,
  Mail,
  Plus,
  UserCheck,
  Users2,
  X,
  XCircle,
} from "lucide-react";
import { useFetchGroupOverview } from "@/hooks/overview/actions";
import { useFetchUnits } from "@/hooks/units/actions";
import { useFetchGroups } from "@/hooks/groups/actions";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import UpdateGroup from "@/forms/groups/UpdateGroup";
import BulkCreateModal from "@/components/admin/BulkCreateModal";
import { categoryColumns, departmentColumns } from "@/components/admin/bulkColumns";
import { EmptyRow, RecentTicketsTable, Section, StatCard, TicketStatsGrid } from "@/components/admin/OverviewParts";

export default function GroupDetailPage() {
  const { data: policies } = useFetchPolicies();
  const params = useParams();
  const reference = (params?.reference as string) || "";
  const { data, isLoading, error, refetch } = useFetchGroupOverview(reference);
  const { data: units } = useFetchUnits();
  const { data: groups } = useFetchGroups();
  const { data: users } = useFetchEmployees();
  const [modal, setModal] = useState<"none" | "edit" | "departments" | "categories">("none");

  if (isLoading) {
    return (
      <div className="p-12 text-center text-gray-500 flex flex-col items-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary-blue mb-2" />
        <p className="text-xs">Loading functional group...</p>
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="p-12 text-center">
        <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-primary-red" />
        <p className="text-sm font-semibold text-gray-800">This functional group could not be loaded.</p>
        <Link href="/admin/groups" className="text-xs text-primary-blue underline mt-2 inline-block">
          Back to functional groups
        </Link>
      </div>
    );
  }

  const { group, stats } = data;
  const missing = data.units_without_department;

  return (
    <div className="space-y-6 pb-8">
      <Link href="/admin/groups" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-primary-blue">
        <ArrowLeft className="w-3.5 h-3.5" /> Functional groups
      </Link>

      {/* Header */}
      <div className="bg-white border border-gray-200 rounded shadow-sm p-5 flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded bg-blue-50 text-primary-blue flex items-center justify-center shrink-0">
            <Users2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-gray-900">{group.name}</h1>
              <span className="px-1.5 py-0.5 bg-gray-100 text-gray-700 font-mono text-[10px] rounded border border-gray-200">
                {group.code}
              </span>
              {group.is_active ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 font-medium">
                  <XCircle className="w-3.5 h-3.5" /> Inactive
                </span>
              )}
            </div>
            {group.description && <p className="text-xs text-gray-500 mt-1 max-w-2xl">{group.description}</p>}
            <p className="text-xs text-gray-600 mt-2 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-primary-blue" />
              Group manager:{" "}
              {data.manager ? (
                <span className="font-medium">
                  {data.manager.name} <span className="text-gray-400">({data.manager.email})</span>
                </span>
              ) : (
                <span className="italic text-gray-400">not assigned</span>
              )}
            </p>
          </div>
        </div>
        <button
          onClick={() => setModal("edit")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 hover:bg-gray-50 rounded text-xs font-semibold text-gray-700 self-start"
        >
          <Edit2 className="w-3.5 h-3.5" /> Edit group
        </button>
      </div>

      {/* Setup at a glance */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Departments" value={stats.departments} hint="one per unit that offers this service" tone="purple" />
        <StatCard
          label="Units covered"
          value={`${stats.units_covered} / ${stats.units_total}`}
          hint={missing.length ? `${missing.length} unit(s) cannot raise requests here` : "every active unit is covered"}
          tone={missing.length ? "amber" : "green"}
        />
        <StatCard label="Service categories" value={stats.categories} tone="blue" />
        <StatCard label="Issue types" value={stats.issues} tone="blue" />
      </div>

      {missing.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="text-xs text-amber-800">
            <p className="font-semibold">
              {missing.length} unit{missing.length === 1 ? " has" : "s have"} no department in this group
            </p>
            <p className="mt-0.5">
              Staff in {missing.map((u) => u.name).join(", ")} get an error if they raise a {group.name} request, because
              there is no department in their unit to send it to.
            </p>
          </div>
          <button
            onClick={() => setModal("departments")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add their departments
          </button>
        </div>
      )}

      <TicketStatsGrid stats={stats} />

      <Section
        title="Departments in this group"
        subtitle="Requests from each unit go to that unit's department here, and are given to its least-busy technician."
        action={
          <button
            onClick={() => setModal("departments")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-blue hover:underline shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add departments
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                <th className="py-2.5 px-4">Unit</th>
                <th className="py-2.5 px-4">Department</th>
                <th className="py-2.5 px-4">Head of department</th>
                <th className="py-2.5 px-4">Technicians</th>
                <th className="py-2.5 px-4">Mailbox</th>
                <th className="py-2.5 px-4 text-right">Open tickets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.departments.length === 0 ? (
                <EmptyRow colSpan={6}>No departments are linked to this group yet.</EmptyRow>
              ) : (
                data.departments.map((d) => (
                  <tr key={d.reference} className="hover:bg-gray-50/70">
                    <td className="py-2.5 px-4 text-gray-700">{d.unit_name}</td>
                    <td className="py-2.5 px-4">
                      <Link href={`/admin/departments/${d.reference}`} className="font-semibold text-primary-blue hover:underline">
                        {d.name}
                      </Link>
                      <p className="text-[10px] text-gray-400 font-mono">{d.code}</p>
                    </td>
                    <td className="py-2.5 px-4 text-gray-600">
                      {d.hod ? d.hod.name : <span className="text-amber-600 italic">None</span>}
                    </td>
                    <td className="py-2.5 px-4">
                      {d.technicians > 0 ? (
                        <span className="text-gray-700">{d.technicians}</span>
                      ) : (
                        <span className="text-amber-600 italic">None, tickets go to the HOD</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-gray-600">
                      {d.email ? (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-gray-400" />
                          {d.email}
                        </span>
                      ) : (
                        <span className="text-gray-400 italic">Not set</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-gray-800">{d.open_tickets}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        title="Service categories"
        subtitle="Each category is set up once here and serves every unit."
        action={
          <button
            onClick={() => setModal("categories")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary-blue hover:underline shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> Add services
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold">
                <th className="py-2.5 px-4">Service</th>
                <th className="py-2.5 px-4">Service lead</th>
                <th className="py-2.5 px-4">Issue types</th>
                <th className="py-2.5 px-4">Escalation policy</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Open tickets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.categories.length === 0 ? (
                <EmptyRow colSpan={6}>No service categories in this group yet.</EmptyRow>
              ) : (
                data.categories.map((c) => (
                  <tr key={c.reference} className={`hover:bg-gray-50/70 ${c.is_active ? "" : "opacity-60"}`}>
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-gray-900">{c.name}</span>
                      <p className="text-[10px] text-gray-400 font-mono">{c.code}</p>
                    </td>
                    <td className="py-2.5 px-4 text-gray-600">{c.lead ? c.lead.name : <span className="text-gray-400 italic">Each unit&apos;s HOD</span>}</td>
                    <td className="py-2.5 px-4">
                      {c.issues_count > 0 ? c.issues_count : <span className="text-amber-600 italic">None, staff cannot pick it</span>}
                    </td>
                    <td className="py-2.5 px-4 text-gray-600">
                      {c.escalation_policy ?? <span className="text-gray-400 italic">Department or default</span>}
                    </td>
                    <td className="py-2.5 px-4">{c.is_active ? "Active" : "Inactive"}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-gray-800">{c.open_tickets}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 border-t border-gray-100 text-[11px]">
          <Link href="/admin/issues" className="text-primary-blue hover:underline">
            Manage issue types
          </Link>
        </div>
      </Section>

      <Section title="Latest tickets" subtitle="The 10 most recent requests handled by this group's departments.">
        <RecentTicketsTable tickets={data.recent_tickets} showDepartment />
      </Section>

      {modal === "edit" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-lg overflow-hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Update group</span>
              <button onClick={() => setModal("none")} className="p-1 hover:bg-gray-200/60 rounded text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">
              <UpdateGroup
                group={group}
                onSuccess={() => {
                  setModal("none");
                  refetch();
                }}
                onCancel={() => setModal("none")}
              />
            </div>
          </div>
        </div>
      )}

      {modal === "departments" && (
        <BulkCreateModal
          resource="departments"
          title={`Add departments to ${group.name}`}
          intro="One row per unit. Give each department a name (for example ICT), and optionally its head and shared mailbox."
          columns={departmentColumns(units, groups, users, policies)}
          defaults={{ group: group.name }}
          initialRows={missing.length ? missing.map((u) => ({ unit: u.name })) : undefined}
          onClose={() => setModal("none")}
          onDone={() => refetch()}
        />
      )}

      {modal === "categories" && (
        <BulkCreateModal
          resource="categories"
          title={`Add service categories to ${group.name}`}
          intro="Each service you add here can be requested by staff in every unit that has a department in this group."
          columns={categoryColumns(groups, users, policies)}
          defaults={{ group: group.name }}
          onClose={() => setModal("none")}
          onDone={() => refetch()}
        />
      )}
    </div>
  );
}
