"use client";

import { apiActions } from "@/tools/axios";
import { Group } from "./groups";
import { Department } from "./departments";

type AuthHeaders = { headers: { Authorization: string } };

export interface PersonRef {
  name: string;
  email: string;
}

export interface TicketStats {
  open: number;
  in_progress: number;
  on_hold: number;
  unassigned: number;
  escalated: number;
  overdue: number;
  raised_30d: number;
  resolved_30d: number;
  avg_resolution_hours_30d: number | null;
}

export interface RecentTicket {
  reference: string;
  ticket_number: string;
  subject: string;
  issue_name: string | null;
  status: string;
  priority: string;
  is_escalated: boolean;
  requester_name: string | null;
  assigned_to_name: string | null;
  department_name: string | null;
  unit_name: string | null;
  created_at: string;
}

export interface ServiceRow {
  reference: string;
  name: string;
  code: string;
  lead: PersonRef | null;
  issues_count: number;
  open_tickets: number;
  is_active?: boolean;
  escalation_policy?: string | null;
}

export interface GroupOverview {
  group: Group;
  manager: PersonRef | null;
  stats: TicketStats & {
    departments: number;
    units_covered: number;
    units_total: number;
    categories: number;
    issues: number;
  };
  departments: {
    reference: string;
    name: string;
    code: string;
    unit_name: string;
    unit_reference: string;
    hod: PersonRef | null;
    email: string | null;
    technicians: number;
    open_tickets: number;
  }[];
  units_without_department: { reference: string; name: string; code: string }[];
  categories: ServiceRow[];
  recent_tickets: RecentTicket[];
}

export interface TeamMember {
  name: string;
  email: string;
  roles: string[];
  is_active: boolean;
  gets_new_tickets: boolean;
  open_tickets: number;
  home_department: boolean;
}

export interface PolicySummary {
  reference: string;
  name: string;
  is_default: boolean;
  priorities: string;
  tiers: {
    order: number;
    trigger: string;
    to: string[];
    cc: string[];
    escalate: boolean;
    set_priority: string | null;
    reassign_to: string | null;
  }[];
}

export interface DepartmentOverview {
  department: Department & { supervisor_name?: string | null };
  unit: { reference: string; name: string; code: string };
  group: { reference: string; name: string; code: string; manager: PersonRef | null } | null;
  hod: PersonRef | null;
  stats: TicketStats;
  team: TeamMember[];
  services: ServiceRow[];
  escalation: {
    source: "department" | "default" | "none";
    policy: PolicySummary | null;
    service_overrides: { service: string; policy: string }[];
  };
  warnings: string[];
  recent_tickets: RecentTicket[];
}

export const getGroupOverview = async (reference: string, headers: AuthHeaders): Promise<GroupOverview> => {
  const res = await apiActions.get(`/api/v1/groups/${reference}/overview/`, headers);
  return res.data;
};

export const getDepartmentOverview = async (
  reference: string,
  headers: AuthHeaders
): Promise<DepartmentOverview> => {
  const res = await apiActions.get(`/api/v1/departments/${reference}/overview/`, headers);
  return res.data;
};

// ---- Bulk create -------------------------------------------------------

export type BulkResource = "units" | "departments" | "categories" | "issues";

export interface BulkRowError {
  row: number;
  errors: Record<string, string>;
}

export interface BulkCreateResult {
  created: number;
  items: unknown[];
}

export const bulkCreate = async (
  resource: BulkResource,
  items: Record<string, string>[],
  headers: AuthHeaders
): Promise<BulkCreateResult> => {
  const res = await apiActions.post(`/api/v1/${resource}/bulk/`, { items }, headers);
  return res.data;
};
