"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { useCopyPolicy, useFetchPolicies, useSetPolicyActive } from "@/hooks/escalations/actions";
import { EscalationPolicy } from "@/services/escalations";
import { actionSummary, recipientSummary } from "@/components/escalations/summary";
import { ShieldAlert, Plus, Copy, Loader2, Pencil, Eye, Power, Layers } from "lucide-react";

function attachedSummary(policy: EscalationPolicy) {
  const parts: string[] = [];
  const { issues, services, departments } = policy.attached;
  if (issues.length) parts.push(`${issues.length} issue${issues.length === 1 ? "" : "s"}`);
  if (services.length) parts.push(`${services.length} service${services.length === 1 ? "" : "s"}`);
  if (departments.length) parts.push(`${departments.length} department${departments.length === 1 ? "" : "s"}`);
  return parts;
}

export default function EscalationPoliciesPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = Boolean(session?.user?.is_admin || session?.user?.is_superuser);
  const { data: policies, isLoading, error } = useFetchPolicies();
  const copy = useCopyPolicy();
  const setActive = useSetPolicyActive();

  const onCopy = async (policy: EscalationPolicy) => {
    try {
      const created = await copy.mutateAsync(policy.reference);
      toast.success(`Created "${created.name}"`);
      router.push(`/manager/escalations/${created.reference}`);
    } catch {
      toast.error("Could not copy the policy.");
    }
  };

  const onToggle = async (policy: EscalationPolicy) => {
    try {
      await setActive.mutateAsync({ reference: policy.reference, active: !policy.is_active });
      toast.success(policy.is_active ? "Policy switched off" : "Policy switched on");
    } catch (e: unknown) {
      const detail = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast.error(detail || "Could not change the policy.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-manager-orange" />
            Escalation policies
          </h1>
          <p className="text-xs text-gray-500 mt-1 max-w-2xl">
            Each policy is a list of tiers: when a tier&apos;s trigger is reached, its people are emailed and its
            actions run. Attach a policy to an issue, a service or a department; the most specific one wins, and
            anything without one uses the default.
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/manager/escalations/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary-blue hover:bg-primary-blue/95 text-white text-sm font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New policy
          </Link>
        )}
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-gray-500">
          <Loader2 className="w-6 h-6 animate-spin text-primary-blue mx-auto mb-2" />
          <p className="text-xs">Loading policies...</p>
        </div>
      ) : error ? (
        <div className="p-8 text-center text-primary-red text-sm bg-white border border-gray-200 rounded">
          Could not load escalation policies. Only leads and administrators can see them.
        </div>
      ) : !policies?.length ? (
        <div className="p-12 text-center bg-white rounded border border-gray-200">
          <Layers className="w-10 h-10 mx-auto text-gray-300 mb-2" />
          <p className="text-sm font-semibold text-gray-700">No policies yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {policies.map((policy) => (
            <div
              key={policy.reference}
              className={`bg-white border rounded shadow-sm ${
                policy.is_active ? "border-gray-200" : "border-dashed border-gray-300 opacity-75"
              }`}
            >
              <div className="px-4 py-3 border-b border-gray-100 flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <Link
                      href={`/manager/escalations/${policy.reference}`}
                      className="text-sm font-semibold text-gray-900 hover:text-primary-blue hover:underline"
                    >
                      {policy.name}
                    </Link>
                    {policy.is_default && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary-blue/10 text-primary-blue border border-primary-blue/20">
                        Default
                      </span>
                    )}
                    {!policy.is_active && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-200">
                        Off
                      </span>
                    )}
                    {policy.priorities && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                        Only {policy.priorities.toLowerCase()}
                      </span>
                    )}
                  </div>
                  {policy.description && <p className="text-xs text-gray-500 mt-0.5">{policy.description}</p>}
                  <p className="text-[11px] text-gray-400 mt-1">
                    {policy.is_default ? "Used for everything without its own policy" : null}
                    {policy.is_default && attachedSummary(policy).length ? ". Also attached to " : null}
                    {!policy.is_default && (attachedSummary(policy).length ? "Attached to " : "Not attached yet")}
                    {attachedSummary(policy).join(", ")}
                    {" · "}
                    {policy.open_tickets} open ticket{policy.open_tickets === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/manager/escalations/${policy.reference}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    {isAdmin ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {isAdmin ? "Edit" : "View"}
                  </Link>
                  {isAdmin && (
                    <>
                      <button
                        onClick={() => onCopy(policy)}
                        disabled={copy.isPending}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                      {!policy.is_default && (
                        <button
                          onClick={() => onToggle(policy)}
                          disabled={setActive.isPending}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          <Power className="w-3.5 h-3.5" />
                          {policy.is_active ? "Switch off" : "Switch on"}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
              <ol className="divide-y divide-gray-50">
                {policy.tiers.map((tier, i) => (
                  <li key={tier.reference || i} className="px-4 py-2 flex items-start gap-3 text-xs">
                    <span className="w-5 h-5 rounded-full bg-manager-orange/10 text-manager-orange font-semibold flex items-center justify-center shrink-0 text-[11px]">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <span className="font-semibold text-gray-800">{tier.description}</span>
                      {tier.priorities && (
                        <span className="text-gray-400"> (only {tier.priorities.toLowerCase()})</span>
                      )}
                      <span className="text-gray-500">
                        {recipientSummary(tier) ? ` → ${recipientSummary(tier)}` : ""}
                        {actionSummary(tier) ? ` · ${actionSummary(tier)}` : ""}
                      </span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
