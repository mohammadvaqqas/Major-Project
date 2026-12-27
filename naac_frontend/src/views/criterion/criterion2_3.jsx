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
  Upload,
  FileCheck2,
  X,
  Info,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import CriterionService from "@/service/criterionService";
import UploadService from "@/service/uploadService";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import AdminCriterionDirectory, {
  AdminSummaryKpiStrip,
  computeAdminSummary,
} from "@/components/AdminCriterionDirectory";

const countWords = (text) =>
  String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const METRICS_23 = [
  {
    code: "2.3.1",
    title: "Student-Centric Methods & ICT-Enabled Teaching-Learning Tools",
    subtitle:
      "Explain how student-centric methods (experiential learning, participative learning, problem-solving methodologies) and ICT-enabled tools including online resources are used for enhancing the learning experience (maximum 500 words).",
    docLabel: "Supporting Document",
    docDropLabel: "Upload Supporting Document",
    docRequired: false,
    urlHint: "LMS, e-content & experiential learning records",
    footerHint: "Enter your response to enable submission.",
  },
  {
    code: "2.3.2",
    title: "Mentor-Mentee Schemes for Academic & Psychological Support",
    subtitle:
      "Describe how the institution adopts effective Mentor-Mentee schemes to address academic and student-psychological issues (maximum 500 words). Upload the List of Active Mentors as supporting document.",
    docLabel: "Supporting Document *",
    docDropLabel: "Upload List of Active Mentors",
    docRequired: true,
    urlHint: "Mentoring policy & counselling cell records",
    footerHint:
      "Enter your response and upload supporting document to enable submission.",
  },
];

const Criterion2_3 = () => {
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

  const [expanded, setExpanded] = useState({ "2.3.1": true, "2.3.2": true });

  const [formState, setFormState] = useState({
    "2.3.1": { desc: "", doc: null, webLink: "", isSubmitted: false },
    "2.3.2": { desc: "", doc: null, webLink: "", isSubmitted: false },
  });
  const [savingCode, setSavingCode] = useState(null);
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
      toast.error("Failed to load criterion 2.3 data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [academicYear, selectedDeptId, user?.departmentId]);

  const sub231 = useMemo(
    () =>
      submissions.find(
        (s) =>
          s.criterionCode === "2.3.1" &&
          (!activeDeptId || s.departmentId === activeDeptId)
      ),
    [submissions, activeDeptId]
  );

  const sub232 = useMemo(
    () =>
      submissions.find(
        (s) =>
          s.criterionCode === "2.3.2" &&
          (!activeDeptId || s.departmentId === activeDeptId)
      ),
    [submissions, activeDeptId]
  );

  useEffect(() => {
    const mapSub = (sub) => {
      const docData = sub?.supportingDoc || {};
      return {
        desc: sub?.description || "",
        doc: docData.file || (docData.name ? docData : null),
        webLink: docData.webLink || "",
        isSubmitted: Boolean(sub?.isSubmitted),
      };
    };
    setFormState({
      "2.3.1": mapSub(sub231),
      "2.3.2": mapSub(sub232),
    });
  }, [sub231, sub232]);

  const updateField = (code, field, value) => {
    setFormState((prev) => ({
      ...prev,
      [code]: { ...prev[code], [field]: value },
    }));
  };

  const handleFileUpload = async (code, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading(`Uploading ${file.name}...`);
    try {
      const folder = `naac/criterion_${code.replace(/\./g, "_")}`;
      const res = await UploadService.uploadFile(file, folder);
      if (res?.data?.success && res?.data?.data) {
        updateField(code, "doc", res.data.data);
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

  const handleSave = async (metric, submitFinal = false) => {
    if (!activeDeptId) {
      toast.error("Please select a department first");
      return;
    }
    const state = formState[metric.code];
    const words = countWords(state.desc);
    if (words > 500) {
      toast.error(`Word limit exceeded (${words}/500 words)`);
      return;
    }
    if (submitFinal) {
      if (!state.desc.trim()) {
        toast.error(`Descriptive response is mandatory for ${metric.code}.`);
        return;
      }
      if (metric.docRequired && !state.doc) {
        toast.error(`Supporting document upload is mandatory for ${metric.code}.`);
        return;
      }
    }

    setSavingCode(metric.code);
    try {
      await CriterionService.saveSubmission({
        departmentId: activeDeptId,
        criterionCode: metric.code,
        academicYear,
        description: state.desc,
        supportingDoc: {
          file: state.doc,
          webLink: state.webLink.trim(),
        },
        additionalFiles: [],
        isSubmitted: submitFinal,
      });
      updateField(metric.code, "isSubmitted", submitFinal);
      toast.success(
        submitFinal
          ? `${metric.code} submitted successfully`
          : `${metric.code} draft saved`
      );
      loadData();
    } catch (error) {
      toast.error(error?.data?.message || `Failed to save ${metric.code}`);
    } finally {
      setSavingCode(null);
    }
  };

  const submittedCount =
    (formState["2.3.1"].isSubmitted ? 1 : 0) +
    (formState["2.3.2"].isSubmitted ? 1 : 0);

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

  const adminSummary = useMemo(
    () => computeAdminSummary(departmentStatuses, ["sub231", "sub232"]),
    [departmentStatuses]
  );

  const groupSubs = [sub231, sub232].filter((s) => s?.id);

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
                  CRITERION 2.3
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    20 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Teaching-Learning Process
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Student-centric methodologies, ICT-enabled tools, and Mentor-Mentee schemes."}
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
            <AdminSummaryKpiStrip criterionLabel="2.3" summary={adminSummary} />
          )}
        </section>

        {/* Admin Department Filter & Overview */}
        {isAdmin && (
          <AdminCriterionDirectory
            departmentStatuses={departmentStatuses}
            subKeys={["sub231", "sub232"]}
            selectedDeptId={selectedDeptId}
            setSelectedDeptId={setSelectedDeptId}
            summary={adminSummary}
          />
        )}

        {/* IQAC Verification & Review Controls */}
        {groupSubs.length > 0 && (
          <SubmissionReviewBar
            title="Criterion 2.3 Verification (2.3.1 & 2.3.2)"
            submissions={groupSubs}
            isAdmin={isAdmin}
            onReviewed={loadData}
          />
        )}

        {/* Metric 2.3.1 & 2.3.2 Workspace Cards */}
        {(!isAdmin || selectedDeptId !== "all") &&
          METRICS_23.map((metric) => {
            const state = formState[metric.code];
            const isOpen = expanded[metric.code];
            const words = countWords(state.desc);
            const wordPct = Math.min(100, Math.round((words / 500) * 100));
            const hasSub = metric.code === "2.3.1" ? Boolean(sub231?.id) : Boolean(sub232?.id);

            return (
              <article
                key={metric.code}
                className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col"
              >
                <header
                  onClick={() =>
                    setExpanded((p) => ({ ...p, [metric.code]: !p[metric.code] }))
                  }
                  className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                      {metric.code}
                    </span>
                    <span className="text-sm font-medium text-[#1A1C1A]">
                      Qualitative Metric (QlM)
                    </span>
                    <span className="text-[#C1C8C2]" aria-hidden="true">
                      •
                    </span>
                    <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                      Weightage: 10
                    </span>
                    {renderStatusPill(state.isSubmitted, hasSub)}
                  </div>

                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
                  >
                    <span>{isOpen ? "Hide" : "Open"}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                </header>

                {isOpen && (
                  <>
                    <div className="p-6 sm:p-8 flex flex-col gap-6">
                      {/* Question Callout */}
                      <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex flex-col gap-0.5">
                        <h2 className="text-[15px] font-semibold text-[#1A1C1A]">
                          {metric.title}
                        </h2>
                        <p className="text-xs text-[#414844]">
                          {metric.subtitle}
                        </p>
                      </div>

                      {/* Descriptive Response */}
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={`desc-${metric.code}`}
                            className="text-[15px] font-semibold text-[#1A1C1A]"
                          >
                            Descriptive Response (Max 500 words) *
                          </label>
                          <div className="flex items-center gap-3">
                            <span
                              className={`font-mono text-xs tabular-nums ${
                                words > 500
                                  ? "text-[#BA1A1A] font-semibold"
                                  : "text-[#414844]"
                              }`}
                            >
                              Words:{" "}
                              <strong className="text-[#1A1C1A] font-semibold">
                                {words}
                              </strong>{" "}
                              / 500
                            </span>
                            <div
                              className="w-24 h-1.5 rounded-full bg-[#E8E8E5] overflow-hidden"
                              aria-hidden="true"
                            >
                              <div
                                style={{ width: `${wordPct}%` }}
                                className={`h-full rounded-full transition-all ${
                                  words > 500 ? "bg-[#BA1A1A]" : "bg-[#012D1D]"
                                }`}
                              />
                            </div>
                          </div>
                        </div>

                        <textarea
                          id={`desc-${metric.code}`}
                          rows={5}
                          value={state.desc}
                          disabled={isAdmin}
                          onChange={(e) =>
                            updateField(metric.code, "desc", e.target.value)
                          }
                          placeholder="Enter detailed institutional / departmental response..."
                          className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:outline-none resize-y disabled:opacity-70"
                        />
                      </div>

                      <hr className="border-[#C1C8C2]" />

                      {/* Supporting Document & Institutional Web Link */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[14px] font-semibold text-[#1A1C1A]">
                              {metric.docLabel}
                            </span>
                            <span className="text-xs text-[#414844] shrink-0">
                              PDF / Excel / Image
                            </span>
                          </div>

                          {!isAdmin && (
                            <input
                              type="file"
                              ref={(el) => {
                                fileInputRefs.current[metric.code] = el;
                              }}
                              onChange={(e) => handleFileUpload(metric.code, e)}
                              accept=".pdf,.xlsx,.xls,.csv,.png,.jpg,.jpeg"
                              className="hidden"
                            />
                          )}

                          {state.doc ? (
                            <div className="rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileCheck2 className="w-4 h-4 text-[#012D1D] shrink-0" />
                                <div className="min-w-0">
                                  <p className="text-xs font-medium text-[#1A1C1A] truncate">
                                    {state.doc.name}
                                  </p>
                                  {state.doc.size && (
                                    <p className="text-[10px] text-[#414844]">
                                      {state.doc.size}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {state.doc.url && (
                                  <a
                                    href={state.doc.url}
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
                                      updateField(metric.code, "doc", null)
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
                            <p className="text-xs text-[#414844] italic py-1">
                              No file uploaded.
                            </p>
                          ) : (
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() =>
                                fileInputRefs.current[metric.code]?.click()
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  fileInputRefs.current[metric.code]?.click();
                                }
                              }}
                              className="rounded-[12px] bg-white border border-dashed border-[#717973] p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
                            >
                              <div className="w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
                                <Upload className="w-4 h-4" />
                              </div>
                              <span className="text-xs font-medium text-[#1A1C1A]">
                                {metric.docDropLabel}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <label
                              htmlFor={`url-${metric.code}`}
                              className="text-[14px] font-semibold text-[#1A1C1A]"
                            >
                              Relevant Institutional Web Link (Optional)
                            </label>
                            <span className="text-xs text-[#414844]">
                              {metric.urlHint}
                            </span>
                          </div>
                          <input
                            id={`url-${metric.code}`}
                            type="url"
                            value={state.webLink}
                            disabled={isAdmin}
                            onChange={(e) =>
                              updateField(metric.code, "webLink", e.target.value)
                            }
                            placeholder="https://manuu.edu.in/.."
                            className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:outline-none disabled:opacity-70"
                          />
                        </div>
                      </div>
                    </div>

                    {!isAdmin && (
                      <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-xs text-[#414844]">
                          {state.isSubmitted ? (
                            <ShieldCheck className="w-4 h-4 text-[#012D1D] shrink-0" />
                          ) : (
                            <Info className="w-4 h-4 text-[#414844] shrink-0" />
                          )}
                          <span>
                            {state.isSubmitted
                              ? `Criterion ${metric.code} submitted.`
                              : metric.footerHint}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            disabled={savingCode === metric.code}
                            onClick={() => handleSave(metric, false)}
                            className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium hover:bg-[#EEEEEB] disabled:opacity-50"
                          >
                            Save {metric.code} Draft
                          </button>
                          <button
                            type="button"
                            disabled={
                              savingCode === metric.code || words > 500
                            }
                            onClick={() => handleSave(metric, true)}
                            className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium active:scale-[0.99] disabled:opacity-50"
                          >
                            Submit {metric.code}
                          </button>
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

export default Criterion2_3;
