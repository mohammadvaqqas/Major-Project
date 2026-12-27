import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import CourseService from "@/service/courseService";
import ProgramService from "@/service/programService";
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
  BookOpen,
  PlusCircle,
  RefreshCw,
  ArrowRight,
  Edit2,
  Trash2,
  History,
  CheckCircle2,
  Award,
  MonitorPlay,
} from "lucide-react";
import toast from "react-hot-toast";

const CoursesView = () => {
  const { user } = useSelector((state) => state.auth);
  const deptName = user?.department?.name || user?.username || "Department";

  const [courses, setCourses] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [selectedProgram, setSelectedProgram] = useState("All");
  const [search, setSearch] = useState("");
  const [filterRevisedLast5Years, setFilterRevisedLast5Years] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // 1. New / Edit Course Form Modal
  const [isCourseFormOpen, setIsCourseFormOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [deleteCourseTarget, setDeleteCourseTarget] = useState(null);
  const [isDeletingCourse, setIsDeletingCourse] = useState(false);

  const currentYear = new Date().getFullYear();
  const fiveYearsAgo = currentYear - 5;

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    programId: "",
    credits: "4",
    yearOfOffering: currentYear.toString(),
    yearOfRevision: currentYear.toString(),
    academicYear: `${currentYear}-${(currentYear + 1).toString().slice(-2)}`,
    isEmployability: false,
    isSkillDev: false,
    isEntrepreneurship: false,
    isValueAdded: false,
    isOnlineMOOC: false,
  });

  // 2. Course Revision Manager Modal
  const [isUpdateListModalOpen, setIsUpdateListModalOpen] = useState(false);
  const [updateSearch, setUpdateSearch] = useState("");
  const [selectedCourseForRevision, setSelectedCourseForRevision] =
    useState(null);
  const [revisionYearInput, setRevisionYearInput] = useState("");
  const [revisionRemarks, setRevisionRemarks] = useState("");
  const [isSavingRevision, setIsSavingRevision] = useState(false);

  // 3. View Revision History Modal
  const [historyModalCourse, setHistoryModalCourse] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const progRes = await ProgramService.getAllPrograms({
        departmentId: user?.departmentId,
        includeAll: "true",
      });
      if (progRes?.data?.success) {
        setPrograms(progRes.data.data || []);
      }

      const params = { departmentId: user?.departmentId };
      if (selectedProgram && selectedProgram !== "All") {
        params.programId = selectedProgram;
      }
      if (search) params.search = search;

      const courseRes = await CourseService.getAllCourses(params);
      if (courseRes?.data?.success) {
        setCourses(courseRes.data.data || []);
      }
    } catch (error) {
      toast.error("Failed to load courses");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, selectedProgram]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
  };

  const stats5Years = useMemo(() => {
    let uniqueRevisedCourses = 0;
    let totalRevisionEvents = 0;
    let multiRevisedCourses = 0;

    courses.forEach((c) => {
      const revisionsIn5Yrs = (c.revisionHistory || []).filter(
        (h) => h.eventType === "REVISED" && h.revisionYear >= fiveYearsAgo
      );
      const isRevisedMain =
        c.yearOfRevision &&
        c.yearOfRevision >= fiveYearsAgo &&
        c.yearOfOffering &&
        c.yearOfRevision > c.yearOfOffering;

      const revisionCount = Math.max(
        revisionsIn5Yrs.length,
        isRevisedMain ? 1 : 0
      );

      if (revisionCount > 0) {
        uniqueRevisedCourses += 1;
        totalRevisionEvents += revisionCount;
        if (revisionCount >= 2) {
          multiRevisedCourses += 1;
        }
      }
    });

    const totalCourses = courses.length;
    const revisionPercentage =
      totalCourses > 0
        ? Math.round((uniqueRevisedCourses / totalCourses) * 100)
        : 0;

    return {
      totalCourses,
      uniqueRevisedCourses,
      totalRevisionEvents,
      multiRevisedCourses,
      revisionPercentage,
      rangeText: `${fiveYearsAgo} – ${currentYear}`,
    };
  }, [courses, fiveYearsAgo, currentYear]);

  const getCourse5YearRevisionInfo = (course) => {
    const revisionsIn5Yrs = (course.revisionHistory || []).filter(
      (h) => h.eventType === "REVISED" && h.revisionYear >= fiveYearsAgo
    );
    const count = revisionsIn5Yrs.length;
    const isMainRevised =
      course.yearOfRevision &&
      course.yearOfRevision >= fiveYearsAgo &&
      course.yearOfOffering &&
      course.yearOfRevision > course.yearOfOffering;

    const totalRevisions = Math.max(count, isMainRevised ? 1 : 0);
    return {
      isRevised: totalRevisions > 0,
      count: totalRevisions,
      isMulti: totalRevisions >= 2,
    };
  };

  const displayedCourses = useMemo(() => {
    let list = courses;
    if (filterRevisedLast5Years) {
      list = list.filter((c) => getCourse5YearRevisionInfo(c).isRevised);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          String(c.name || "").toLowerCase().includes(q) ||
          String(c.code || "").toLowerCase().includes(q) ||
          String(c.programCode || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [courses, filterRevisedLast5Years, search]);

  const handleSelectNewCourse = () => {
    setEditingCourse(null);
    const yr = new Date().getFullYear();
    setFormData({
      name: "",
      code: "",
      programId: programs.length > 0 ? programs[0].id.toString() : "",
      credits: "4",
      yearOfOffering: yr.toString(),
      yearOfRevision: yr.toString(),
      academicYear: `${yr}-${(yr + 1).toString().slice(-2)}`,
      isEmployability: false,
      isSkillDev: false,
      isEntrepreneurship: false,
      isValueAdded: false,
      isOnlineMOOC: false,
    });
    setIsCourseFormOpen(true);
  };

  const handleSelectCourseUpdate = () => {
    setUpdateSearch("");
    setSelectedCourseForRevision(null);
    setIsUpdateListModalOpen(true);
  };

  const handleOfferingYearChange = (val) => {
    setFormData((prev) => ({
      ...prev,
      yearOfOffering: val,
      yearOfRevision: editingCourse ? prev.yearOfRevision : val,
    }));
  };

  const handleOpenEdit = (course) => {
    setIsUpdateListModalOpen(false);
    setEditingCourse(course);
    setFormData({
      name: course.name || "",
      code: course.code || "",
      programId: course.programId ? course.programId.toString() : "",
      credits: (course.credits || 4).toString(),
      yearOfOffering: (course.yearOfOffering || 2024).toString(),
      yearOfRevision: (course.yearOfRevision || 2024).toString(),
      academicYear: `${course.yearOfRevision || 2024}-${(
        (course.yearOfRevision || 2024) + 1
      )
        .toString()
        .slice(-2)}`,
      isEmployability: Boolean(course.isEmployability),
      isSkillDev: Boolean(course.isSkillDev),
      isEntrepreneurship: Boolean(course.isEntrepreneurship),
      isValueAdded: Boolean(course.isValueAdded),
      isOnlineMOOC: Boolean(course.isOnlineMOOC),
    });
    setIsCourseFormOpen(true);
  };

  const handleSubmitCourse = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      toast.error("Course name and code are required");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        code: formData.code,
        programId: formData.programId ? parseInt(formData.programId, 10) : null,
        credits: parseInt(formData.credits, 10) || 4,
        yearOfOffering: parseInt(formData.yearOfOffering, 10) || 2024,
        yearOfRevision:
          parseInt(formData.yearOfRevision, 10) ||
          parseInt(formData.yearOfOffering, 10) ||
          2024,
        academicYear: formData.academicYear,
        isEmployability: formData.isEmployability,
        isSkillDev: formData.isSkillDev,
        isEntrepreneurship: formData.isEntrepreneurship,
        isValueAdded: formData.isValueAdded,
        isOnlineMOOC: formData.isOnlineMOOC,
        departmentId: user?.departmentId,
      };

      if (editingCourse) {
        const res = await CourseService.updateCourse(editingCourse.id, payload);
        if (res?.data?.success) {
          toast.success("Course updated successfully");
          setIsCourseFormOpen(false);
          fetchData();
        }
      } else {
        const res = await CourseService.createCourse(payload);
        if (res?.data?.success) {
          toast.success("New course added successfully with revision history");
          setIsCourseFormOpen(false);
          fetchData();
        }
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to save course");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveRevision = async (e) => {
    e.preventDefault();
    if (!selectedCourseForRevision) return;
    if (!revisionYearInput || isNaN(revisionYearInput)) {
      toast.error("Please enter a valid revision year");
      return;
    }

    setIsSavingRevision(true);
    try {
      const payload = {
        yearOfRevision: parseInt(revisionYearInput, 10),
        remarks:
          revisionRemarks.trim() || `Course revised in ${revisionYearInput}`,
      };
      const res = await CourseService.updateCourse(
        selectedCourseForRevision.id,
        payload
      );
      if (res?.data?.success) {
        toast.success(
          `Revision year for ${selectedCourseForRevision.code} updated to ${revisionYearInput}`
        );
        setSelectedCourseForRevision(null);
        setRevisionRemarks("");
        fetchData();
      }
    } catch (error) {
      toast.error("Failed to update revision year");
    } finally {
      setIsSavingRevision(false);
    }
  };

  const confirmDeleteCourse = async () => {
    if (!deleteCourseTarget) return;
    setIsDeletingCourse(true);
    try {
      const res = await CourseService.deleteCourse(deleteCourseTarget.id);
      if (res?.data?.success) {
        toast.success("Course deleted successfully");
        setDeleteCourseTarget(null);
        fetchData();
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to delete course");
    } finally {
      setIsDeletingCourse(false);
    }
  };

  const filteredCoursesForUpdate = courses.filter((c) => {
    if (!updateSearch.trim()) return true;
    const term = updateSearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      c.code.toLowerCase().includes(term) ||
      (c.programCode && c.programCode.toLowerCase().includes(term))
    );
  });

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Page Header Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-headline text-2xl sm:text-[28px] font-bold tracking-tight text-[#1A1C1A]">
            Course Management
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleSelectCourseUpdate}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] px-4 py-2 text-sm font-medium transition-colors hover:bg-[#E8E8E5]"
            >
              <RefreshCw className="w-4 h-4 text-[#012D1D]" />
              Revision Manager
            </button>

            <button
              type="button"
              onClick={handleSelectNewCourse}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Add New Course
            </button>
          </div>
        </section>

        {/* 4 Key Syllabus & Revision Metrics */}
        <section
          aria-label="Course Summary Metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <article className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#414844] uppercase tracking-wider">
                Total Syllabus Courses
              </span>
              <span className="w-8 h-8 rounded-full bg-[#DDE4DE] text-[#012D1D] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-headline text-[28px] font-semibold text-[#1A1C1A] tabular-nums">
                {isLoading ? "—" : stats5Years.totalCourses}
              </span>
              <span className="text-[13px] text-[#414844]">
                Offered by Department
              </span>
            </div>
          </article>

          <article className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#414844] uppercase tracking-wider">
                Revised in 5 Years
              </span>
              <span className="rounded-full bg-[#DDE4DE] text-[#012D1D] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                {stats5Years.rangeText}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-[28px] font-semibold text-[#1A1C1A] tabular-nums">
                  {isLoading ? "—" : stats5Years.uniqueRevisedCourses}
                </span>
                <span className="text-[13px] font-medium text-[#012D1D] tabular-nums">
                  ({stats5Years.revisionPercentage}%)
                </span>
              </div>
              <span className="text-[13px] text-[#414844]">
                Unique courses revised (NAAC 1.1.2)
              </span>
            </div>
          </article>

          <article className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#414844] uppercase tracking-wider">
                Total Revision Events
              </span>
              <span className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-2.5 py-0.5 text-[11px] font-semibold">
                Logged
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-headline text-[28px] font-semibold text-[#1A1C1A] tabular-nums">
                {isLoading ? "—" : stats5Years.totalRevisionEvents}
              </span>
              <span className="text-[13px] text-[#414844]">
                Cumulative syllabus revisions
              </span>
            </div>
          </article>

          <article className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#414844] uppercase tracking-wider">
                Multi-Revised Courses
              </span>
              <span className="rounded-full bg-[#FFEDE5] text-[#682C00] px-2.5 py-0.5 text-[11px] font-semibold">
                2+ Times
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-headline text-[28px] font-semibold text-[#1A1C1A] tabular-nums">
                {isLoading ? "—" : stats5Years.multiRevisedCourses}
              </span>
              <span className="text-[13px] text-[#414844]">
                Courses revised multiple times
              </span>
            </div>
          </article>
        </section>

        {/* Courses Directory Table Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Toolbar */}
          <header className="px-6 py-5 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <form onSubmit={handleSearch} className="relative">
                <Search className="w-4 h-4 text-[#414844] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, code..."
                  className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] pl-9 pr-4 py-1.5 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:outline-none focus:border-[#012D1D] w-56"
                />
              </form>

              <select
                value={selectedProgram}
                onChange={(e) => setSelectedProgram(e.target.value)}
                className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 text-sm font-medium text-[#1A1C1A] focus:outline-none focus:border-[#012D1D] cursor-pointer"
              >
                <option value="All">All Programmes</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setFilterRevisedLast5Years((prev) => !prev)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold border transition-colors ${
                filterRevisedLast5Years
                  ? "bg-[#012D1D] text-white border-[#012D1D]"
                  : "bg-[#F3F4F1] text-[#414844] border-[#C1C8C2] hover:bg-[#E8E8E5]"
              }`}
            >
              {filterRevisedLast5Years
                ? "Showing Revised in 5 Yrs ✓"
                : "Filter: Revised in Last 5 Yrs"}
            </button>
          </header>

          {/* Table */}
          <div className="overflow-x-auto">
            {isLoading ? (
              <div className="p-10 text-center text-sm text-[#414844]">
                Loading syllabus courses...
              </div>
            ) : displayedCourses.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#1A1C1A]">
                  No courses found
                </p>
                <p className="text-xs text-[#414844]">
                  Add a new course using the &ldquo;Add New Course&rdquo; button above.
                </p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F3F4F1] border-b border-[#C1C8C2]">
                    <th className="pl-5 pr-2 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider whitespace-nowrap">
                      Code
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider">
                      Course Name
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider whitespace-nowrap">
                      Programme
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider whitespace-nowrap">
                      Credits
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider whitespace-nowrap">
                      Offering
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider whitespace-nowrap">
                      Revision
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider whitespace-nowrap">
                      5-Yr Status
                    </th>
                    <th className="px-2.5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider">
                      NAAC 1.1.2 Focus
                    </th>
                    <th className="pl-2 pr-5 py-3.5 text-xs font-semibold text-[#414844] uppercase tracking-wider text-center whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C1C8C2]">
                  {displayedCourses.map((c) => {
                    const rev5Info = getCourse5YearRevisionInfo(c);
                    const focusList = [];
                    if (c.isEmployability) focusList.push("Employability");
                    if (c.isSkillDev) focusList.push("Skill Development");
                    if (c.isEntrepreneurship) focusList.push("Entrepreneurship");
                    if (c.isValueAdded) focusList.push("Value-Added");
                    if (c.isOnlineMOOC) focusList.push("Online / MOOC");

                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-[#F3F4F1]/60 transition-colors"
                      >
                        <td className="pl-5 pr-2 py-3.5 align-middle whitespace-nowrap">
                          <span className="font-mono text-[13px] font-medium text-[#1A1C1A]">
                            {c.code}
                          </span>
                        </td>
                        <td className="px-2.5 py-3.5 align-middle">
                          <span className="text-sm text-[#1A1C1A]">
                            {c.name}
                          </span>
                        </td>
                        <td className="px-2.5 py-3.5 align-middle whitespace-nowrap">
                          <span className="text-[13px] text-[#414844]">
                            {c.programCode || c.programName || "General"}
                          </span>
                        </td>
                        <td className="px-2.5 py-3.5 align-middle whitespace-nowrap">
                          <span className="text-[13px] text-[#1A1C1A] tabular-nums">
                            {c.credits || 4} Cr
                          </span>
                        </td>
                        <td className="px-2.5 py-3.5 align-middle whitespace-nowrap">
                          <span className="font-mono text-[13px] text-[#414844] tabular-nums">
                            {c.yearOfOffering || "—"}
                          </span>
                        </td>
                        <td className="px-2.5 py-3.5 align-middle whitespace-nowrap">
                          <span className="font-mono text-[13px] text-[#1A1C1A] tabular-nums">
                            {c.yearOfRevision || "—"}
                          </span>
                        </td>
                        <td className="px-2.5 py-3.5 align-middle whitespace-nowrap">
                          {rev5Info.isRevised ? (
                            <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-2.5 py-1 text-xs font-semibold whitespace-nowrap">
                              {rev5Info.isMulti
                                ? `Revised ${rev5Info.count}× in 5 yrs`
                                : "Revised in 5 yrs"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-2.5 py-1 text-xs font-semibold whitespace-nowrap">
                              Not revised in 5 yrs
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 align-middle max-w-[140px]">
                          <span className="text-[13px] text-[#414844]">
                            {focusList.length > 0
                              ? focusList.join(", ")
                              : "General Course"}
                          </span>
                        </td>
                        <td className="pl-2 pr-5 py-3.5 align-middle text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setHistoryModalCourse(c)}
                              title="Revision History"
                              aria-label={`Revision History for ${c.code}`}
                              className="w-8 h-8 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] inline-flex items-center justify-center transition-colors hover:bg-[#E8E8E5] hover:text-[#1A1C1A]"
                            >
                              <History className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(c)}
                              title="Edit Course"
                              aria-label={`Edit ${c.code}`}
                              className="w-8 h-8 rounded-full bg-[#DDE4DE] text-[#012D1D] inline-flex items-center justify-center transition-colors hover:bg-[#012D1D] hover:text-white"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteCourseTarget(c)}
                              title="Delete Course"
                              aria-label={`Delete ${c.code}`}
                              className="w-8 h-8 rounded-full bg-[#FFDAD6]/60 text-[#BA1A1A] inline-flex items-center justify-center transition-colors hover:bg-[#BA1A1A] hover:text-white"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>

      {/* 1. Modal: Add New Course / Edit Course (Stitch Card) */}
      <Dialog open={isCourseFormOpen} onOpenChange={setIsCourseFormOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[640px] max-h-[90vh] overflow-y-auto rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 text-[#1A1C1A]">
          <DialogHeader>
            <DialogTitle className="font-headline text-[22px] font-semibold text-[#1A1C1A]">
              {editingCourse ? "Edit Course" : "Add New Course"}
            </DialogTitle>
            {editingCourse && (
              <DialogDescription className="text-xs text-[#414844]">
                Update course details, syllabus revision year, and NAAC focus attributes.
              </DialogDescription>
            )}
          </DialogHeader>

          <form onSubmit={handleSubmitCourse} className="space-y-5 mt-2">
            {/* Course Identity */}
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#1A1C1A] block">
                  Course Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advanced Data Structures"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-3.5 py-2 text-sm text-[#1A1C1A] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#1A1C1A] block">
                    Course Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS201"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-3.5 py-2 font-mono text-sm uppercase text-[#1A1C1A] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#1A1C1A] block">
                    Programme
                  </label>
                  <select
                    value={formData.programId}
                    onChange={(e) =>
                      setFormData({ ...formData, programId: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-2 text-sm text-[#1A1C1A] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                  >
                    <option value="">General</option>
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#1A1C1A] block">
                    Credits
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={formData.credits}
                    onChange={(e) =>
                      setFormData({ ...formData, credits: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-3.5 py-2 font-mono text-sm tabular-nums text-[#1A1C1A] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                  />
                </div>
              </div>
            </div>

            <hr className="border-[#C1C8C2]" />

            {/* Introduction & Revision */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1A1C1A]">
                  Introduction &amp; Revision
                </h3>
                {!editingCourse && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDE4DE] text-[#012D1D] px-2.5 py-0.5 text-[11px] font-semibold">
                    <RefreshCw className="w-3 h-3" />
                    Auto-synced for New Course
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#1A1C1A] block">
                    Offering Year *
                  </label>
                  <input
                    type="number"
                    min="1990"
                    max="2035"
                    required
                    value={formData.yearOfOffering}
                    onChange={(e) => handleOfferingYearChange(e.target.value)}
                    className="w-full rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-3.5 py-2 font-mono text-sm tabular-nums text-[#1A1C1A] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#1A1C1A] block">
                    Revision Year *
                  </label>
                  <input
                    type="number"
                    min="1990"
                    max="2035"
                    required
                    value={formData.yearOfRevision}
                    onChange={(e) =>
                      setFormData({ ...formData, yearOfRevision: e.target.value })
                    }
                    className="w-full rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-3.5 py-2 font-mono text-sm tabular-nums text-[#1A1C1A] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                  />
                </div>
              </div>

              <p className="text-xs text-[#414844]">
                Offering Year and Revision Year will be recorded into the year-wise historical archive for NAAC.
              </p>
            </div>

            <hr className="border-[#C1C8C2]" />

            {/* NAAC Criterion 1.1.2 Focus Attributes */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[#1A1C1A]">
                For NAAC Criterion 1.1.2
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { key: "isEmployability", label: "Employability" },
                  { key: "isSkillDev", label: "Skill Development" },
                  { key: "isEntrepreneurship", label: "Entrepreneurship" },
                ].map((item) => (
                  <label key={item.key} className="cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData[item.key]}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          [item.key]: e.target.checked,
                        })
                      }
                      className="sr-only"
                    />
                    <span
                      className={`h-full rounded-xl border p-3.5 flex flex-col justify-center text-xs font-semibold transition-colors ${
                        formData[item.key]
                          ? "bg-[#DDE4DE] border-[#012D1D] text-[#012D1D]"
                          : "bg-[#F3F4F1] border-[#C1C8C2] text-[#1A1C1A] hover:bg-[#E8E8E5]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <hr className="border-[#C1C8C2]" />

            {/* NAAC Criterion 1.3.2 Attributes */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[#1A1C1A]">
                For NAAC Criterion 1.3.2
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isValueAdded}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        isValueAdded: e.target.checked,
                      })
                    }
                    className="sr-only"
                  />
                  <span
                    className={`h-full rounded-xl border p-3.5 flex items-start gap-2.5 transition-colors ${
                      formData.isValueAdded
                        ? "bg-[#DDE4DE] border-[#012D1D]"
                        : "bg-[#F3F4F1] border-[#C1C8C2] hover:bg-[#E8E8E5]"
                    }`}
                  >
                    <Award className="w-4 h-4 text-[#012D1D] shrink-0 mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-[#1A1C1A]">
                        Value-Added Course (VAC)
                      </span>
                      <span className="text-[11px] text-[#414844]">
                        Interdisciplinary &amp; life skills
                      </span>
                    </span>
                  </span>
                </label>

                <label className="cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isOnlineMOOC}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        isOnlineMOOC: e.target.checked,
                      })
                    }
                    className="sr-only"
                  />
                  <span
                    className={`h-full rounded-xl border p-3.5 flex items-start gap-2.5 transition-colors ${
                      formData.isOnlineMOOC
                        ? "bg-[#DDE4DE] border-[#012D1D]"
                        : "bg-[#F3F4F1] border-[#C1C8C2] hover:bg-[#E8E8E5]"
                    }`}
                  >
                    <MonitorPlay className="w-4 h-4 text-[#012D1D] shrink-0 mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-[#1A1C1A]">
                        Online MOOC / SWAYAM / NPTEL
                      </span>
                      <span className="text-[11px] text-[#414844]">
                        Completed by students
                      </span>
                    </span>
                  </span>
                </label>
              </div>
              <p className="text-xs text-[#414844]">
                Check if this course is a Value-Added or MOOC course completed by students.
              </p>
            </div>

            <DialogFooter className="pt-3 border-t border-[#C1C8C2] gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCourseFormOpen(false)}
                className="rounded-full text-xs border-[#C1C8C2]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full text-sm px-5 bg-[#012D1D] hover:bg-[#1B4332] text-white gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                {isSubmitting
                  ? "Saving..."
                  : editingCourse
                  ? "Update Course"
                  : "Add Course"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2. Modal: Course Revision Manager (Stitch Card) */}
      <Dialog
        open={isUpdateListModalOpen}
        onOpenChange={setIsUpdateListModalOpen}
      >
        <DialogContent className="w-[95vw] sm:max-w-4xl max-h-[85vh] overflow-y-auto rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-7 text-[#1A1C1A]">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl font-semibold text-[#1A1C1A]">
              Course Revision Manager
            </DialogTitle>
            <DialogDescription className="text-xs text-[#414844]">
              Search courses offered by the department and update syllabus revision years.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            {/* Search Bar */}
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#414844] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={updateSearch}
                  onChange={(e) => setUpdateSearch(e.target.value)}
                  placeholder="Search course by name, code, or programme..."
                  className="w-full rounded-full bg-[#F3F4F1] border border-[#C1C8C2] pl-10 pr-4 py-2 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:outline-none focus:border-[#012D1D]"
                />
              </div>
              <span className="rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-3.5 py-2 text-xs font-semibold tabular-nums shrink-0">
                {filteredCoursesForUpdate.length} Courses
              </span>
            </div>

            {/* Inline Quick Revision Update Bar */}
            {selectedCourseForRevision && (
              <form
                onSubmit={handleSaveRevision}
                className="rounded-xl bg-[#DDE4DE]/60 border border-[#012D1D]/30 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#012D1D]">
                    Updating Revision for: {selectedCourseForRevision.code} —{" "}
                    {selectedCourseForRevision.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCourseForRevision(null)}
                    className="text-xs text-[#414844] hover:text-[#1A1C1A] underline"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="number"
                    min="1990"
                    max="2035"
                    required
                    value={revisionYearInput}
                    onChange={(e) => setRevisionYearInput(e.target.value)}
                    placeholder="Revision Year (e.g. 2026)"
                    className="rounded-xl bg-white border border-[#C1C8C2] px-3 py-2 font-mono text-sm tabular-nums focus:outline-none focus:border-[#012D1D]"
                  />
                  <input
                    type="text"
                    value={revisionRemarks}
                    onChange={(e) => setRevisionRemarks(e.target.value)}
                    placeholder="Remarks (e.g. BoS approved syllabus update)"
                    className="sm:col-span-2 rounded-xl bg-white border border-[#C1C8C2] px-3 py-2 text-sm focus:outline-none focus:border-[#012D1D]"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={isSavingRevision}
                    className="rounded-full text-xs bg-[#012D1D] hover:bg-[#1B4332] text-white"
                  >
                    {isSavingRevision ? "Saving..." : "Save Revision Year"}
                  </Button>
                </div>
              </form>
            )}

            {/* Seamless Course List */}
            <div className="rounded-xl border border-[#C1C8C2] divide-y divide-[#C1C8C2] overflow-hidden">
              <div className="bg-[#F3F4F1] px-4 py-2.5 grid grid-cols-12 gap-2 items-center text-[11px] font-semibold text-[#414844] uppercase tracking-wider">
                <span className="col-span-2">Code</span>
                <span className="col-span-4">Course &amp; Programme</span>
                <span className="col-span-3">Offering → Revision</span>
                <span className="col-span-3 text-right">Actions</span>
              </div>

              <div className="divide-y divide-[#C1C8C2] max-h-80 overflow-y-auto">
                {filteredCoursesForUpdate.map((course) => (
                  <div
                    key={course.id}
                    className="px-4 py-3 grid grid-cols-12 gap-2 items-center hover:bg-[#F3F4F1]/50 transition-colors"
                  >
                    <div className="col-span-2">
                      <span className="font-mono text-xs rounded-lg bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] px-2 py-0.5 inline-block">
                        {course.code}
                      </span>
                    </div>
                    <div className="col-span-4 flex flex-col min-w-0">
                      <span className="text-sm font-medium text-[#1A1C1A] truncate">
                        {course.name}
                      </span>
                      <span className="text-xs text-[#414844]">
                        {course.programName || "General"}
                      </span>
                    </div>
                    <div className="col-span-3 flex items-center gap-1.5 font-mono text-xs tabular-nums">
                      <span className="text-[#414844]">
                        {course.yearOfOffering || "—"}
                      </span>
                      <ArrowRight className="w-3 h-3 text-[#414844]" />
                      <span className="font-semibold text-[#1A1C1A]">
                        {course.yearOfRevision || "—"}
                      </span>
                    </div>
                    <div className="col-span-3 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseForRevision(course);
                          setRevisionYearInput(
                            String(
                              Math.max(
                                (course.yearOfRevision || currentYear) + 1,
                                currentYear
                              )
                            )
                          );
                          setRevisionRemarks("");
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-3 py-1 text-xs font-medium transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Update Revision
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(course)}
                        title="Edit all course details"
                        className="w-8 h-8 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] inline-flex items-center justify-center hover:bg-[#DDE4DE] hover:text-[#012D1D] transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-[#C1C8C2]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsUpdateListModalOpen(false)}
              className="rounded-full text-xs border-[#C1C8C2]"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Modal: View Revision History */}
      <Dialog
        open={Boolean(historyModalCourse)}
        onOpenChange={(open) => {
          if (!open) setHistoryModalCourse(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-lg rounded-[20px] bg-white border border-[#C1C8C2] p-6 text-[#1A1C1A]">
          <DialogHeader>
            <DialogTitle className="font-headline text-lg font-semibold text-[#1A1C1A]">
              Course Revision History • {historyModalCourse?.code}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#414844]">
              {historyModalCourse?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-64 overflow-y-auto rounded-xl border border-[#C1C8C2] mt-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#F3F4F1] text-[#414844] border-b border-[#C1C8C2]">
                <tr>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-3">Year</th>
                  <th className="py-2.5 px-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C1C8C2]">
                {(historyModalCourse?.revisionHistory || []).length > 0 ? (
                  historyModalCourse.revisionHistory.map((h, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-3 font-semibold text-[#1A1C1A]">
                        {h.eventType}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums">
                        {h.revisionYear}
                      </td>
                      <td className="py-2 px-3 text-[#414844]">
                        {h.remarks || "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="3"
                      className="py-4 px-3 text-center text-[#414844]"
                    >
                      No historical entries logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setHistoryModalCourse(null)}
              className="rounded-full text-xs border-[#C1C8C2]"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 4. Modal: Delete Course Confirmation Card */}
      <Dialog
        open={Boolean(deleteCourseTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteCourseTarget(null);
        }}
      >
        <DialogContent className="w-[95vw] sm:max-w-md rounded-[20px] bg-white border border-[#C1C8C2] p-6 text-[#1A1C1A]">
          <DialogHeader>
            <DialogTitle className="font-headline text-lg font-semibold text-[#1A1C1A]">
              Delete Course
            </DialogTitle>
            <DialogDescription className="text-xs text-[#414844]">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-[#1A1C1A]">
                {deleteCourseTarget?.name}
              </span>{" "}
              ({deleteCourseTarget?.code})? Its revision history will also be removed.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteCourseTarget(null)}
              className="rounded-full text-xs border-[#C1C8C2]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeletingCourse}
              onClick={confirmDeleteCourse}
              className="rounded-full text-xs bg-[#BA1A1A] hover:bg-[#93000A] text-white"
            >
              {isDeletingCourse ? "Deleting..." : "Delete Course"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CoursesView;
