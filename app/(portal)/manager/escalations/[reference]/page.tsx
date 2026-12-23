"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { useFetchPolicy, usePolicyPreview, useSavePolicy } from "@/hooks/escalations/actions";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import {
  EscalationPolicy,
  EscalationTier,
  PRIORITIES,
  PersonRef,
  ROLE_LABELS,
  RecipientRole,
  SavePolicyPayload,
  TIMED_TRIGGERS,
  TRIGGER_LABELS,
  TierRecipient,
  TriggerType,
  toPayloadTier,
} from "@/services/escalations";
import EscalationTimelineList from "@/components/escalations/Timeline";
import { ArrowLeft, ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2, X, Search } from "lucide-react";

type Unit = "minutes" | "hours" | "days";
const UNIT_MINUTES: Record<Unit, number> = { minutes: 1, hours: 60, days: 1440 };

const unitFor = (minutes: number): Unit =>
  minutes && minutes % 1440 === 0 ? "days" : minutes && minutes % 60 === 0 ? "hours" : "minutes";

const newTier = (trigger: TriggerType = "SLA_BREACH"): EscalationTier => ({
  reference: null,
  trigger_type: trigger,
  trigger_value: trigger === "SLA_PCT" ? 75 : TIMED_TRIGGERS.includes(trigger) ? 60 : 0,
  priorities: "",
  escalate: false,
  set_priority: "",
  reassign_to: "",
  reassign_user: null,
  note: "",
  message: "",
  recipients: [{ kind: "ROLE", role: "HOD", send_as: "TO" }],
});

const emptyPolicy: SavePolicyPayload = {
  name: "",
  description: "",
  is_active: true,
  is_default: false,
  priorities: "",
  applies_to_manual: true,
  tiers: [newTier("SLA_PCT"), { ...newTier("SLA_BREACH"), escalate: true }],
};

const splitPriorities = (value: string) =>
  value
    .split(",")
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);

const toggleIn = (value: string, item: string) => {
  const list = splitPriorities(value);
  const next = list.includes(item) ? list.filter((p) => p !== item) : [...list, item];
  return PRIORITIES.filter((p) => next.includes(p)).join(", ");
};

function flattenErrors(data: unknown, prefix = ""): string[] {
  if (data == null) return [];
  if (typeof data === "string") return [prefix ? `${prefix}: ${data}` : data];
  if (Array.isArray(data)) {
    return data.flatMap((item, i) =>
      typeof item === "string" ? flattenErrors(item, prefix) : flattenErrors(item, `${prefix}${prefix ? " " : ""}${i + 1}`)
    );
  }
  if (typeof data === "object") {
    return Object.entries(data as Record<string, unknown>).flatMap(([key, value]) => {
      const label = key === "tiers" ? "Tier" : key === "recipients" ? "recipient" : key.replace(/_/g, " ");
      return flattenErrors(value, `${prefix}${prefix ? " · " : ""}${label}`);
    });
  }
  return [];
}

const personLabel = (p: PersonRef | string | null | undefined) =>
  p == null ? "" : typeof p === "string" ? p : `${p.name} (${p.email})`;

export default function EscalationPolicyPage() {
  const params = useParams();
  const reference = String(params.reference || "");
  const isNew = reference === "new";
  const { data: session } = useSession();
  const isAdmin = Boolean(session?.user?.is_admin || session?.user?.is_superuser);
  const { data: policy, isLoading, error } = useFetchPolicy(reference);

  if (!isNew && isLoading) {
    return (
      <div className="p-12 text-center text-gray-500">
        <Loader2 className="w-6 h-6 animate-spin text-primary-blue mx-auto mb-2" />
        <p className="text-xs">Loading policy...</p>
      </div>
    );
  }
  if (!isNew && (error || !policy)) {
    return (
      <div className="p-8 text-center text-sm text-primary-red bg-white border border-gray-200 rounded">
        This policy could not be loaded.{" "}
        <Link href="/manager/escalations" className="underline">
          Back to policies
        </Link>
      </div>
    );
  }
  if (isNew && !isAdmin) {
    return <div className="p-8 text-sm text-gray-600">Only administrators can create escalation policies.</div>;
  }
  // Keyed so the form starts fresh from each saved version
  return (
    <PolicyForm
      key={policy ? `${policy.reference}-${policy.updated_at}` : "new"}
      reference={reference}
      policy={isNew ? undefined : policy}
      isAdmin={isAdmin}
    />
  );
}

function PolicyForm({
  reference,
  policy,
  isAdmin,
}: {
  reference: string;
  policy?: EscalationPolicy;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const isNew = !policy;
  const readOnly = !isAdmin;
  const { data: employees } = useFetchEmployees();
  const save = useSavePolicy();

  const source = policy ?? emptyPolicy;
  const [form, setForm] = useState<SavePolicyPayload>(() => ({
    name: source.name,
    description: source.description,
    is_active: source.is_active,
    is_default: source.is_default,
    priorities: source.priorities,
    applies_to_manual: source.applies_to_manual,
    tiers: source.tiers.map((t) => ({ ...t, recipients: t.recipients.map((r) => ({ ...r })) })),
  }));
  const [units, setUnits] = useState<Unit[]>(() => source.tiers.map((t) => unitFor(t.trigger_value)));
  const [errors, setErrors] = useState<string[]>([]);
  const [ticketInput, setTicketInput] = useState("");
  const [previewTicket, setPreviewTicket] = useState("");
  const preview = usePolicyPreview(isNew ? "" : reference, previewTicket);

  const people = useMemo(
    () =>
      (employees ?? [])
        .filter((e) => e.is_active)
        .map((e) => ({
          reference: e.reference,
          email: e.email,
          name: `${e.first_name} ${e.last_name}`.trim() || e.email,
        })),
    [employees]
  );
  const findPerson = (text: string): PersonRef | null => {
    const value = text.trim().toLowerCase();
    return (
      people.find((p) => p.email.toLowerCase() === value || `${p.name} (${p.email})`.toLowerCase() === value) ??
      null
    );
  };

  const setTier = (index: number, patch: Partial<EscalationTier>) =>
    setForm((f) => ({ ...f, tiers: f.tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)) }));

  const moveTier = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= form.tiers.length) return;
    const swap = <T,>(list: T[]) => {
      const next = [...list];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    };
    setForm((f) => ({ ...f, tiers: swap(f.tiers) }));
    setUnits((u) => swap(u));
  };

  const removeTier = (index: number) => {
    setForm((f) => ({ ...f, tiers: f.tiers.filter((_, i) => i !== index) }));
    setUnits((u) => u.filter((_, i) => i !== index));
  };

  const addTier = () => {
    const previous = form.tiers[form.tiers.length - 1];
    const trigger: TriggerType = previous ? "AFTER_PREVIOUS" : "SLA_PCT";
    setForm((f) => ({ ...f, tiers: [...f.tiers, newTier(trigger)] }));
    setUnits((u) => [...u, "hours"]);
  };

  const setRecipient = (tierIndex: number, rIndex: number, patch: Partial<TierRecipient>) =>
    setTier(tierIndex, {
      recipients: form.tiers[tierIndex].recipients.map((r, i) => (i === rIndex ? { ...r, ...patch } : r)),
    });

  const onSave = async () => {
    setErrors([]);
    const local: string[] = [];
    if (!form.name.trim()) local.push("Give the policy a name.");
    if (!form.tiers.length) local.push("Add at least one tier.");
    form.tiers.forEach((t, i) => {
      t.recipients.forEach((r) => {
        if (r.kind === "USER" && !r.user) local.push(`Tier ${i + 1}: pick a person from the list.`);
        if (r.kind === "EMAIL" && !r.email) local.push(`Tier ${i + 1}: enter an email address.`);
      });
      if (t.reassign_to === "USER" && !t.reassign_user) local.push(`Tier ${i + 1}: pick who to reassign to.`);
    });
    if (local.length) {
      setErrors(local);
      return;
    }
    try {
      const saved = await save.mutateAsync({
        reference: isNew ? undefined : reference,
        data: { ...form, tiers: form.tiers.map(toPayloadTier) },
      });
      toast.success("Policy saved");
      if (isNew) router.replace(`/manager/escalations/${saved.reference}`);
    } catch (e: unknown) {
      const data = (e as { response?: { data?: unknown } })?.response?.data;
      setErrors(flattenErrors(data).length ? flattenErrors(data) : ["Could not save the policy."]);
    }
  };

  const input =
    "w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-blue focus:border-primary-blue disabled:bg-gray-50 disabled:text-gray-600";

  return (
    <div className="space-y-5 pb-16">
      <datalist id="policy-people">
        {people.map((p) => (
          <option key={p.reference} value={`${p.name} (${p.email})`} />
        ))}
      </datalist>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link href="/manager/escalations" className="text-xs text-gray-500 hover:text-primary-blue inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Escalation policies
          </Link>
          <h1 className="text-xl font-semibold text-gray-900 mt-1">
            {isNew ? "New escalation policy" : form.name || "Escalation policy"}
          </h1>
        </div>
        {!readOnly && (
          <button
            onClick={onSave}
            disabled={save.isPending}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary-blue hover:bg-primary-blue/95 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
          >
            {save.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save policy
          </button>
        )}
      </div>

      {readOnly && (
        <p className="text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded px-3 py-2">
          You can view this policy. Only administrators can change it.
        </p>
      )}

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-primary-red text-xs rounded px-3 py-2 space-y-0.5">
          {errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          {/* Policy settings */}
          <section className="bg-white border border-gray-200 rounded shadow-sm p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-gray-700">Name</span>
                <input
                  className={input}
                  value={form.name}
                  disabled={readOnly}
                  placeholder="e.g. Payroll, strict"
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-gray-700">Description</span>
                <input
                  className={input}
                  value={form.description}
                  disabled={readOnly}
                  placeholder="What it is for"
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>
            </div>
            <div>
              <span className="text-xs font-semibold text-gray-700">Covers priorities</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {PRIORITIES.map((p) => {
                  const on = splitPriorities(form.priorities).includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      disabled={readOnly || form.is_default}
                      onClick={() => setForm({ ...form, priorities: toggleIn(form.priorities, p) })}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                        on ? "bg-primary-blue text-white border-primary-blue" : "bg-white text-gray-600 border-gray-200"
                      } disabled:opacity-60`}
                    >
                      {p.charAt(0) + p.slice(1).toLowerCase()}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-gray-400 mt-1">
                {form.priorities
                  ? "Tickets of other priorities fall through to the next policy (service, department or default)."
                  : "None picked means every priority."}
              </p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-gray-700">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.applies_to_manual}
                  disabled={readOnly}
                  onChange={(e) => setForm({ ...form, applies_to_manual: e.target.checked })}
                />
                &quot;After breach&quot; tiers also count from a manual escalation
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_default}
                  disabled={readOnly || Boolean(policy?.is_default)}
                  onChange={(e) => setForm({ ...form, is_default: e.target.checked, priorities: e.target.checked ? "" : form.priorities })}
                />
                Default policy (used for everything without its own policy)
              </label>
              {!policy?.is_default && (
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    disabled={readOnly}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  On
                </label>
              )}
            </div>
          </section>

          {/* Tiers */}
          {form.tiers.map((tier, index) => {
            const timed = TIMED_TRIGGERS.includes(tier.trigger_type);
            const unit = units[index] ?? unitFor(tier.trigger_value);
            return (
              <section key={tier.reference || `new-${index}`} className="bg-white border border-gray-200 rounded shadow-sm">
                <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-manager-orange/10 text-manager-orange flex items-center justify-center text-xs">
                      {index + 1}
                    </span>
                    Tier {index + 1}
                  </h2>
                  {!readOnly && (
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveTier(index, -1)} disabled={index === 0} className="p-1 rounded hover:bg-gray-100 disabled:opacity-30" title="Move up">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => moveTier(index, 1)} disabled={index === form.tiers.length - 1} className="p-1 rounded hover:bg-gray-100 disabled:opacity-30" title="Move down">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => removeTier(index)} className="p-1 rounded hover:bg-red-50 text-gray-500 hover:text-primary-red" title="Remove tier">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 space-y-4">
                  {/* Trigger */}
                  <div>
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">When</span>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <select
                        className={`${input} w-56`}
                        value={tier.trigger_type}
                        disabled={readOnly}
                        onChange={(e) => {
                          const trigger = e.target.value as TriggerType;
                          const value = trigger === "SLA_PCT" ? 75 : TIMED_TRIGGERS.includes(trigger) ? 60 : 0;
                          setTier(index, { trigger_type: trigger, trigger_value: value });
                          setUnits((u) => u.map((x, i) => (i === index ? "hours" : x)));
                        }}
                      >
                        {(Object.keys(TRIGGER_LABELS) as TriggerType[]).map((t) => (
                          <option key={t} value={t}>
                            {TRIGGER_LABELS[t]}
                          </option>
                        ))}
                      </select>
                      {tier.trigger_type === "SLA_PCT" && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={100}
                            className={`${input} w-20`}
                            value={tier.trigger_value}
                            disabled={readOnly}
                            onChange={(e) => setTier(index, { trigger_value: Number(e.target.value) })}
                          />
                          <span className="text-xs text-gray-500">%</span>
                        </div>
                      )}
                      {timed && (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            className={`${input} w-20`}
                            value={Math.round((tier.trigger_value / UNIT_MINUTES[unit]) * 100) / 100}
                            disabled={readOnly}
                            onChange={(e) =>
                              setTier(index, { trigger_value: Math.round(Number(e.target.value) * UNIT_MINUTES[unit]) })
                            }
                          />
                          <select
                            className={`${input} w-24`}
                            value={unit}
                            disabled={readOnly}
                            onChange={(e) => {
                              const next = e.target.value as Unit;
                              const amount = tier.trigger_value / UNIT_MINUTES[unit];
                              setUnits((u) => u.map((x, i) => (i === index ? next : x)));
                              setTier(index, { trigger_value: Math.max(1, Math.round(amount * UNIT_MINUTES[next])) });
                            }}
                          >
                            <option value="minutes">minutes</option>
                            <option value="hours">hours</option>
                            <option value="days">days</option>
                          </select>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-[11px] text-gray-500">Only for:</span>
                      {PRIORITIES.map((p) => {
                        const on = splitPriorities(tier.priorities).includes(p);
                        return (
                          <button
                            key={p}
                            type="button"
                            disabled={readOnly}
                            onClick={() => setTier(index, { priorities: toggleIn(tier.priorities, p) })}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                              on ? "bg-amber-500 text-white border-amber-500" : "bg-white text-gray-500 border-gray-200"
                            } disabled:opacity-60`}
                          >
                            {p.charAt(0) + p.slice(1).toLowerCase()}
                          </button>
                        );
                      })}
                      <span className="text-[11px] text-gray-400">{tier.priorities ? "" : "(all priorities)"}</span>
                    </div>
                  </div>

                  {/* Recipients */}
                  <div>
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Who is emailed</span>
                    <div className="space-y-1.5 mt-1">
                      {tier.recipients.map((r, rIndex) => (
                        <div key={rIndex} className="flex flex-wrap items-center gap-1.5">
                          <select
                            className={`${input} w-20`}
                            value={r.send_as}
                            disabled={readOnly}
                            onChange={(e) => setRecipient(index, rIndex, { send_as: e.target.value as "TO" | "CC" })}
                          >
                            <option value="TO">To</option>
                            <option value="CC">CC</option>
                          </select>
                          <select
                            className={`${input} w-32`}
                            value={r.kind}
                            disabled={readOnly}
                            onChange={(e) =>
                              setRecipient(index, rIndex, {
                                kind: e.target.value as TierRecipient["kind"],
                                role: e.target.value === "ROLE" ? "HOD" : "",
                                user: null,
                                email: "",
                                label: undefined,
                              })
                            }
                          >
                            <option value="ROLE">A role</option>
                            <option value="USER">A person</option>
                            <option value="EMAIL">An address</option>
                          </select>
                          {r.kind === "ROLE" && (
                            <select
                              className={`${input} w-48`}
                              value={r.role || ""}
                              disabled={readOnly}
                              onChange={(e) => setRecipient(index, rIndex, { role: e.target.value as RecipientRole, label: undefined })}
                            >
                              {(Object.keys(ROLE_LABELS) as RecipientRole[]).map((role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </option>
                              ))}
                            </select>
                          )}
                          {r.kind === "USER" && (
                            <input
                              list="policy-people"
                              className={`${input} w-72`}
                              defaultValue={personLabel(r.user)}
                              disabled={readOnly}
                              placeholder="Type a name or email"
                              onChange={(e) => setRecipient(index, rIndex, { user: findPerson(e.target.value), label: undefined })}
                            />
                          )}
                          {r.kind === "EMAIL" && (
                            <input
                              type="email"
                              className={`${input} w-64`}
                              value={r.email || ""}
                              disabled={readOnly}
                              placeholder="name@tamarind.co.ke"
                              onChange={(e) => setRecipient(index, rIndex, { email: e.target.value })}
                            />
                          )}
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={() => setTier(index, { recipients: tier.recipients.filter((_, i) => i !== rIndex) })}
                              className="p-1 rounded text-gray-400 hover:text-primary-red hover:bg-red-50"
                              title="Remove"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() =>
                            setTier(index, {
                              recipients: [...tier.recipients, { kind: "ROLE", role: "SERVICE_LEAD", send_as: "TO" }],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary-blue hover:underline"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add someone
                        </button>
                      )}
                      {tier.recipients.some((r) => r.kind === "ROLE" && r.role === "REQUESTER") && (
                        <p className="text-[11px] text-gray-400">The requester gets a short, friendly notice, not the staff email.</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div>
                    <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">What changes on the ticket</span>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-1 text-xs text-gray-700">
                      <label className="inline-flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={tier.escalate}
                          disabled={readOnly}
                          onChange={(e) => setTier(index, { escalate: e.target.checked })}
                        />
                        Mark escalated
                      </label>
                      <label className="inline-flex items-center gap-2">
                        Raise priority to
                        <select
                          className={`${input} w-28`}
                          value={tier.set_priority}
                          disabled={readOnly}
                          onChange={(e) => setTier(index, { set_priority: e.target.value })}
                        >
                          <option value="">No change</option>
                          {PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {p.charAt(0) + p.slice(1).toLowerCase()}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-2">
                        Reassign to
                        <select
                          className={`${input} w-40`}
                          value={tier.reassign_to}
                          disabled={readOnly}
                          onChange={(e) =>
                            setTier(index, { reassign_to: e.target.value as EscalationTier["reassign_to"], reassign_user: null })
                          }
                        >
                          <option value="">No change</option>
                          <option value="HOD">Head of department</option>
                          <option value="SERVICE_LEAD">Service lead</option>
                          <option value="USER">A named person</option>
                        </select>
                      </label>
                      {tier.reassign_to === "USER" && (
                        <input
                          list="policy-people"
                          className={`${input} w-72`}
                          defaultValue={personLabel(tier.reassign_user)}
                          disabled={readOnly}
                          placeholder="Type a name or email"
                          onChange={(e) => setTier(index, { reassign_user: findPerson(e.target.value) })}
                        />
                      )}
                    </div>
                  </div>

                  {/* Message */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Line added to the email</span>
                      <textarea
                        rows={2}
                        className={input}
                        value={tier.message}
                        disabled={readOnly}
                        placeholder="e.g. Please call the requester today."
                        onChange={(e) => setTier(index, { message: e.target.value })}
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Note on the ticket timeline</span>
                      <textarea
                        rows={2}
                        className={input}
                        value={tier.note}
                        disabled={readOnly}
                        placeholder="Optional"
                        onChange={(e) => setTier(index, { note: e.target.value })}
                      />
                    </label>
                  </div>
                </div>
              </section>
            );
          })}

          {!readOnly && (
            <button
              type="button"
              onClick={addTier}
              className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded text-sm font-semibold text-gray-600 hover:border-primary-blue hover:text-primary-blue inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Add tier
            </button>
          )}
        </div>

        {/* Side panel */}
        <div className="space-y-5">
          <section className="bg-white border border-gray-200 rounded shadow-sm p-4 text-xs text-gray-600 space-y-2">
            <h2 className="text-sm font-semibold text-gray-900">How tiers run</h2>
            <p>Tiers are checked every few minutes and each fires once per ticket.</p>
            <p>SLA and time tiers go in order: a tier never fires before the one above it.</p>
            <p>&quot;Unassigned for&quot; and &quot;No update for&quot; tiers don&apos;t hold up the tiers after them.</p>
            <p>The SLA clock, and every tier with it, stops while a ticket is on hold.</p>
          </section>

          {!isNew && policy && (
            <section className="bg-white border border-gray-200 rounded shadow-sm p-4 text-xs text-gray-600 space-y-1.5">
              <h2 className="text-sm font-semibold text-gray-900">Where it applies</h2>
              {policy.is_default && <p>Every ticket whose issue, service and department have no policy.</p>}
              {policy.attached.issues.length > 0 && <p>Issues: {policy.attached.issues.join(", ")}</p>}
              {policy.attached.services.length > 0 && <p>Services: {policy.attached.services.join(", ")}</p>}
              {policy.attached.departments.length > 0 && <p>Departments: {policy.attached.departments.join(", ")}</p>}
              {!policy.is_default &&
                !policy.attached.issues.length &&
                !policy.attached.services.length &&
                !policy.attached.departments.length && (
                  <p>Not attached yet. Pick it on an issue, service or department to use it.</p>
                )}
              <p className="text-gray-400">{policy.open_tickets} open tickets use it now.</p>
            </section>
          )}

          {!isNew && (
            <section className="bg-white border border-gray-200 rounded shadow-sm">
              <div className="px-4 py-3 border-b border-gray-100">
                <h2 className="text-sm font-semibold text-gray-900">Try it on a ticket</h2>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Shows what this policy (as last saved) has done or would do. Nothing is sent.
                </p>
              </div>
              <form
                className="p-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  setPreviewTicket(ticketInput.trim());
                }}
              >
                <input
                  className={input}
                  value={ticketInput}
                  placeholder="Ticket number, e.g. TML-TREE-IT-2026-0001"
                  onChange={(e) => setTicketInput(e.target.value)}
                />
                <button type="submit" className="px-2.5 rounded bg-primary-blue text-white" title="Preview">
                  <Search className="w-3.5 h-3.5" />
                </button>
              </form>
              {previewTicket &&
                (preview.isLoading ? (
                  <p className="px-4 pb-4 text-xs text-gray-500">Checking...</p>
                ) : preview.error ? (
                  <p className="px-4 pb-4 text-xs text-primary-red">No open ticket found with that number.</p>
                ) : preview.data ? (
                  <EscalationTimelineList timeline={preview.data} />
                ) : null)}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
