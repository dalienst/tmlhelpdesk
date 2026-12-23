import { EscalationTier, ROLE_LABELS, RecipientRole } from "@/services/escalations";

export function recipientSummary(tier: EscalationTier) {
  const label = (r: EscalationTier["recipients"][number]) =>
    r.label ||
    (r.kind === "ROLE" ? ROLE_LABELS[r.role as RecipientRole] : r.kind === "EMAIL" ? r.email : "Person");
  const to = tier.recipients.filter((r) => r.send_as === "TO").map(label);
  const cc = tier.recipients.filter((r) => r.send_as === "CC").map(label);
  return [to.join(", "), cc.length ? `cc ${cc.join(", ")}` : ""].filter(Boolean).join("; ");
}

export function actionSummary(tier: EscalationTier) {
  const out: string[] = [];
  if (tier.escalate) out.push("mark escalated");
  if (tier.set_priority) out.push(`raise to ${tier.set_priority.toLowerCase()}`);
  if (tier.reassign_to === "HOD") out.push("reassign to HOD");
  if (tier.reassign_to === "SERVICE_LEAD") out.push("reassign to service lead");
  if (tier.reassign_to === "USER") out.push("reassign to a named person");
  return out.join(", ");
}
