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
import useAcademicSessions from "@/hooks/useAcademicSessions";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import AdminCriterionDirectory, {
  AdminSummaryKpiStrip,
  computeAdminSummary,
} from "@/components/AdminCriterionDirectory";

const getFiveYears = (selectedYear) => {
  const start = parseInt(String(selectedYear || "2024-25").split("-")[0], 10);
  const base = isNaN(start) ? 2024 : start;
  return Array.from({ length: 5 }, (_, i) => {
    const y1 = base - i;
    return `${y1}-${String(y1 + 1).slice(-2)}`;
  });
};

const sumColumn = (rows, key) =>
  rows.reduce((acc, r) => acc + (parseFloat(r?.[key]) || 0), 0);

const DOCS_211 = [
  {
    key: "dataTemplate",
    label: "1. Institutional Data in Prescribed Format (Data Template) *",
    badge: "Excel / PDF",
    dropLabel: "Upload Data Template",
    accept: ".xlsx,.xls,.csv,.pdf",
    required: true,
  },
  {
    key: "sanctionDocument",
    label: "2. Document Relating to Sanction of Intake (Competent Authority) *",
    badge: "PDF",
    dropLabel: "Upload Sanction Letter",
    accept: ".pdf",
    required: true,
  },
  {
    key: "admissionExtract",
    label: "3. Admission Extract Signed by Competent Authority (Fresh Admissions) *",
    badge: "PDF",
    dropLabel: "Upload Admission Extract",
    accept: ".pdf",
    required: true,
  },
];

const DOCS_212 = [
  {
    key: "dataTemplate",
    label: "1. Institutional Data in Prescribed Format (Data Template) *",
    badge: "Excel / PDF",
    dropLabel: "Upload Data Template",
    accept: ".xlsx,.xls,.csv,.pdf",
    required: true,
  },
  {
    key: "reservationOrder",
    label: "2. Copy of State / Central Govt. Letter for Reserved Categories *",
    badge: "PDF",
    dropLabel: "Upload Reservation Policy Letter",
    accept: ".pdf",
    required: true,
  },
  {
    key: "admissionList",
    label: "3. Final Admission List Indicating Category (Endorsed by HEI) *",
    badge: "PDF",
    dropLabel: "Upload Final Admission List",
    accept: ".pdf",
    required: true,
  },
];

const Criterion2_1 = () => {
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

  const [expanded, setExpanded] = useState({ "2.1.1": true, "2.1.2": true });

  const fiveYears = useMemo(() => getFiveYears(academicYear), [academicYear]);

  // 2.1.1 state
  const [rows211, setRows211] = useState([]);
  const [notes211, setNotes211] = useState("");
  const [docs211, setDocs211] = useState({});
  const [webLink211, setWebLink211] = useState("");
  const [isSubmitted211, setIsSubmitted211] = useState(false);
  const [isSaving211, setIsSaving211] = useState(false);
  const [isAutoFilling211, setIsAutoFilling211] = useState(false);

  // 2.1.2 state
  const [rows212, setRows212] = useState([]);
  const [notes212, setNotes212] = useState("");
  const [docs212, setDocs212] = useState({});
  const [webLink212, setWebLink212] = useState("");
  const [isSubmitted212, setIsSubmitted212] = useState(false);
  const [isSaving212, setIsSaving212] = useState(false);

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
      toast.error("Failed to load criterion 2.1 data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [academicYear, selectedDeptId, user?.departmentId]);

  const sub211 = useMemo(
    () =>
      submissions.find(
        (s) =>
          s.criterionCode === "2.1.1" &&
          (!activeDeptId || s.departmentId === activeDeptId)
      ),
    [submissions, activeDeptId]
  );

  const sub212 = useMemo(
    () =>
      submissions.find(
        (s) =>
          s.criterionCode === "2.1.2" &&
          (!activeDeptId || s.departmentId === activeDeptId)
      ),
    [submissions, activeDeptId]
  );

  // Sync 2.1.1 state
  useEffect(() => {
    const docData = sub211?.supportingDoc || {};
    setNotes211(sub211?.description || "");
    const savedDocs = docData.documents || {};
    const mergedDocs = {};
    DOCS_211.forEach((d) => {
      mergedDocs[d.key] = savedDocs[d.key] || null;
    });
    setDocs211(mergedDocs);
    setWebLink211(docData.webLink || "");
    setIsSubmitted211(Boolean(sub211?.isSubmitted));

    const savedRows = Array.isArray(docData.rows) ? docData.rows : [];
    setRows211(
      fiveYears.map((yr) => {
        const ex = savedRows.find((r) => r.year === yr) || {};
        return {
          year: yr,
          sanctionedSeats: ex.sanctionedSeats ?? "",
          seatsFilled: ex.seatsFilled ?? "",
        };
      })
    );
  }, [sub211, fiveYears]);

  // Sync 2.1.2 state
  useEffect(() => {
    const docData = sub212?.supportingDoc || {};
    setNotes212(sub212?.description || "");
    const savedDocs = docData.documents || {};
    const mergedDocs = {};
    DOCS_212.forEach((d) => {
      mergedDocs[d.key] = savedDocs[d.key] || null;
    });
    if (!mergedDocs.dataTemplate && docData.file) {
      mergedDocs.dataTemplate = docData.file;
    }
    setDocs212(mergedDocs);
    setWebLink212(docData.webLink || "");
    setIsSubmitted212(Boolean(sub212?.isSubmitted));

    const savedRows = Array.isArray(docData.rows) ? docData.rows : [];
    setRows212(
      fiveYears.map((yr) => {
        const ex = savedRows.find((r) => r.year === yr) || {};
        return {
          year: yr,
          reservedFilled: ex.reservedFilled ?? "",
          reservedEarmarked: ex.reservedEarmarked ?? "",
        };
      })
    );
  }, [sub212, fiveYears]);

  // Live Calculations
  const filled211 = sumColumn(rows211, "seatsFilled");
  const sanctioned211 = sumColumn(rows211, "sanctionedSeats");
  const pct211 =
    sanctioned211 > 0
      ? ((filled211 / sanctioned211) * 100).toFixed(2)
      : "0.00";

  const filled212 = sumColumn(rows212, "reservedFilled");
  const earmarked212 = sumColumn(rows212, "reservedEarmarked");
  const pct212 =
    earmarked212 > 0
      ? ((filled212 / earmarked212) * 100).toFixed(2)
      : "0.00";

  const submittedCount =
    (isSubmitted211 ? 1 : 0) + (isSubmitted212 ? 1 : 0);

  const handleAutoFill211 = async () => {
    if (!activeDeptId) return;
    setIsAutoFilling211(true);
    try {
      const res = await ProgramService.getAllPrograms({
        departmentId: activeDeptId,
        includeAll: "true",
      });
      const programs = res?.data?.data || [];
      const filled = fiveYears.map((yr) => {
        const yrStart = parseInt(String(yr).split("-")[0], 10);
        const activeInYear = programs.filter(
          (p) =>
            !p.yearOfIntroduction ||
            isNaN(yrStart) ||
            p.yearOfIntroduction <= yrStart
        );
        const totalSanctioned = activeInYear.reduce(
          (sum, p) => sum + (parseInt(p.sanctionedSeats, 10) || 0),
          0
        );
        const totalFilled = activeInYear.reduce((sum, p) => {
          const match = (p.allEnrollments || []).find(
            (e) => e.academicYear === yr
          );
          return sum + (match ? parseInt(match.enrolledStudents, 10) || 0 : 0);
        }, 0);
        return {
          year: yr,
          sanctionedSeats: String(totalSanctioned),
          seatsFilled: String(totalFilled),
        };
      });
      setRows211(filled);
      toast.success("Auto-filled data from Programme records");
    } catch (error) {
      toast.error("Failed to auto-fill data");
    } finally {
      setIsAutoFilling211(false);
    }
  };

  const handleDocUpload = async (metricCode, docKey, e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading(`Uploading ${file.name}...`);
    try {
      const folder = `naac/criterion_${metricCode.replace(/\./g, "_")}`;
      const res = await UploadService.uploadFile(file, folder);
      if (res?.data?.success && res?.data?.data) {
        setter((prev) => ({ ...prev, [docKey]: res.data.data }));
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

  const validateAndSave = async (metricCode, submitFinal = false) => {
    if (!activeDeptId) {
      toast.error("Please select a department first");
      return;
    }

    const is211 = metricCode === "2.1.1";
    const rows = is211 ? rows211 : rows212;
    const cols = is211
      ? [
          { key: "sanctionedSeats", label: "Number of Sanctioned Seats" },
          { key: "seatsFilled", label: "Number of Seats Filled (1st Year)" },
        ]
      : [
          { key: "reservedFilled", label: "Seats Filled Against Reserved Category" },
          { key: "reservedEarmarked", label: "Reserved Seats Earmarked" },
        ];
    const docSpecs = is211 ? DOCS_211 : DOCS_212;
    const docs = is211 ? docs211 : docs212;
    const webLink = is211 ? webLink211 : webLink212;
    const description = is211 ? notes211 : notes212;

    if (submitFinal) {
      for (const row of rows) {
        for (const col of cols) {
          const raw = row[col.key];
          if (raw === "" || raw === null || raw === undefined) {
            toast.error(
              `All 5-year table fields are mandatory for ${metricCode} before final submission.`
            );
            return;
          }
          const num = Number(raw);
          if (isNaN(num) || num < 0) {
            toast.error(`${col.label} (${row.year}) cannot be negative.`);
            return;
          }
          if (!Number.isInteger(num)) {
            toast.error(`${col.label} (${row.year}) must be a whole number.`);
            return;
          }
        }
      }

      for (const spec of docSpecs) {
        if (spec.required !== false && !docs[spec.key]) {
          toast.error(`Please upload "${spec.label}" for ${metricCode}.`);
          return;
        }
      }
    }

    const setSaving = is211 ? setIsSaving211 : setIsSaving212;
    const setSubFlag = is211 ? setIsSubmitted211 : setIsSubmitted212;

    setSaving(true);
    try {
      await CriterionService.saveSubmission({
        departmentId: activeDeptId,
        criterionCode: metricCode,
        academicYear,
        description,
        supportingDoc: {
          documents: docs,
          webLink: webLink.trim(),
          rows,
        },
        additionalFiles: [],
        isSubmitted: submitFinal,
      });

      setSubFlag(submitFinal);
      toast.success(
        submitFinal
          ? `${metricCode} submitted successfully`
          : `${metricCode} draft saved`
      );
      loadData();
    } catch (error) {
      toast.error(error?.data?.message || `Failed to save ${metricCode}`);
    } finally {
      setSaving(false);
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

  const renderDocSlot = (metricCode, spec, docsState, setDocsState) => {
    const file = docsState[spec.key];
    const refKey = `${metricCode}_${spec.key}`;
    return (
      <div
        key={spec.key}
        className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-[14px] font-semibold text-[#1A1C1A]">
            {spec.label}
          </span>
          <span className="text-xs text-[#414844] shrink-0">{spec.badge}</span>
        </div>

        {!isAdmin && (
          <input
            type="file"
            ref={(el) => {
              fileInputRefs.current[refKey] = el;
            }}
            onChange={(e) => handleDocUpload(metricCode, spec.key, e, setDocsState)}
            accept={spec.accept}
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
                  onClick={() =>
                    setDocsState((prev) => ({ ...prev, [spec.key]: null }))
                  }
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
            <span className="text-xs font-medium text-[#1A1C1A]">
              {spec.dropLabel}
            </span>
          </div>
        )}
      </div>
    );
  };

  const adminSummary = useMemo(
    () => computeAdminSummary(departmentStatuses, ["sub211", "sub212"]),
    [departmentStatuses]
  );

  const groupSubs = [sub211, sub212].filter((s) => s?.id);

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
                  CRITERION 2.1
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    10 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Student Enrollment and Profile
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Enrollment percentage against sanctioned seats and reserved category admissions."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAdmin && (
                <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-4 py-1.5 font-mono text-xs tabular-nums">
                  {submittedCount} / 2 Submitted • 10 Weightage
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
            <AdminSummaryKpiStrip criterionLabel="2.1" summary={adminSummary} />
          )}
        </section>

        {/* Admin Department Filter & Overview */}
        {isAdmin && (
          <AdminCriterionDirectory
            departmentStatuses={departmentStatuses}
            subKeys={["sub211", "sub212"]}
            selectedDeptId={selectedDeptId}
            setSelectedDeptId={setSelectedDeptId}
            summary={adminSummary}
          />
        )}

        {/* IQAC Review / Status Bar */}
        {groupSubs.length > 0 && (
          <SubmissionReviewBar
            title="Criterion 2.1 Verification (2.1.1 & 2.1.2)"
            submissions={groupSubs}
            isAdmin={isAdmin}
            onReviewed={loadData}
          />
        )}

        {(!isAdmin || selectedDeptId !== "all") && (
          <>
            {/* ============================================================= */}
            {/* METRIC 2.1.1 WORKSPACE CARD                                   */}
            {/* ============================================================= */}
            <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
              <header
                onClick={() =>
                  setExpanded((p) => ({ ...p, "2.1.1": !p["2.1.1"] }))
                }
                className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    2.1.1
                  </span>
                  <span className="text-sm font-medium text-[#1A1C1A]">
                    Quantitative Metric (QnM)
                  </span>
                  <span className="text-[#C1C8C2]" aria-hidden="true">
                    •
                  </span>
                  <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    Weightage: 5
                  </span>
                  {renderStatusPill(isSubmitted211, Boolean(sub211?.id))}
                </div>

                <button
                  type="button"
                  aria-expanded={expanded["2.1.1"]}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
                >
                  <span>{expanded["2.1.1"] ? "Hide" : "Open"}</span>
                  {expanded["2.1.1"] ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </header>

              {expanded["2.1.1"] && (
                <>
                  <div className="p-6 sm:p-8 flex flex-col gap-6">
                    {/* Question Callout + Auto-Fill */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold text-[#1A1C1A]">
                          Enrollment Percentage
                        </h2>
                        <p className="text-xs text-[#414844]">
                          Number of sanctioned seats and seats filled (only fresh first-year admissions) year-wise during the last five years.
                        </p>
                      </div>

                      {!isAdmin && (
                        <button
                          type="button"
                          onClick={handleAutoFill211}
                          disabled={isAutoFilling211}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-4 py-2 text-xs font-medium transition-colors disabled:opacity-50 shrink-0"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isAutoFilling211
                              ? "Auto-Filling..."
                              : "Auto-Fill from Programmes"}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* 5-Year Enrollment Table */}
                    <div className="rounded-[12px] border border-[#C1C8C2] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#F3F4F1] border-b border-[#C1C8C2]">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold text-[#414844] w-1/4">
                              Academic Year
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold text-[#414844]">
                              Number of Sanctioned Seats *
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold text-[#414844]">
                              Number of Seats Filled (1st Year) *
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C1C8C2] bg-white">
                          {rows211.map((row, idx) => (
                            <tr key={row.year}>
                              <td className="px-4 py-2.5 font-mono text-xs font-medium text-[#1A1C1A] tabular-nums">
                                {row.year}
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={row.sanctionedSeats}
                                  disabled={isAdmin}
                                  onChange={(e) =>
                                    setRows211((prev) =>
                                      prev.map((r, i) =>
                                        i === idx
                                          ? {
                                              ...r,
                                              sanctionedSeats: e.target.value,
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  placeholder="0"
                                  className="w-full rounded-[10px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1.5 font-mono text-xs text-[#1A1C1A] tabular-nums focus:bg-white focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                                />
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={row.seatsFilled}
                                  disabled={isAdmin}
                                  onChange={(e) =>
                                    setRows211((prev) =>
                                      prev.map((r, i) =>
                                        i === idx
                                          ? { ...r, seatsFilled: e.target.value }
                                          : r
                                      )
                                    )
                                  }
                                  placeholder="0"
                                  className="w-full rounded-[10px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1.5 font-mono text-xs text-[#1A1C1A] tabular-nums focus:bg-white focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Live 5-Year Enrollment Percentage Strip */}
                    <div className="rounded-[12px] bg-[#1B4332] text-[#CFFBE2] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold">
                          5-Year Enrollment Percentage (2.1.1)
                        </span>
                        <span className="font-mono text-xs tabular-nums opacity-90">
                          Total Filled: {filled211} / Total Sanctioned:{" "}
                          {sanctioned211}
                        </span>
                      </div>
                      <span className="font-headline text-[24px] font-bold tabular-nums">
                        {pct211}%
                      </span>
                    </div>

                    {/* Additional Notes / Methodology */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="notes-211"
                        className="text-[15px] font-semibold text-[#1A1C1A]"
                      >
                        Additional Notes / Methodology
                      </label>
                      <textarea
                        id="notes-211"
                        rows={3}
                        value={notes211}
                        disabled={isAdmin}
                        onChange={(e) => setNotes211(e.target.value)}
                        placeholder="Enter detailed institutional / departmental response..."
                        className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:outline-none resize-y disabled:opacity-70"
                      />
                    </div>

                    <hr className="border-[#C1C8C2]" />

                    {/* Supporting Documents & Institutional Web Link */}
                    <section className="flex flex-col gap-4">
                      <h3 className="text-[17px] font-semibold text-[#1A1C1A]">
                        Supporting Documents &amp; Disclosure Link
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {DOCS_211.map((spec) =>
                          renderDocSlot("2.1.1", spec, docs211, setDocs211)
                        )}

                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <label
                              htmlFor="url-211"
                              className="text-[14px] font-semibold text-[#1A1C1A]"
                            >
                              Relevant Institutional Web Link (Optional)
                            </label>
                            <span className="text-xs text-[#414844]">
                              Public URL for admission &amp; intake records
                            </span>
                          </div>
                          <input
                            id="url-211"
                            type="url"
                            value={webLink211}
                            disabled={isAdmin}
                            onChange={(e) => setWebLink211(e.target.value)}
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
                        {isSubmitted211 ? (
                          <ShieldCheck className="w-4 h-4 text-[#012D1D] shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-[#414844] shrink-0" />
                        )}
                        <span>
                          {isSubmitted211
                            ? `Criterion 2.1.1 submitted (${pct211}% enrollment across 5 years).`
                            : "Enter 5-year seat counts and upload documents to submit."}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isSaving211}
                          onClick={() => validateAndSave("2.1.1", false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium hover:bg-[#EEEEEB] disabled:opacity-50"
                        >
                          Save 2.1.1 Draft
                        </button>
                        <button
                          type="button"
                          disabled={isSaving211}
                          onClick={() => validateAndSave("2.1.1", true)}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium active:scale-[0.99] disabled:opacity-50"
                        >
                          Submit 2.1.1
                        </button>
                      </div>
                    </footer>
                  )}
                </>
              )}
            </article>

            {/* ============================================================= */}
            {/* METRIC 2.1.2 WORKSPACE CARD                                   */}
            {/* ============================================================= */}
            <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
              <header
                onClick={() =>
                  setExpanded((p) => ({ ...p, "2.1.2": !p["2.1.2"] }))
                }
                className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    2.1.2
                  </span>
                  <span className="text-sm font-medium text-[#1A1C1A]">
                    Quantitative Metric (QnM)
                  </span>
                  <span className="text-[#C1C8C2]" aria-hidden="true">
                    •
                  </span>
                  <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                    Weightage: 5
                  </span>
                  {renderStatusPill(isSubmitted212, Boolean(sub212?.id))}
                </div>

                <button
                  type="button"
                  aria-expanded={expanded["2.1.2"]}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
                >
                  <span>{expanded["2.1.2"] ? "Hide" : "Open"}</span>
                  {expanded["2.1.2"] ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </header>

              {expanded["2.1.2"] && (
                <>
                  <div className="p-6 sm:p-8 flex flex-col gap-6">
                    {/* Question Callout */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex flex-col gap-1">
                      <h2 className="text-[15px] font-semibold text-[#1A1C1A]">
                        Seats Filled Against Reserved Categories (SC, ST, OBC, Divyangjan, etc.)
                      </h2>
                      <p className="text-xs text-[#414844]">
                        Percentage of seats filled against reserved categories as per GOI/State Government reservation policy for first-year admissions during the last five years.
                      </p>
                    </div>

                    {/* 5-Year Reserved Category Table */}
                    <div className="rounded-[12px] border border-[#C1C8C2] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#F3F4F1] border-b border-[#C1C8C2]">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold text-[#414844] w-1/4">
                              Academic Year
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold text-[#414844]">
                              Seats Filled Against Reserved Category *
                            </th>
                            <th className="px-4 py-3 text-xs font-semibold text-[#414844]">
                              Reserved Seats Earmarked (GOI / State Norms) *
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C1C8C2] bg-white">
                          {rows212.map((row, idx) => (
                            <tr key={row.year}>
                              <td className="px-4 py-2.5 font-mono text-xs font-medium text-[#1A1C1A] tabular-nums">
                                {row.year}
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={row.reservedFilled}
                                  disabled={isAdmin}
                                  onChange={(e) =>
                                    setRows212((prev) =>
                                      prev.map((r, i) =>
                                        i === idx
                                          ? {
                                              ...r,
                                              reservedFilled: e.target.value,
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  placeholder="0"
                                  className="w-full rounded-[10px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1.5 font-mono text-xs text-[#1A1C1A] tabular-nums focus:bg-white focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                                />
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min="0"
                                  value={row.reservedEarmarked}
                                  disabled={isAdmin}
                                  onChange={(e) =>
                                    setRows212((prev) =>
                                      prev.map((r, i) =>
                                        i === idx
                                          ? {
                                              ...r,
                                              reservedEarmarked: e.target.value,
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  placeholder="0"
                                  className="w-full rounded-[10px] bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1.5 font-mono text-xs text-[#1A1C1A] tabular-nums focus:bg-white focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Live Reserved Category Enrollment Percentage Strip */}
                    <div className="rounded-[12px] bg-[#1B4332] text-[#CFFBE2] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold">
                          Reserved Category Enrollment Percentage (2.1.2)
                        </span>
                        <span className="font-mono text-xs tabular-nums opacity-90">
                          Reserved Filled: {filled212} / Earmarked:{" "}
                          {earmarked212}
                        </span>
                      </div>
                      <span className="font-headline text-[24px] font-bold tabular-nums">
                        {pct212}%
                      </span>
                    </div>

                    {/* Additional Notes / Methodology */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="notes-212"
                        className="text-[15px] font-semibold text-[#1A1C1A]"
                      >
                        Additional Notes / Methodology
                      </label>
                      <textarea
                        id="notes-212"
                        rows={3}
                        value={notes212}
                        disabled={isAdmin}
                        onChange={(e) => setNotes212(e.target.value)}
                        placeholder="Enter detailed institutional / departmental response..."
                        className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:outline-none resize-y disabled:opacity-70"
                      />
                    </div>

                    <hr className="border-[#C1C8C2]" />

                    {/* Supporting Documents & Institutional Web Link (NAAC PDF 2.1.2) */}
                    <section className="flex flex-col gap-4">
                      <h3 className="text-[17px] font-semibold text-[#1A1C1A]">
                        Supporting Documents &amp; Disclosure Link
                      </h3>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {DOCS_212.map((spec) =>
                          renderDocSlot("2.1.2", spec, docs212, setDocs212)
                        )}

                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <label
                              htmlFor="url-212"
                              className="text-[14px] font-semibold text-[#1A1C1A]"
                            >
                              Relevant Institutional Web Link (Optional)
                            </label>
                            <span className="text-xs text-[#414844]">
                              Reservation roster &amp; category admission link
                            </span>
                          </div>
                          <input
                            id="url-212"
                            type="url"
                            value={webLink212}
                            disabled={isAdmin}
                            onChange={(e) => setWebLink212(e.target.value)}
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
                        {isSubmitted212 ? (
                          <ShieldCheck className="w-4 h-4 text-[#012D1D] shrink-0" />
                        ) : (
                          <Info className="w-4 h-4 text-[#414844] shrink-0" />
                        )}
                        <span>
                          {isSubmitted212
                            ? `Criterion 2.1.2 submitted (${pct212}% reserved category seats filled).`
                            : "Enter reserved category counts and upload documents to submit."}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isSaving212}
                          onClick={() => validateAndSave("2.1.2", false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium hover:bg-[#EEEEEB] disabled:opacity-50"
                        >
                          Save 2.1.2 Draft
                        </button>
                        <button
                          type="button"
                          disabled={isSaving212}
                          onClick={() => validateAndSave("2.1.2", true)}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium active:scale-[0.99] disabled:opacity-50"
                        >
                          Submit 2.1.2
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

export default Criterion2_1;
