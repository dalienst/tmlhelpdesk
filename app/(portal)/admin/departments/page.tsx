"use client";

import { useState } from "react";
import { useFetchPolicies } from "@/hooks/escalations/actions";
import BulkCreateModal from "@/components/admin/BulkCreateModal";
import { departmentColumns } from "@/components/admin/bulkColumns";
import Link from "next/link";
import { useFetchGroups } from "@/hooks/groups/actions";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import { useFetchDepartments } from "@/hooks/departments/actions";
import { useFetchUnits } from "@/hooks/units/actions";
import { Department } from "@/services/departments";
import CreateDepartment from "@/forms/departments/CreateDepartment";
import UpdateDepartment from "@/forms/departments/UpdateDepartment";
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Edit2,
  X,
  Building2,
  UserCheck,
  Users,
  Loader2,
  Filter,
  ListPlus,
  Eye,
} from "lucide-react";

export default function DepartmentsManagementPage() {
  const { data: policies } = useFetchPolicies();
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>("");
  const {
    data: departments,
    isLoading,
    error,
  } = useFetchDepartments(selectedUnitFilter || undefined);
  const { data: units } = useFetchUnits();
  const { data: groups } = useFetchGroups();
  const { data: users } = useFetchEmployees();
  const [bulkOpen, setBulkOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [modalType, setModalType] = useState<"none" | "create" | "edit">("none");

  const closeModal = () => {
    setModalType("none");
    setSelectedDept(null);
  };

  const filteredDepartments = departments?.filter((dept) => {
    const term = searchTerm.toLowerCase();
    return (
      dept.name?.toLowerCase().includes(term) ||
      dept.code?.toLowerCase().includes(term) ||
      dept.unit?.toLowerCase().includes(term) ||
      dept.supervisor?.toLowerCase().includes(term) ||
      dept.description?.toLowerCase().includes(term)
    );
  });

  const totalDepts = departments?.length || 0;
  const activeDepts = departments?.filter((d) => d.is_active).length || 0;
  const uniqueUnitsCount = new Set(departments?.map((d) => d.unit)).size;

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Departments Management
          </h1>
          <p className="text-sm text-gray-500">
            Manage functional service departments, assign heads, and configure technician routing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold shadow-sm transition-all"
          >
            <ListPlus className="w-4 h-4" />
            <span>Bulk add</span>
          </button>
          <button
            onClick={() => setModalType("create")}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-primary-blue hover:bg-primary-blue/95 text-white text-sm font-semibold shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Department</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded p-4 border border-gray-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-manager-orange/10 text-manager-orange flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 uppercase font-semibold tracking-wider">
              Total Departments
            </p>
            <p className="text-xl font-semibold text-gray-900 mt-0.5">
              {isLoading ? "—" : totalDepts}
            </p>
          </div>
        </div>

        <div className="bg-white rounded p-4 border border-gray-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 uppercase font-semibold tracking-wider">
              Active Departments
            </p>
            <p className="text-xl font-semibold text-gray-900 mt-0.5">
              {isLoading ? "—" : activeDepts}
            </p>
          </div>
        </div>

        <div className="bg-white rounded p-4 border border-gray-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded bg-primary-blue/10 text-primary-blue flex items-center justify-center shrink-0 border border-primary-blue/20">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] text-gray-500 uppercase font-semibold tracking-wider">
              Units Covered
            </p>
            <p className="text-xl font-semibold text-gray-900 mt-0.5">
              {isLoading ? "—" : uniqueUnitsCount}
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden">
        {/* Filters & Search Toolbar */}
        <div className="p-4 border-b border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by department name, code, supervisor..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-gray-50/50 border border-gray-200 focus:border-primary-blue focus:bg-white focus:ring-1 focus:ring-primary-blue rounded pl-9 pr-4 py-2 text-sm outline-none transition-all placeholder:text-gray-400"
              />
            </div>

            {/* Unit Filter Dropdown */}
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-400 shrink-0 hidden sm:block" />
              <select
                value={selectedUnitFilter}
                onChange={(e) => setSelectedUnitFilter(e.target.value)}
                className="bg-gray-50/50 border border-gray-200 focus:border-primary-blue focus:bg-white focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all text-gray-700 font-medium"
              >
                <option value="">All Units / Branches</option>
                {units
                  ?.filter((u) => u.is_active)
                  .map((u) => (
                    <option key={u.id || u.name} value={u.name}>
                      {u.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <span className="text-xs text-gray-500">
            Showing <strong className="text-gray-900 font-semibold">{filteredDepartments?.length || 0}</strong> of{" "}
            {totalDepts} departments
          </span>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-gray-50/70 text-gray-500 text-xs font-semibold uppercase tracking-wider border-b border-gray-100">
                <th className="px-6 py-3.5 font-medium">Department</th>
                <th className="px-6 py-3.5 font-medium">Code</th>
                <th className="px-6 py-3.5 font-medium">Unit / Branch</th>
                <th className="px-6 py-3.5 font-medium">Supervisor / Head</th>
                <th className="px-6 py-3.5 font-medium text-center">Staff Members</th>
                <th className="px-6 py-3.5 font-medium text-center">Status</th>
                <th className="px-6 py-3.5 font-medium text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-500 text-sm">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-primary-blue mb-2" />
                    Loading departments...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-primary-red text-sm">
                    Failed to load departments. Please refresh the page.
                  </td>
                </tr>
              ) : filteredDepartments?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-500 text-sm">
                    <Layers className="w-7 h-7 text-gray-300 mx-auto mb-2" />
                    No departments found.
                  </td>
                </tr>
              ) : (
                filteredDepartments?.map((dept) => (
                  <tr
                    key={dept.id || dept.reference}
                    className="hover:bg-gray-50/50 transition-colors group"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-manager-orange/10 border border-manager-orange/20 flex items-center justify-center text-manager-orange font-semibold text-xs shrink-0 group-hover:bg-manager-orange group-hover:text-white transition-colors">
                          {dept.name?.[0] || "D"}
                        </div>
                        <div>
                          <Link
                            href={`/admin/departments/${dept.reference}`}
                            className="text-sm text-gray-900 font-semibold hover:text-primary-blue hover:underline"
                          >
                            {dept.name}
                          </Link>
                          {dept.description && (
                            <p className="text-xs text-gray-400 truncate max-w-xs mt-0.5">
                              {dept.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-mono text-xs font-semibold border border-gray-200">
                        {dept.code}
                      </span>
                    </td>

                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-primary-blue/5 text-primary-blue border border-primary-blue/15 text-xs font-semibold">
                        <Building2 className="w-3 h-3 shrink-0" />
                        {dept.unit}
                      </span>
                    </td>

                    <td className="px-6 py-3.5">
                      {dept.supervisor ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center text-gray-700 text-xs font-semibold shrink-0">
                            <UserCheck className="w-3 h-3 text-gray-600" />
                          </div>
                          <span className="text-xs text-gray-700 font-medium truncate max-w-[180px]">
                            {dept.supervisor}
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] bg-gray-100 text-gray-400 italic">
                          Unassigned
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-3.5 text-center">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs font-medium border border-gray-200">
                        <Users className="w-3 h-3 text-gray-500" />
                        {dept.staff?.length || 0} staff
                      </span>
                    </td>

                    <td className="px-6 py-3.5 text-center">
                      {dept.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-semibold uppercase tracking-wider">
                          <CheckCircle2 className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-gray-100 text-gray-500 border border-gray-200 text-[10px] font-semibold uppercase tracking-wider">
                          <XCircle className="w-3 h-3" /> Inactive
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-3.5 text-right">
                      <Link
                        href={`/admin/departments/${dept.reference}`}
                        className="inline-flex items-center justify-center p-1.5 rounded text-gray-400 hover:text-primary-blue hover:bg-primary-blue/5 transition-colors"
                        title="Open department"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => {
                          setSelectedDept(dept);
                          setModalType("edit");
                        }}
                        className="inline-flex items-center justify-center p-1.5 rounded text-gray-400 hover:text-primary-blue hover:bg-primary-blue/5 transition-colors border border-transparent"
                        title="Manage Department"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Dialog Overlay */}
      {modalType !== "none" && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150">
          <div
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
            onClick={closeModal}
          />
          <div className="relative bg-white rounded shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <button
              onClick={closeModal}
              className="absolute top-3.5 right-3.5 p-1.5 rounded text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors z-10"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="p-5 md:p-6 overflow-y-auto">
              {modalType === "create" && (
                <CreateDepartment
                  defaultUnit={selectedUnitFilter}
                  onSuccess={closeModal}
                  onCancel={closeModal}
                />
              )}
              {modalType === "edit" && selectedDept && (
                <UpdateDepartment
                  department={selectedDept}
                  onSuccess={closeModal}
                  onCancel={closeModal}
                />
              )}
            </div>
          </div>
        </div>
      )}
      {bulkOpen && (
        <BulkCreateModal
          resource="departments"
          title="Add departments in bulk"
          intro="One row per department. To add the same department to every unit, type it once and use the fill-down arrow in the column header."
          columns={departmentColumns(units, groups, users, policies)}
          onClose={() => setBulkOpen(false)}
        />
      )}
    </div>
  );
}
