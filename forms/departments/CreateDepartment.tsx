"use client";

import { useCreateDepartment } from "@/hooks/departments/actions";
import PolicySelect from "@/components/escalations/PolicySelect";
import { useFetchUnits } from "@/hooks/units/actions";
import { useFetchGroups } from "@/hooks/groups/actions";
import { useFetchEmployees } from "@/hooks/accounts/actions";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import toast from "react-hot-toast";
import { Loader2, Users } from "lucide-react";

interface CreateDepartmentProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  defaultUnit?: string;
}

const validationSchema = Yup.object({
  unit: Yup.string().required("Unit is required"),
  name: Yup.string().required("Department name is required"),
  code: Yup.string(),
  group: Yup.string().nullable(),
  description: Yup.string().nullable(),
  email: Yup.string().email("Enter a valid email address").nullable(),
  supervisor: Yup.string().nullable(),
  staff: Yup.array().of(Yup.string()),
});

export default function CreateDepartment({
  onSuccess,
  onCancel,
  defaultUnit,
}: CreateDepartmentProps) {
  const { mutateAsync: createDepartment } = useCreateDepartment();
  const { data: units, isLoading: unitsLoading } = useFetchUnits();
  const { data: groups, isLoading: groupsLoading } = useFetchGroups();
  const { data: employees, isLoading: employeesLoading } = useFetchEmployees();

  const activeUnits = units?.filter((u) => u.is_active) || [];

  return (
    <div className="w-full">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Create New Department</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Add an operational department within a branch/unit.
        </p>
      </div>

      <Formik
        initialValues={{
          escalation_policy: "",
          unit: defaultUnit || (activeUnits[0]?.name || ""),
          name: "",
          code: "",
          group: "",
          description: "",
          email: "",
          supervisor: "",
          staff: [] as string[],
        }}
        enableReinitialize={false}
        validationSchema={validationSchema}
        onSubmit={async (values, { setSubmitting, resetForm }) => {
          try {
            const payload = {
              escalation_policy: values.escalation_policy || null,
              unit: values.unit,
              name: values.name,
              code: values.code,
              description: values.description || undefined,
              email: values.email || null,
              supervisor: values.supervisor || null,
              group: values.group || null,
              staff: values.staff,
            };
            await createDepartment(payload);
            toast.success("Department created successfully!");
            resetForm();
            onSuccess?.();
          } catch (error: any) {
            const errorData = error?.response?.data;
            const errorMsg = errorData
              ? typeof errorData === "object"
                ? Object.entries(errorData)
                    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(" ") : v}`)
                    .join(" | ")
                : errorData
              : "Failed to create department. Please try again.";
            toast.error(errorMsg);
          } finally {
            setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, values, setFieldValue }) => (
          <Form className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="unit" className="text-xs font-semibold text-gray-700">
                  Parent Unit *
                </label>
                <Field
                  as="select"
                  id="unit"
                  name="unit"
                  className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all"
                >
                  <option value="" disabled>
                    {unitsLoading ? "Loading units..." : "Select Unit"}
                  </option>
                  {activeUnits.map((unit) => (
                    <option key={unit.id || unit.name} value={unit.name}>
                      {unit.name} ({unit.code})
                    </option>
                  ))}
                </Field>
                <ErrorMessage name="unit" component="div" className="text-primary-red text-xs mt-0.5" />
              </div>

              <div className="space-y-1">
                <label htmlFor="group" className="text-xs font-semibold text-gray-700">
                  Functional Group
                </label>
                <Field
                  as="select"
                  id="group"
                  name="group"
                  className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all"
                >
                  <option value="">None (receives no service requests)</option>
                  {groups?.map((g) => (
                    <option key={g.id || g.code} value={g.name}>
                      {g.name} ({g.code})
                    </option>
                  ))}
                </Field>
                <ErrorMessage name="group" component="div" className="text-primary-red text-xs mt-0.5" />
              </div>

              <div className="space-y-1">
                <label htmlFor="code" className="text-xs font-semibold text-gray-700">
                  Department Code <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <Field
                  id="code"
                  name="code"
                  placeholder="Leave blank to generate"
                  className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all placeholder:text-gray-400 uppercase"
                />
                <ErrorMessage name="code" component="div" className="text-primary-red text-xs mt-0.5" />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="name" className="text-xs font-semibold text-gray-700">
                Department Name *
              </label>
              <Field
                id="name"
                name="name"
                placeholder="e.g. Information Technology, Maintenance, Kitchen"
                className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all placeholder:text-gray-400"
              />
              <ErrorMessage name="name" component="div" className="text-primary-red text-xs mt-0.5" />
            </div>

            <div className="space-y-1">
              <label htmlFor="supervisor" className="text-xs font-semibold text-gray-700">
                Supervisor / Department Head (Optional)
              </label>
              <Field
                as="select"
                id="supervisor"
                name="supervisor"
                className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all"
              >
                <option value="">None (Unassigned)</option>
                {employees?.map((emp) => (
                  <option key={emp.id || emp.email} value={emp.email}>
                    {emp.first_name} {emp.last_name} ({emp.email})
                  </option>
                ))}
              </Field>
              <ErrorMessage name="supervisor" component="div" className="text-primary-red text-xs mt-0.5" />
            </div>

            <div className="space-y-1">
              <label htmlFor="email" className="text-xs font-semibold text-gray-700">
                Department Mailbox (Optional)
              </label>
              <Field
                id="email"
                name="email"
                type="email"
                placeholder="e.g. it.nairobi@tamarind.co.ke"
                className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all placeholder:text-gray-400"
              />
              <p className="text-[11px] text-gray-500">Copied on every allocation and escalation email for this department.</p>
              <ErrorMessage name="email" component="div" className="text-primary-red text-xs mt-0.5" />
            </div>

            <div className="space-y-1">
              <label htmlFor="description" className="text-xs font-semibold text-gray-700">
                Description / Scope of Work
              </label>
              <Field
                as="textarea"
                rows={2}
                id="description"
                name="description"
                placeholder="Types of requests handled..."
                className="w-full bg-white border border-gray-300 focus:border-primary-blue focus:ring-1 focus:ring-primary-blue rounded px-3 py-2 text-sm outline-none transition-all placeholder:text-gray-400 resize-none"
              />
              <ErrorMessage name="description" component="div" className="text-primary-red text-xs mt-0.5" />
            </div>

            {/* Staff Members Section */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-semibold text-gray-700 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-primary-blue" /> Assign Staff / Technicians
                </span>
                <span className="text-[11px] text-gray-400 font-normal">
                  {values.staff.length} selected
                </span>
              </label>

              <div className="max-h-32 overflow-y-auto border border-gray-200 rounded p-2.5 bg-gray-50/50 space-y-1.5">
                {employeesLoading ? (
                  <p className="text-xs text-gray-400">Loading staff list...</p>
                ) : (
                  employees?.map((emp) => {
                    const isSelected = values.staff.includes(emp.email);
                    return (
                      <label
                        key={emp.id || emp.email}
                        className={`flex items-center gap-2 p-1.5 rounded cursor-pointer text-xs transition-all ${
                          isSelected
                            ? "bg-primary-blue/10 border border-primary-blue/20 text-primary-blue font-semibold"
                            : "hover:bg-gray-100 text-gray-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFieldValue("staff", [...values.staff, emp.email]);
                            } else {
                              setFieldValue(
                                "staff",
                                values.staff.filter((email) => email !== emp.email)
                              );
                            }
                          }}
                          className="w-3.5 h-3.5 text-primary-blue rounded border-gray-300 focus:ring-primary-blue"
                        />
                        <span className="truncate">
                          {emp.first_name} {emp.last_name}
                        </span>
                        <span className="text-[11px] text-gray-400 ml-auto truncate">
                          {emp.email}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <PolicySelect
              inheritsFrom="default policy"
            />

            <div className="pt-3 flex justify-end gap-2.5 border-t border-gray-100 mt-4">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={isSubmitting}
                  className="px-3.5 py-2 rounded text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="bg-primary-blue hover:bg-primary-blue/95 text-white px-5 py-2 rounded text-xs font-semibold transition-colors shadow-sm disabled:opacity-70 flex items-center justify-center min-w-[120px]"
              >
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Create Department"}
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
}
