"use client";

import { apiActions } from "@/tools/axios";

type Headers = { headers: { Authorization: string } };

export type TriggerType =
  | "SLA_PCT"
  | "SLA_BREACH"
  | "AFTER_BREACH"
  | "AFTER_PREVIOUS"
  | "ON_CREATE"
  | "UNASSIGNED"
  | "NO_UPDATE";

export type RecipientRole =
  | "ASSIGNEE"
  | "HOD"
  | "SERVICE_LEAD"
  | "GROUP_MANAGER"
  | "UNIT_GM"
  | "MAILBOX"
  | "REQUESTER";

export interface PersonRef {
  reference: string;
  name: string;
  email: string;
}

export interface TierRecipient {
  kind: "ROLE" | "USER" | "EMAIL";
  role?: RecipientRole | "";
  user?: PersonRef | string | null;
  email?: string;
  send_as: "TO" | "CC";
  label?: string;
}

export interface EscalationTier {
  reference?: string | null;
  order?: number;
  trigger_type: TriggerType;
  trigger_value: number;
  priorities: string;
  escalate: boolean;
  set_priority: string;
  reassign_to: "" | "HOD" | "SERVICE_LEAD" | "USER";
  reassign_user?: PersonRef | string | null;
  note: string;
  message: string;
  recipients: TierRecipient[];
  description?: string;
}

export interface EscalationPolicy {
  id: string;
  reference: string;
  name: string;
  description: string;
  is_active: boolean;
  is_default: boolean;
  priorities: string;
  applies_to_manual: boolean;
  tiers: EscalationTier[];
  attached: { issues: string[]; services: string[]; departments: string[] };
  open_tickets: number;
  created_at: string;
  updated_at: string;
}

export type SavePolicyPayload = Pick<
  EscalationPolicy,
  "name" | "description" | "is_active" | "is_default" | "priorities" | "applies_to_manual"
> & { tiers: EscalationTier[] };

export type TimelineState = "fired" | "ready" | "waiting" | "later" | "skipped" | "paused" | "stopped";

export interface TimelineTier {
  order: number;
  trigger: string;
  state: TimelineState;
  due_at: string | null;
  fired_at: string | null;
  sent_to: string[];
  sent_cc: string[];
  actions: string[];
  note: string;
  removed?: boolean;
  policy_name?: string;
}

export interface EscalationTimeline {
  policy: { reference: string; name: string } | null;
  on_hold: boolean;
  sla_due_at: string;
  tiers: TimelineTier[];
}

export const TRIGGER_LABELS: Record<TriggerType, string> = {
  ON_CREATE: "When the ticket is raised",
  SLA_PCT: "% of SLA used",
  SLA_BREACH: "SLA breached",
  AFTER_BREACH: "Time after breach",
  AFTER_PREVIOUS: "Time after previous tier",
  UNASSIGNED: "Unassigned for",
  NO_UPDATE: "No update for",
};

export const TIMED_TRIGGERS: TriggerType[] = ["AFTER_BREACH", "AFTER_PREVIOUS", "UNASSIGNED", "NO_UPDATE"];

export const ROLE_LABELS: Record<RecipientRole, string> = {
  ASSIGNEE: "Assignee",
  HOD: "Head of department",
  SERVICE_LEAD: "Service lead",
  GROUP_MANAGER: "Group manager",
  UNIT_GM: "Unit GM",
  MAILBOX: "Department mailbox",
  REQUESTER: "Requester",
};

export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;

const BASE = "/api/v1/escalations/policies/";

export const getPolicies = async (headers: Headers): Promise<EscalationPolicy[]> => {
  const res = await apiActions.get(BASE, headers);
  return res.data.results ?? res.data;
};

export const getPolicy = async (reference: string, headers: Headers): Promise<EscalationPolicy> => {
  const res = await apiActions.get(`${BASE}${reference}/`, headers);
  return res.data;
};

export const createPolicy = async (data: SavePolicyPayload, headers: Headers): Promise<EscalationPolicy> => {
  const res = await apiActions.post(BASE, data, headers);
  return res.data;
};

export const updatePolicy = async (
  reference: string,
  data: Partial<SavePolicyPayload>,
  headers: Headers
): Promise<EscalationPolicy> => {
  const res = await apiActions.patch(`${BASE}${reference}/`, data, headers);
  return res.data;
};

export const deactivatePolicy = async (reference: string, headers: Headers): Promise<void> => {
  await apiActions.delete(`${BASE}${reference}/`, headers);
};

export const copyPolicy = async (reference: string, headers: Headers): Promise<EscalationPolicy> => {
  const res = await apiActions.post(`${BASE}${reference}/copy/`, {}, headers);
  return res.data;
};

export const previewPolicy = async (
  reference: string,
  ticket: string,
  headers: Headers
): Promise<EscalationTimeline> => {
  const res = await apiActions.get(`${BASE}${reference}/preview/?ticket=${encodeURIComponent(ticket)}`, headers);
  return res.data;
};

export const getTicketEscalations = async (ticketRef: string, headers: Headers): Promise<EscalationTimeline> => {
  const res = await apiActions.get(`/api/v1/tickets/${ticketRef}/escalations/`, headers);
  return res.data;
};

/** Strip read-only fields and turn people into references before saving. */
export function toPayloadTier(tier: EscalationTier): EscalationTier {
  const ref = (p: PersonRef | string | null | undefined) =>
    p == null || p === "" ? null : typeof p === "string" ? p : p.reference;
  return {
    reference: tier.reference || null,
    trigger_type: tier.trigger_type,
    trigger_value: Number(tier.trigger_value) || 0,
    priorities: tier.priorities || "",
    escalate: tier.escalate,
    set_priority: tier.set_priority || "",
    reassign_to: tier.reassign_to || "",
    reassign_user: tier.reassign_to === "USER" ? ref(tier.reassign_user) : null,
    note: tier.note || "",
    message: tier.message || "",
    recipients: tier.recipients.map((r) => ({
      kind: r.kind,
      role: r.kind === "ROLE" ? r.role : "",
      user: r.kind === "USER" ? ref(r.user) : null,
      email: r.kind === "EMAIL" ? r.email : "",
      send_as: r.send_as,
    })),
  };
}

export function formatMinutes(minutes: number): string {
  if (minutes && minutes % 1440 === 0) return `${minutes / 1440} day${minutes === 1440 ? "" : "s"}`;
  if (minutes && minutes % 60 === 0) return `${minutes / 60} hour${minutes === 60 ? "" : "s"}`;
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}
