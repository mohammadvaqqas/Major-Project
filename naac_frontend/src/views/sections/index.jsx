import React, { useState, useEffect, useMemo } from "react";
import SectionService from "@/service/sectionService";
import SchoolService from "@/service/schoolService";
import SensitiveDeleteModal from "@/components/SensitiveDeleteModal";
import {
  Layers,
  Plus,
  Trash2,
  Pencil,
  Search,
  Loader2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

const SectionsView = () => {
  const [sections, setSections] = useState([]);
  const [schools, setSchools] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingSec, setEditingSec] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    schoolName: "School of Sciences",
    inchargeName: "",
    email: "",
    password: "",
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [secRes, schoolRes] = await Promise.all([
        SectionService.getAllSections(),
        SchoolService.getAllSchools(),
      ]);

      if (secRes?.data?.success) setSections(secRes.data.data || []);
      if (schoolRes?.data?.success) setSchools(schoolRes.data.data || []);
    } catch (error) {
      toast.error("Failed to load sections and schools");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const schoolCodeByName = useMemo(() => {
    const map = {};
    schools.forEach((s) => {
      if (s.name) map[s.name] = s.code;
    });
    return map;
  }, [schools]);

  const handleOpenCreate = () => {
    setEditingSec(null);
    setFormData({
      name: "",
      code: "",
      schoolName: schools[0]?.name || "School of Sciences",
      inchargeName: "",
      email: "",
      password: "",
    });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (sec) => {
    setEditingSec(sec);
    setFormData({
      name: sec.name,
      code: sec.code,
      schoolName: sec.schoolName || "School of Sciences",
      inchargeName: sec.inchargeName || "",
      email: sec.email,
      password: "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = formData.name.trim();
    const trimmedCode = formData.code.trim().toUpperCase();
    const trimmedEmail = formData.email.trim();

    if (!trimmedName || !trimmedCode || !trimmedEmail) {
      toast.error("Please fill in required fields");
      return;
    }

    if (!editingSec && !formData.password) {
      toast.error("Please provide an initial login password");
      return;
    }

    const payload = {
      ...formData,
      name: trimmedName,
      code: trimmedCode,
      inchargeName: formData.inchargeName.trim(),
      email: trimmedEmail,
    };

    setIsSubmitting(true);
    try {
      if (editingSec) {
        if (!payload.password) delete payload.password;

        const res = await SectionService.updateSection(editingSec.id, payload);
        if (res?.data?.success) {
          toast.success("Section and credentials updated!");
          setIsDialogOpen(false);
          fetchData();
        }
      } else {
        const res = await SectionService.createSection(payload);
        if (res?.data?.success) {
          toast.success("Section and login credentials created successfully!");
          setIsDialogOpen(false);
          fetchData();
        }
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to save section");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (id, password) => {
    const res = await SectionService.deleteSection(id, password);
    if (res?.data?.success) {
      toast.success("Section deleted successfully");
      setSections((prev) => prev.filter((s) => s.id !== id));
    }
  };

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((sec) => {
      const sCode = schoolCodeByName[sec.schoolName] || "";
      return (
        String(sec.name || "")
          .toLowerCase()
          .includes(q) ||
        String(sec.code || "")
          .toLowerCase()
          .includes(q) ||
        String(sec.schoolName || "")
          .toLowerCase()
          .includes(q) ||
        String(sCode).toLowerCase().includes(q) ||
        String(sec.inchargeName || "")
          .toLowerCase()
          .includes(q) ||
        String(sec.email || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [sections, searchQuery, schoolCodeByName]);

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Page Header Card */}
        <header className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] tracking-[-0.25px] font-semibold text-[#1A1C1A] text-balance">
              Academic Sections &amp; Wings
            </h1>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] text-white px-5 py-2.5 text-sm font-medium transition-colors duration-150 hover:bg-[#1B4332] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012D1D] cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add New Section</span>
          </button>
        </header>

        {/* Sections Directory Table Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Table Toolbar */}
          <div className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[16px] leading-[24px] font-semibold text-[#1A1C1A]">
                Registered Sections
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
                placeholder="Search section, school, or head..."
                aria-label="Search sections"
                className="w-full bg-transparent border-none p-0 text-[13px] leading-[18px] text-[#1A1C1A] placeholder:text-[#414844] focus:outline-none"
              />
            </label>
          </div>

          {/* Data Table */}
          {isLoading ? (
            <div className="flex items-center justify-center p-12 text-[#414844] gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#012D1D]" />
              <span>Loading sections...</span>
            </div>
          ) : filteredSections.length === 0 ? (
            <div className="px-8 py-12 text-center flex flex-col items-center gap-2 text-[#414844]">
              <Layers className="w-10 h-10 text-[#C1C8C2]" />
              <span className="text-[16px] leading-[24px] font-semibold text-[#1A1C1A]">
                {sections.length === 0
                  ? "No sections registered yet"
                  : "No matching sections found"}
              </span>
              <span className="text-[13px] leading-[18px] text-[#414844]">
                {sections.length === 0
                  ? 'Click "Add New Section" to create an academic section.'
                  : "Try clearing your search filter to view all registered sections."}
              </span>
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
                      Section Name
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844]"
                    >
                      Parent School
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844]"
                    >
                      Section Head / In-Charge
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-xs font-semibold uppercase tracking-[0.4px] text-[#414844]"
                    >
                      Login Account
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
                  {filteredSections.map((sec) => {
                    const parentLabel =
                      schoolCodeByName[sec.schoolName] ||
                      sec.schoolName ||
                      "School of Sciences";
                    return (
                      <tr
                        key={sec.id}
                        className="transition-colors duration-150 hover:bg-[#F3F4F1]"
                      >
                        <td className="px-6 sm:px-8 py-4">
                          <span className="text-[16px] leading-[24px] font-semibold text-[#1A1C1A]">
                            {sec.name}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1 font-mono text-xs text-[#1A1C1A]">
                            {parentLabel}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`text-sm ${
                              sec.inchargeName
                                ? "text-[#1A1C1A]"
                                : "text-[#414844]"
                            }`}
                          >
                            {sec.inchargeName || "Not currently listed"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="font-mono text-xs text-[#1A1C1A]">
                            {sec.email}
                          </span>
                        </td>
                        <td className="px-6 sm:px-8 py-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(sec)}
                              aria-label={`Edit ${sec.name}`}
                              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] transition-colors duration-150 cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(sec)}
                              aria-label={`Delete ${sec.name}`}
                              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#BA1A1A] hover:bg-[#FFDAD6] hover:text-[#93000A] transition-colors duration-150 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Section Modal */}
      {isDialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1C1A]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="section-modal-title"
        >
          <section className="w-full max-w-xl rounded-[24px] bg-white border border-[#C1C8C2] shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Header */}
            <header className="px-6 sm:px-8 py-5 border-b border-[#C1C8C2] flex items-start justify-between gap-4 shrink-0">
              <div className="flex flex-col gap-1">
                <h2
                  id="section-modal-title"
                  className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-[#1A1C1A] text-balance"
                >
                  {editingSec
                    ? "Edit Section"
                    : "Add New Section & Generate Login"}
                </h2>
                <p className="text-[13px] leading-[18px] text-[#414844] text-pretty">
                  Registers the academic section under its parent School and
                  generates login credentials.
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
              id="add-section-form"
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 flex flex-col gap-5 overflow-y-auto"
              noValidate
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="section-name"
                  className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  Section Name *
                </label>
                <input
                  id="section-name"
                  type="text"
                  required
                  placeholder="e.g. Botany Section"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 text-sm text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="section-code"
                    className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                  >
                    Section Code *
                  </label>
                  <input
                    id="section-code"
                    type="text"
                    required
                    placeholder="E.G. BOT"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 font-mono text-[13px] font-medium uppercase text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="section-school"
                    className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                  >
                    Parent School *
                  </label>
                  <select
                    id="section-school"
                    value={formData.schoolName}
                    onChange={(e) =>
                      setFormData({ ...formData, schoolName: e.target.value })
                    }
                    className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 text-sm text-[#1A1C1A] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150 cursor-pointer"
                  >
                    {schools.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="section-head"
                  className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                >
                  Section Head
                </label>
                <input
                  id="section-head"
                  type="text"
                  placeholder="e.g. Not currently listed"
                  value={formData.inchargeName}
                  onChange={(e) =>
                    setFormData({ ...formData, inchargeName: e.target.value })
                  }
                  className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 text-sm text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                />
              </div>

              {/* Section Portal Login Credentials Box */}
              <div className="rounded-[20px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col gap-4">
                <span className="text-sm font-medium text-[#012D1D]">
                  Section Portal Login Credentials
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="section-email"
                      className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                    >
                      Username or Email *
                    </label>
                    <input
                      id="section-email"
                      type="text"
                      required
                      placeholder="e.g. manuu.botany"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 font-mono text-xs text-[#1A1C1A] placeholder:text-[#414844]/70 focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="section-password"
                      className="text-xs font-semibold tracking-[0.25px] text-[#1A1C1A]"
                    >
                      {editingSec
                        ? "Password (Leave blank to keep)"
                        : "Password *"}
                    </label>
                    <input
                      id="section-password"
                      type="text"
                      placeholder={editingSec ? "Unchanged" : "e.g. 123456"}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 font-mono text-xs text-[#1A1C1A] placeholder:text-[#414844]/70 focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none transition-colors duration-150"
                    />
                  </div>
                </div>
              </div>
            </form>

            {/* Footer Actions */}
            <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="rounded-full bg-white border border-[#C1C8C2] text-[#1A1C1A] px-5 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#E8E8E5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="add-section-form"
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] text-white px-6 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#1B4332] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012D1D] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>
                    {editingSec ? "Update Section" : "Save Section"}
                  </span>
                )}
              </button>
            </footer>
          </section>
        </div>
      )}

      <SensitiveDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        entityType="Section"
        entity={deleteTarget}
        fetchDependencies={SectionService.getSectionDependencies}
        onConfirmDelete={handleConfirmDelete}
      />
    </div>
  );
};

export default SectionsView;
