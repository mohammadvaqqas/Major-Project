import React, { useState, useEffect, useRef, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MinusCircle,
  Clock,
  ChevronUp,
  ChevronDown,
  Upload,
  FileCheck2,
  X,
  ShieldCheck,
  Pencil,
  ExternalLink,
} from "lucide-react";
import CriterionService from "@/service/criterionService";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import AdminCriterionDirectory, {
  AdminSummaryKpiStrip,
} from "@/components/AdminCriterionDirectory";
import useAcademicSessions from "@/hooks/useAcademicSessions";

const STAKEHOLDERS_OPTIONS = [
  { id: "students", label: "Students", desc: "Enrolled UG / PG students" },
  { id: "teachers", label: "Teachers", desc: "Department faculty members" },
  { id: "employers", label: "Employers", desc: "Recruiters & industry leaders" },
  { id: "alumni", label: "Alumni", desc: "Graduated alumni community" },
  { id: "academic_peers", label: "Academic Peers", desc: "External subject experts" },
];

const NAAC_OPTIONS = [
  {
    key: "A",
    score: 20,
    title: "Option A",
    badge: "20 / 20 Marks",
    description:
      "Feedback collected, analysed, action taken & communicated to relevant body and feedback hosted on the institutional website",
    requirements: [
      "Feedback collected from stakeholders",
      "Analysis report prepared with statistical data/charts",
      "Action Taken Report (ATR) prepared & approved by BOS / Academic Council",
      "Communicated to relevant academic bodies",
      "Report and ATR published publicly on institutional website",
    ],
  },
  {
    key: "B",
    score: 15,
    title: "Option B",
    badge: "15 / 20 Marks",
    description:
      "Feedback collected, analysed, action has been taken and communicated to the relevant body",
    requirements: [
      "Feedback collected from stakeholders",
      "Analysis conducted and documented",
      "Action Taken Report (ATR) drafted and sent to BOS / Academic Council",
      "(Not hosted publicly on institutional website)",
    ],
  },
  {
    key: "C",
    score: 10,
    title: "Option C",
    badge: "10 / 20 Marks",
    description: "Feedback collected and analysed",
    requirements: [
      "Feedback collected from stakeholders",
      "Analysis report prepared",
      "(No formal action taken or communicated to BOS)",
    ],
  },
  {
    key: "D",
    score: 5,
    title: "Option D",
    badge: "5 / 20 Marks",
    description: "Feedback collected",
    requirements: [
      "Feedback collected from stakeholders only",
      "(No structured analysis or action taken)",
    ],
  },
  {
    key: "E",
    score: 0,
    title: "Option E",
    badge: "0 / 20 Marks",
    description: "Feedback not collected",
    requirements: ["No feedback system in place for the academic year"],
  },
];

const Criterion1_4 = () => {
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
  const [allSubmissionsList, setAllSubmissionsList] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  // Storage keys for draft persistence (only for non-admin)
  const deptIdKey = user?.departmentId || user?.username || "default";
  const storageKey141 = `naac_141_${deptIdKey}_${academicYear}`;

  // Form State for 1.4.1
  const [selectedOption, setSelectedOption] = useState("A");
  const [selectedStakeholders, setSelectedStakeholders] = useState([
    "students",
    "teachers",
    "employers",
    "alumni",
  ]);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [description, setDescription] = useState("");
  const [actionTakenDoc, setActionTakenDoc] = useState(null);
  const [analysisDoc, setAnalysisDoc] = useState(null);
  const [minutesDoc, setMinutesDoc] = useState(null);
  const [additionalFiles, setAdditionalFiles] = useState([]);
  const [isSaved, setIsSaved] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);

  // Read-Only flag: Admin is ALWAYS read-only, Department is read-only when submitted unless editing
  const isReadOnly = isAdmin || (isSubmitted && !isEditing);

  // File input refs
  const atrInputRef = useRef(null);
  const analysisInputRef = useRef(null);
  const minutesInputRef = useRef(null);
  const addInputRef = useRef(null);

  // Word count helper
  const countWords = (text) => {
    if (!text || !text.trim()) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };
  const wordsCount = countWords(description);
  const maxWords = 500;
  const wordPct = Math.min(100, Math.round((wordsCount / maxWords) * 100));

  // Stakeholder toggle helper
  const toggleStakeholder = (id) => {
    if (isReadOnly) return;
    setSelectedStakeholders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setIsSaved(false);
  };

  // Option select helper
  const handleSelectOption = (key) => {
    if (isReadOnly) return;
    setSelectedOption(key);
    setIsSaved(false);
  };

  // Reset helper
  const resetForm = () => {
    if (isAdmin) {
      setSelectedOption("");
      setSelectedStakeholders([]);
      setWebsiteUrl("");
      setDescription("");
      setActionTakenDoc(null);
      setAnalysisDoc(null);
      setMinutesDoc(null);
      setAdditionalFiles([]);
      setIsSaved(false);
      setIsSubmitted(false);
      setIsEditing(false);
      setUpdatedAt(null);
    } else {
      setSelectedOption("A");
      setSelectedStakeholders(["students", "teachers", "employers", "alumni"]);
      setWebsiteUrl("");
      setDescription("");
      setActionTakenDoc(null);
      setAnalysisDoc(null);
      setMinutesDoc(null);
      setAdditionalFiles([]);
      setIsSaved(false);
      setIsSubmitted(false);
      setIsEditing(false);
      setUpdatedAt(null);
    }
  };

  // Load Submissions
  const loadCriterionData = async () => {
    const reqId = ++latestRequestRef.current;
    setIsLoadingData(true);
    try {
      const res = await CriterionService.getSubmissions({
        criterionCode: "1.4.1",
        academicYear,
        ...(isAdmin && selectedDeptId !== "all" ? { departmentId: selectedDeptId } : {}),
        ...(!isAdmin && user?.departmentId ? { departmentId: user.departmentId } : {}),
      });

      if (reqId !== latestRequestRef.current) return;
      if (res?.data) {
        const { departments, data } = res.data;
        if (departments) setDepartmentStatuses(departments);
        if (data) setAllSubmissionsList(data);

        const currentTargetDeptId = isAdmin
          ? selectedDeptId !== "all"
            ? parseInt(selectedDeptId)
            : null
          : user?.departmentId;

        if (currentTargetDeptId) {
          const sub = data.find(
            (s) =>
              s.departmentId === currentTargetDeptId &&
              s.criterionCode === "1.4.1" &&
              s.academicYear === academicYear
          );

          if (sub && sub.isSubmitted) {
            setDescription(sub.description || "");
            setIsSaved(true);
            setIsSubmitted(true);
            setIsEditing(false);
            setUpdatedAt(sub.updatedAt);

            if (sub.supportingDoc) {
              const doc = sub.supportingDoc;
              setSelectedOption(doc.selectedOption || "A");
              setSelectedStakeholders(
                doc.stakeholders || ["students", "teachers", "employers", "alumni"]
              );
              setWebsiteUrl(doc.websiteUrl || "");
              setActionTakenDoc(doc.actionTakenDoc || null);
              setAnalysisDoc(doc.analysisDoc || null);
              setMinutesDoc(doc.minutesDoc || null);
            } else {
              setSelectedOption("A");
              setSelectedStakeholders(["students", "teachers", "employers", "alumni"]);
              setWebsiteUrl("");
              setActionTakenDoc(null);
              setAnalysisDoc(null);
              setMinutesDoc(null);
            }
            setAdditionalFiles(sub.additionalFiles || []);
          } else if (sub && !sub.isSubmitted) {
            setIsSaved(true);
            setIsSubmitted(false);
            setIsEditing(false);
            setUpdatedAt(sub.updatedAt);

            if (!isAdmin) {
              setDescription(sub.description || "");
              if (sub.supportingDoc) {
                const doc = sub.supportingDoc;
                setSelectedOption(doc.selectedOption || "A");
                setSelectedStakeholders(
                  doc.stakeholders || ["students", "teachers", "employers", "alumni"]
                );
                setWebsiteUrl(doc.websiteUrl || "");
                setActionTakenDoc(doc.actionTakenDoc || null);
                setAnalysisDoc(doc.analysisDoc || null);
                setMinutesDoc(doc.minutesDoc || null);
              }
              setAdditionalFiles(sub.additionalFiles || []);
            } else {
              resetForm();
              setIsSaved(true);
              setUpdatedAt(sub.updatedAt);
            }
          } else {
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey141);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setSelectedOption(parsed.selectedOption || "A");
                setSelectedStakeholders(
                  parsed.stakeholders || ["students", "teachers", "employers", "alumni"]
                );
                setWebsiteUrl(parsed.websiteUrl || "");
                setDescription(parsed.description || "");
                setActionTakenDoc(parsed.actionTakenDoc || null);
                setAnalysisDoc(parsed.analysisDoc || null);
                setMinutesDoc(parsed.minutesDoc || null);
                setAdditionalFiles(parsed.additionalFiles || []);
                setIsSaved(true);
                setIsSubmitted(false);
                setIsEditing(false);
                setUpdatedAt(parsed.updatedAt || null);
              } else {
                resetForm();
              }
            } else {
              resetForm();
            }
          }
        } else if (isAdmin && selectedDeptId === "all") {
          resetForm();
        }
      }
    } catch (err) {
      console.error("Failed to load criterion 1.4 submissions:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    loadCriterionData();
  }, [isAdmin, selectedDeptId, academicYear, user?.departmentId]);

  // File Handlers (Disabled for Admin)
  const handleFileUpload = (type, e) => {
    if (isReadOnly) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const fileMeta = {
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
      uploadDate: new Date().toLocaleDateString(),
    };

    if (type === "atr") {
      setActionTakenDoc(fileMeta);
      toast.success(`Action Taken Report attached: ${file.name}`);
    } else if (type === "analysis") {
      setAnalysisDoc(fileMeta);
      toast.success(`Feedback Analysis attached: ${file.name}`);
    } else if (type === "minutes") {
      setMinutesDoc(fileMeta);
      toast.success(`BOS/Academic Minutes attached: ${file.name}`);
    }
    setIsSaved(false);
  };

  const handleAddAdditionalFiles = (e) => {
    if (isReadOnly) return;
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const newItems = files.map((f, idx) => ({
        id: Date.now() + idx,
        name: f.name,
        size: (f.size / (1024 * 1024)).toFixed(2) + " MB",
      }));
      setAdditionalFiles((prev) => [...prev, ...newItems]);
      setIsSaved(false);
      toast.success(`${files.length} sample file(s) attached`);
    }
    if (addInputRef.current) addInputRef.current.value = "";
  };

  const handleRemoveAdditionalFile = (id) => {
    if (isReadOnly) return;
    setAdditionalFiles((prev) => prev.filter((item) => item.id !== id));
    setIsSaved(false);
  };

  // Save / Submit (Strictly rejected if Admin)
  const handleSave = async (isFinalSubmit = false) => {
    if (isAdmin) {
      toast.error("Admins have read-only access. Only departments can submit data.");
      return;
    }

    if (wordsCount > maxWords) {
      toast.error(`Word limit exceeded! Current words: ${wordsCount}, max allowed: ${maxWords}`);
      return;
    }

    if (isFinalSubmit && selectedOption === "A" && !websiteUrl.trim()) {
      toast.error("Option A requires an Institutional Website Link hosting the feedback reports.");
      return;
    }

    const currentOptionObj = NAAC_OPTIONS.find((o) => o.key === selectedOption);
    const scoreClaimed = currentOptionObj?.score || 0;

    const supportingDoc = {
      selectedOption,
      scoreClaimed,
      stakeholders: selectedStakeholders,
      websiteUrl: websiteUrl.trim(),
      actionTakenDoc,
      analysisDoc,
      minutesDoc,
    };

    const draftData = {
      selectedOption,
      scoreClaimed,
      stakeholders: selectedStakeholders,
      websiteUrl: websiteUrl.trim(),
      description,
      actionTakenDoc,
      analysisDoc,
      minutesDoc,
      additionalFiles,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(storageKey141, JSON.stringify(draftData));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved(true);
        toast.success(isFinalSubmit ? "1.4.1 submitted (Offline mode)" : "1.4.1 draft saved locally");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.4.1",
        academicYear,
        description,
        supportingDoc,
        additionalFiles,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved(true);
      setIsSubmitted(isFinalSubmit);
      if (isFinalSubmit) setIsEditing(false);
      setUpdatedAt(new Date().toISOString());
      toast.success(
        isFinalSubmit
          ? "Criterion 1.4.1 successfully submitted to IQAC!"
          : "Criterion 1.4.1 draft saved successfully!"
      );
      loadCriterionData();
    } catch (error) {
      toast.error("Failed to sync with server. Local draft saved.");
    }
  };

  // Computed properties
  const currentOptionInfo = useMemo(() => {
    return (
      NAAC_OPTIONS.find((o) => o.key === selectedOption) || {
        score: 0,
        title: "Not Selected",
        badge: "0/20",
        description: "No option claimed yet",
        requirements: [],
      }
    );
  }, [selectedOption]);

  const selectedDepartmentObj = useMemo(() => {
    return departmentStatuses.find((d) => d.departmentId === parseInt(selectedDeptId));
  }, [departmentStatuses, selectedDeptId]);

  const adminSummary = useMemo(() => {
    const totalDepts = departmentStatuses.length;
    let submittedCount = 0;
    let draftCount = 0;
    let notStartedCount = 0;

    departmentStatuses.forEach((d) => {
      const status141 = d.sub141?.status;
      if (status141 === "SUBMITTED") submittedCount++;
      else if (status141 === "DRAFT" || d.sub141?.hasContent) draftCount++;
      else notStartedCount++;
    });

    return { totalDepts, submittedCount, draftCount, notStartedCount };
  }, [departmentStatuses]);

  const singleDocSlots = [
    {
      key: "atr",
      title: "Action Taken Report (ATR) *",
      subtitle: "Approved by BOS / Academic Council",
      badge: "PDF",
      dropLabel: "Upload Action Taken Report",
      inputRef: atrInputRef,
      file: actionTakenDoc,
      setter: setActionTakenDoc,
      type: "atr",
    },
    {
      key: "analysis",
      title: "Stakeholder Analysis Report *",
      subtitle: "Graphs, ratings & percentage distribution",
      badge: "PDF",
      dropLabel: "Upload Analysis Report",
      inputRef: analysisInputRef,
      file: analysisDoc,
      setter: setAnalysisDoc,
      type: "analysis",
    },
    {
      key: "minutes",
      title: "Minutes of BOS / Academic Council",
      subtitle: "Official curriculum revision minutes",
      badge: "PDF",
      dropLabel: "Upload Meeting Minutes",
      inputRef: minutesInputRef,
      file: minutesDoc,
      setter: setMinutesDoc,
      type: "minutes",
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
                  CRITERION 1.4
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    20 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Feedback System &amp; Curriculum Review
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Structured feedback on curriculum and its transactions is regularly obtained from stakeholders and processed for quality enhancement."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAdmin && (
                <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-4 py-1.5 font-mono text-xs tabular-nums">
                  {isSubmitted ? 1 : 0} / 1 Submitted • 20 Weightage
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
            <AdminSummaryKpiStrip criterionLabel="1.4" summary={adminSummary} />
          )}
        </section>

        {/* ADMIN EXCLUSIVE: Filterable & Paginated Department Directory */}
        {isAdmin && (
          <AdminCriterionDirectory
            departmentStatuses={departmentStatuses}
            subKeys={["sub141"]}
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
          if (!targetObj?.sub141?.id) return null;
          return (
            <SubmissionReviewBar
              submission={{
                ...targetObj.sub141,
                isSubmitted: targetObj.sub141.status === "SUBMITTED",
              }}
              isAdmin={isAdmin}
              onReviewed={loadCriterionData}
            />
          );
        })()}

        {/* ================================================================= */}
        {/* METRIC 1.4.1 WORKSPACE CARD                                       */}
        {/* ================================================================= */}
        <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          {/* Card Header */}
          <header
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                1.4.1
              </span>
              <span className="text-sm font-medium text-[#1A1C1A]">
                Quantitative Metric (QnM)
              </span>
              <span className="text-[#C1C8C2]" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                Weightage: 20
              </span>

              {isSubmitted ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] text-[#CFFBE2] px-3.5 py-1 text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Submitted</span>
                </span>
              ) : isSaved || description || websiteUrl ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DDE4DE] text-[#012D1D] px-3.5 py-1 text-xs font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Draft Saved</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE5] text-[#682C00] px-3.5 py-1 text-xs font-medium">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Not Started</span>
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

          {isExpanded && (
            <>
              <div className="p-6 sm:p-8 flex flex-col gap-8">
                {isAdmin && selectedDeptId === "all" ? (
                  <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] text-xs text-[#414844]">
                    Select a department from the overview table above to inspect its Criterion 1.4.1 feedback system submission.
                  </div>
                ) : isAdmin && selectedDeptId !== "all" && !isSubmitted ? (
                  <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] text-xs text-[#414844]">
                    This department has not submitted Criterion 1.4.1 for {academicYear} yet.
                  </div>
                ) : (
                  <>
                    {/* Section 1: Institutional Classification (Opt Any One) */}
                    <section
                      className="flex flex-col gap-4"
                      aria-labelledby="sec-classification-heading"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <h2
                          id="sec-classification-heading"
                          className="text-[17px] font-semibold text-[#1A1C1A]"
                        >
                          1. Institutional Classification (Opt Any One)
                        </h2>

                        <div className="inline-flex items-center gap-2 rounded-full bg-[#1B4332] text-[#CFFBE2] px-4 py-1 shrink-0">
                          <span className="text-xs font-medium">
                            Claimed Score:
                          </span>
                          <span className="font-mono text-sm font-semibold tabular-nums">
                            {currentOptionInfo.score} / 20
                          </span>
                        </div>
                      </div>

                      <div
                        className="flex flex-col gap-2.5"
                        role="radiogroup"
                        aria-labelledby="sec-classification-heading"
                      >
                        {NAAC_OPTIONS.map((opt) => {
                          const isSelected = selectedOption === opt.key;
                          return (
                            <label
                              key={opt.key}
                              className={`rounded-[12px] p-4 flex items-start gap-3.5 transition-colors ${
                                isReadOnly ? "cursor-default" : "cursor-pointer"
                              } ${
                                isSelected
                                  ? "bg-white border border-[#012D1D] ring-1 ring-[#012D1D]"
                                  : "bg-[#F3F4F1] border border-[#C1C8C2] hover:bg-white"
                              }`}
                            >
                              <input
                                type="radio"
                                name="classification"
                                value={opt.key}
                                checked={isSelected}
                                disabled={isReadOnly}
                                onChange={() => handleSelectOption(opt.key)}
                                className="mt-1 accent-[#012D1D]"
                              />
                              <div className="flex-1 flex flex-col gap-2 min-w-0">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                    {opt.title}: {opt.description}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-full px-3.5 py-0.5 font-mono text-xs tabular-nums shrink-0 ${
                                      isSelected
                                        ? "bg-[#1B4332] text-[#CFFBE2]"
                                        : "bg-[#E8E8E5] text-[#414844]"
                                    }`}
                                  >
                                    {opt.badge}
                                  </span>
                                </div>

                                <ul
                                  className={`grid gap-x-6 gap-y-1 text-xs text-[#414844] ${
                                    opt.requirements.length > 1
                                      ? "grid-cols-1 md:grid-cols-2"
                                      : "grid-cols-1"
                                  }`}
                                >
                                  {opt.requirements.map((req, idx) => {
                                    const isNegative =
                                      req.startsWith("(") ||
                                      req.startsWith("No ");
                                    return (
                                      <li
                                        key={idx}
                                        className="flex items-center gap-1.5"
                                      >
                                        {isNegative ? (
                                          <MinusCircle className="w-3.5 h-3.5 text-[#414844] shrink-0" />
                                        ) : (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-[#012D1D] shrink-0" />
                                        )}
                                        <span>{req}</span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Section 2: Stakeholders Included in Feedback */}
                    <section
                      className="flex flex-col gap-4"
                      aria-labelledby="sec-stakeholders-heading"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-0.5">
                          <h2
                            id="sec-stakeholders-heading"
                            className="text-[17px] font-semibold text-[#1A1C1A]"
                          >
                            2. Stakeholders Included in Feedback
                          </h2>
                          <p className="text-xs text-[#414844]">
                            Select all stakeholder groups from whom curriculum feedback was gathered.
                          </p>
                        </div>

                        <span className="inline-flex items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-3.5 py-1 font-mono text-xs tabular-nums">
                          {selectedStakeholders.length} of 5 Active
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                        {STAKEHOLDERS_OPTIONS.map((st) => {
                          const checked = selectedStakeholders.includes(st.id);
                          return (
                            <label
                              key={st.id}
                              className={`h-full rounded-[12px] p-4 flex items-start justify-between gap-2 transition-colors ${
                                isReadOnly ? "cursor-default" : "cursor-pointer"
                              } ${
                                checked
                                  ? "bg-white border border-[#012D1D] hover:bg-[#F3F4F1]"
                                  : "bg-[#F3F4F1] border border-[#C1C8C2] hover:bg-white"
                              }`}
                            >
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                  {st.label}
                                </span>
                                <span className="text-xs text-[#414844]">
                                  {st.desc}
                                </span>
                              </div>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={isReadOnly}
                                onChange={() => toggleStakeholder(st.id)}
                                className="mt-0.5 w-4 h-4 rounded accent-[#012D1D]"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Section 3: Public Hosting & Feedback Mechanism Summary */}
                    <section
                      className="flex flex-col gap-5"
                      aria-labelledby="sec-summary-heading"
                    >
                      <h2
                        id="sec-summary-heading"
                        className="text-[17px] font-semibold text-[#1A1C1A]"
                      >
                        3. Public Hosting &amp; Feedback Mechanism Summary
                      </h2>

                      {/* Institutional Website URL */}
                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-1">
                        <label
                          htmlFor="url-141"
                          className="text-[15px] font-semibold text-[#1A1C1A]"
                        >
                          Institutional Website URL (Public Hosting)
                        </label>
                        <p className="text-xs text-[#414844]">
                          Direct live hyperlink where stakeholder feedback forms, analysis reports, and Action Taken Reports (ATR) are publicly hosted.
                        </p>
                        {isReadOnly ? (
                          <div className="mt-1.5 rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs">
                            {websiteUrl ? (
                              <a
                                href={
                                  websiteUrl.startsWith("http")
                                    ? websiteUrl
                                    : `https://${websiteUrl}`
                                }
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold text-[#012D1D] hover:underline inline-flex items-center gap-1 break-all"
                              >
                                <span>{websiteUrl}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ) : (
                              <span className="text-[#717973] italic">
                                No website URL provided.
                              </span>
                            )}
                          </div>
                        ) : (
                          <input
                            id="url-141"
                            type="url"
                            value={websiteUrl}
                            onChange={(e) => {
                              setWebsiteUrl(e.target.value);
                              setIsSaved(false);
                            }}
                            placeholder="https://manuu.edu.in/iqac/feedback-system"
                            className="mt-1.5 w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none"
                          />
                        )}
                      </div>

                      {/* Qualitative Description */}
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-col gap-0.5">
                            <label
                              htmlFor="desc-141"
                              className="text-[15px] font-semibold text-[#1A1C1A]"
                            >
                              Qualitative Description / Feedback Mechanism Summary
                            </label>
                            <span className="text-xs text-[#414844]">
                              Summary of collection schedule, analysis methodology, BOS discussions, and curricular reforms adopted.
                            </span>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`font-mono text-xs tabular-nums ${
                                wordsCount > maxWords
                                  ? "text-[#BA1A1A] font-semibold"
                                  : "text-[#414844]"
                              }`}
                            >
                              Words:{" "}
                              <strong className="text-[#1A1C1A] font-semibold">
                                {wordsCount}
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
                                  wordsCount > maxWords
                                    ? "bg-[#BA1A1A]"
                                    : "bg-[#012D1D]"
                                }`}
                              />
                            </div>
                          </div>
                        </div>

                        {isReadOnly ? (
                          <div className="min-h-[110px] p-4 text-sm bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] whitespace-pre-wrap text-[#1A1C1A] leading-relaxed">
                            {description.trim() ? (
                              description
                            ) : (
                              <span className="text-[#717973] italic">
                                No qualitative summary provided.
                              </span>
                            )}
                          </div>
                        ) : (
                          <textarea
                            id="desc-141"
                            rows={4}
                            value={description}
                            onChange={(e) => {
                              setDescription(e.target.value);
                              setIsSaved(false);
                            }}
                            placeholder="Describe the feedback collection schedule, modalities (online/offline), analysis methodology, discussions in Board of Studies (BOS), and curricular reforms adopted..."
                            className="w-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none resize-y"
                          />
                        )}
                      </div>
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Section 4: NAAC Proofs & Supporting Documents */}
                    <section
                      className="flex flex-col gap-4"
                      aria-labelledby="sec-docs-heading"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          <h2
                            id="sec-docs-heading"
                            className="text-[17px] font-semibold text-[#1A1C1A]"
                          >
                            4. NAAC Proofs &amp; Supporting Documents
                          </h2>
                          <p className="text-xs text-[#414844]">
                            Upload consolidated PDFs and sample stakeholder feedback forms for IQAC verification.
                          </p>
                        </div>
                        <span className="font-mono text-xs text-[#414844]">
                          PDF Format
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {singleDocSlots.map((slot) => (
                          <div
                            key={slot.key}
                            className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                  {slot.title}
                                </span>
                                <span className="text-xs text-[#414844]">
                                  {slot.subtitle}
                                </span>
                              </div>
                              <span className="text-xs text-[#414844] shrink-0">
                                {slot.badge}
                              </span>
                            </div>

                            {!isReadOnly && (
                              <input
                                type="file"
                                ref={slot.inputRef}
                                onChange={(e) => handleFileUpload(slot.type, e)}
                                accept=".pdf"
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
                                {!isReadOnly && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      slot.setter(null);
                                      setIsSaved(false);
                                    }}
                                    aria-label="Remove file"
                                    className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors shrink-0"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ) : isReadOnly ? (
                              <p className="text-xs text-[#414844] italic py-1">
                                No file uploaded.
                              </p>
                            ) : (
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => slot.inputRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    slot.inputRef.current?.click();
                                  }
                                }}
                                className="rounded-[12px] bg-white border border-dashed border-[#717973] p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
                              >
                                <div className="w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
                                  <Upload className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-medium text-[#1A1C1A]">
                                  {slot.dropLabel}
                                </span>
                              </div>
                            )}
                          </div>
                        ))}

                        {/* 4. Sample Feedback Forms (Multiple Files) */}
                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-col gap-0.5">
                              <span className="text-[15px] font-semibold text-[#1A1C1A]">
                                Sample Feedback Forms
                              </span>
                              <span className="text-xs text-[#414844]">
                                Filled stakeholder feedback samples
                              </span>
                            </div>
                            <span className="text-xs text-[#414844] shrink-0">
                              Multiple Files
                            </span>
                          </div>

                          {!isReadOnly && (
                            <>
                              <input
                                type="file"
                                ref={addInputRef}
                                onChange={handleAddAdditionalFiles}
                                accept=".pdf,.doc,.docx,.xlsx"
                                multiple
                                className="hidden"
                              />
                              <div
                                role="button"
                                tabIndex={0}
                                onClick={() => addInputRef.current?.click()}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    addInputRef.current?.click();
                                  }
                                }}
                                className="rounded-[12px] bg-white border border-dashed border-[#717973] p-4 flex items-center gap-3 cursor-pointer transition-colors hover:bg-[#DDE4DE]"
                              >
                                <div className="w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] flex items-center justify-center text-[#012D1D] shrink-0">
                                  <Upload className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-medium text-[#1A1C1A]">
                                  Add Sample Forms / Files
                                </span>
                              </div>
                            </>
                          )}

                          {additionalFiles.length === 0 ? (
                            isReadOnly && (
                              <p className="text-xs text-[#414844] italic py-1">
                                No sample forms uploaded.
                              </p>
                            )
                          ) : (
                            <ul className="flex flex-col gap-1.5">
                              {additionalFiles.map((item, idx) => (
                                <li
                                  key={item.id || idx}
                                  className="rounded-[10px] bg-white border border-[#C1C8C2] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileCheck2 className="w-4 h-4 text-[#012D1D] shrink-0" />
                                    <span className="font-medium text-[#1A1C1A] truncate">
                                      {item.name}
                                    </span>
                                  </div>
                                  {!isReadOnly && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveAdditionalFile(item.id)
                                      }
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
                        </div>
                      </div>
                    </section>
                  </>
                )}
              </div>

              {/* Unified Card Footer */}
              {!isAdmin && (
                <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#414844]">
                    <ShieldCheck className="w-4 h-4 text-[#012D1D] shrink-0" />
                    <span>
                      Option {selectedOption} selected ({currentOptionInfo.score}{" "}
                      / 20 Marks) • {selectedStakeholders.length} of 5
                      stakeholders active
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSubmitted && !isEditing ? (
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
                              loadCriterionData();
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
                          Save 1.4.1 Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave(true)}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99]"
                        >
                          {isSubmitted && isEditing
                            ? "Update & Re-Submit 1.4.1"
                            : "Submit 1.4.1"}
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

export default Criterion1_4;
