"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth, { hasToken } from "../authentication/useAxiosAuth";
import {
  BulkResource,
  bulkCreate,
  getDepartmentOverview,
  getGroupOverview,
} from "@/services/overview";

export function useFetchGroupOverview(reference: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["group-overview", reference],
    queryFn: () => getGroupOverview(reference, headers),
    enabled: hasToken(headers) && !!reference,
  });
}

export function useFetchDepartmentOverview(reference: string) {
  const headers = useAxiosAuth();
  return useQuery({
    queryKey: ["department-overview", reference],
    queryFn: () => getDepartmentOverview(reference, headers),
    enabled: hasToken(headers) && !!reference,
  });
}

// Lists that change when rows of each kind are added
const AFFECTED: Record<BulkResource, string[]> = {
  units: ["units"],
  departments: ["departments", "groups", "group-overview"],
  categories: ["categories", "group-overview", "department-overview"],
  issues: ["issues", "categories", "group-overview", "department-overview"],
};

export function useBulkCreate(resource: BulkResource) {
  const headers = useAxiosAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: Record<string, string>[]) => bulkCreate(resource, items, headers),
    onSuccess: () => {
      AFFECTED[resource].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    },
  });
}
