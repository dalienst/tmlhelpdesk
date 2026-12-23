"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useTicketEscalations } from "@/hooks/escalations/actions";
import EscalationTimelineList from "./Timeline";

/** The ticket's escalation policy: tiers fired, who was emailed, and what comes next. */
export default function TicketEscalationCard({ ticketRef }: { ticketRef: string }) {
  const { data, isLoading, error } = useTicketEscalations(ticketRef);
  return (
    <div className="bg-white rounded border border-gray-200 shadow-sm text-xs">
      <div className="px-5 pt-5 pb-2 border-b border-gray-100">
        <h2 className="text-xs font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-manager-orange" /> Escalation
        </h2>
        {data?.policy && (
          <p className="text-[11px] text-gray-500 mt-1">
            Policy:{" "}
            <Link href={`/manager/escalations/${data.policy.reference}`} className="text-primary-blue hover:underline">
              {data.policy.name}
            </Link>
            {data.on_hold ? " · paused while on hold" : ""}
          </p>
        )}
      </div>
      {isLoading ? (
        <p className="px-5 py-4 text-gray-500">Loading...</p>
      ) : error || !data ? (
        <p className="px-5 py-4 text-gray-500">Escalation details are not available.</p>
      ) : (
        <div className="py-1">
          <EscalationTimelineList timeline={data} />
        </div>
      )}
    </div>
  );
}
