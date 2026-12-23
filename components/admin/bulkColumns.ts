import { BulkColumn } from "./BulkCreateModal";

type Named = { name: string; code: string };
type Person = { email: string; first_name?: string; last_name?: string };

const named = (rows?: Named[]) => (rows || []).map((r) => ({ value: r.name, label: `${r.name} (${r.code})` }));
const people = (rows?: Person[]) =>
  (rows || []).map((u) => ({ value: u.email, label: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email }));

type Policy = { name: string; is_active: boolean };

const policyColumn = (policies?: Policy[]): BulkColumn[] =>
  policies
    ? [
        {
          key: "escalation_policy",
          label: "Escalation policy",
          type: "list",
          options: policies.filter((p) => p.is_active).map((p) => ({ value: p.name, label: p.name })),
          placeholder: "Inherit",
          width: "14%",
        },
      ]
    : [];

export const PRIORITY_OPTIONS = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

export function unitColumns(): BulkColumn[] {
  return [
    { key: "name", label: "Unit name", required: true, placeholder: "Tamarind Mombasa", width: "22%" },
    { key: "code", label: "Code", placeholder: "Auto", width: "12%" },
    { key: "location", label: "Location", placeholder: "Mombasa", width: "18%" },
    { key: "email", label: "Email", type: "email", width: "22%" },
    { key: "phone", label: "Phone", width: "14%" },
  ];
}

export function departmentColumns(units?: Named[], groups?: Named[], users?: Person[], policies?: Policy[]): BulkColumn[] {
  return [
    { key: "unit", label: "Unit", required: true, type: "list", options: named(units), placeholder: "Name or code", width: "17%" },
    { key: "name", label: "Department name", required: true, placeholder: "ICT", width: "17%" },
    { key: "group", label: "Functional group", type: "list", options: named(groups), placeholder: "e.g. Group ICT", width: "17%" },
    { key: "supervisor", label: "HOD email", type: "list", options: people(users), width: "19%" },
    { key: "email", label: "Mailbox", type: "email", placeholder: "ict@unit.co.ke", width: "18%" },
    ...policyColumn(policies),
    { key: "code", label: "Code", placeholder: "Auto", width: "10%" },
  ];
}

export function categoryColumns(groups?: Named[], users?: Person[], policies?: Policy[]): BulkColumn[] {
  return [
    { key: "group", label: "Functional group", required: true, type: "list", options: named(groups), width: "20%" },
    { key: "name", label: "Service name", required: true, placeholder: "MC", width: "20%" },
    { key: "description", label: "Description", width: "26%" },
    { key: "supervisor", label: "Service lead email", type: "list", options: people(users), width: "22%" },
    ...policyColumn(policies),
    { key: "code", label: "Code", placeholder: "Auto", width: "10%" },
  ];
}

export function issueColumns(categories?: (Named & { group_name?: string | null })[], policies?: Policy[]): BulkColumn[] {
  const options = (categories || []).map((c) => ({
    value: c.code,
    label: `${c.name}${c.group_name ? ` · ${c.group_name}` : ""}`,
  }));
  return [
    { key: "category", label: "Service (code or name)", required: true, type: "list", options, width: "20%" },
    { key: "name", label: "Issue name", required: true, placeholder: "Printer not working", width: "22%" },
    { key: "default_priority", label: "Priority", type: "select", options: PRIORITY_OPTIONS, placeholder: "Medium", width: "12%" },
    { key: "sla_hours", label: "SLA hours", type: "number", placeholder: "24", width: "10%" },
    { key: "description", label: "Description", width: "24%" },
    ...policyColumn(policies),
    { key: "code", label: "Code", placeholder: "Auto", width: "10%" },
  ];
}
