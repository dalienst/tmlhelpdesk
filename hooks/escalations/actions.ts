"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth, { hasToken } from "../authentication/useAxiosAuth";
import {
  copyPolicy,
  createPolicy,
  deactivatePolicy,
  getPolicies,
  getPolicy,
  getTicketEscalations,
  previewPolicy,
  SavePolicyPayload,
  updatePolicy,
} from "@/services/escalations";

// Lists that show which policy applies need a refresh after a policy changes
const AFFECTED = ["escalation-policies", "issues", "categories", "departments", "department-overview", "group-overview"];

export function useFetchPolicies() {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["escalation-policies"],
    queryFn: () => getPolicies(headers),
    enabled: hasToken(headers),
  });
}

export function useFetchPolicy(reference: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["escalation-policy", reference],
    queryFn: () => getPolicy(reference, headers),
    enabled: hasToken(headers) && !!reference && reference !== "new",
  });
}

function useInvalidate() {
  const queryClient = useQueryClient();
  return (reference?: string) => {
    AFFECTED.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    if (reference) queryClient.invalidateQueries({ queryKey: ["escalation-policy", reference] });
  };
}

export function useSavePolicy() {
  const headers = useAxiosAuth();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ reference, data }: { reference?: string; data: SavePolicyPayload }) =>
      reference ? updatePolicy(reference, data, headers) : createPolicy(data, headers),
    onSuccess: (policy) => invalidate(policy.reference),
  });
}

export function useSetPolicyActive() {
  const headers = useAxiosAuth();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ reference, active }: { reference: string; active: boolean }): Promise<void> => {
      if (active) await updatePolicy(reference, { is_active: true }, headers);
      else await deactivatePolicy(reference, headers);
    },
    onSuccess: (_, { reference }) => invalidate(reference),
  });
}

export function useCopyPolicy() {
  const headers = useAxiosAuth();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (reference: string) => copyPolicy(reference, headers),
    onSuccess: () => invalidate(),
  });
}

export function usePolicyPreview(reference: string, ticket: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["escalation-preview", reference, ticket],
    queryFn: () => previewPolicy(reference, ticket, headers),
    enabled: hasToken(headers) && !!reference && reference !== "new" && !!ticket,
    retry: false,
  });
}

export function useTicketEscalations(ticketRef: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["ticket-escalations", ticketRef],
    queryFn: () => getTicketEscalations(ticketRef, headers),
    enabled: hasToken(headers) && !!ticketRef,
  });
}
