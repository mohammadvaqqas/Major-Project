import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import SchoolService from "@/service/schoolService";
import SensitiveDeleteModal from "@/components/SensitiveDeleteModal";
import {
  Building2,
  Plus,
  Trash2,
  Pencil,
  Search,
  Loader2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

const SchoolsView = () => {
  const navigate = useNavigate();
  const [schools, setSchools] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingSchool, setEditingSchool] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    deanName: "",
    deanEmail: "",
  });

  const fetchSchools = async () => {
    setIsLoading(true);
    try {
      const res = await SchoolService.getAllSchools();
      if (res?.data?.success) {
        setSchools(res.data.data || []);
      }
    } catch (error) {
      toast.error("Failed to load schools");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchools();
  }, []);

  const handleOpenCreate = () => {
    setEditingSchool(null);
    setFormData({ name: "", code: "", deanName: "", deanEmail: "" });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (school) => {
    setEditingSchool(school);
    setFormData({
      name: school.name,
      code: school.code,
      deanName: school.deanName || "",
      deanEmail: school.deanEmail || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedCode = formData.code.trim().toUpperCase();
    if (!trimmedName || !trimmedCode) {
      toast.error("School name and code are required");
      return;
    }

    const payload = {
      ...formData,
      name: trimmedName,
      code: trimmedCode,
      deanName: formData.deanName.trim(),
      deanEmail: formData.deanEmail.trim(),
    };

    setIsSubmitting(true);
    try {
      if (editingSchool) {
        const res = await SchoolService.updateSchool(editingSchool.id, payload);
        if (res?.data?.success) {
          toast.success("School updated successfully");
          setIsDialogOpen(false);
          fetchSchools();
        }
      } else {
        const res = await SchoolService.createSchool(payload);
        if (res?.data?.success) {
          toast.success("School created successfully");
          setIsDialogOpen(false);
          fetchSchools();
        }
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to save school");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (id, password) => {
    const res = await SchoolService.deleteSchool(id, password);
    if (res?.data?.success) {
      toast.success("School deleted successfully");
      setSchools((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) =>
        String(s.name || "")
          .toLowerCase()
          .includes(q) ||
        String(s.code || "")
          .toLowerCase()
          .includes(q) ||
        String(s.deanName || "")
          .toLowerCase()
          .includes(q) ||
        String(s.deanEmail || "")
          .toLowerCase()
          .includes(q)
    );
  }, [schools, searchQuery]);

  const totalDepartmentsCount = useMemo(
    () =>
      schools.reduce((sum, s) => sum + (Number(s.departmentsCount) || 0), 0),
    [schools]
  );

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Page Header Card */}
        <header className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] tracking-[-0.25px] font-semibold text-[#1A1C1A] text-balance">
              Schools of Study
            </h1>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] text-white px-5 py-2.5 text-sm font-medium transition-colors duration-150 hover:bg-[#1B4332] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012D1D] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add New School</span>
          </button>
        </header>

        {/* Schools Directory Table Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Table Toolbar */}
          <div className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[16px] leading-[24px] font-semibold text-[#1A1C1A]">
                Registered Schools
              </span>
              <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1 font-mono text-xs tabular-nums text-[#414844]">
                {schools.length} Schools • {totalDepartmentsCount} Departments
              </span>
            </div>

            <label className="w-full sm:w-72 inline-flex items-center gap-2 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2 focus-within:bg-white focus-within:border-[#012D1D] transition-colors duration-150">
              <Search
                className="w-4 h-4 text-[#414844] shrink-0"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search school, code, or dean..."
                aria-label="Search schools"
                className="w-full bg-transparent border-none p-0 text-[13px] leading-[18px] text-[#1A1C1A] placeholder:text-[#414844] focus:outline-none"
              />
            </label>
          </div>

          {/* Data Table */}
          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-[#414844] gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#012D1D]" />
              <span>Loading schools...</span>
            </div>
          ) : filteredSchools.length === 0 ? (
            <div className="text-center p-12 text-[#414844] space-y-2">
              <Building2 className="w-10 h-10 mx-auto text-[#C1C8C2]" />
              <p className="font-medium text-[#1A1C1A]">
                {schools.length === 0
                  ? "No schools registered yet"
                  : "No schools match your search"}
              </p>
              <p className="text-xs">
                {schools.length === 0
                  ? 'Click "Add New School" to create the first university school.'
                  : "Try a different school name, code, or dean."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C1C8C2] bg-[#F3F4F1]">
                    <th
                      scope="col"
                      className="px-6 sm:px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844]"
                    >
                      School Name
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844]"
                    >
                      Dean of the School
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844]"
                    >
                      Dean Email
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844] text-center"
                    >
                      Departments
                    </th>
                    <th
                      scope="col"
                      className="px-6 sm:px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844] text-right"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C1C8C2] bg-white">
                  {filteredSchools.map((school) => (
                    <tr
                      key={school.id}
                      className="transition-colors duration-150 hover:bg-[#F3F4F1]"
                    >
                      <td className="px-6 sm:px-8 py-4">
                        <span className="text-[16px] leading-[24px] font-semibold text-[#1A1C1A]">
                          {school.name}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-[#1A1C1A]">
                          {school.deanName || "Not Appointed"}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-[13px] leading-[18px] text-[#414844]">
                          {school.deanEmail || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex items-center justify-center rounded-full bg-[#F3F4F1] px-4 py-1 font-mono text-[13px] font-medium tabular-nums text-[#1A1C1A]">
                          {school.departmentsCount || 0}
                        </span>
                      </td>
                      <td className="px-6 sm:px-8 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(school)}
                            aria-label={`Edit ${school.name}`}
                            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] transition-colors duration-150 cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(school)}
                            aria-label={`Delete ${school.name}`}
                            className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#BA1A1A] hover:bg-[#FFDAD6] hover:text-[#93000A] transition-colors duration-150 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit School Modal */}
      {isDialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1C1A]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="school-modal-title"
        >
          <section className="w-full max-w-lg rounded-[24px] bg-white border border-[#C1C8C2] shadow-xl overflow-hidden flex flex-col">
            {/* Header */}
            <header className="px-6 sm:px-8 py-5 border-b border-[#C1C8C2] flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2
                  id="school-modal-title"
                  className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-[#1A1C1A]"
                >
                  {editingSchool ? "Edit School" : "Add New School"}
                </h2>
                <p className="text-[13px] leading-[18px] text-[#414844] text-pretty">
                  Enter school details. Schools serve as academic faculty groups
                  for departments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] transition-colors duration-150 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </header>

            {/* Form Body */}
            <form
              id="add-school-form"
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 flex flex-col gap-5"
              noValidate
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="school-name"
                  className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  School Name *
                </label>
                <input
                  id="school-name"
                  type="text"
                  required
                  placeholder="e.g. School of Computer Science & IT"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 text-sm text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="school-code"
                  className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  School Code *
                </label>
                <input
                  id="school-code"
                  type="text"
                  required
                  placeholder="E.G. SCSIT"
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({ ...formData, code: e.target.value })
                  }
                  className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 font-mono text-[13px] font-medium uppercase text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="dean-name"
                  className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  Dean Full Name
                </label>
                <input
                  id="dean-name"
                  type="text"
                  placeholder="e.g. Prof. Syed Mohammad Rahat"
                  value={formData.deanName}
                  onChange={(e) =>
                    setFormData({ ...formData, deanName: e.target.value })
                  }
                  className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 text-sm text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="dean-email"
                  className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  Dean Email Address
                </label>
                <input
                  id="dean-email"
                  type="email"
                  placeholder="dean.tech@manuu.edu.in"
                  value={formData.deanEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, deanEmail: e.target.value })
                  }
                  className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 text-sm text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                />
              </div>
            </form>

            {/* Footer Actions */}
            <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="rounded-full bg-white border border-[#C1C8C2] text-[#1A1C1A] px-5 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#E8E8E5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-school-form"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] text-white px-6 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#1B4332] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012D1D] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>{editingSchool ? "Update School" : "Save School"}</span>
                )}
              </button>
            </footer>
          </section>
        </div>
      )}

      <SensitiveDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        entityType="School"
        entity={deleteTarget}
        fetchDependencies={SchoolService.getSchoolDependencies}
        onConfirmDelete={handleConfirmDelete}
        onNavigate={navigate}
      />
    </div>
  );
};

export default SchoolsView;
