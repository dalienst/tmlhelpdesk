"use client";

import { EscalationTimeline, TimelineTier } from "@/services/escalations";
import { CheckCircle2, Clock, PauseCircle, MinusCircle, CircleDot, Ban } from "lucide-react";

const fmt = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "";

function stateLine(t: TimelineTier) {
  switch (t.state) {
    case "fired":
      return { icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, text: `Fired ${fmt(t.fired_at)}` };
    case "ready":
      return { icon: <CircleDot className="w-4 h-4 text-primary-red" />, text: "Due now, sends on the next check" };
    case "waiting":
      return {
        icon: <Clock className="w-4 h-4 text-amber-600" />,
        text: t.due_at ? `Next, due ${fmt(t.due_at)}` : "Next, waiting for its trigger",
      };
    case "paused":
      return { icon: <PauseCircle className="w-4 h-4 text-gray-500" />, text: "Paused while the ticket is on hold" };
    case "later":
      return { icon: <Clock className="w-4 h-4 text-gray-300" />, text: "After the tier above" };
    case "stopped":
      return { icon: <Ban className="w-4 h-4 text-gray-300" />, text: "Not needed, the ticket is closed" };
    default:
      return { icon: <MinusCircle className="w-4 h-4 text-gray-300" />, text: "Does not apply to this ticket" };
  }
}

export default function EscalationTimelineList({ timeline }: { timeline: EscalationTimeline }) {
  if (!timeline.policy) {
    return <p className="px-4 py-4 text-xs text-gray-500">No escalation policy applies to this ticket.</p>;
  }
  return (
    <ol className="divide-y divide-gray-50">
      {timeline.tiers.map((t, i) => {
        const line = stateLine(t);
        const muted = t.state === "skipped" || t.state === "later" || t.state === "stopped";
        const people = [t.sent_to.join(", "), t.sent_cc.length ? `cc ${t.sent_cc.join(", ")}` : ""]
          .filter(Boolean)
          .join("; ");
        return (
          <li key={`${t.order}-${i}`} className={`px-4 py-2.5 flex gap-3 text-xs ${muted ? "opacity-60" : ""}`}>
            <span className="mt-0.5 shrink-0">{line.icon}</span>
            <div className="min-w-0">
              <p className="font-semibold text-gray-800">
                Tier {t.order}: {t.trigger}
                {t.removed && <span className="font-normal text-gray-400"> (since removed from the policy)</span>}
              </p>
              <p className="text-gray-500">{line.text}</p>
              {people && (
                <p className="text-gray-500 break-words">
                  {t.state === "fired" ? "Sent to " : "Will email "}
                  {people}
                </p>
              )}
              {t.actions.length > 0 && <p className="text-gray-500">{t.actions.join(", ")}</p>}
              {t.note && <p className="text-gray-400 italic">{t.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
