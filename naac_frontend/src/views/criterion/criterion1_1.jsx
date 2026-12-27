import React, { useState, useEffect, useRef, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Search,
  FileText,
  BarChart3,
  Upload,
  FileCheck2,
  X,
  Paperclip,
  Info,
  Pencil,
  ExternalLink,
} from "lucide-react";
import CriterionService from "@/service/criterionService";
import UploadService from "@/service/uploadService";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import useAcademicSessions from "@/hooks/useAcademicSessions";

const Criterion1_1 = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  // Check if admin
  const isAdmin = user?.role === "admin";
  const userDeptName = user?.department?.name || user?.username || "Department";

  const { sessions, activeYear } = useAcademicSessions((activeYr) => {
    setAcademicYear(activeYr);
  });
  const [academicYear, setAcademicYear] = useState(activeYear);
  const latestRequestRef = useRef(0);
  const [selectedDeptId, setSelectedDeptId] = useState("all");
  const [departmentStatuses, setDepartmentStatuses] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Admin IQAC Directory filter & pagination state
  const [deptSearch, setDeptSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptPage, setDeptPage] = useState(1);
  const DEPTS_PER_PAGE = 8;

  // Active expanded section: "1.1.1", "1.1.2", or null
  const [expandedSection, setExpandedSection] = useState("1.1.1");

  // Storage keys for draft persistence (Scoped by department and academicYear)
  const deptIdKey = user?.departmentId || user?.username || "default";
  const storageKey111 = `naac_111_${deptIdKey}_${academicYear}`;
  const storageKey112 = `naac_112_${deptIdKey}_${academicYear}`;

  // Form State for 1.1.1
  const [desc111, setDesc111] = useState("");
  const [supportingDoc111, setSupportingDoc111] = useState(null);
  const [additionalFiles111, setAdditionalFiles111] = useState([]);
  const [isSaved111, setIsSaved111] = useState(false);
  const [isSubmitted111, setIsSubmitted111] = useState(false);
  const [isEditing111, setIsEditing111] = useState(false);
  const [updatedAt111, setUpdatedAt111] = useState(null);

  // Form State for 1.1.2
  const [desc112, setDesc112] = useState("");
  const [supportingDoc112, setSupportingDoc112] = useState(null);
  const [additionalFiles112, setAdditionalFiles112] = useState([]);
  const [isSaved112, setIsSaved112] = useState(false);
  const [isSubmitted112, setIsSubmitted112] = useState(false);
  const [isEditing112, setIsEditing112] = useState(false);
  const [updatedAt112, setUpdatedAt112] = useState(null);

  // Refs for hidden file inputs
  const suppInputRef111 = useRef(null);
  const addInputRef111 = useRef(null);
  const suppInputRef112 = useRef(null);
  const addInputRef112 = useRef(null);

  // Word Counter helper
  const countWords = (text) => {
    if (!text || !text.trim()) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };

  const words111 = countWords(desc111);
  const words112 = countWords(desc112);
  const maxWords = 500;

  // 1. Fetch departments and submissions from backend
  const loadCriterionData = async () => {
    const reqId = ++latestRequestRef.current;
    setIsLoadingData(true);
    try {
      const targetDeptId = isAdmin
        ? selectedDeptId !== "all"
          ? selectedDeptId
          : undefined
        : user?.departmentId;

      const params = { academicYear };
      if (targetDeptId) params.departmentId = targetDeptId;

      const res = await CriterionService.getSubmissions(params);
      if (reqId !== latestRequestRef.current) return;
      if (res?.data?.success) {
        const { data: submissions, departments } = res.data;

        if (departments) {
          setDepartmentStatuses(departments);
        }

        if (targetDeptId && submissions) {
          const sub1 = submissions.find(
            (s) => s.criterionCode === "1.1.1" && s.departmentId === parseInt(targetDeptId)
          );
          const sub2 = submissions.find(
            (s) => s.criterionCode === "1.1.2" && s.departmentId === parseInt(targetDeptId)
          );

          if (sub1) {
            setDesc111(sub1.description || "");
            setSupportingDoc111(sub1.supportingDoc || null);
            setAdditionalFiles111(sub1.additionalFiles || []);
            setIsSaved111(true);
            setIsSubmitted111(sub1.isSubmitted);
            setIsEditing111(false);
            setUpdatedAt111(sub1.updatedAt);
          } else {
            // No submission found in database for this department and academicYear
            setIsEditing111(false);
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey111);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setDesc111(parsed.desc || "");
                setSupportingDoc111(parsed.suppDoc || null);
                setAdditionalFiles111(parsed.addFiles || []);
                setIsSaved111(true);
                setIsSubmitted111(false);
                setUpdatedAt111(parsed.updatedAt || null);
              } else {
                setDesc111("");
                setSupportingDoc111(null);
                setAdditionalFiles111([]);
                setIsSaved111(false);
                setIsSubmitted111(false);
                setUpdatedAt111(null);
              }
            } else {
              setDesc111("");
              setSupportingDoc111(null);
              setAdditionalFiles111([]);
              setIsSaved111(false);
              setIsSubmitted111(false);
              setUpdatedAt111(null);
            }
          }

          if (sub2) {
            setDesc112(sub2.description || "");
            setSupportingDoc112(sub2.supportingDoc || null);
            setAdditionalFiles112(sub2.additionalFiles || []);
            setIsSaved112(true);
            setIsSubmitted112(sub2.isSubmitted);
            setIsEditing112(false);
            setUpdatedAt112(sub2.updatedAt);
          } else {
            // No submission found in database for this department and academicYear
            setIsEditing112(false);
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey112);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setDesc112(parsed.desc || "");
                setSupportingDoc112(parsed.suppDoc || null);
                setAdditionalFiles112(parsed.addFiles || []);
                setIsSaved112(true);
                setIsSubmitted112(false);
                setUpdatedAt112(parsed.updatedAt || null);
              } else {
                setDesc112("");
                setSupportingDoc112(null);
                setAdditionalFiles112([]);
                setIsSaved112(false);
                setIsSubmitted112(false);
                setUpdatedAt112(null);
              }
            } else {
              setDesc112("");
              setSupportingDoc112(null);
              setAdditionalFiles112([]);
              setIsSaved112(false);
              setIsSubmitted112(false);
              setUpdatedAt112(null);
            }
          }
        }
      }
    } catch (err) {
      console.error("Failed to load criterion submissions:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    loadCriterionData();
  }, [isAdmin, selectedDeptId, academicYear, user?.departmentId]);

  // 1.1.1 File Handlers
  const handleSuppDoc111 = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading(`Uploading ${file.name}...`);
    try {
      const res = await UploadService.uploadFile(file, "naac/criterion_1_1_1");
      if (res?.data?.success && res?.data?.data) {
        setSupportingDoc111(res.data.data);
        setIsSaved111(false);
        toast.success(`Uploaded: ${res.data.data.name}`, { id: toastId });
      } else {
        toast.error(res?.data?.message || "Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to upload document", { id: toastId });
    }
  };

  const handleAddFiles111 = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const toastId = toast.loading(`Uploading ${files.length} file(s)...`);
    try {
      const res = await UploadService.uploadMultipleFiles(files, "naac/criterion_1_1_1");
      if (res?.data?.success && Array.isArray(res?.data?.data)) {
        const newItems = res.data.data.map((item, idx) => ({
          id: Date.now() + idx,
          ...item,
        }));
        setAdditionalFiles111((prev) => [...prev, ...newItems]);
        setIsSaved111(false);
        toast.success(`${newItems.length} file(s) uploaded`, { id: toastId });
      } else {
        toast.error(res?.data?.message || "Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to upload files", { id: toastId });
    } finally {
      if (addInputRef111.current) addInputRef111.current.value = "";
    }
  };

  const handleRemoveAddFile111 = (id) => {
    setAdditionalFiles111((prev) => prev.filter((item) => item.id !== id));
    setIsSaved111(false);
  };

  const handleSave111 = async (isFinalSubmit = false) => {
    if (words111 > maxWords) {
      toast.error("Word limit exceeded. Maximum 500 words allowed.");
      return;
    }
    const data = {
      desc: desc111,
      suppDoc: supportingDoc111,
      addFiles: additionalFiles111,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(storageKey111, JSON.stringify(data));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved111(true);
        toast.success(isFinalSubmit ? "1.1.1 submitted" : "1.1.1 draft saved");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.1.1",
        academicYear,
        description: desc111,
        supportingDoc: supportingDoc111,
        additionalFiles: additionalFiles111,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved111(true);
      setIsSubmitted111(isFinalSubmit);
      if (isFinalSubmit) setIsEditing111(false);
      setUpdatedAt111(new Date().toISOString());
      toast.success(isFinalSubmit ? "1.1.1 response submitted successfully" : "1.1.1 draft saved");
      loadCriterionData();
    } catch (error) {
      toast.error("Failed to sync with server. Local draft saved.");
    }
  };

  // 1.1.2 File Handlers
  const handleSuppDoc112 = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading(`Uploading ${file.name}...`);
    try {
      const res = await UploadService.uploadFile(file, "naac/criterion_1_1_2");
      if (res?.data?.success && res?.data?.data) {
        setSupportingDoc112(res.data.data);
        setIsSaved112(false);
        toast.success(`Uploaded: ${res.data.data.name}`, { id: toastId });
      } else {
        toast.error(res?.data?.message || "Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to upload document", { id: toastId });
    }
  };

  const handleAddFiles112 = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const toastId = toast.loading(`Uploading ${files.length} file(s)...`);
    try {
      const res = await UploadService.uploadMultipleFiles(files, "naac/criterion_1_1_2");
      if (res?.data?.success && Array.isArray(res?.data?.data)) {
        const newItems = res.data.data.map((item, idx) => ({
          id: Date.now() + idx,
          ...item,
        }));
        setAdditionalFiles112((prev) => [...prev, ...newItems]);
        setIsSaved112(false);
        toast.success(`${newItems.length} file(s) uploaded`, { id: toastId });
      } else {
        toast.error(res?.data?.message || "Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to upload files", { id: toastId });
    } finally {
      if (addInputRef112.current) addInputRef112.current.value = "";
    }
  };

  const handleRemoveAddFile112 = (id) => {
    setAdditionalFiles112((prev) => prev.filter((item) => item.id !== id));
    setIsSaved112(false);
  };

  const handleSave112 = async (isFinalSubmit = false) => {
    if (words112 > maxWords) {
      toast.error("Word limit exceeded. Maximum 500 words allowed.");
      return;
    }
    const data = {
      desc: desc112,
      suppDoc: supportingDoc112,
      addFiles: additionalFiles112,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(storageKey112, JSON.stringify(data));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved112(true);
        toast.success(isFinalSubmit ? "1.1.2 submitted" : "1.1.2 draft saved");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.1.2",
        academicYear,
        description: desc112,
        supportingDoc: supportingDoc112,
        additionalFiles: additionalFiles112,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved112(true);
      setIsSubmitted112(isFinalSubmit);
      if (isFinalSubmit) setIsEditing112(false);
      setUpdatedAt112(new Date().toISOString());
      toast.success(isFinalSubmit ? "1.1.2 response submitted successfully" : "1.1.2 draft saved");
      loadCriterionData();
    } catch (error) {
      toast.error("Failed to sync with server. Local draft saved.");
    }
  };

  // Admin stats computation
  const adminSummary = React.useMemo(() => {
    const totalDepts = departmentStatuses.length;
    let submittedCount = 0;
    let draftCount = 0;
    let notStartedCount = 0;

    departmentStatuses.forEach((d) => {
      const isSub = d.sub111?.status === "SUBMITTED" || d.sub112?.status === "SUBMITTED";
      const isDraft =
        !isSub &&
        (d.sub111?.status === "DRAFT" ||
          d.sub112?.status === "DRAFT" ||
          d.sub111?.hasContent ||
          d.sub112?.hasContent);

      if (isSub) submittedCount++;
      else if (isDraft) draftCount++;
      else notStartedCount++;
    });

    return { totalDepts, submittedCount, draftCount, notStartedCount };
  }, [departmentStatuses]);

  const selectedDepartmentObj = departmentStatuses.find(
    (d) => d.departmentId === parseInt(selectedDeptId)
  );

  // Admin IQAC Directory filtering & pagination
  const getDeptOverallStatus = (d) => {
    const isSub =
      d.sub111?.status === "SUBMITTED" || d.sub112?.status === "SUBMITTED";
    if (isSub) return "submitted";
    const isDraft =
      d.sub111?.status === "DRAFT" ||
      d.sub112?.status === "DRAFT" ||
      d.sub111?.hasContent ||
      d.sub112?.hasContent;
    if (isDraft) return "draft";
    return "not-started";
  };

  const filteredAdminDepts = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return departmentStatuses.filter((d) => {
      const st = getDeptOverallStatus(d);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(d.departmentName || "").toLowerCase().includes(q) ||
        String(d.schoolName || "").toLowerCase().includes(q)
      );
    });
  }, [departmentStatuses, deptSearch, statusFilter]);

  const totalAdminPages = Math.max(
    1,
    Math.ceil(filteredAdminDepts.length / DEPTS_PER_PAGE)
  );
  const safeDeptPage = Math.min(deptPage, totalAdminPages);
  const paginatedAdminDepts = useMemo(() => {
    const start = (safeDeptPage - 1) * DEPTS_PER_PAGE;
    return filteredAdminDepts.slice(start, start + DEPTS_PER_PAGE);
  }, [filteredAdminDepts, safeDeptPage]);

  useEffect(() => {
    setDeptPage(1);
  }, [deptSearch, statusFilter]);

  // Auto-select first department for Admin inspector when list loads
  useEffect(() => {
    if (isAdmin && selectedDeptId === "all" && departmentStatuses.length > 0) {
      setSelectedDeptId(String(departmentStatuses[0].departmentId));
    }
  }, [isAdmin, selectedDeptId, departmentStatuses]);

  const selectedDeptIndex = filteredAdminDepts.findIndex(
    (d) => String(d.departmentId) === String(selectedDeptId)
  );

  const handleStepDept = (delta) => {
    if (filteredAdminDepts.length === 0) return;
    const currentIdx = selectedDeptIndex >= 0 ? selectedDeptIndex : 0;
    const nextIdx =
      (currentIdx + delta + filteredAdminDepts.length) %
      filteredAdminDepts.length;
    setSelectedDeptId(String(filteredAdminDepts[nextIdx].departmentId));
  };

  const submittedCountForDept =
    (isSubmitted111 ? 1 : 0) + (isSubmitted112 ? 1 : 0);

  const metricConfigs = [
    {
      code: "1.1.1",
      type: "Qualitative Metric",
      weightage: 20,
      Icon: FileText,
      question:
        "1.1.1 : Curricula developed and implemented have relevance to the local, regional, national, and global developmental needs, which is reflected in the Programme outcomes (POs), and Course Outcomes(COs) of the Programmes offered by the University",
      placeholder:
        "Type your response explaining curriculum relevance to developmental needs, POs and COs...",
      supportingHint: "Syllabus, BoS minutes, or mapping",
      desc: desc111,
      setDesc: setDesc111,
      words: words111,
      supportingDoc: supportingDoc111,
      setSupportingDoc: setSupportingDoc111,
      suppInputRef: suppInputRef111,
      onSuppChange: handleSuppDoc111,
      additionalFiles: additionalFiles111,
      addInputRef: addInputRef111,
      onAddFilesChange: handleAddFiles111,
      onRemoveAddFile: handleRemoveAddFile111,
      isSaved: isSaved111,
      setIsSaved: setIsSaved111,
      isSubmitted: isSubmitted111,
      isEditing: isEditing111,
      setIsEditing: setIsEditing111,
      updatedAt: updatedAt111,
      onSave: handleSave111,
    },
    {
      code: "1.1.2",
      type: "Quantitative Metric",
      weightage: 30,
      Icon: BarChart3,
      question:
        "1.1.2 : The Programmes offered by the institution focus on employability/ entrepreneurship/ skill development and their course syllabi are adequately revised to incorporate contemporary requirements",
      placeholder:
        "Type your response regarding syllabus revision and employability/skill development focus...",
      supportingHint: "Revision logs & focus course list",
      desc: desc112,
      setDesc: setDesc112,
      words: words112,
      supportingDoc: supportingDoc112,
      setSupportingDoc: setSupportingDoc112,
      suppInputRef: suppInputRef112,
      onSuppChange: handleSuppDoc112,
      additionalFiles: additionalFiles112,
      addInputRef: addInputRef112,
      onAddFilesChange: handleAddFiles112,
      onRemoveAddFile: handleRemoveAddFile112,
      isSaved: isSaved112,
      setIsSaved: setIsSaved112,
      isSubmitted: isSubmitted112,
      isEditing: isEditing112,
      setIsEditing: setIsEditing112,
      updatedAt: updatedAt112,
      onSave: handleSave112,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Back to Dashboard */}
        <div className="flex items-center text-xs text-[#414844]">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-1.5 hover:text-[#012D1D] font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        {/* Criterion Overview Header Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-4 py-1 text-xs font-semibold uppercase tracking-wider">
                  CRITERION 1.1
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    50 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Curriculum Design and Development
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Enter qualitative & quantitative metrics and upload supporting documentation."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAdmin && (
                <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-4 py-1.5 font-mono text-xs tabular-nums">
                  {submittedCountForDept} / 2 Submitted • 50 Weightage
                </span>
              )}

              {/* Academic Year Selector */}
              <label className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 cursor-pointer transition-colors hover:border-[#012D1D]">
                <span className="text-xs font-medium text-[#414844]">Year:</span>
                <Calendar className="w-3.5 h-3.5 text-[#012D1D]" />
                <select
                  aria-label="Academic Year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="bg-transparent border-none p-0 pr-2 text-xs font-semibold text-[#1A1C1A] focus:outline-none cursor-pointer"
                >
                  {sessions.map((s) => (
                    <option key={s.year} value={s.year}>
                      {s.year} {s.isActive ? "(Active)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Admin 4-Column Summary KPI Strip */}
          {isAdmin && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch pt-1">
              <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#414844]">
                  Total Departments
                </span>
                <span className="font-headline text-lg font-bold text-[#1A1C1A] tabular-nums">
                  {adminSummary.totalDepts}
                </span>
              </div>
              <div className="h-full rounded-[12px] bg-[#DDE4DE]/60 border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#012D1D]">
                  Submitted (1.1)
                </span>
                <span className="font-headline text-lg font-bold text-[#012D1D] tabular-nums">
                  {adminSummary.submittedCount}
                </span>
              </div>
              <div className="h-full rounded-[12px] bg-[#FFEDE5]/80 border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#682C00]">
                  In Progress / Draft
                </span>
                <span className="font-headline text-lg font-bold text-[#682C00] tabular-nums">
                  {adminSummary.draftCount}
                </span>
              </div>
              <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#414844]">
                  Not Started
                </span>
                <span className="font-headline text-lg font-bold text-[#1A1C1A] tabular-nums">
                  {adminSummary.notStartedCount}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* ADMIN EXCLUSIVE: Full-Width Filterable & Paginated Department Directory */}
        {isAdmin && (
          <section className="w-full rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 sm:p-6 border-b border-[#C1C8C2] flex flex-col gap-4 bg-[#F3F4F1]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-headline text-base font-bold text-[#1A1C1A]">
                  Departments Directory
                </h2>
                <span className="font-mono text-xs text-[#414844] tabular-nums">
                  {filteredAdminDepts.length === 0
                    ? "Showing 0 of 0"
                    : `Showing ${(safeDeptPage - 1) * DEPTS_PER_PAGE + 1}–${Math.min(
                        safeDeptPage * DEPTS_PER_PAGE,
                        filteredAdminDepts.length
                      )} of ${filteredAdminDepts.length}`}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Search Input */}
                <div className="relative flex items-center flex-1 min-w-[260px]">
                  <Search className="w-4 h-4 text-[#414844] absolute left-3 pointer-events-none" />
                  <input
                    type="search"
                    value={deptSearch}
                    onChange={(e) => setDeptSearch(e.target.value)}
                    placeholder="Search department or school..."
                    aria-label="Search department or school"
                    className="w-full rounded-[12px] bg-white border border-[#C1C8C2] pl-9 pr-4 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:outline-none"
                  />
                </div>

                {/* Status Filter Pills */}
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="tablist"
                  aria-label="Filter by submission status"
                >
                  {[
                    {
                      key: "all",
                      label: `All (${adminSummary.totalDepts})`,
                    },
                    {
                      key: "submitted",
                      label: `Submitted (${adminSummary.submittedCount})`,
                    },
                    {
                      key: "draft",
                      label: `Draft (${adminSummary.draftCount})`,
                    },
                    {
                      key: "not-started",
                      label: `Not Started (${adminSummary.notStartedCount})`,
                    },
                  ].map((tab) => {
                    const active = statusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setStatusFilter(tab.key)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "bg-[#012D1D] text-white"
                            : "bg-white border border-[#C1C8C2] text-[#414844] hover:border-[#012D1D]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Paginated List */}
            <div className="divide-y divide-[#C1C8C2]" role="listbox" aria-label="Departments">
              {paginatedAdminDepts.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#414844]">
                  No departments match your search or status filter.
                </div>
              ) : (
                paginatedAdminDepts.map((dept, i) => {
                  const globalIdx = (safeDeptPage - 1) * DEPTS_PER_PAGE + i + 1;
                  const isSelected =
                    String(dept.departmentId) === String(selectedDeptId);
                  const st = getDeptOverallStatus(dept);

                  return (
                    <button
                      key={dept.departmentId}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => setSelectedDeptId(String(dept.departmentId))}
                      className={`w-full text-left px-5 py-3 flex items-center justify-between gap-3 transition-colors ${
                        isSelected
                          ? "bg-[#DDE4DE]/70 border-l-4 border-[#012D1D]"
                          : "bg-white hover:bg-[#F3F4F1]/60"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="font-mono text-xs text-[#414844] tabular-nums shrink-0 mt-0.5">
                          {String(globalIdx).padStart(2, "0")}
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium text-[#1A1C1A] truncate">
                            {dept.departmentName}
                          </span>
                          <span className="text-xs text-[#414844] truncate">
                            {dept.schoolName || "University Academic Unit"}
                          </span>
                        </div>
                      </div>

                      {st === "submitted" ? (
                        <span className="inline-flex items-center rounded-full bg-[#1B4332] text-[#CFFBE2] px-3 py-0.5 text-[11px] font-medium shrink-0">
                          Submitted
                        </span>
                      ) : st === "draft" ? (
                        <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-3 py-0.5 text-[11px] font-medium shrink-0">
                          In Draft
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-[#E8E8E5] text-[#414844] px-3 py-0.5 text-[11px] font-medium shrink-0">
                          Not Started
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            <div className="px-5 py-3 bg-[#F3F4F1] border-t border-[#C1C8C2] flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-[#414844] tabular-nums">
                Page {safeDeptPage} of {totalAdminPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeDeptPage <= 1}
                  onClick={() => setDeptPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3.5 py-1 text-xs font-medium text-[#1A1C1A] hover:bg-[#EEEEEB] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safeDeptPage >= totalAdminPages}
                  onClick={() =>
                    setDeptPage((p) => Math.min(totalAdminPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3.5 py-1 text-xs font-medium text-[#1A1C1A] hover:bg-[#EEEEEB] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Selected Department Context Banner for Admin */}
        {isAdmin && selectedDeptId !== "all" && selectedDepartmentObj && (
          <div className="rounded-[20px] bg-white border border-[#C1C8C2] p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-0.5 font-mono text-xs tabular-nums">
                  #
                  {String(
                    (selectedDeptIndex >= 0 ? selectedDeptIndex : 0) + 1
                  ).padStart(2, "0")}
                </span>
                <span className="text-xs font-medium text-[#414844]">
                  {selectedDepartmentObj.schoolName ||
                    "University Academic Unit"}
                </span>
              </div>
              <h2 className="font-headline text-xl sm:text-[22px] font-bold text-[#1A1C1A]">
                {selectedDepartmentObj.departmentName}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleStepDept(-1)}
                aria-label="Previous department"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] hover:border-[#012D1D] transition-colors"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleStepDept(1)}
                aria-label="Next department"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] hover:border-[#012D1D] transition-colors"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* IQAC Verification & Review Controls (Unified for 1.1) */}
        {(() => {
          const targetObj = isAdmin
            ? selectedDeptId !== "all"
              ? selectedDepartmentObj
              : null
            : departmentStatuses.find(
                (d) => d.departmentId === user?.departmentId
              );
          if (!targetObj) return null;
          const groupSubs = [targetObj.sub111, targetObj.sub112].filter(
            (s) => s?.id
          );
          if (groupSubs.length === 0) return null;
          return (
            <SubmissionReviewBar
              title="Criterion 1.1 Verification (1.1.1 & 1.1.2)"
              submissions={groupSubs}
              isAdmin={isAdmin}
              onReviewed={loadCriterionData}
            />
          );
        })()}

        {/* Metric Workspace Cards (1.1.1 & 1.1.2) */}
        {metricConfigs.map((m) => {
          const isOpen = expandedSection === m.code;
          const isLocked = !isAdmin && m.isSubmitted && !m.isEditing;
          const wordPct = Math.min(100, Math.round((m.words / maxWords) * 100));
          const MetricIcon = m.Icon;

          return (
            <article
              key={m.code}
              className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col"
            >
              {/* Metric Meta Header */}
              <header
                onClick={() => setExpandedSection(isOpen ? null : m.code)}
                className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    {m.code}
                  </span>

                  <span className="text-sm font-medium text-[#1A1C1A]">
                    {m.type}
                  </span>

                  <span className="text-[#C1C8C2]" aria-hidden="true">
                    •
                  </span>

                  <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    Weightage: {m.weightage}
                  </span>

                  {m.isSubmitted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] text-[#CFFBE2] px-3.5 py-1 text-xs font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Submitted</span>
                    </span>
                  ) : m.isSaved || m.desc ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDE4DE] text-[#012D1D] px-3.5 py-1 text-xs font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Draft Saved</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE5] text-[#682C00] px-3.5 py-1 text-xs font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Not Submitted</span>
                    </span>
                  )}

                  {m.updatedAt && (
                    <span className="text-xs text-[#414844]">
                      (Updated: {new Date(m.updatedAt).toLocaleDateString()})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  aria-expanded={isOpen}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
                >
                  <span>{isOpen ? "Hide" : "Open"}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </header>

              {/* Collapsible Metric Body */}
              {isOpen && (
                <>
                  <div className="p-6 sm:p-8 flex flex-col gap-6">
                    {isAdmin && selectedDeptId === "all" ? (
                      <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] space-y-1.5">
                        <p className="text-sm font-semibold text-[#1A1C1A]">
                          Select a Department to View Criterion {m.code} Submission
                        </p>
                        <p className="text-xs text-[#414844]">
                          Use the filter dropdown above or click &quot;View Submission →&quot; in the table to inspect an individual department&apos;s qualitative text and attachments.
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Submitted / Editing Banner */}
                        {!isAdmin && m.isSubmitted && !m.isEditing && (
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-[#DDE4DE]/50 border border-[#C1C8C2] rounded-[12px]">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1B4332] text-[#CFFBE2] rounded-full text-[11px] font-semibold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Data Submitted
                                </span>
                                {m.updatedAt && (
                                  <span className="text-[11px] text-[#414844]">
                                    Submitted:{" "}
                                    {new Date(m.updatedAt).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#414844]">
                                Data is submitted and locked. Click &quot;Edit Submission&quot; if you need to update text or replace uploaded documents.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => m.setIsEditing(true)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold border border-[#C1C8C2] bg-white hover:bg-[#F3F4F1] text-[#1A1C1A] rounded-full transition-colors whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit Submission
                            </button>
                          </div>
                        )}

                        {!isAdmin && m.isSubmitted && m.isEditing && (
                          <div className="flex items-center justify-between p-3.5 bg-[#FFEDE5] border border-[#C1C8C2] rounded-[12px] text-xs">
                            <span className="font-semibold text-[#682C00]">
                              Editing Mode: You can modify description and replace or add attachments.
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                m.setIsEditing(false);
                                loadCriterionData();
                              }}
                              className="text-[#682C00] hover:underline font-semibold"
                            >
                              Cancel Edit
                            </button>
                          </div>
                        )}

                        {/* Metric Question Callout */}
                        <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex items-start gap-3">
                          <MetricIcon className="w-5 h-5 text-[#012D1D] shrink-0 mt-0.5" />
                          <p className="text-[15px] font-medium text-[#1A1C1A] leading-relaxed">
                            {m.question}
                          </p>
                        </div>

                        {/* Description */}
                        <div className="flex flex-col gap-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor={`desc-${m.code}`}
                              className="text-[15px] font-semibold text-[#1A1C1A]"
                            >
                              {isAdmin
                                ? "Department's Qualitative Narrative"
                                : "Description (Maximum 500 words)"}
                            </label>

                            <div className="flex items-center gap-3">
                              <span
                                className={`font-mono text-xs tabular-nums ${
                                  m.words > maxWords
                                    ? "text-[#BA1A1A] font-semibold"
                                    : "text-[#414844]"
                                }`}
                              >
                                Words:{" "}
                                <strong className="text-[#1A1C1A] font-semibold">
                                  {m.words}
                                </strong>{" "}
                                / {maxWords}
                              </span>
                              <div
                                className="w-24 h-1.5 rounded-full bg-[#E8E8E5] overflow-hidden"
                                aria-hidden="true"
                              >
                                <div
                                  style={{ width: `${wordPct}%` }}
                                  className={`h-full rounded-full transition-all ${
                                    m.words > maxWords
                                      ? "bg-[#BA1A1A]"
                                      : "bg-[#012D1D]"
                                  }`}
                                />
                              </div>
                            </div>
                          </div>

                          {isAdmin ? (
                            <div className="min-h-[140px] p-4 text-sm bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] whitespace-pre-wrap text-[#1A1C1A] leading-relaxed">
                              {m.desc.trim() ? (
                                m.desc
                              ) : (
                                <span className="text-[#717973] italic">
                                  No narrative description submitted by this department yet.
                                </span>
                              )}
                            </div>
                          ) : (
                            <>
                              <textarea
                                id={`desc-${m.code}`}
                                rows={5}
                                value={m.desc}
                                disabled={isLocked}
                                onChange={(e) => {
                                  m.setDesc(e.target.value);
                                  m.setIsSaved(false);
                                }}
                                placeholder={m.placeholder}
                                className={`w-full rounded-[12px] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:outline-none transition-colors resize-y ${
                                  isLocked
                                    ? "bg-[#F3F4F1] text-[#414844] cursor-not-allowed"
                                    : "bg-[#F3F4F1] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D]"
                                }`}
                              />
                              {m.words > maxWords && (
                                <p className="text-xs text-[#BA1A1A]">
                                  Word limit exceeded by {m.words - maxWords} words. Please shorten your response.
                                </p>
                              )}
                            </>
                          )}
                        </div>

                        <hr className="border-[#C1C8C2]" />

                        {/* Supporting Document & Additional Information (2-Column Balanced Row) */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                          {/* Supporting Document */}
                          <div className="flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                Supporting Document
                              </span>
                              <span className="text-xs text-[#414844]">
                                PDF / Word
                              </span>
                            </div>

                            {!isAdmin && (
                              <input
                                type="file"
                                ref={m.suppInputRef}
                                onChange={m.onSuppChange}
                                accept=".pdf,.doc,.docx"
                                className="hidden"
                              />
                            )}

                            {m.supportingDoc ? (
                              <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <FileCheck2 className="w-5 h-5 text-[#012D1D] shrink-0" />
                                  <div className="min-w-0">
                                    <p className="text-xs font-semibold text-[#1A1C1A] truncate">
                                      {m.supportingDoc.name}
                                    </p>
                                    {m.supportingDoc.size && (
                                      <p className="text-[11px] text-[#414844]">
                                        {m.supportingDoc.size}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {m.supportingDoc.url && (
                                    <a
                                      href={m.supportingDoc.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3 py-1 text-xs font-semibold text-[#012D1D] hover:bg-[#DDE4DE] transition-colors"
                                    >
                                      <span>Open</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                  {!isAdmin && !isLocked && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          m.suppInputRef.current?.click()
                                        }
                                        className="text-xs font-medium text-[#012D1D] hover:underline px-1.5"
                                      >
                                        Replace
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          m.setSupportingDoc(null);
                                          m.setIsSaved(false);
                                        }}
                                        aria-label="Remove supporting document"
                                        className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            ) : isAdmin || isLocked ? (
                              <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex items-center gap-3 text-xs text-[#414844] italic">
                                No supporting document uploaded.
                              </div>
                            ) : (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => m.suppInputRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    m.suppInputRef.current?.click();
                                  }
                                }}
                                className="rounded-[12px] bg-[#F3F4F1] border border-dashed border-[#717973] p-5 flex items-center gap-4 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
                              >
                                <div className="w-10 h-10 rounded-full bg-white border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
                                  <Upload className="w-5 h-5" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-sm font-medium text-[#1A1C1A]">
                                    Upload Supporting Document
                                  </span>
                                  <span className="text-xs text-[#414844]">
                                    {m.supportingHint}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Additional Information */}
                          <div className="flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                Additional Information
                              </span>
                              <span className="text-xs text-[#414844]">
                                Multiple Files
                              </span>
                            </div>

                            {!isAdmin && !isLocked && (
                              <>
                                <input
                                  type="file"
                                  multiple
                                  ref={m.addInputRef}
                                  onChange={m.onAddFilesChange}
                                  className="hidden"
                                />
                                <div
                                  role="button"
                                  tabIndex={0}
                                  onClick={() => m.addInputRef.current?.click()}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      m.addInputRef.current?.click();
                                    }
                                  }}
                                  className="rounded-[12px] bg-[#F3F4F1] border border-dashed border-[#717973] p-5 flex items-center gap-4 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
                                >
                                  <div className="w-10 h-10 rounded-full bg-white border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
                                    <Upload className="w-5 h-5" />
                                  </div>
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-sm font-medium text-[#1A1C1A]">
                                      Upload Additional Information
                                    </span>
                                    <span className="text-xs text-[#414844]">
                                      Attach annexures or extra documents
                                    </span>
                                  </div>
                                </div>
                              </>
                            )}

                            {m.additionalFiles.length === 0 ? (
                              (isAdmin || isLocked) && (
                                <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex items-center gap-3 text-xs text-[#414844] italic">
                                  No additional files provided.
                                </div>
                              )
                            ) : (
                              <ul className="flex flex-col gap-2">
                                {m.additionalFiles.map((item, idx) => (
                                  <li
                                    key={item.id || idx}
                                    className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                                  >
                                    <span className="font-medium text-[#1A1C1A] truncate">
                                      {idx + 1}. {item.name}{" "}
                                      {item.size ? `(${item.size})` : ""}
                                    </span>
                                    <div className="flex items-center gap-2 shrink-0">
                                      {item.url && (
                                        <a
                                          href={item.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[#012D1D] hover:underline font-semibold inline-flex items-center gap-1"
                                        >
                                          <span>Open</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      )}
                                      {!isAdmin && !isLocked && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            m.onRemoveAddFile(item.id)
                                          }
                                          aria-label="Remove file"
                                          className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Card Footer Actions (Department Mode) */}
                  {!isAdmin && (
                    <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs text-[#414844]">
                        <Info className="w-4 h-4 text-[#414844] shrink-0" />
                        <span>
                          {isLocked
                            ? "Submitted and locked for IQAC verification."
                            : m.desc.trim()
                            ? "Ready to submit or save as draft."
                            : "Enter your response to enable submission."}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {isLocked ? (
                          <button
                            type="button"
                            onClick={() => m.setIsEditing(true)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit Submission</span>
                          </button>
                        ) : (
                          <>
                            {m.isSubmitted && m.isEditing && (
                              <button
                                type="button"
                                onClick={() => {
                                  m.setIsEditing(false);
                                  loadCriterionData();
                                }}
                                className="inline-flex items-center justify-center rounded-full bg-white text-[#414844] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                              >
                                Cancel Edit
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => m.onSave(false)}
                              disabled={m.words > maxWords}
                              className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB] disabled:opacity-50"
                            >
                              Save as Draft
                            </button>
                            <button
                              type="button"
                              onClick={() => m.onSave(true)}
                              disabled={m.words > maxWords || !m.desc.trim()}
                              className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99] disabled:bg-[#E2E3E0] disabled:text-[#414844] disabled:cursor-not-allowed"
                            >
                              {m.isSubmitted && m.isEditing
                                ? `Update & Re-Submit ${m.code}`
                                : `Submit ${m.code}`}
                            </button>
                          </>
                        )}
                      </div>
                    </footer>
                  )}
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};

export default Criterion1_1;
