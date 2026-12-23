"use client";

import Link from "next/link";
import { Field } from "formik";
import { useFetchPolicies } from "@/hooks/escalations/actions";

type Effective = { name: string; source: "own" | "inherited" | "default" } | null | undefined;

/**
 * Escalation policy picker for issue, service and department forms (Formik).
 * Blank means "inherit": the next most specific policy, or the default.
 */
export default function PolicySelect({
  name = "escalation_policy",
  inheritsFrom,
  effective,
}: {
  name?: string;
  inheritsFrom: string;
  effective?: Effective;
}) {
  const { data: policies, isLoading } = useFetchPolicies();
  const active = (policies ?? []).filter((p) => p.is_active);
  const fallback =
    effective && effective.source !== "own" ? ` (now: ${effective.name})` : "";
  return (
    <div className="space-y-1">
      <label htmlFor={name} className="block text-xs font-semibold text-gray-700">
        Escalation policy <span className="text-gray-400 font-normal">(optional)</span>
      </label>
      <Field
        as="select"
        id={name}
        name={name}
        className="w-full px-3 py-2 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-blue focus:border-primary-blue bg-white"
      >
        <option value="">{isLoading ? "Loading..." : `Use the ${inheritsFrom}${fallback}`}</option>
        {active.map((p) => (
          <option key={p.reference} value={p.name}>
            {p.name}
            {p.is_default ? " (default)" : ""}
            {p.priorities ? ` - only ${p.priorities.toLowerCase()}` : ""}
          </option>
        ))}
      </Field>
      <p className="text-[11px] text-gray-500">
        Who is told, and when, if its tickets run late.{" "}
        <Link href="/manager/escalations" target="_blank" className="text-primary-blue hover:underline">
          See policies
        </Link>
      </p>
    </div>
  );
}
