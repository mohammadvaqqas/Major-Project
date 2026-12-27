import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import FacultyService from "@/service/facultyService";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Search,
  UserPlus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";

const FacultyView = () => {
  const { user } = useSelector((state) => state.auth);
  const isDept = user?.role === "department";

  const [faculties, setFaculties] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState("All");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Add/Edit Dialog States
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);

  // Delete Modal State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    designation: "Assistant Professor",
    qualification: "Ph.D.",
    experienceYears: "0",
    researchCount: "0",
    departmentName: "",
    departmentId: "",
  });

  const fetchFaculty = async () => {
    setIsLoading(true);
    try {
      const params = {};
      if (isDept && user?.departmentId) {
        params.departmentId = user.departmentId;
      } else if (selectedDept && selectedDept !== "All") {
        params.department = selectedDept;
      }

      const res = await FacultyService.getAllFaculty(params);
      if (res?.data?.success) {
        setFaculties(res.data.data.faculties || []);
        setDepartments(res.data.data.departments || []);
      }
    } catch (error) {
      toast.error("Failed to load faculty list");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFaculty();
  }, [selectedDept, user]);

  const filteredFaculties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faculties.filter((f) => {
      const matchesDesig =
        designationFilter === "all" ||
        String(f.designation || "")
          .toLowerCase()
          .includes(designationFilter.toLowerCase());
      const matchesSearch =
        !q ||
        String(f.name || "").toLowerCase().includes(q) ||
        String(f.email || "").toLowerCase().includes(q) ||
        String(f.qualification || "").toLowerCase().includes(q) ||
        String(f.department || "").toLowerCase().includes(q);
      return matchesDesig && matchesSearch;
    });
  }, [faculties, search, designationFilter]);

  const stats = useMemo(() => {
    const total = faculties.length;
    const phdCount = faculties.filter((f) =>
      String(f.qualification || "").toLowerCase().includes("ph")
    ).length;
    const phdPct = total > 0 ? Math.round((phdCount / total) * 100) : 0;
    const totalPubs = faculties.reduce(
      (sum, f) => sum + (parseInt(f.researchCount, 10) || 0),
      0
    );
    return { total, phdCount, phdPct, totalPubs };
  }, [faculties]);

  const handleOpenCreate = () => {
    setEditingFaculty(null);
    setFormData({
      name: "",
      email: "",
      designation: "Assistant Professor",
      qualification: "Ph.D.",
      experienceYears: "0",
      researchCount: "0",
      departmentName: user?.department?.name || "",
      departmentId: user?.departmentId || "",
    });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (faculty) => {
    setEditingFaculty(faculty);
    setFormData({
      name: faculty.name || "",
      email: faculty.email || "",
      designation: faculty.designation || "Assistant Professor",
      qualification: faculty.qualification || "Ph.D.",
      experienceYears: (faculty.experienceYears || 0).toString(),
      researchCount: (faculty.researchCount || 0).toString(),
      departmentName: faculty.department || "",
      departmentId: faculty.departmentId || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error("Name and Email are required");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingFaculty) {
        const payload = {
          name: formData.name,
          email: formData.email,
          designation: formData.designation,
          qualification: formData.qualification,
          experienceYears: parseInt(formData.experienceYears, 10) || 0,
          researchCount: parseInt(formData.researchCount, 10) || 0,
        };
        const res = await FacultyService.updateFaculty(
          editingFaculty.id,
          payload
        );
        if (res?.data?.success) {
          toast.success("Faculty member updated successfully");
          setIsDialogOpen(false);
          fetchFaculty();
        }
      } else {
        const payload = {
          name: formData.name,
          email: formData.email,
          designation: formData.designation,
          qualification: formData.qualification,
          experienceYears: parseInt(formData.experienceYears, 10) || 0,
          researchCount: parseInt(formData.researchCount, 10) || 0,
          departmentId: isDept
            ? user?.departmentId
            : formData.departmentId || null,
          departmentName: isDept
            ? user?.department?.name
            : formData.departmentName || null,
        };
        const res = await FacultyService.createFaculty(payload);
        if (res?.data?.success) {
          toast.success("Faculty member added successfully");
          setIsDialogOpen(false);
          fetchFaculty();
        }
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to save faculty member");
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await FacultyService.deleteFaculty(deleteTarget.id);
      if (res?.data?.success) {
        toast.success("Faculty member deleted");
        setDeleteTarget(null);
        fetchFaculty();
      }
    } catch (error) {
      toast.error("Failed to delete faculty member");
    } finally {
      setIsDeleting(false);
    }
  };

  const schoolName = user?.department?.school?.name || "University Academic Units";
  const deptTitle = isDept
    ? user?.department?.name || "Department"
    : "All Departments";

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Page Header Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A]">
              Faculty Management
            </h1>
          </div>

          {isDept && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-6 py-2 text-sm font-medium transition-colors active:scale-[0.99] shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Faculty</span>
            </button>
          )}
        </section>

        {/* 3 Key Faculty Metrics */}
        <section
          aria-label="Faculty Summary Metrics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch"
        >
          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#414844]">
                Registered Faculty
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-[28px] leading-[36px] font-bold text-[#1A1C1A] tabular-nums">
                {isLoading ? "—" : stats.total}
              </span>
              <span className="text-[13px] text-[#414844]">
                Active in {isDept ? user?.department?.code || "Dept" : "Portal"}
              </span>
            </div>
          </article>

          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#414844]">
                Ph.D. Qualified
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-[28px] leading-[36px] font-bold text-[#1A1C1A] tabular-nums">
                {isLoading ? "—" : stats.phdCount}
              </span>
              <span className="text-[13px] text-[#414844] tabular-nums">
                {stats.phdPct}% Doctoral
              </span>
            </div>
          </article>

          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#414844]">
                Combined Publications
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-[28px] leading-[36px] font-bold text-[#1A1C1A] tabular-nums">
                {isLoading ? "—" : stats.totalPubs}
              </span>
              <span className="text-[13px] text-[#414844]">
                Scopus / UGC CARE
              </span>
            </div>
          </article>
        </section>

        {/* Faculty Directory Table Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Directory Toolbar */}
          <header className="px-6 sm:px-8 py-6 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[24px] leading-[32px] font-bold text-[#1A1C1A]">
                Faculty Directory
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Input */}
              <label className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 focus-within:border-[#012D1D]">
                <Search className="w-4 h-4 text-[#414844]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search faculty..."
                  aria-label="Search faculty"
                  className="bg-transparent border-none p-0 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:outline-none w-44 sm:w-52"
                />
              </label>

              {/* Designation Filter */}
              <select
                value={designationFilter}
                onChange={(e) => setDesignationFilter(e.target.value)}
                aria-label="Filter by designation"
                className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 text-sm font-medium text-[#1A1C1A] focus:outline-none focus:border-[#012D1D] cursor-pointer"
              >
                <option value="all">All Designations</option>
                <option value="Professor">Professor</option>
                <option value="Associate Professor">Associate Professor</option>
                <option value="Assistant Professor">Assistant Professor</option>
              </select>

              {/* Admin Department Filter */}
              {!isDept && departments.length > 0 && (
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  aria-label="Filter by department"
                  className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 text-sm font-medium text-[#1A1C1A] focus:outline-none focus:border-[#012D1D] cursor-pointer"
                >
                  <option value="All">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </header>

          {/* Data Table */}
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-10 text-center text-sm text-[#414844]">
                Loading faculty directory...
              </div>
            ) : filteredFaculties.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#414844]">
                No faculty members match your filter.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F3F4F1] border-b border-[#C1C8C2]">
                    <th className="px-6 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider">
                      Faculty Member
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider">
                      Designation
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider">
                      Qualification &amp; Exp
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider text-center">
                      Publications
                    </th>
                    <th className="px-4 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider">
                      Status
                    </th>
                    {isDept && (
                      <th className="px-6 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider text-right">
                        Action
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C1C8C2]">
                  {filteredFaculties.map((f, idx) => {
                    const isActive = f.status !== "Inactive";
                    return (
                      <tr
                        key={f.id}
                        className="hover:bg-[#F3F4F1]/70 transition-colors"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col min-w-0">
                            <span className="text-[15px] font-medium text-[#1A1C1A] truncate">
                              {f.name}
                            </span>
                            <span className="text-xs text-[#414844] truncate">
                              {f.email}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm text-[#1A1C1A]">
                              {f.designation}
                            </span>
                            {!isDept && f.department && (
                              <span className="text-xs text-[#414844]">
                                {f.department}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm text-[#1A1C1A]">
                              {f.qualification}
                            </span>
                            <span className="text-xs text-[#414844] tabular-nums">
                              {f.experienceYears || 0} yrs experience
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <span className="font-mono text-sm font-medium text-[#1A1C1A] tabular-nums">
                            {f.researchCount || 0}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#1B4332] text-[#CFFBE2] px-3 py-1 text-xs font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFDAD6] text-[#93000A] px-3 py-1 text-xs font-semibold">
                              <XCircle className="w-3 h-3" />
                              Inactive
                            </span>
                          )}
                        </td>
                        {isDept && (
                          <td className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(f)}
                                aria-label={`Edit ${f.name}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#414844] hover:bg-[#DDE4DE] hover:text-[#012D1D] transition-colors cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(f)}
                                aria-label={`Delete ${f.name}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-full text-[#414844] hover:bg-[#FFDAD6] hover:text-[#93000A] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* Add / Edit Faculty Modal */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="w-[95vw] sm:max-w-lg rounded-[20px] bg-white border border-[#C1C8C2] p-6 text-[#1A1C1A]">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl font-semibold text-[#1A1C1A]">
              {editingFaculty ? "Edit Faculty Member" : "Add Faculty Member"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#414844]">
              {editingFaculty
                ? "Update teaching profile, qualifications, and publication count."
                : "Register a new faculty member in the departmental directory."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1A1C1A] block">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g. Dr. Farah Naaz"
                className="w-full rounded-xl border border-[#C1C8C2] px-3 py-2 text-sm text-[#1A1C1A] focus:outline-none focus:border-[#012D1D]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#1A1C1A] block">
                Institutional Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="name@manuu.edu.in"
                className="w-full rounded-xl border border-[#C1C8C2] px-3 py-2 text-sm text-[#1A1C1A] focus:outline-none focus:border-[#012D1D]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1A1C1A] block">
                  Designation
                </label>
                <select
                  value={formData.designation}
                  onChange={(e) =>
                    setFormData({ ...formData, designation: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#C1C8C2] bg-white px-3 py-2 text-sm text-[#1A1C1A] focus:outline-none focus:border-[#012D1D]"
                >
                  <option value="Assistant Professor">Assistant Professor</option>
                  <option value="Associate Professor">Associate Professor</option>
                  <option value="Professor">Professor</option>
                  <option value="Professor & HOD">Professor &amp; HOD</option>
                  <option value="Guest Faculty">Guest Faculty</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1A1C1A] block">
                  Qualification
                </label>
                <input
                  type="text"
                  value={formData.qualification}
                  onChange={(e) =>
                    setFormData({ ...formData, qualification: e.target.value })
                  }
                  placeholder="e.g. Ph.D. (CS)"
                  className="w-full rounded-xl border border-[#C1C8C2] px-3 py-2 text-sm text-[#1A1C1A] focus:outline-none focus:border-[#012D1D]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1A1C1A] block">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.experienceYears}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      experienceYears: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1C8C2] px-3 py-2 text-sm text-[#1A1C1A] focus:outline-none focus:border-[#012D1D]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1A1C1A] block">
                  Publications
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.researchCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      researchCount: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-[#C1C8C2] px-3 py-2 text-sm text-[#1A1C1A] focus:outline-none focus:border-[#012D1D]"
                />
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-[#C1C8C2] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                className="rounded-full text-xs border-[#C1C8C2]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-xs bg-[#012D1D] hover:bg-[#1B4332] text-white"
              >
                {isSubmitting ? "Saving..." : "Save Faculty"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Faculty Confirmation Card */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-md rounded-[20px] bg-white border border-[#C1C8C2] p-6 text-[#1A1C1A]">
          <DialogHeader>
            <DialogTitle className="font-headline text-lg font-semibold text-[#1A1C1A]">
              Remove Faculty Member
            </DialogTitle>
            <DialogDescription className="text-xs text-[#414844]">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-[#1A1C1A]">
                {deleteTarget?.name}
              </span>{" "}
              from the faculty directory?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              className="rounded-full text-xs border-[#C1C8C2]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeleting}
              onClick={confirmDelete}
              className="rounded-full text-xs bg-[#BA1A1A] hover:bg-[#93000A] text-white"
            >
              {isDeleting ? "Removing..." : "Remove Faculty"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FacultyView;
