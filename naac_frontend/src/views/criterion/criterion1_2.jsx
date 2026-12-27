import React, { useState, useEffect, useRef } from "react";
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
  BarChart3,
  Zap,
  Upload,
  ImagePlus,
  FileCheck2,
  X,
  Info,
  Pencil,
  ExternalLink,
} from "lucide-react";
import CriterionService from "@/service/criterionService";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import AdminCriterionDirectory, {
  AdminSummaryKpiStrip,
  computeAdminSummary,
} from "@/components/AdminCriterionDirectory";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import CourseService from "@/service/courseService";

const Criterion1_2 = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  // Role detection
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
  const [isAutoCalculating, setIsAutoCalculating] = useState(false);

  // Storage keys for draft persistence (Scoped by department and academicYear)
  const deptIdKey = user?.departmentId || user?.username || "default";
  const storageKey121 = `naac_121_${deptIdKey}_${academicYear}`;

  // Metric 1.2.1 Quantitative Numerical State
  const [newCoursesCount, setNewCoursesCount] = useState(""); // 1.2.1.1
  const [totalCoursesCount, setTotalCoursesCount] = useState(""); // 1.2.1.2
  const [autoCalculatedInfo, setAutoCalculatedInfo] = useState(null);

  // Specific Document Uploads (4 required + public link as per NAAC template)
  const [docTemplate, setDocTemplate] = useState(null); // Institutional data in prescribed format
  const [webLink, setWebLink] = useState(""); // Relevant information in institutional website
  const [docWebProof, setDocWebProof] = useState(null); // Proof / screenshot / doc for public disclosure
  const [docBosMinutes, setDocBosMinutes] = useState(null); // Minutes of Board of Studies meeting
  const [docAcademicCouncil, setDocAcademicCouncil] = useState(null); // Subsequent Academic Council extracts
  const [additionalFiles, setAdditionalFiles] = useState([]); // Any supplementary files

  // Status flags
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [isExpanded, setIsExpanded] = useState(true);

  // File Input Refs
  const docTemplateRef = useRef(null);
  const docWebProofRef = useRef(null);
  const docBosMinutesRef = useRef(null);
  const docAcademicCouncilRef = useRef(null);
  const addFilesRef = useRef(null);

  // Live Formula Calculation: (1.2.1.1 / 1.2.1.2) * 100
  const calculatedPercentage = React.useMemo(() => {
    const num = parseFloat(newCoursesCount);
    const denom = parseFloat(totalCoursesCount);
    if (!isNaN(num) && !isNaN(denom) && denom > 0) {
      const pct = (num / denom) * 100;
      return pct.toFixed(2);
    }
    return "0.00";
  }, [newCoursesCount, totalCoursesCount]);

  // Load Submissions from Backend
  const loadSubmissionData = async () => {
    const reqId = ++latestRequestRef.current;
    setIsLoadingData(true);
    try {
      const targetDeptId = isAdmin
        ? selectedDeptId !== "all"
          ? selectedDeptId
          : undefined
        : user?.departmentId;

      const params = { academicYear, criterionCode: "1.2.1" };
      if (targetDeptId) params.departmentId = targetDeptId;

      const res = await CriterionService.getSubmissions(params);
      if (reqId !== latestRequestRef.current) return;
      if (res?.data?.success) {
        const { data: submissions, departments } = res.data;

        if (departments) {
          setDepartmentStatuses(departments);
        }

        if (targetDeptId && submissions) {
          const sub = submissions.find(
            (s) => s.criterionCode === "1.2.1" && s.departmentId === parseInt(targetDeptId)
          );

          if (sub) {
            const data = sub.supportingDoc || {};
            setNewCoursesCount(data.newCoursesCount !== undefined ? String(data.newCoursesCount) : "");
            setTotalCoursesCount(data.totalCoursesCount !== undefined ? String(data.totalCoursesCount) : "");
            setDocTemplate(data.docTemplate || null);
            setWebLink(data.webLink || "");
            setDocWebProof(data.docWebProof || null);
            setDocBosMinutes(data.docBosMinutes || null);
            setDocAcademicCouncil(data.docAcademicCouncil || null);
            setAdditionalFiles(sub.additionalFiles || []);
            setIsSaved(true);
            setIsSubmitted(sub.isSubmitted);
            setIsEditing(false);
            setUpdatedAt(sub.updatedAt);
            if (data.autoCalculatedInfo) setAutoCalculatedInfo(data.autoCalculatedInfo);
          } else {
            setIsEditing(false);
            // Check year-scoped localStorage for department
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey121);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setNewCoursesCount(parsed.newCoursesCount !== undefined ? String(parsed.newCoursesCount) : "");
                setTotalCoursesCount(parsed.totalCoursesCount !== undefined ? String(parsed.totalCoursesCount) : "");
                setDocTemplate(parsed.docTemplate || null);
                setWebLink(parsed.webLink || "");
                setDocWebProof(parsed.docWebProof || null);
                setDocBosMinutes(parsed.docBosMinutes || null);
                setDocAcademicCouncil(parsed.docAcademicCouncil || null);
                setAdditionalFiles(parsed.additionalFiles || []);
                setIsSaved(true);
                setIsSubmitted(false);
                setUpdatedAt(parsed.updatedAt || null);
                if (parsed.autoCalculatedInfo) setAutoCalculatedInfo(parsed.autoCalculatedInfo);
              } else {
                resetForm();
              }
            } else {
              resetForm();
            }
          }
        }
      }
    } catch (err) {
      console.error("Failed to load criterion 1.2 submissions:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const resetForm = () => {
    setNewCoursesCount("");
    setTotalCoursesCount("");
    setDocTemplate(null);
    setWebLink("");
    setDocWebProof(null);
    setDocBosMinutes(null);
    setDocAcademicCouncil(null);
    setAdditionalFiles([]);
    setIsSaved(false);
    setIsSubmitted(false);
    setIsEditing(false);
    setUpdatedAt(null);
    setAutoCalculatedInfo(null);
  };

  useEffect(() => {
    loadSubmissionData();
  }, [isAdmin, selectedDeptId, academicYear, user?.departmentId]);

  // AUTO-CALCULATION from Course Management Database
  const handleAutoCalculateFromDB = async () => {
    setIsAutoCalculating(true);
    try {
      const deptId = user?.departmentId;
      const res = await CourseService.getAllCourses({ departmentId: deptId });
      if (res?.data?.success) {
        const courses = res.data.data || [];
        const currentYearNum = parseInt(academicYear.split("-")[0]) || new Date().getFullYear();
        const fiveYearsAgo = currentYearNum - 4; // e.g. 2020 to 2024 (5 years span)

        // 1.2.1.1: Courses introduced during the last five years
        const newCourses = courses.filter(
          (c) => c.yearOfOffering && c.yearOfOffering >= fiveYearsAgo && c.yearOfOffering <= currentYearNum
        );

        // 1.2.1.2: Consolidated number of courses offered across all Programmes (without repeat count)
        const totalUniqueCourses = courses.length;

        setNewCoursesCount(String(newCourses.length));
        setTotalCoursesCount(String(totalUniqueCourses));
        setAutoCalculatedInfo({
          calculatedAt: new Date().toISOString(),
          span: `${fiveYearsAgo} - ${currentYearNum}`,
          newCoursesList: newCourses.map((c) => `${c.code} - ${c.name} (${c.yearOfOffering})`),
        });
        setIsSaved(false);
        toast.success(
          `Auto-calculated: ${newCourses.length} new courses in last 5 yrs out of ${totalUniqueCourses} total courses!`
        );
      } else {
        toast.error("Could not fetch course database records");
      }
    } catch (error) {
      toast.error("Failed to auto-calculate from courses database");
    } finally {
      setIsAutoCalculating(false);
    }
  };

  // Generic File Upload Handler helper
  const handleFileUpload = (e, setter, label) => {
    const file = e.target.files?.[0];
    if (file) {
      setter({
        name: file.name,
        size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
      });
      setIsSaved(false);
      toast.success(`${label} selected: ${file.name}`);
    }
  };

  // Additional Files handler
  const handleAddAdditionalFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const newItems = files.map((f, idx) => ({
        id: Date.now() + idx,
        name: f.name,
        size: (f.size / (1024 * 1024)).toFixed(2) + " MB",
      }));
      setAdditionalFiles((prev) => [...prev, ...newItems]);
      setIsSaved(false);
      toast.success(`${files.length} supplementary file(s) added`);
    }
    if (addFilesRef.current) addFilesRef.current.value = "";
  };

  // Save / Submit Handler
  const handleSave = async (isFinalSubmit = false) => {
    const payloadData = {
      newCoursesCount: parseInt(newCoursesCount) || 0,
      totalCoursesCount: parseInt(totalCoursesCount) || 0,
      percentage: parseFloat(calculatedPercentage) || 0,
      docTemplate,
      webLink,
      docWebProof,
      docBosMinutes,
      docAcademicCouncil,
      autoCalculatedInfo,
      updatedAt: new Date().toISOString(),
    };

    // Save to local storage draft
    localStorage.setItem(storageKey121, JSON.stringify(payloadData));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved(true);
        toast.success(isFinalSubmit ? "1.2 submitted" : "1.2 draft saved");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.2.1",
        academicYear,
        description: `Metric 1.2.1: ${newCoursesCount} new courses out of ${totalCoursesCount} total courses (${calculatedPercentage}%)`,
        supportingDoc: payloadData,
        additionalFiles,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved(true);
      setIsSubmitted(isFinalSubmit);
      if (isFinalSubmit) setIsEditing(false);
      setUpdatedAt(new Date().toISOString());
      toast.success(isFinalSubmit ? "Criterion 1.2 response submitted successfully" : "Criterion 1.2 draft saved");
      loadSubmissionData();
    } catch (error) {
      toast.error("Failed to sync with server. Local draft saved.");
    }
  };

  // Admin summary metrics
  const adminSummary = React.useMemo(() => {
    const totalDepts = departmentStatuses.length;
    let submittedCount = 0;
    let draftCount = 0;
    let notStartedCount = 0;

    departmentStatuses.forEach((d) => {
      const isSub = d.sub121?.status === "SUBMITTED";
      const isDraft = !isSub && (d.sub121?.status === "DRAFT" || d.sub121?.hasContent);

      if (isSub) submittedCount++;
      else if (isDraft) draftCount++;
      else notStartedCount++;
    });

    return { totalDepts, submittedCount, draftCount, notStartedCount };
  }, [departmentStatuses]);

  const selectedDepartmentObj = departmentStatuses.find(
    (d) => d.departmentId === parseInt(selectedDeptId)
  );

  const isLocked = !isAdmin && isSubmitted && !isEditing;

  const docSlots = [
    {
      key: "template",
      title: "1. Institutional Data in Prescribed Format",
      badge: "Excel / PDF",
      description: "Completed Data Template of new courses introduced.",
      dropLabel: "Upload Data Template (Excel / PDF)",
      accept: ".xlsx,.xls,.csv,.pdf",
      inputRef: docTemplateRef,
      file: docTemplate,
      setter: setDocTemplate,
      toastLabel: "Data template",
      Icon: Upload,
      adminLabel: "Data Template",
      emptyText: "No data template uploaded.",
    },
    {
      key: "web",
      title: "2. Relevant Information in Institutional Website",
      badge: "Public URL",
      description: null,
      dropLabel: "Attach Disclosure Proof (PDF / Screenshot)",
      accept: ".pdf,.png,.jpg,.jpeg",
      inputRef: docWebProofRef,
      file: docWebProof,
      setter: setDocWebProof,
      toastLabel: "Web disclosure proof",
      Icon: ImagePlus,
      adminLabel: "Attached Proof",
      emptyText: "No disclosure proof attached.",
      hasUrl: true,
    },
    {
      key: "bos",
      title: "3. Minutes of Board of Studies (BOS) Meeting",
      badge: "PDF / Word",
      description: null,
      dropLabel: "Upload BOS Minutes (PDF / Word)",
      accept: ".pdf,.doc,.docx",
      inputRef: docBosMinutesRef,
      file: docBosMinutes,
      setter: setDocBosMinutes,
      toastLabel: "BOS Minutes",
      Icon: Upload,
      adminLabel: "BOS Minutes",
      emptyText: "No BOS minutes uploaded.",
    },
    {
      key: "ac",
      title: "4. Subsequent Academic Council Meeting Extracts",
      badge: "PDF",
      description: null,
      dropLabel: "Upload Academic Council Extracts (PDF)",
      accept: ".pdf",
      inputRef: docAcademicCouncilRef,
      file: docAcademicCouncil,
      setter: setDocAcademicCouncil,
      toastLabel: "Academic Council Extracts",
      Icon: Upload,
      adminLabel: "Academic Council",
      emptyText: "No Academic Council extracts uploaded.",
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
                  CRITERION 1.2
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    30 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Academic Flexibility
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Percentage of new courses introduced across all programmes during the last five years."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAdmin && (
                <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-4 py-1.5 font-mono text-xs tabular-nums">
                  {isSubmitted ? 1 : 0} / 1 Submitted • 30 Weightage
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

          {isAdmin && (
            <AdminSummaryKpiStrip criterionLabel="1.2" summary={adminSummary} />
          )}
        </section>

        {/* ADMIN EXCLUSIVE: Filterable & Paginated Department Directory */}
        {isAdmin && (
          <AdminCriterionDirectory
            departmentStatuses={departmentStatuses}
            subKeys={["sub121"]}
            selectedDeptId={selectedDeptId}
            setSelectedDeptId={setSelectedDeptId}
            summary={adminSummary}
          />
        )}

        {/* IQAC Verification & Review Controls */}
        {(() => {
          const targetObj = isAdmin
            ? selectedDeptId !== "all"
              ? selectedDepartmentObj
              : null
            : departmentStatuses.find(
                (d) => d.departmentId === user?.departmentId
              );
          if (!targetObj?.sub121?.id) return null;
          return (
            <SubmissionReviewBar
              submission={{
                ...targetObj.sub121,
                isSubmitted: targetObj.sub121.status === "SUBMITTED",
              }}
              isAdmin={isAdmin}
              onReviewed={loadSubmissionData}
            />
          );
        })()}

        {/* Metric 1.2.1 Workspace Card */}
        <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Metric Meta Header */}
          <header
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                1.2.1
              </span>

              <span className="text-sm font-medium text-[#1A1C1A]">
                Quantitative Metric (QnM)
              </span>

              <span className="text-[#C1C8C2]" aria-hidden="true">
                •
              </span>

              <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                Weightage: 30
              </span>

              {isSubmitted ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] text-[#CFFBE2] px-3.5 py-1 text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Submitted</span>
                </span>
              ) : isSaved || newCoursesCount ? (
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

              {updatedAt && (
                <span className="text-xs text-[#414844]">
                  (Updated: {new Date(updatedAt).toLocaleDateString()})
                </span>
              )}
            </div>

            <button
              type="button"
              aria-expanded={isExpanded}
              className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
            >
              <span>{isExpanded ? "Hide" : "Open"}</span>
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </header>

          {/* Metric Body */}
          {isExpanded && (
            <>
              <div className="p-6 sm:p-8 flex flex-col gap-6">
                {isAdmin && selectedDeptId === "all" ? (
                  <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] space-y-1.5">
                    <p className="text-sm font-semibold text-[#1A1C1A]">
                      Select a Department to View Criterion 1.2.1 Submission
                    </p>
                    <p className="text-xs text-[#414844]">
                      Use the filter dropdown above or click &quot;View Submission →&quot; in the summary table.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Submitted Status & Edit Banner */}
                    {!isAdmin && isSubmitted && !isEditing && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-[#DDE4DE]/50 border border-[#C1C8C2] rounded-[12px]">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#1B4332] text-[#CFFBE2] rounded-full text-[11px] font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              Data Submitted
                            </span>
                            {updatedAt && (
                              <span className="text-[11px] text-[#414844]">
                                Submitted:{" "}
                                {new Date(updatedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#414844]">
                            Criterion 1.2 is submitted and locked. Click &quot;Edit Submission&quot; to make corrections to numbers or replace uploaded documents.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsEditing(true)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold border border-[#C1C8C2] bg-white hover:bg-[#F3F4F1] text-[#1A1C1A] rounded-full transition-colors whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit Submission
                        </button>
                      </div>
                    )}

                    {/* Currently In Edit Mode Notification */}
                    {!isAdmin && isSubmitted && isEditing && (
                      <div className="flex items-center justify-between p-3.5 bg-[#FFEDE5] border border-[#C1C8C2] rounded-[12px] text-xs">
                        <span className="font-semibold text-[#682C00]">
                          Editing Mode: You can modify course counts, links, and replace/remove attached PDF files.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditing(false);
                            loadSubmissionData();
                          }}
                          className="text-[#682C00] hover:underline font-semibold"
                        >
                          Cancel Edit
                        </button>
                      </div>
                    )}

                    {/* Metric Question Callout */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex items-start gap-3">
                      <BarChart3 className="w-5 h-5 text-[#012D1D] shrink-0 mt-0.5" />
                      <p className="text-[15px] font-medium text-[#1A1C1A] leading-relaxed">
                        1.2.1 : Percentage of new courses introduced out of the total number of courses across all programmes offered during the last five years
                      </p>
                    </div>

                    {/* Quantitative Assessment Data Section */}
                    <section
                      aria-label="Quantitative Assessment Data"
                      className="flex flex-col gap-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-0.5">
                          <h2 className="text-[17px] font-semibold text-[#1A1C1A]">
                            Quantitative Assessment Data
                          </h2>
                          <p className="text-xs text-[#414844]">
                            Enter numbers manually or auto-calculate directly from your department course database.
                          </p>
                        </div>

                        {!isAdmin && !isLocked && (
                          <button
                            type="button"
                            onClick={handleAutoCalculateFromDB}
                            disabled={isAutoCalculating}
                            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99] disabled:opacity-50 shrink-0"
                          >
                            <Zap className="w-4 h-4" />
                            <span>
                              {isAutoCalculating
                                ? "Calculating..."
                                : "Auto-Calculate from Course Database"}
                            </span>
                          </button>
                        )}
                      </div>

                      {/* 2-Column Numeric Inputs */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col justify-between gap-4">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="input-1211"
                              className="text-[15px] font-semibold text-[#1A1C1A]"
                            >
                              1.2.1.1 : Number of new courses introduced during the last five years
                            </label>
                            <span className="text-xs text-[#414844]">
                              Total new courses newly introduced/offered in syllabus in last 5 yrs.
                            </span>
                          </div>
                          {isAdmin ? (
                            <div className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2.5 font-mono text-sm font-semibold text-[#1A1C1A] tabular-nums">
                              {newCoursesCount || "0"}
                            </div>
                          ) : (
                            <input
                              id="input-1211"
                              type="number"
                              min="0"
                              value={newCoursesCount}
                              disabled={isLocked}
                              onChange={(e) => {
                                setNewCoursesCount(e.target.value);
                                setIsSaved(false);
                              }}
                              placeholder="e.g. 18"
                              className={`w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2.5 font-mono text-sm text-[#1A1C1A] tabular-nums placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none ${
                                isLocked ? "opacity-70 cursor-not-allowed" : ""
                              }`}
                            />
                          )}
                        </div>

                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col justify-between gap-4">
                          <div className="flex flex-col gap-1">
                            <label
                              htmlFor="input-1212"
                              className="text-[15px] font-semibold text-[#1A1C1A]"
                            >
                              1.2.1.2 : Consolidated number of courses offered across all Programmes (without repeat count)
                            </label>
                            <span className="text-xs text-[#414844]">
                              Total unique courses offered by the department during the last 5 years.
                            </span>
                          </div>
                          {isAdmin ? (
                            <div className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2.5 font-mono text-sm font-semibold text-[#1A1C1A] tabular-nums">
                              {totalCoursesCount || "0"}
                            </div>
                          ) : (
                            <input
                              id="input-1212"
                              type="number"
                              min="0"
                              value={totalCoursesCount}
                              disabled={isLocked}
                              onChange={(e) => {
                                setTotalCoursesCount(e.target.value);
                                setIsSaved(false);
                              }}
                              placeholder="e.g. 75"
                              className={`w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2.5 font-mono text-sm text-[#1A1C1A] tabular-nums placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none ${
                                isLocked ? "opacity-70 cursor-not-allowed" : ""
                              }`}
                            />
                          )}
                        </div>
                      </div>

                      {/* Auto-calculation breakdown info if available */}
                      {autoCalculatedInfo && (
                        <div className="p-3.5 bg-[#DDE4DE]/40 border border-[#C1C8C2] rounded-[12px] text-xs space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#414844]">
                            <span className="font-semibold text-[#012D1D]">
                              ⚡ Database Auto-Calculation (Span:{" "}
                              {autoCalculatedInfo.span})
                            </span>
                            <span>
                              {new Date(
                                autoCalculatedInfo.calculatedAt
                              ).toLocaleTimeString()}
                            </span>
                          </div>
                          {autoCalculatedInfo.newCoursesList?.length > 0 && (
                            <p className="text-[11px] text-[#414844] truncate">
                              Detected new courses:{" "}
                              {autoCalculatedInfo.newCoursesList
                                .slice(0, 5)
                                .join(", ")}
                              {autoCalculatedInfo.newCoursesList.length > 5
                                ? "..."
                                : ""}
                            </p>
                          )}
                        </div>
                      )}

                      {/* NAAC Calculation Formula & Live Result Strip */}
                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[11px] font-medium text-[#414844] uppercase tracking-wider">
                            NAAC Calculation Formula
                          </span>
                          <span className="inline-flex items-center rounded-[8px] bg-white border border-[#C1C8C2] px-3 py-1.5 font-mono text-xs text-[#1A1C1A] tabular-nums">
                            Percentage = (1.2.1.1 ÷ 1.2.1.2) × 100
                          </span>
                        </div>

                        <div className="flex items-center gap-4 pl-6 border-l border-[#C1C8C2]">
                          <div className="flex flex-col items-end">
                            <span className="text-[11px] font-medium text-[#414844] uppercase tracking-wider">
                              Calculated Result
                            </span>
                            <div className="flex items-baseline gap-2">
                              <span className="font-headline text-[28px] leading-[36px] font-bold text-[#012D1D] tabular-nums">
                                {calculatedPercentage}%
                              </span>
                              <span className="font-mono text-xs text-[#414844] tabular-nums">
                                ({newCoursesCount || 0} /{" "}
                                {totalCoursesCount || 0} × 100)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Specific Document Uploads Section */}
                    <section
                      aria-label="Specific Document Uploads"
                      className="flex flex-col gap-4"
                    >
                      <div className="flex flex-col gap-0.5">
                        <h2 className="text-[17px] font-semibold text-[#1A1C1A]">
                          Specific Document Uploads (As Per NAAC Guidelines)
                        </h2>
                        <p className="text-xs text-[#414844]">
                          Upload the specific verification documents required for Criterion 1.2.1.
                        </p>
                      </div>

                      {/* 2x2 Grid of Specific Document Upload Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                        {docSlots.map((slot) => {
                          const SlotIcon = slot.Icon;
                          return (
                            <div
                              key={slot.key}
                              className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col justify-between gap-4"
                            >
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                    {slot.title}
                                  </span>
                                  <span className="text-xs text-[#414844] shrink-0">
                                    {slot.badge}
                                  </span>
                                </div>
                                {slot.description && (
                                  <p className="text-xs text-[#414844]">
                                    {slot.description}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-col gap-2.5">
                                {slot.hasUrl &&
                                  (isAdmin || isLocked ? (
                                    <div className="p-3 bg-white border border-[#C1C8C2] rounded-[12px] text-xs">
                                      <span className="text-[#414844] block text-[10px]">
                                        Website URL:
                                      </span>
                                      {webLink ? (
                                        <a
                                          href={
                                            webLink.startsWith("http")
                                              ? webLink
                                              : `https://${webLink}`
                                          }
                                          target="_blank"
                                          rel="noreferrer"
                                          className="font-semibold text-[#012D1D] hover:underline break-all inline-flex items-center gap-1"
                                        >
                                          <span>{webLink}</span>
                                          <ExternalLink className="w-3 h-3 shrink-0" />
                                        </a>
                                      ) : (
                                        <span className="text-[#717973] italic">
                                          No web link provided
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <input
                                      type="url"
                                      value={webLink}
                                      onChange={(e) => {
                                        setWebLink(e.target.value);
                                        setIsSaved(false);
                                      }}
                                      placeholder="https://manuu.edu.in/department/syllabus"
                                      className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none"
                                    />
                                  ))}

                                {!isAdmin && !isLocked && (
                                  <input
                                    type="file"
                                    ref={slot.inputRef}
                                    onChange={(e) =>
                                      handleFileUpload(
                                        e,
                                        slot.setter,
                                        slot.toastLabel
                                      )
                                    }
                                    accept={slot.accept}
                                    className="hidden"
                                  />
                                )}

                                {slot.file ? (
                                  <div className="rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2.5 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <FileCheck2 className="w-4 h-4 text-[#012D1D] shrink-0" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium text-[#1A1C1A] truncate">
                                          {slot.file.name}
                                        </p>
                                        {slot.file.size && (
                                          <p className="text-[10px] text-[#414844]">
                                            {slot.file.size}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    {isAdmin || isLocked ? (
                                      <span className="px-2.5 py-0.5 bg-[#DDE4DE] text-[#012D1D] rounded-full text-[10px] font-semibold shrink-0">
                                        {slot.adminLabel}
                                      </span>
                                    ) : (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            slot.inputRef.current?.click()
                                          }
                                          className="text-[11px] font-medium text-[#012D1D] hover:underline"
                                        >
                                          Replace
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            slot.setter(null);
                                            setIsSaved(false);
                                          }}
                                          aria-label={`Remove ${slot.title}`}
                                          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors"
                                        >
                                          <X className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : isAdmin || isLocked ? (
                                  <p className="text-xs text-[#414844] italic py-1">
                                    {slot.emptyText}
                                  </p>
                                ) : (
                                  <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() =>
                                      slot.inputRef.current?.click()
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        slot.inputRef.current?.click();
                                      }
                                    }}
                                    className="rounded-[12px] bg-white border border-dashed border-[#717973] p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
                                  >
                                    <div className="w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
                                      <SlotIcon className="w-4 h-4" />
                                    </div>
                                    <span className="text-xs font-medium text-[#1A1C1A]">
                                      {slot.dropLabel}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Additional Information (Consistent Dropzone Pattern) */}
                    <section
                      aria-label="Additional Information"
                      className="flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[15px] font-semibold text-[#1A1C1A]">
                            Additional Information
                          </span>
                          <span className="text-xs text-[#414844]">
                            Any other relevant documents supporting syllabus revision or flexibility.
                          </span>
                        </div>
                        <span className="text-xs text-[#414844] shrink-0">
                          Multiple Files
                        </span>
                      </div>

                      {!isAdmin && !isLocked && (
                        <>
                          <input
                            type="file"
                            multiple
                            ref={addFilesRef}
                            onChange={handleAddAdditionalFiles}
                            className="hidden"
                          />
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => addFilesRef.current?.click()}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                addFilesRef.current?.click();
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

                      {additionalFiles.length === 0 ? (
                        (isAdmin || isLocked) && (
                          <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 text-xs text-[#414844] italic">
                            No additional files attached by this department.
                          </div>
                        )
                      ) : (
                        <ul className="flex flex-col gap-2">
                          {additionalFiles.map((item, idx) => (
                            <li
                              key={item.id || idx}
                              className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="font-medium text-[#1A1C1A] truncate">
                                {idx + 1}. {item.name}{" "}
                                {item.size ? `(${item.size})` : ""}
                              </span>
                              {!isAdmin && !isLocked && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAdditionalFiles((prev) =>
                                      prev.filter((f) => f.id !== item.id)
                                    );
                                    setIsSaved(false);
                                  }}
                                  aria-label="Remove file"
                                  className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </>
                )}
              </div>

              {/* Card Footer Actions */}
              {!isAdmin && (
                <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#414844]">
                    <Info className="w-4 h-4 text-[#414844] shrink-0" />
                    <span>
                      {isLocked
                        ? "Submitted and locked for IQAC verification."
                        : newCoursesCount || totalCoursesCount
                        ? "Ready to submit or save as draft."
                        : "Enter quantitative values to enable submission."}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isLocked ? (
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Submission</span>
                      </button>
                    ) : (
                      <>
                        {isSubmitted && isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditing(false);
                              loadSubmissionData();
                            }}
                            className="inline-flex items-center justify-center rounded-full bg-white text-[#414844] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSave(false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                        >
                          Save as Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave(true)}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99]"
                        >
                          {isSubmitted && isEditing
                            ? "Update & Re-Submit Criterion 1.2"
                            : "Submit Criterion 1.2"}
                        </button>
                      </>
                    )}
                  </div>
                </footer>
              )}
            </>
          )}
        </article>
      </div>
    </div>
  );
};

export default Criterion1_2;