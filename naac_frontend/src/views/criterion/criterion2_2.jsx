import React, { useState, useEffect, useMemo, useRef } from "react";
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
  Sparkles,
  Upload,
  FileCheck2,
  X,
  Info,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import CriterionService from "@/service/criterionService";
import UploadService from "@/service/uploadService";
import ProgramService from "@/service/programService";
import FacultyService from "@/service/facultyService";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import AdminCriterionDirectory, {
  AdminSummaryKpiStrip,
  computeAdminSummary,
} from "@/components/AdminCriterionDirectory";

const DOCS_222 = [
  {
    key: "certifiedTeachersList",
    label: "1. Certified List of Full-Time Teachers (with Dept Affiliation) *",
    badge: "PDF / Excel",
    dropLabel: "Upload Certified Teachers List",
    accept: ".pdf,.xlsx,.xls,.csv",
    required: true,
  },
  {
    key: "studentCountList",
    label: "2. Programme-Wise Student Count List (All Semesters) *",
    badge: "PDF / Excel",
    dropLabel: "Upload Student Count List",
    accept: ".pdf,.xlsx,.xls,.csv",
    required: true,
  },
  {
    key: "additionalSupportingDoc",
    label: "3. Any Other Relevant Supporting Document (Optional)",
    badge: "PDF / Image",
    dropLabel: "Upload Additional Document",
    accept: ".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg",
    required: false,
  },
];

const countWords = (text) =>
  String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const Criterion2_2 = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const isAdmin = user?.role === "admin";

  const { sessions, activeYear } = useAcademicSessions((activeYr) => {
    setAcademicYear(activeYr);
  });
  const [academicYear, setAcademicYear] = useState(activeYear);
  const latestRequestRef = useRef(0);

  const [selectedDeptId, setSelectedDeptId] = useState(
    isAdmin ? "all" : user?.departmentId ? String(user.departmentId) : ""
  );
  const [submissions, setSubmissions] = useState([]);
  const [departmentStatuses, setDepartmentStatuses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const [expanded, setExpanded] = useState({ "2.2.1": true, "2.2.2": true });

  // 2.2.1 state (QlM)
  const [desc221, setDesc221] = useState("");
  const [doc221, setDoc221] = useState(null);
  const [webLink221, setWebLink221] = useState("");
  const [isSubmitted221, setIsSubmitted221] = useState(false);
  const [isSaving221, setIsSaving221] = useState(false);

  // 2.2.2 state (QnM)
  const [totalStudents, setTotalStudents] = useState("");
  const [fullTimeTeachers, setFullTimeTeachers] = useState("");
  const [notes222, setNotes222] = useState("");
  const [docs222, setDocs222] = useState({});
  const [webLink222, setWebLink222] = useState("");
  const [isSubmitted222, setIsSubmitted222] = useState(false);
  const [isSaving222, setIsSaving222] = useState(false);
  const [isAutoFilling222, setIsAutoFilling222] = useState(false);

  const fileInputRefs = useRef({});

  const activeDeptId = isAdmin
    ? selectedDeptId !== "all"
      ? parseInt(selectedDeptId, 10)
      : null
    : user?.departmentId;

  const loadData = async () => {
    const reqId = ++latestRequestRef.current;
    setIsLoading(true);
    try {
      const params = { academicYear };
      if (!isAdmin && user?.departmentId) {
        params.departmentId = user.departmentId;
      } else if (isAdmin && selectedDeptId && selectedDeptId !== "all") {
        params.departmentId = selectedDeptId;
      }
      const res = await CriterionService.getSubmissions(params);
      if (reqId !== latestRequestRef.current) return;
      if (res?.data?.success) {
        setSubmissions(res.data.data || []);
        setDepartmentStatuses(res.data.departments || []);
      }
    } catch (error) {
      toast.error("Failed to load criterion 2.2 data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [academicYear, selectedDeptId, user?.departmentId]);

  const sub221 = useMemo(
    () =>
      submissions.find(
        (s) =>
          s.criterionCode === "2.2.1" &&
          (!activeDeptId || s.departmentId === activeDeptId)
      ),
    [submissions, activeDeptId]
  );

  const sub222 = useMemo(
    () =>
      submissions.find(
        (s) =>
          s.criterionCode === "2.2.2" &&
          (!activeDeptId || s.departmentId === activeDeptId)
      ),
    [submissions, activeDeptId]
  );

  // Sync 2.2.1
  useEffect(() => {
    const docData = sub221?.supportingDoc || {};
    setDesc221(sub221?.description || "");
    setDoc221(docData.file || (docData.name ? docData : null));
    setWebLink221(docData.webLink || "");
    setIsSubmitted221(Boolean(sub221?.isSubmitted));
  }, [sub221]);

  // Sync 2.2.2
  useEffect(() => {
    const docData = sub222?.supportingDoc || {};
    const vals = docData.values || {};
    setTotalStudents(vals.totalStudents ?? "");
    setFullTimeTeachers(vals.fullTimeTeachers ?? "");
    setNotes222(sub222?.description || "");

    const savedDocs = docData.documents || {};
    const mergedDocs = {};
    DOCS_222.forEach((d) => {
      mergedDocs[d.key] = savedDocs[d.key] || null;
    });
    if (!mergedDocs.certifiedTeachersList && docData.file) {
      mergedDocs.certifiedTeachersList = docData.file;
    }
    setDocs222(mergedDocs);
    setWebLink222(docData.webLink || "");
    setIsSubmitted222(Boolean(sub222?.isSubmitted));
  }, [sub222]);

  const maxWords221 = 500;
  const words221 = countWords(desc221);
  const wordPct221 = Math.min(100, Math.round((words221 / maxWords221) * 100));

  const ratio222 = useMemo(() => {
    const students = parseFloat(totalStudents) || 0;
    const teachers = parseFloat(fullTimeTeachers) || 0;
    if (teachers <= 0) {
      return {
        value: "N/A",
        subtext: "Enter at least 1 full-time teacher to calculate ratio",
      };
    }
    const r = (students / teachers).toFixed(2);
    return {
      value: `${r} : 1`,
      subtext: `${students} Students / ${teachers} Full-Time Teachers`,
    };
  }, [totalStudents, fullTimeTeachers]);

  const submittedCount =
    (isSubmitted221 ? 1 : 0) + (isSubmitted222 ? 1 : 0);

  const handleAutoFill222 = async () => {
    if (!activeDeptId) return;
    setIsAutoFilling222(true);
    try {
      const [progRes, facRes] = await Promise.all([
        ProgramService.getAllPrograms({ departmentId: activeDeptId, academicYear }),
        FacultyService.getAllFaculty({ departmentId: activeDeptId }),
      ]);
      const programs = progRes?.data?.data || [];
      const faculties = facRes?.data?.data?.faculties || [];
      const studentSum = programs.reduce(
        (sum, p) => sum + (parseInt(p.enrolledStudents, 10) || 0),
        0
      );
      const teacherCount = faculties.filter((f) => {
        if (f.status === "Inactive") return false;
        const desig = String(f.designation || "").toLowerCase();
        return (
          !desig.includes("guest") &&
          !desig.includes("visiting") &&
          !desig.includes("part-time") &&
          !desig.includes("adjunct")
        );
      }).length;

      setTotalStudents(String(studentSum));
      setFullTimeTeachers(String(teacherCount));
      toast.success("Auto-filled data from Department records");
    } catch (error) {
      toast.error("Failed to auto-fill data");
    } finally {
      setIsAutoFilling222(false);
    }
  };

  const handleSingleFileUpload = async (metricCode, folderKey, e, onSuccess) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading(`Uploading ${file.name}...`);
    try {
      const folder = `naac/criterion_${metricCode.replace(/\./g, "_")}`;
      const res = await UploadService.uploadFile(file, folder);
      if (res?.data?.success && res?.data?.data) {
        onSuccess(res.data.data);
        toast.success(`Uploaded: ${res.data.data.name}`, { id: toastId });
      } else {
        toast.error(res?.data?.message || "Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error(error?.data?.message || "Failed to upload document", {
        id: toastId,
      });
    }
  };

  const handleSave221 = async (submitFinal = false) => {
    if (!activeDeptId) {
      toast.error("Please select a department first");
      return;
    }
    if (words221 > maxWords221) {
      toast.error(`Word limit exceeded (${words221}/${maxWords221} words)`);
      return;
    }
    if (submitFinal && !desc221.trim()) {
      toast.error("Descriptive response is mandatory for 2.2.1.");
      return;
    }

    setIsSaving221(true);
    try {
      await CriterionService.saveSubmission({
        departmentId: activeDeptId,
        criterionCode: "2.2.1",
        academicYear,
        description: desc221,
        supportingDoc: {
          file: doc221,
          webLink: webLink221.trim(),
        },
        additionalFiles: [],
        isSubmitted: submitFinal,
      });
      setIsSubmitted221(submitFinal);
      toast.success(
        submitFinal ? "2.2.1 submitted successfully" : "2.2.1 draft saved"
      );
      loadData();
    } catch (error) {
      toast.error(error?.data?.message || "Failed to save 2.2.1");
    } finally {
      setIsSaving221(false);
    }
  };

  const handleSave222 = async (submitFinal = false) => {
    if (!activeDeptId) {
      toast.error("Please select a department first");
      return;
    }

    if (submitFinal) {
      if (totalStudents === "" || fullTimeTeachers === "") {
        toast.error("All required numeric fields must be filled for 2.2.2.");
        return;
      }
      const sNum = Number(totalStudents);
      const tNum = Number(fullTimeTeachers);
      if (isNaN(sNum) || sNum < 0 || !Number.isInteger(sNum)) {
        toast.error("Total Enrolled Students must be a non-negative whole number.");
        return;
      }
      if (isNaN(tNum) || tNum < 1 || !Number.isInteger(tNum)) {
        toast.error("Total Full-Time Teachers must be at least 1.");
        return;
      }
      for (const spec of DOCS_222) {
        if (spec.required !== false && !docs222[spec.key]) {
          toast.error(`Please upload "${spec.label}" for 2.2.2.`);
          return;
        }
      }
    }

    setIsSaving222(true);
    try {
      await CriterionService.saveSubmission({
        departmentId: activeDeptId,
        criterionCode: "2.2.2",
        academicYear,
        description: notes222,
        supportingDoc: {
          documents: docs222,
          webLink: webLink222.trim(),
          values: {
            totalStudents,
            fullTimeTeachers,
          },
        },
        additionalFiles: [],
        isSubmitted: submitFinal,
      });
      setIsSubmitted222(submitFinal);
      toast.success(
        submitFinal ? "2.2.2 submitted successfully" : "2.2.2 draft saved"
      );
      loadData();
    } catch (error) {
      toast.error(error?.data?.message || "Failed to save 2.2.2");
    } finally {
      setIsSaving222(false);
    }
  };

  const renderStatusPill = (submitted, hasDraft) => {
    if (submitted) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] text-[#CFFBE2] px-3.5 py-1 text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Submitted</span>
        </span>
      );
    }
    if (hasDraft) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDE4DE] text-[#012D1D] px-3.5 py-1 text-xs font-medium">
          <Clock className="w-3.5 h-3.5" />
          <span>Draft Saved</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE5] text-[#682C00] px-3.5 py-1 text-xs font-medium">
        <Clock className="w-3.5 h-3.5" />
        <span>Not Submitted</span>
      </span>
    );
  };

  const renderDocCard = ({
    refKey,
    label,
    badge,
    dropLabel,
    accept,
    file,
    onUpload,
    onRemove,
  }) => (
    <div
      key={refKey}
      className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[14px] font-semibold text-[#1A1C1A]">
          {label}
        </span>
        <span className="text-xs text-[#414844] shrink-0">{badge}</span>
      </div>

      {!isAdmin && (
        <input
          type="file"
          ref={(el) => {
            fileInputRefs.current[refKey] = el;
          }}
          onChange={onUpload}
          accept={accept}
          className="hidden"
        />
      )}

      {file ? (
        <div className="rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-4 h-4 text-[#012D1D] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#1A1C1A] truncate">
                {file.name}
              </p>
              {file.size && (
                <p className="text-[10px] text-[#414844]">{file.size}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {file.url && (
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#012D1D] hover:underline inline-flex items-center gap-1"
              >
                <span>Open</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {!isAdmin && (
              <button
                type="button"
                onClick={onRemove}
                aria-label="Remove file"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : isAdmin ? (
        <p className="text-xs text-[#414844] italic py-1">No file uploaded.</p>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRefs.current[refKey]?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRefs.current[refKey]?.click();
            }
          }}
          className="rounded-[12px] bg-white border border-dashed border-[#717973] p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
        >
          <div className="w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
            <Upload className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium text-[#1A1C1A]">{dropLabel}</span>
        </div>
      )}
    </div>
  );

  const adminSummary = useMemo(
    () => computeAdminSummary(departmentStatuses, ["sub221", "sub222"]),
    [departmentStatuses]
  );

  const groupSubs = [sub221, sub222].filter((s) => s?.id);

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
                  CRITERION 2.2
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    20 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Catering to Student Diversity
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Learning level assessment programmes and Student – Full-time Teacher ratio."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAdmin && (
                <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-4 py-1.5 font-mono text-xs tabular-nums">
                  {submittedCount} / 2 Submitted • 20 Weightage
                </span>
              )}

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
            <AdminSummaryKpiStrip criterionLabel="2.2" summary={adminSummary} />
          )}
        </section>

        {/* Admin Department Filter & Overview */}
        {isAdmin && (
          <AdminCriterionDirectory
            departmentStatuses={departmentStatuses}
            subKeys={["sub221", "sub222"]}
            selectedDeptId={selectedDeptId}
            setSelectedDeptId={setSelectedDeptId}
            summary={adminSummary}
          />
        )}

        {/* IQAC Verification & Review Controls */}
        {groupSubs.length > 0 && (
          <SubmissionReviewBar
            title="Criterion 2.2 Verification (2.2.1 & 2.2.2)"
            submissions={groupSubs}
            isAdmin={isAdmin}
            onReviewed={loadData}
          />
        )}

        {(!isAdmin || selectedDeptId !== "all") && (
          <>
            {/* ============================================================= */}
            {/* METRIC 2.2.1 WORKSPACE CARD                                   */}
            {/* ============================================================= */}
            <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
              <header
                onClick={() =>
                  setExpanded((p) => ({ ...p, "2.2.1": !p["2.2.1"] }))
                }
                className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    2.2.1
                  </span>
                  <span className="text-sm font-medium text-[#1A1C1A]">
                    Qualitative Metric (QlM)
                  </span>
                  <span className="text-[#C1C8C2]" aria-hidden="true">
                    •
                  </span>
                  <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    Weightage: 5
                  </span>
                  {renderStatusPill(isSubmitted221, Boolean(sub221?.id))}
                </div>

                <button
                  type="button"
                  aria-expanded={expanded["2.2.1"]}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
                >
                  <span>{expanded["2.2.1"] ? "Hide" : "Open"}</span>
                  {expanded["2.2.1"] ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </header>

              {expanded["2.2.1"] && (
                <>
                  <div className="p-6 sm:p-8 flex flex-col gap-6">
                    {/* Question Callout */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex flex-col gap-0.5">
                      <h2 className="text-[15px] font-semibold text-[#1A1C1A]">
                        Assessment of Learning Levels &amp; Special Programmes for Differential Learning Needs
                      </h2>
                      <p className="text-xs text-[#414844]">
                        Describe how the institution assesses the learning levels of students and organises special programmes to cater to differential learning needs (slow and advanced learners) in maximum 500 words.
                      </p>
                    </div>

                    {/* Descriptive Response */}
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="desc-221"
                          className="text-[15px] font-semibold text-[#1A1C1A]"
                        >
                          Descriptive Response (Max 500 words) *
                        </label>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              words221 > maxWords221
                                ? "text-[#BA1A1A] font-semibold"
                                : "text-[#414844]"
                            }`}
                          >
                            Words:{" "}
                            <strong className="text-[#1A1C1A] font-semibold">
                              {words221}
                            </strong>{" "}
                            / {maxWords221}
                          </span>
                          <div
                            className="w-24 h-1.5 rounded-full bg-[#E8E8E5] overflow-hidden"
                            aria-hidden="true"
                          >
                            <div
                              style={{ width: `${wordPct221}%` }}
                              className={`h-full rounded-full transition-all ${
                                words221 > maxWords221
                                  ? "bg-[#BA1A1A]"
                                  : "bg-[#012D1D]"
                              }`}
                            />
                          </div>
                        </div>
                      </div>

                      <textarea
                        id="desc-221"
                        rows={5}
                        value={desc221}
                        disabled={isAdmin}
                        onChange={(e) => setDesc221(e.target.value)}
                        placeholder="Enter detailed institutional / departmental response..."
                        className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:outline-none resize-y disabled:opacity-70"
                      />
                    </div>

                    <hr className="border-[#C1C8C2]" />

                    {/* Supporting Document & Institutional Web Link */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                      {renderDocCard({
                        refKey: "2.2.1_supporting",
                        label: "Supporting Document (Any Additional Information)",
                        badge: "PDF / Excel / Image",
                        dropLabel: "Upload Supporting Document",
                        accept: ".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg",
                        file: doc221,
                        onUpload: (e) =>
                          handleSingleFileUpload("2.2.1", "file", e, setDoc221),
                        onRemove: () => setDoc221(null),
                      })}

                      <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                        <div className="flex flex-col gap-0.5">
                          <label
                            htmlFor="url-221"
                            className="text-[14px] font-semibold text-[#1A1C1A]"
                          >
                            Relevant Institutional Web Link (Optional)
                          </label>
                          <span className="text-xs text-[#414844]">
                            Remedial &amp; mentoring programme records
                          </span>
                        </div>
                        <input
                          id="url-221"
                          type="url"
                          value={webLink221}
                          disabled={isAdmin}
                          onChange={(e) => setWebLink221(e.target.value)}
                          placeholder="https://manuu.edu.in/.."
                          className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                        />
                      </div>
                    </div>
                  </div>

                  {!isAdmin && (
                    <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs text-[#414844]">
                        {isSubmitted221 ? (
                          <ShieldCheck className="w-4 h-4 text-[#012D1D] shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-[#414844] shrink-0" />
                        )}
                        <span>
                          {isSubmitted221
                            ? "Criterion 2.2.1 submitted."
                            : "Enter your response to enable submission."}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isSaving221}
                          onClick={() => handleSave221(false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium hover:bg-[#EEEEEB] disabled:opacity-50"
                        >
                          Save 2.2.1 Draft
                        </button>
                        <button
                          type="button"
                          disabled={isSaving221 || words221 > maxWords221}
                          onClick={() => handleSave221(true)}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium active:scale-[0.99] disabled:opacity-50"
                        >
                          Submit 2.2.1
                        </button>
                      </div>
                    </footer>
                  )}
                </>
              )}
            </article>

            {/* ============================================================= */}
            {/* METRIC 2.2.2 WORKSPACE CARD                                   */}
            {/* ============================================================= */}
            <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
              <header
                onClick={() =>
                  setExpanded((p) => ({ ...p, "2.2.2": !p["2.2.2"] }))
                }
                className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    2.2.2
                  </span>
                  <span className="text-sm font-medium text-[#1A1C1A]">
                    Quantitative Metric (QnM)
                  </span>
                  <span className="text-[#C1C8C2]" aria-hidden="true">
                    •
                  </span>
                  <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    Weightage: 15
                  </span>
                  {renderStatusPill(isSubmitted222, Boolean(sub222?.id))}
                </div>

                <button
                  type="button"
                  aria-expanded={expanded["2.2.2"]}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
                >
                  <span>{expanded["2.2.2"] ? "Hide" : "Open"}</span>
                  {expanded["2.2.2"] ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </header>

              {expanded["2.2.2"] && (
                <>
                  <div className="p-6 sm:p-8 flex flex-col gap-6">
                    {/* Question Callout + Auto-Fill */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold text-[#1A1C1A]">
                          Student – Full-Time Teacher Ratio (Latest Completed Academic Year)
                        </h2>
                        <p className="text-xs text-[#414844]">
                          Ratio of total enrolled students to full-time teachers (employed for at least 90% of statutory hours, including contractual) for the latest completed academic year.
                        </p>
                      </div>

                      {!isAdmin && (
                        <button
                          type="button"
                          onClick={handleAutoFill222}
                          disabled={isAutoFilling222}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-4 py-2 text-xs font-medium transition-colors disabled:opacity-50 shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isAutoFilling222
                              ? "Auto-Filling..."
                              : "Auto-Fill from Dept Data"}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* 2-Column Numeric Inputs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-2">
                        <label
                          htmlFor="students-222"
                          className="text-[14px] font-semibold text-[#1A1C1A]"
                        >
                          Total Enrolled Students (Latest Completed Year) *
                        </label>
                        <input
                          id="students-222"
                          type="number"
                          min="0"
                          value={totalStudents}
                          disabled={isAdmin}
                          onChange={(e) => setTotalStudents(e.target.value)}
                          placeholder="0"
                          className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm text-[#1A1C1A] tabular-nums focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                        />
                      </div>

                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-2">
                        <label
                          htmlFor="teachers-222"
                          className="text-[14px] font-semibold text-[#1A1C1A]"
                        >
                          Total Full-Time Teachers *
                        </label>
                        <input
                          id="teachers-222"
                          type="number"
                          min="0"
                          value={fullTimeTeachers}
                          disabled={isAdmin}
                          onChange={(e) => setFullTimeTeachers(e.target.value)}
                          placeholder="0"
                          className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm text-[#1A1C1A] tabular-nums focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                        />
                      </div>
                    </div>

                    {/* Live Ratio Calculation Strip */}
                    <div className="rounded-[12px] bg-[#1B4332] text-[#CFFBE2] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold">
                          Student : Full-Time Teacher Ratio (2.2.2)
                        </span>
                        <span className="font-mono text-xs tabular-nums opacity-90">
                          {ratio222.subtext}
                        </span>
                      </div>
                      <span className="font-headline text-[24px] font-bold tabular-nums">
                        {ratio222.value}
                      </span>
                    </div>

                    {/* Additional Notes / Methodology */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="notes-222"
                        className="text-[15px] font-semibold text-[#1A1C1A]"
                      >
                        Additional Notes / Methodology
                      </label>
                      <textarea
                        id="notes-222"
                        rows={3}
                        value={notes222}
                        disabled={isAdmin}
                        onChange={(e) => setNotes222(e.target.value)}
                        placeholder="Enter detailed institutional / departmental response..."
                        className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:outline-none resize-y disabled:opacity-70"
                      />
                    </div>

                    <hr className="border-[#C1C8C2]" />

                    {/* Supporting Documents (NAAC PDF 2.2.2) & Institutional Web Link */}
                    <section className="flex flex-col gap-4">
                      <div className="flex flex-col gap-0.5">
                        <h3 className="text-[17px] font-semibold text-[#1A1C1A]">
                          Supporting Documents &amp; Disclosure Link
                        </h3>
                        <p className="text-xs text-[#414844]">
                          No data template required as information is covered in Extended Profile 1.1 &amp; 2.1. Upload certified teacher &amp; student lists below.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {DOCS_222.map((spec) =>
                          renderDocCard({
                            refKey: `2.2.2_${spec.key}`,
                            label: spec.label,
                            badge: spec.badge,
                            dropLabel: spec.dropLabel,
                            accept: spec.accept,
                            file: docs222[spec.key],
                            onUpload: (e) =>
                              handleSingleFileUpload(
                                "2.2.2",
                                spec.key,
                                e,
                                (uploaded) =>
                                  setDocs222((prev) => ({
                                    ...prev,
                                    [spec.key]: uploaded,
                                  }))
                              ),
                            onRemove: () =>
                              setDocs222((prev) => ({
                                ...prev,
                                [spec.key]: null,
                              })),
                          })
                        )}

                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <label
                              htmlFor="url-222"
                              className="text-[14px] font-semibold text-[#1A1C1A]"
                            >
                              Relevant Institutional Web Link (Optional)
                            </label>
                            <span className="text-xs text-[#414844]">
                              Certified faculty list &amp; enrolment link
                            </span>
                          </div>
                          <input
                            id="url-222"
                            type="url"
                            value={webLink222}
                            disabled={isAdmin}
                            onChange={(e) => setWebLink222(e.target.value)}
                            placeholder="https://manuu.edu.in/.."
                            className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                          />
                        </div>
                      </div>
                    </section>
                  </div>

                  {!isAdmin && (
                    <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-xs text-[#414844]">
                        {isSubmitted222 ? (
                          <ShieldCheck className="w-4 h-4 text-[#012D1D] shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-[#414844] shrink-0" />
                        )}
                        <span>
                          {isSubmitted222
                            ? `Criterion 2.2.2 submitted (${ratio222.value}).`
                            : "Enter student and teacher counts to enable submission."}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isSaving222}
                          onClick={() => handleSave222(false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium hover:bg-[#EEEEEB] disabled:opacity-50"
                        >
                          Save 2.2.2 Draft
                        </button>
                        <button
                          type="button"
                          disabled={isSaving222}
                          onClick={() => handleSave222(true)}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium active:scale-[0.99] disabled:opacity-50"
                        >
                          Submit 2.2.2
                        </button>
                      </div>
                    </footer>
                  )}
                </>
              )}
            </article>
          </>
        )}
      </div>
    </div>
  );
};

export default Criterion2_2;
