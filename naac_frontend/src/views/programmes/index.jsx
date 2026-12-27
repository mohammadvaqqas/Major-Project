import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import ProgramService from "@/service/programService";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  BookOpen,
  Users,
  Calendar,
  PlusCircle,
  Search,
  Pencil,
  Trash2,
  SearchX,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";

const ACADEMIC_YEARS = [
  "2025-26",
  "2024-25",
  "2023-24",
  "2022-23",
  "2021-22",
];

const ProgrammesView = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const deptName = user?.department?.name || user?.username || "Department";

  const [programs, setPrograms] = useState([]);
  const [search, setSearch] = useState("");
  const { sessions, activeYear } = useAcademicSessions((activeYr) => {
    setSelectedYear(activeYr);
  });
  const [selectedYear, setSelectedYear] = useState(activeYear);
  const [isLoading, setIsLoading] = useState(true);

  // Modal State for Add / Edit Program
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    level: "PG",
    yearOfIntroduction: "2020",
    sanctionedSeats: "0",
    status: "Active",
    academicYear: activeYear,
    enrolledStudents: "0",
    hasFieldProject: false,
    hasResearchProject: false,
    hasInternship: false,
  });

  // Modal for Viewing/Updating All Yearly Intakes
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyProgram, setHistoryProgram] = useState(null);
  const [historyYear, setHistoryYear] = useState(activeYear);
  const [historyStudents, setHistoryStudents] = useState("0");
  const [isSavingHistory, setIsSavingHistory] = useState(false);

  // Delete confirmation / blocked modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchPrograms = async (overrideYear) => {
    setIsLoading(true);
    try {
      const activeYear = overrideYear || selectedYear;
      const params = {
        academicYear: activeYear,
      };
      if (user?.departmentId) {
        params.departmentId = user.departmentId;
      }
      if (search) params.search = search;

      const res = await ProgramService.getAllPrograms(params);
      if (res?.data?.success) {
        setPrograms(res.data.data || []);
      }
    } catch (error) {
      toast.error("Failed to load programmes");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPrograms();
  }, [user, selectedYear]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPrograms();
  };

  const handleYearChange = (year) => {
    setSelectedYear(year);
  };

  const handleOpenCreate = () => {
    setEditingProgram(null);
    setFormData({
      name: "",
      code: "",
      level: "PG",
      yearOfIntroduction: "2020",
      sanctionedSeats: "0",
      status: "Active",
      academicYear: selectedYear,
      enrolledStudents: "0",
      hasFieldProject: false,
      hasResearchProject: false,
      hasInternship: false,
    });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (prog) => {
    setEditingProgram(prog);
    setFormData({
      name: prog.name || "",
      code: prog.code || "",
      level: prog.level || "PG",
      yearOfIntroduction: (prog.yearOfIntroduction || 2020).toString(),
      sanctionedSeats: (prog.sanctionedSeats || 0).toString(),
      status: prog.status || "Active",
      academicYear: selectedYear,
      enrolledStudents: (prog.enrolledStudents || 0).toString(),
      hasFieldProject: Boolean(prog.hasFieldProject),
      hasResearchProject: Boolean(prog.hasResearchProject),
      hasInternship: Boolean(prog.hasInternship),
    });
    setIsDialogOpen(true);
  };

  const handleOpenHistory = (prog) => {
    setHistoryProgram(prog);
    setHistoryYear(selectedYear);
    const existing = prog.allEnrollments?.find(
      (e) => e.academicYear === selectedYear
    );
    setHistoryStudents(existing ? existing.enrolledStudents.toString() : "0");
    setIsHistoryModalOpen(true);
  };

  const handleHistoryYearChange = (year) => {
    setHistoryYear(year);
    if (historyProgram) {
      const existing = historyProgram.allEnrollments?.find(
        (e) => e.academicYear === year
      );
      setHistoryStudents(existing ? existing.enrolledStudents.toString() : "0");
    }
  };

  const handleSaveHistoryEnrollment = async (e) => {
    e.preventDefault();
    if (!historyProgram) return;

    setIsSavingHistory(true);
    try {
      const payload = {
        academicYear: historyYear,
        enrolledStudents: parseInt(historyStudents) || 0,
      };
      const res = await ProgramService.updateProgram(historyProgram.id, payload);
      if (res?.data?.success) {
        toast.success(`Enrollment for ${historyYear} updated successfully`);
        setIsHistoryModalOpen(false);
        fetchPrograms();
      }
    } catch (error) {
      toast.error("Failed to update yearly enrollment");
    } finally {
      setIsSavingHistory(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      toast.error("Programme name and code are required");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingProgram) {
        const payload = {
          name: formData.name,
          code: formData.code,
          level: formData.level,
          yearOfIntroduction: parseInt(formData.yearOfIntroduction) || 2020,
          sanctionedSeats: parseInt(formData.sanctionedSeats) || 0,
          status: formData.status,
          academicYear: formData.academicYear,
          enrolledStudents: parseInt(formData.enrolledStudents) || 0,
          hasFieldProject: formData.hasFieldProject,
          hasResearchProject: formData.hasResearchProject,
          hasInternship: formData.hasInternship,
        };
        const res = await ProgramService.updateProgram(
          editingProgram.id,
          payload
        );
        if (res?.data?.success) {
          toast.success("Programme updated successfully");
          setIsDialogOpen(false);
          fetchPrograms();
        }
      } else {
        const payload = {
          name: formData.name,
          code: formData.code,
          level: formData.level,
          yearOfIntroduction: parseInt(formData.yearOfIntroduction) || 2020,
          sanctionedSeats: parseInt(formData.sanctionedSeats) || 0,
          departmentId: user?.departmentId,
          academicYear: formData.academicYear,
          enrolledStudents: parseInt(formData.enrolledStudents) || 0,
          hasFieldProject: formData.hasFieldProject,
          hasResearchProject: formData.hasResearchProject,
          hasInternship: formData.hasInternship,
        };
        const res = await ProgramService.createProgram(payload);
        if (res?.data?.success) {
          toast.success("Programme created successfully");
          setIsDialogOpen(false);
          fetchPrograms();
        }
      }
    } catch (error) {
      const msg = error?.data?.message || "Failed to save programme";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (prog) => {
    setDeleteTarget({
      id: prog.id,
      name: prog.name,
      code: prog.code,
      attachedCourses: prog.courses || [],
    });
  };

  const confirmDeleteProgram = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await ProgramService.deleteProgram(deleteTarget.id);
      if (res?.data?.success) {
        toast.success("Programme deleted successfully");
        setDeleteTarget(null);
        fetchPrograms();
      }
    } catch (error) {
      const attached = error?.data?.attachedCourses;
      if (Array.isArray(attached) && attached.length > 0) {
        setDeleteTarget((prev) =>
          prev ? { ...prev, attachedCourses: attached } : prev
        );
      }
      toast.error(error?.data?.message || "Failed to delete programme");
    } finally {
      setIsDeleting(false);
    }
  };

  // Calculate total students enrolled across all programs in this department for selectedYear
  const totalStudentsInDepartment = programs.reduce(
    (sum, p) => sum + (p.enrolledStudents || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Page Header Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A]">
              Programme Management
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="session-select"
                className="text-[12px] font-medium text-[#414844]"
              >
                Session:
              </label>
              <select
                id="session-select"
                aria-label="Select Academic Session"
                value={selectedYear}
                onChange={(e) => handleYearChange(e.target.value)}
                className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] pl-4 pr-8 py-2 text-[12px] font-medium text-[#1A1C1A] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none cursor-pointer"
              >
                {sessions.map((s) => (
                  <option key={s.year} value={s.year}>
                    {s.year} {s.isActive ? "(Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-6 py-2 text-[14px] font-medium transition-colors active:scale-[0.99]"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Programme</span>
            </button>
          </div>
        </section>

        {/* 3 Key Programme Metrics */}
        <section
          aria-label="Programme Summary Metrics"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch"
        >
          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                Total Programmes
              </span>
              <span className="w-9 h-9 rounded-full bg-[#DDE4DE] text-[#012D1D] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <span className="font-headline text-[28px] leading-[36px] font-bold text-[#1A1C1A] tabular-nums">
              {programs.length}
            </span>
          </article>

          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                Enrolled Students ({selectedYear})
              </span>
              <span className="w-9 h-9 rounded-full bg-[#DDE4DE] text-[#012D1D] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <span className="font-headline text-[28px] leading-[36px] font-bold text-[#012D1D] tabular-nums">
              {totalStudentsInDepartment.toLocaleString()}
            </span>
          </article>

          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                Selected Academic Session
              </span>
              <span className="w-9 h-9 rounded-full bg-[#FFEDE5] text-[#682C00] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </span>
            </div>
            <span className="font-headline text-[28px] leading-[36px] font-bold text-[#1A1C1A] tabular-nums">
              {selectedYear}
            </span>
          </article>
        </section>

        {/* Programme Directory Table Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Search Toolbar */}
          <header className="px-6 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
            <form
              onSubmit={handleSearch}
              className="flex flex-1 min-w-[260px] items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#414844] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search programme by name or code..."
                  aria-label="Search programme by name or code"
                  className="w-full rounded-full bg-[#F3F4F1] border border-[#C1C8C2] pl-10 pr-4 py-2 text-[14px] text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] px-4 py-2 text-[14px] font-medium transition-colors hover:bg-[#E8E8E5]"
              >
                Search
              </button>
            </form>
          </header>

          {/* Programme Table */}
          {isLoading ? (
            <div className="px-8 py-12 text-center text-[13px] text-[#414844]">
              Loading programmes for {selectedYear}...
            </div>
          ) : programs.length === 0 ? (
            <div className="px-8 py-12 text-center flex flex-col items-center gap-2">
              <SearchX className="w-7 h-7 text-[#414844]" />
              <p className="text-[16px] font-semibold text-[#1A1C1A]">
                No matching programmes found
              </p>
              <p className="text-[12px] text-[#414844]">
                Try clearing your search query or add a new degree programme.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F3F4F1] border-b border-[#C1C8C2]">
                    <th scope="col" className="px-6 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Code
                      </span>
                    </th>
                    <th scope="col" className="px-4 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Programme Name
                      </span>
                    </th>
                    <th scope="col" className="px-4 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Level
                      </span>
                    </th>
                    <th scope="col" className="px-4 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Introduced
                      </span>
                    </th>
                    <th scope="col" className="px-4 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Enrolled ({selectedYear})
                      </span>
                    </th>
                    <th scope="col" className="px-4 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Courses
                      </span>
                    </th>
                    <th scope="col" className="px-4 py-4">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Status
                      </span>
                    </th>
                    <th scope="col" className="px-6 py-4 text-center">
                      <span className="text-[12px] font-medium text-[#414844] uppercase tracking-wider">
                        Actions
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C1C8C2]">
                  {programs.map((prog) => (
                    <tr
                      key={prog.id}
                      className="hover:bg-[#F3F4F1]/60 transition-colors"
                    >
                      <td className="px-6 py-4 align-middle whitespace-nowrap">
                        <span className="font-mono text-[13px] font-medium text-[#1A1C1A]">
                          {prog.code}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-middle">
                        <div className="flex flex-col gap-1">
                          <span className="text-[14px] font-medium text-[#1A1C1A]">
                            {prog.name}
                          </span>
                          {(prog.hasFieldProject ||
                            prog.hasResearchProject ||
                            prog.hasInternship) && (
                            <div className="flex flex-wrap gap-1">
                              {prog.hasFieldProject && (
                                <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-2.5 py-0.5 text-[11px] font-medium">
                                  Field Project
                                </span>
                              )}
                              {prog.hasResearchProject && (
                                <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-2.5 py-0.5 text-[11px] font-medium">
                                  Research
                                </span>
                              )}
                              {prog.hasInternship && (
                                <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-2.5 py-0.5 text-[11px] font-medium">
                                  Internship
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <span className="text-[12px] text-[#414844]">
                          {prog.level}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <span className="font-mono text-[13px] text-[#414844] tabular-nums">
                          {prog.yearOfIntroduction || "-"}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <div className="flex items-baseline gap-1">
                          <span className="text-[15px] font-semibold text-[#012D1D] tabular-nums">
                            {prog.enrolledStudents || 0}
                          </span>
                          <span className="text-[12px] text-[#414844]">
                            students
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <span className="text-[12px] text-[#1A1C1A] tabular-nums">
                          {prog.coursesCount}{" "}
                          {prog.coursesCount === 1 ? "Course" : "Courses"}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-middle whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            prog.status === "Active"
                              ? "bg-[#DDE4DE] text-[#012D1D]"
                              : "bg-[#F3F4F1] text-[#414844]"
                          }`}
                        >
                          {prog.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 align-middle text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenHistory(prog)}
                            title="Yearly Intake"
                            aria-label={`Yearly Intake for ${prog.code}`}
                            className="w-8 h-8 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] inline-flex items-center justify-center transition-colors hover:bg-[#E8E8E5] hover:text-[#1A1C1A]"
                          >
                            <Calendar className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(prog)}
                            title="Edit Programme"
                            aria-label={`Edit ${prog.code}`}
                            className="w-8 h-8 rounded-full bg-[#DDE4DE] text-[#012D1D] inline-flex items-center justify-center transition-colors hover:bg-[#012D1D] hover:text-white"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(prog)}
                            title="Delete Programme"
                            aria-label={`Delete ${prog.code}`}
                            className="w-8 h-8 rounded-full bg-[#FFDAD6]/60 text-[#BA1A1A] inline-flex items-center justify-center transition-colors hover:bg-[#BA1A1A] hover:text-white"
                          >
                            <Trash2 className="w-4 h-4" />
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

        {/* Add / Edit Programme Dialog (Stitch Add New Programme Card) */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[680px] max-h-[90vh] overflow-y-auto rounded-[20px] bg-white border border-[#C1C8C2] p-8 shadow-sm text-[#1A1C1A]">
            <DialogHeader>
              <DialogTitle className="font-headline text-[24px] leading-[32px] font-bold text-[#1A1C1A]">
                {editingProgram ? "Edit Programme Details" : "Add New Programme"}
              </DialogTitle>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-6 mt-2">
              {/* Programme Identity */}
              <section className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="progName"
                    className="text-[12px] font-medium text-[#1A1C1A]"
                  >
                    Programme Name *
                  </Label>
                  <Input
                    id="progName"
                    placeholder="e.g. Master of Computer Applications"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    required
                    className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border-[#C1C8C2] px-4 text-[14px] text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus-visible:ring-1 focus-visible:ring-[#012D1D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="progCode"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      Programme Code *
                    </Label>
                    <Input
                      id="progCode"
                      placeholder="e.g. MCA"
                      value={formData.code}
                      onChange={(e) =>
                        setFormData({ ...formData, code: e.target.value })
                      }
                      required
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border-[#C1C8C2] px-4 font-mono text-[13px] text-[#1A1C1A] uppercase placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus-visible:ring-1 focus-visible:ring-[#012D1D]"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="progLevel"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      Level
                    </Label>
                    <select
                      id="progLevel"
                      value={formData.level}
                      onChange={(e) =>
                        setFormData({ ...formData, level: e.target.value })
                      }
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 text-[14px] text-[#1A1C1A] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none"
                    >
                      <option value="UG">Undergraduate (UG)</option>
                      <option value="PG">Postgraduate (PG)</option>
                      <option value="PhD">Doctoral (Ph.D.)</option>
                      <option value="Diploma">Diploma</option>
                      <option value="Certificate">Certificate</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="progStatus"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      Status
                    </Label>
                    <select
                      id="progStatus"
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({ ...formData, status: e.target.value })
                      }
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 text-[14px] text-[#1A1C1A] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>
              </section>

              <hr className="border-[#C1C8C2]" />

              {/* Student Enrollment & Intake */}
              <section className="flex flex-col gap-4">
                <h2 className="text-[16px] font-semibold text-[#1A1C1A]">
                  Student Enrollment &amp; Intake
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="academicYear"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      Academic Year *
                    </Label>
                    <select
                      id="academicYear"
                      value={formData.academicYear}
                      onChange={(e) => {
                        const newYear = e.target.value;
                        let existingCount = "0";
                        if (editingProgram) {
                          const ex = editingProgram.allEnrollments?.find(
                            (item) => item.academicYear === newYear
                          );
                          if (ex) existingCount = ex.enrolledStudents.toString();
                        }
                        setFormData({
                          ...formData,
                          academicYear: newYear,
                          enrolledStudents: existingCount,
                        });
                      }}
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 text-[14px] text-[#1A1C1A] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none"
                    >
                      {sessions.map((s) => (
                        <option key={s.year} value={s.year}>
                          {s.year} {s.isActive ? "(Active)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="enrolledStudents"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      No. of Students Enrolled *
                    </Label>
                    <Input
                      id="enrolledStudents"
                      type="number"
                      min="0"
                      placeholder="e.g. 200"
                      value={formData.enrolledStudents}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          enrolledStudents: e.target.value,
                        })
                      }
                      required
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border-[#C1C8C2] px-4 font-mono text-[13px] font-semibold text-[#012D1D] tabular-nums focus:bg-white focus:border-[#012D1D] focus-visible:ring-1 focus-visible:ring-[#012D1D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="sanctionedSeats"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      Sanctioned Seats (Intake)
                    </Label>
                    <Input
                      id="sanctionedSeats"
                      type="number"
                      min="0"
                      placeholder="e.g. 60"
                      value={formData.sanctionedSeats}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          sanctionedSeats: e.target.value,
                        })
                      }
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border-[#C1C8C2] px-4 font-mono text-[13px] text-[#1A1C1A] tabular-nums focus:bg-white focus:border-[#012D1D] focus-visible:ring-1 focus-visible:ring-[#012D1D]"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor="yearIntro"
                      className="text-[12px] font-medium text-[#1A1C1A]"
                    >
                      Year of Introduction
                    </Label>
                    <Input
                      id="yearIntro"
                      type="number"
                      min="1990"
                      max="2035"
                      placeholder="e.g. 2018"
                      value={formData.yearOfIntroduction}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          yearOfIntroduction: e.target.value,
                        })
                      }
                      className="w-full h-10 rounded-[12px] bg-[#F3F4F1] border-[#C1C8C2] px-4 font-mono text-[13px] text-[#1A1C1A] tabular-nums focus:bg-white focus:border-[#012D1D] focus-visible:ring-1 focus-visible:ring-[#012D1D]"
                    />
                  </div>
                </div>

                <p className="text-[12px] text-[#414844]">
                  Changing or editing the number for this academic year will not overwrite other academic years. Each year&apos;s data is safely preserved.
                </p>
              </section>

              <hr className="border-[#C1C8C2]" />

              {/* Curriculum Components (NAAC Metric 1.3.3) */}
              <section className="flex flex-col gap-2.5">
                <h2 className="text-[16px] font-semibold text-[#1A1C1A]">
                  Curriculum Components
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasFieldProject}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          hasFieldProject: e.target.checked,
                        })
                      }
                      className="peer sr-only"
                    />
                    <span className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-1 transition-colors peer-checked:bg-[#DDE4DE] peer-checked:border-[#012D1D]">
                      <span className="text-[12px] font-medium text-[#1A1C1A]">
                        Field Projects
                      </span>
                    </span>
                  </label>

                  <label className="cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasResearchProject}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          hasResearchProject: e.target.checked,
                        })
                      }
                      className="peer sr-only"
                    />
                    <span className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-1 transition-colors peer-checked:bg-[#DDE4DE] peer-checked:border-[#012D1D]">
                      <span className="text-[12px] font-medium text-[#1A1C1A]">
                        Research Projects
                      </span>
                    </span>
                  </label>

                  <label className="cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasInternship}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          hasInternship: e.target.checked,
                        })
                      }
                      className="peer sr-only"
                    />
                    <span className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-1 transition-colors peer-checked:bg-[#DDE4DE] peer-checked:border-[#012D1D]">
                      <span className="text-[12px] font-medium text-[#1A1C1A]">
                        Internships &amp; Immersion
                      </span>
                    </span>
                  </label>
                </div>

                <p className="text-[12px] text-[#414844]">
                  Check if this programme curriculum includes field projects, research, or internships for NAAC 1.3.3 auto-calculation.
                </p>
              </section>

              <DialogFooter className="pt-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] px-6 py-2 text-[14px] font-medium transition-colors hover:bg-[#E8E8E5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-6 py-2 text-[14px] font-medium transition-colors active:scale-[0.99] disabled:opacity-60"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? "Saving..."
                      : editingProgram
                      ? "Update Programme"
                      : "Add Programme"}
                  </span>
                </button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Modal: Yearly Intake Management (History & Multi-Year View) */}
        <Dialog open={isHistoryModalOpen} onOpenChange={setIsHistoryModalOpen}>
          <DialogContent className="sm:max-w-[540px] rounded-[20px] bg-white border border-[#C1C8C2] p-8 shadow-sm text-[#1A1C1A]">
            <DialogHeader>
              <DialogTitle className="font-headline text-[22px] font-bold text-[#1A1C1A]">
                Yearly Student Intake • {historyProgram?.code}
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#414844]">
                {historyProgram?.name} — Manage enrollment count per academic session
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 mt-3">
              {/* Existing Recorded Years */}
              <div>
                <p className="text-[11px] font-semibold text-[#414844] uppercase tracking-wider mb-2">
                  Recorded Sessions in Database
                </p>
                <div className="border border-[#C1C8C2] rounded-[12px] overflow-hidden">
                  <table className="w-full text-[13px] text-left">
                    <thead className="bg-[#F3F4F1] border-b border-[#C1C8C2] text-[#414844] font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">Academic Session</th>
                        <th className="py-2.5 px-3">Students Enrolled</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#C1C8C2]">
                      {historyProgram?.allEnrollments &&
                      historyProgram.allEnrollments.length > 0 ? (
                        historyProgram.allEnrollments.map((enr) => (
                          <tr key={enr.id} className="hover:bg-[#F3F4F1]/60">
                            <td className="py-2.5 px-3 font-mono font-medium text-[#1A1C1A]">
                              {enr.academicYear}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-[#012D1D] tabular-nums">
                              {enr.enrolledStudents} students
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setHistoryYear(enr.academicYear);
                                  setHistoryStudents(
                                    enr.enrolledStudents.toString()
                                  );
                                }}
                                className="rounded-full bg-[#DDE4DE] text-[#012D1D] hover:bg-[#012D1D] hover:text-white px-3 py-1 text-[11px] font-medium transition-colors"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan="3"
                            className="py-4 px-3 text-center text-[#414844] text-[12px]"
                          >
                            No enrollment records yet. Add below.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Form to Add or Update a Specific Session */}
              <form
                onSubmit={handleSaveHistoryEnrollment}
                className="p-4 bg-[#F3F4F1] rounded-[12px] border border-[#C1C8C2] space-y-3"
              >
                <p className="text-[13px] font-semibold text-[#1A1C1A]">
                  Update or Add Session Enrollment
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[12px] font-medium text-[#1A1C1A]">
                      Academic Year
                    </Label>
                    <select
                      value={historyYear}
                      onChange={(e) => handleHistoryYearChange(e.target.value)}
                      className="w-full h-9 px-3 border border-[#C1C8C2] rounded-[12px] bg-white text-[#1A1C1A] text-[13px] font-medium focus:border-[#012D1D] focus:outline-none"
                    >
                      {sessions.map((s) => (
                        <option key={s.year} value={s.year}>
                          {s.year} {s.isActive ? "(Active)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[12px] font-medium text-[#1A1C1A]">
                      Enrolled Students
                    </Label>
                    <Input
                      type="number"
                      min="0"
                      value={historyStudents}
                      onChange={(e) => setHistoryStudents(e.target.value)}
                      required
                      className="h-9 text-[13px] border-[#C1C8C2] rounded-[12px] bg-white font-mono font-semibold text-[#012D1D] tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsHistoryModalOpen(false)}
                    className="rounded-full bg-white border border-[#C1C8C2] text-[#1A1C1A] hover:bg-[#E8E8E5] px-4 py-1.5 text-[12px] font-medium transition-colors"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingHistory}
                    className="rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-4 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-60"
                  >
                    {isSavingHistory ? "Saving..." : `Save ${historyYear} Intake`}
                  </button>
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Programme Warning / Blocked Modal */}
        <Dialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <DialogContent className="sm:max-w-[480px] rounded-[20px] bg-white border border-[#C1C8C2] p-8 shadow-sm text-[#1A1C1A]">
            <DialogHeader>
              <DialogTitle className="font-headline text-[20px] font-bold text-[#1A1C1A] flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#BA1A1A] shrink-0" />
                <span>
                  {deleteTarget?.attachedCourses?.length > 0
                    ? "Cannot Delete Programme"
                    : "Delete Programme"}
                </span>
              </DialogTitle>
              <DialogDescription className="text-[13px] text-[#414844] pt-1">
                {deleteTarget?.attachedCourses?.length > 0
                  ? `"${deleteTarget?.name}" (${deleteTarget?.code}) has ${deleteTarget.attachedCourses.length} attached course(s). Please delete these courses first before deleting this programme.`
                  : `Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.code})? Its yearly enrollment records will also be removed.`}
              </DialogDescription>
            </DialogHeader>

            {deleteTarget?.attachedCourses?.length > 0 && (
              <div className="max-h-52 overflow-y-auto rounded-[12px] border border-[#BA1A1A]/30 bg-[#FFDAD6]/40 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#93000A]">
                  Attached Courses ({deleteTarget.attachedCourses.length})
                </p>
                <ul className="space-y-1.5">
                  {deleteTarget.attachedCourses.map((c) => (
                    <li
                      key={c.id}
                      className="text-[12px] text-[#1A1C1A] bg-white border border-[#C1C8C2] rounded-[8px] px-3 py-2 flex items-center justify-between"
                    >
                      <span className="font-medium">{c.name}</span>
                      <span className="font-mono text-[11px] font-semibold text-[#BA1A1A] ml-2">
                        {c.code}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <DialogFooter className="pt-2 gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] hover:bg-[#E8E8E5] px-5 py-2 text-[13px] font-medium transition-colors"
              >
                {deleteTarget?.attachedCourses?.length > 0 ? "Close" : "Cancel"}
              </button>
              {deleteTarget?.attachedCourses?.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setDeleteTarget(null);
                    navigate("/dashboard/courses");
                  }}
                  className="rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-[13px] font-medium transition-colors"
                >
                  Go to Courses
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={confirmDeleteProgram}
                  className="rounded-full bg-[#BA1A1A] hover:bg-[#93000A] text-white px-5 py-2 text-[13px] font-medium transition-colors disabled:opacity-60"
                >
                  {isDeleting ? "Deleting..." : "Delete Programme"}
                </button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default ProgrammesView;

