import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Save,
  Send,
  CheckCircle2,
  Clock,
  FileText,
  Link as LinkIcon,
  Building2,
  Sparkles,
} from "lucide-react";
import CriterionService from "@/service/criterionService";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import FileUploader from "@/components/FileUploader";
import SubmissionReviewBar, { ReviewBadge } from "@/components/SubmissionReviewBar";
import PlaceholderView from "@/views/placeholder";
import CRITERIA_CONFIG from "@/config/criteriaConfig";

const ACADEMIC_YEARS = [
  "2025-26",
  "2024-25",
  "2023-24",
  "2022-23",
  "2021-22",
  "2020-21",
];

const getFiveYears = (selectedYear) => {
  const start = parseInt(String(selectedYear || "2024-25").split("-")[0], 10);
  const base = isNaN(start) ? 2024 : start;
  return Array.from({ length: 5 }, (_, i) => {
    const y1 = base - i;
    return `${y1}-${String(y1 + 1).slice(-2)}`;
  });
};

const countWords = (text) =>
  String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const StatusBadge = ({ status }) => {
  if (status === "SUBMITTED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" /> Submitted
      </span>
    );
  }
  if (status === "DRAFT") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <Clock className="w-3 h-3" /> Draft
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-500">
      Not Started
    </span>
  );
};

const MetricCard = ({
  metric,
  academicYear,
  departmentId,
  isAdmin,
  submission,
  onSaved,
}) => {
  const maxWords = metric.maxWords || 500;
  const fiveYears = useMemo(() => getFiveYears(academicYear), [academicYear]);

  const [description, setDescription] = useState("");
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [docFiles, setDocFiles] = useState({});
  const [webLink, setWebLink] = useState("");
  const [tableRows, setTableRows] = useState([]);
  const [singleValues, setSingleValues] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);

  // Sync state when loaded submission or academicYear changes
  useEffect(() => {
    const docData = submission?.supportingDoc || {};
    setDescription(submission?.description || "");
    setSupportingDoc(docData.file || (docData.name ? docData : null));
    if (Array.isArray(metric.documents)) {
      const savedDocs = docData.documents || {};
      const mergedDocs = {};
      metric.documents.forEach((d) => {
        mergedDocs[d.key] = savedDocs[d.key] || null;
      });
      setDocFiles(mergedDocs);
    }
    setWebLink(docData.webLink || "");
    setIsSubmitted(Boolean(submission?.isSubmitted));

    if (metric.type === "QnM" && Array.isArray(metric.singleInputs)) {
      const savedVals = docData.values || {};
      const mergedVals = {};
      metric.singleInputs.forEach((inp) => {
        mergedVals[inp.key] = savedVals[inp.key] ?? "";
      });
      setSingleValues(mergedVals);
    } else if (metric.type === "QnM" && Array.isArray(metric.columns)) {
      const savedRows = Array.isArray(docData.rows) ? docData.rows : [];
      const merged = fiveYears.map((yr) => {
        const existing = savedRows.find((r) => r.year === yr) || {};
        const row = { year: yr };
        metric.columns.forEach((col) => {
          row[col.key] = existing[col.key] ?? "";
        });
        return row;
      });
      setTableRows(merged);
    }
  }, [submission, fiveYears, metric]);

  const words = countWords(description);
  const computedResult = useMemo(() => {
    if (typeof metric.computeResult !== "function") return null;
    return Array.isArray(metric.singleInputs)
      ? metric.computeResult(singleValues)
      : metric.computeResult(tableRows);
  }, [metric, tableRows, singleValues]);

  const handleAutoFill = async () => {
    if (typeof metric.onAutoFill !== "function" || !departmentId) return;
    setIsAutoFilling(true);
    try {
      if (Array.isArray(metric.singleInputs)) {
        const filledObj = await metric.onAutoFill(academicYear, departmentId);
        if (filledObj && typeof filledObj === "object") {
          setSingleValues(filledObj);
          toast.success("Auto-filled data from Department records");
        }
      } else {
        const filledRows = await metric.onAutoFill(fiveYears, departmentId);
        if (Array.isArray(filledRows)) {
          setTableRows(filledRows);
          toast.success("Auto-filled data from Programme records");
        }
      }
    } catch (error) {
      toast.error("Failed to auto-fill data");
    } finally {
      setIsAutoFilling(false);
    }
  };

  const handleCellChange = (yearIndex, key, value) => {
    setTableRows((prev) =>
      prev.map((row, idx) => (idx === yearIndex ? { ...row, [key]: value } : row))
    );
  };

  const handleSave = async (submitFinal = false) => {
    if (!departmentId) {
      toast.error("Please select a department first");
      return;
    }
    if (metric.type === "QlM" && words > maxWords) {
      toast.error(`Word limit exceeded (${words}/${maxWords} words)`);
      return;
    }

    const req = metric.required || {};
    if (submitFinal) {
      if (req.singleInputs && metric.type === "QnM" && Array.isArray(metric.singleInputs)) {
        for (const inp of metric.singleInputs) {
          const raw = singleValues[inp.key];
          if (raw === "" || raw === null || raw === undefined) {
            toast.error(
              `All required numeric fields must be filled for ${metric.code} before final submission.`
            );
            return;
          }
          if (!inp.type || inp.type === "number") {
            const num = Number(raw);
            if (isNaN(num) || num < 0) {
              toast.error(`${inp.label} cannot be negative.`);
              return;
            }
            if (!inp.allowDecimal && !Number.isInteger(num)) {
              toast.error(`${inp.label} must be a whole number.`);
              return;
            }
            if (inp.minValue !== undefined && num < inp.minValue) {
              toast.error(
                inp.minError || `${inp.label} must be at least ${inp.minValue}.`
              );
              return;
            }
          }
        }
      }
      if (req.table && metric.type === "QnM" && Array.isArray(metric.columns)) {
        for (const row of tableRows) {
          for (const col of metric.columns) {
            const raw = row[col.key];
            if (raw === "" || raw === null || raw === undefined) {
              toast.error(
                `All 5-year table fields are mandatory for ${metric.code} before final submission.`
              );
              return;
            }
            if (!col.type || col.type === "number") {
              const num = Number(raw);
              if (isNaN(num) || num < 0) {
                toast.error(`${col.label} (${row.year}) cannot be negative.`);
                return;
              }
              if (!col.allowDecimal && !Number.isInteger(num)) {
                toast.error(`${col.label} (${row.year}) must be a whole number.`);
                return;
              }
            }
          }
        }
      }
      if (req.description && !description.trim()) {
        toast.error(`Descriptive response is mandatory for ${metric.code}.`);
        return;
      }
      if (Array.isArray(metric.documents)) {
        for (const docSpec of metric.documents) {
          if (docSpec.required !== false && !docFiles[docSpec.key]) {
            toast.error(`Please upload "${docSpec.label}" for ${metric.code}.`);
            return;
          }
        }
      } else if (req.supportingDoc && !supportingDoc) {
        toast.error(`Supporting document upload is mandatory for ${metric.code}.`);
        return;
      }
      if (req.webLink && !webLink.trim()) {
        toast.error(`Institutional web link is mandatory for ${metric.code}.`);
        return;
      }
    }

    setIsSaving(true);
    try {
      const supportingPayload = {
        ...(Array.isArray(metric.documents)
          ? { documents: docFiles }
          : { file: supportingDoc }),
        webLink: webLink.trim(),
        ...(metric.type === "QnM"
          ? Array.isArray(metric.singleInputs)
            ? { values: singleValues }
            : { rows: tableRows }
          : {}),
      };

      await CriterionService.saveSubmission({
        departmentId,
        criterionCode: metric.code,
        academicYear,
        description,
        supportingDoc: supportingPayload,
        additionalFiles: [],
        isSubmitted: submitFinal,
      });

      setIsSubmitted(submitFinal);
      toast.success(
        submitFinal
          ? `${metric.code} submitted successfully`
          : `${metric.code} draft saved`
      );
      onSaved?.();
    } catch (error) {
      toast.error(error?.data?.message || `Failed to save ${metric.code}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Metric Header */}
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-start justify-between gap-3 bg-slate-50/60">
        <div className="space-y-1 flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold tabular-nums">
              {metric.code}
            </span>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              {metric.type === "QnM" ? "Quantitative (QnM)" : "Qualitative (QlM)"}
            </span>
            {isSubmitted && <StatusBadge status="SUBMITTED" />}
            {metric.weightage && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 tabular-nums">
                {metric.weightage} Pts
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-slate-900">{metric.title}</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {metric.description}
          </p>
        </div>

        {typeof metric.onAutoFill === "function" && !isAdmin && (
          <button
            type="button"
            disabled={isAutoFilling || !departmentId}
            onClick={handleAutoFill}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {isAutoFilling ? "Syncing..." : metric.autoFillLabel || "Auto-Fill Data"}
          </button>
        )}
      </div>

      {/* Metric Body */}
      <div className="p-5 space-y-5">
        {metric.type === "QnM" && Array.isArray(metric.singleInputs) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {metric.singleInputs.map((inp) => (
              <div key={inp.key} className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 block">
                  {inp.label}
                  {metric.required?.singleInputs && (
                    <span className="text-rose-600 ml-0.5">*</span>
                  )}
                </label>
                <input
                  type={inp.type || "number"}
                  min={inp.type === "number" || !inp.type ? inp.minValue ?? 0 : undefined}
                  step={inp.type === "number" || !inp.type ? (inp.allowDecimal ? "any" : "1") : undefined}
                  value={singleValues[inp.key] ?? ""}
                  onChange={(e) =>
                    setSingleValues((prev) => ({
                      ...prev,
                      [inp.key]: e.target.value,
                    }))
                  }
                  disabled={isAdmin && !departmentId}
                  placeholder={inp.placeholder || "0"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400"
                />
              </div>
            ))}
          </div>
        )}

        {metric.type === "QnM" && Array.isArray(metric.columns) && (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-xs text-left">
              <thead className="bg-gray-50 text-gray-700 font-semibold border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Academic Year</th>
                  {metric.columns.map((col) => (
                    <th key={col.key} className="px-4 py-3">
                      {col.label}
                      {metric.required?.table && (
                        <span className="text-rose-600 ml-0.5">*</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tableRows.map((row, idx) => (
                  <tr key={row.year} className="hover:bg-gray-50/50">
                    <td className="px-4 py-2.5 font-semibold text-gray-900 whitespace-nowrap">
                      {row.year}
                    </td>
                    {metric.columns.map((col) => (
                      <td key={col.key} className="px-4 py-2">
                        <input
                          type={col.type || "number"}
                          min={col.type === "number" || !col.type ? 0 : undefined}
                          step={col.type === "number" || !col.type ? (col.allowDecimal ? "any" : "1") : undefined}
                          value={row[col.key] ?? ""}
                          onChange={(e) =>
                            handleCellChange(idx, col.key, e.target.value)
                          }
                          disabled={isAdmin && !departmentId}
                          placeholder="0"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {computedResult && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs">
            <div>
              <p className="font-semibold text-slate-300 text-[11px] uppercase tracking-wider">
                {computedResult.label}
              </p>
              {computedResult.subtext && (
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {computedResult.subtext}
                </p>
              )}
            </div>
            <span className="text-lg font-bold tabular-nums">
              {computedResult.value}
            </span>
          </div>
        )}

        {/* Narrative / Remarks */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-gray-500" />
              {metric.type === "QlM"
                ? `Descriptive Response (Max ${maxWords} words)`
                : "Additional Notes / Methodology"}
              {metric.required?.description && (
                <span className="text-rose-600">*</span>
              )}
            </label>
            {metric.type === "QlM" && (
              <span
                className={`text-[11px] font-medium ${
                  words > maxWords ? "text-red-600" : "text-gray-500"
                }`}
              >
                {words} / {maxWords} words
              </span>
            )}
          </div>
          <textarea
            rows={metric.type === "QlM" ? 6 : 3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Enter detailed institutional / departmental response..."
            className="w-full p-3 rounded-xl border border-gray-200 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400"
          />
        </div>

        {/* Supporting Document(s) + Web Link */}
        {Array.isArray(metric.documents) ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {metric.documents.map((docSpec) => (
                <div key={docSpec.key} className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-700 block">
                    {docSpec.label}
                    {docSpec.required !== false && (
                      <span className="text-rose-600 ml-0.5">*</span>
                    )}
                  </label>
                  <FileUploader
                    value={docFiles[docSpec.key] || null}
                    onChange={(uploaded) =>
                      setDocFiles((prev) => ({
                        ...prev,
                        [docSpec.key]: uploaded,
                      }))
                    }
                    label={`Upload ${docSpec.shortLabel || "Document"}`}
                    folder={`naac/criterion_${metric.code.replace(/\./g, "_")}`}
                    disabled={isAdmin}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-gray-500" />
                Relevant Institutional Web Link{" "}
                {metric.required?.webLink ? (
                  <span className="text-rose-600">*</span>
                ) : (
                  "(Optional)"
                )}
              </label>
              <input
                type="url"
                value={webLink}
                onChange={(e) => setWebLink(e.target.value)}
                disabled={isAdmin}
                placeholder="https://manuu.edu.in/..."
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 block">
                Supporting Document (PDF / Excel / Image)
                {metric.required?.supportingDoc && (
                  <span className="text-rose-600 ml-0.5">*</span>
                )}
              </label>
              <FileUploader
                value={supportingDoc}
                onChange={setSupportingDoc}
                folder={`naac/criterion_${metric.code.replace(/\./g, "_")}`}
                disabled={isAdmin}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-gray-500" />
                Relevant Institutional Web Link{" "}
                {metric.required?.webLink ? (
                  <span className="text-rose-600">*</span>
                ) : (
                  "(Optional)"
                )}
              </label>
              <input
                type="url"
                value={webLink}
                onChange={(e) => setWebLink(e.target.value)}
                disabled={isAdmin}
                placeholder="https://manuu.edu.in/..."
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400"
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
          <button
            type="button"
            disabled={isSaving || !departmentId}
            onClick={() => handleSave(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={isSaving || !departmentId}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            Submit Final
          </button>
        </div>
      </div>
    </div>
  );
};

const GenericCriterion = () => {
  const { critNum, subNum } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const configKey = `${critNum}/${subNum}`;
  const config = CRITERIA_CONFIG[configKey];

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

  const loadData = async () => {
    if (!config) return;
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
      toast.error("Failed to load criterion data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [configKey, academicYear, selectedDeptId, user?.departmentId]);

  if (!config) {
    return <PlaceholderView />;
  }

  const activeDeptId = isAdmin
    ? selectedDeptId !== "all"
      ? parseInt(selectedDeptId, 10)
      : null
    : user?.departmentId;
  const selectedDepartmentObj = departmentStatuses.find(
    (d) => String(d.departmentId) === String(selectedDeptId)
  );
  const userDeptName = user?.department?.name || user?.username || "Department";

  const adminSummary = useMemo(() => {
    const totalDepts = departmentStatuses.length;
    let submittedCount = 0;
    let draftCount = 0;
    let notStartedCount = 0;
    if (config) {
      departmentStatuses.forEach((d) => {
        const statuses = config.metrics.map((m) => d.statuses?.[m.code]?.status);
        if (statuses.some((s) => s === "SUBMITTED")) submittedCount++;
        else if (statuses.some((s) => s === "DRAFT")) draftCount++;
        else notStartedCount++;
      });
    }
    return { totalDepts, submittedCount, draftCount, notStartedCount };
  }, [departmentStatuses, config]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Navigation & Context Sub-Bar */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="hover:text-slate-900 font-medium transition-colors"
          >
            ← Back to Dashboard
          </button>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800">
              {isAdmin ? "Admin Review Mode" : userDeptName}
            </span>
            <span>•</span>
            <span>Academic Year {academicYear}</span>
          </div>
        </div>

        {/* Top Header Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md border border-slate-200">
                Criterion {critNum}.{subNum}
              </span>
              {config.weightage && (
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  Weightage: {config.weightage} Pts
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight mt-1">
              {config.title}
            </h1>
            {config.subtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{config.subtitle}</p>
            )}
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">Year:</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-slate-400"
              >
                {sessions.map((s) => (
                  <option key={s.year} value={s.year}>
                    {s.year} {s.isActive ? "(Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin && departmentStatuses.length > 0 && (
              <select
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-none focus:border-slate-400"
              >
                <option value="all">-- All Departments Overview --</option>
                {departmentStatuses.map((d) => (
                  <option key={d.departmentId} value={String(d.departmentId)}>
                    {d.departmentName} ({d.departmentCode})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Admin Summary Cards */}
        {isAdmin && departmentStatuses.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 text-center">
            <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-sm">
              <p className="text-[11px] text-slate-500 font-medium">Total Departments</p>
              <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{adminSummary.totalDepts}</p>
            </div>
            <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-sm">
              <p className="text-[11px] text-slate-500 font-medium">Submitted</p>
              <p className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">{adminSummary.submittedCount}</p>
            </div>
            <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-sm">
              <p className="text-[11px] text-slate-500 font-medium">In Draft / Progress</p>
              <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">{adminSummary.draftCount}</p>
            </div>
            <div className="p-3.5 bg-white border border-slate-200 rounded-xl shadow-sm">
              <p className="text-[11px] text-slate-500 font-medium">Not Started</p>
              <p className="text-xl font-bold text-slate-500 mt-1 tabular-nums">{adminSummary.notStartedCount}</p>
            </div>
          </div>
        )}

        {/* Admin Department-wise Overview Table (Only when "all" is selected) */}
        {isAdmin && selectedDeptId === "all" && departmentStatuses.length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
              <Building2 className="w-4 h-4 text-slate-600" />
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Department-wise Submission Status ({academicYear})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-2.5">Department</th>
                    {config.metrics.map((m) => (
                      <th key={m.code} className="px-4 py-2.5">
                        {m.code}
                      </th>
                    ))}
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {departmentStatuses.map((dept) => (
                    <tr
                      key={dept.departmentId}
                      onClick={() => setSelectedDeptId(String(dept.departmentId))}
                      className={`cursor-pointer hover:bg-slate-50 ${
                        String(dept.departmentId) === String(selectedDeptId)
                          ? "bg-slate-100/70"
                          : ""
                      }`}
                    >
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {dept.departmentName}{" "}
                        <span className="text-slate-400 font-normal">
                          ({dept.departmentCode})
                        </span>
                      </td>
                      {config.metrics.map((m) => {
                        const info = dept.statuses?.[m.code];
                        const st = info?.status || "NOT_STARTED";
                        return (
                          <td key={m.code} className="px-4 py-2.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={st} />
                              {st === "SUBMITTED" && (
                                <ReviewBadge reviewStatus={info?.reviewStatus} />
                              )}
                            </div>
                          </td>
                        );
                      })}
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDeptId(String(dept.departmentId));
                          }}
                          className="text-xs font-semibold text-slate-900 hover:text-blue-700 underline underline-offset-2"
                        >
                          View Submission →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Selected Department Banner for Admin */}
        {isAdmin && selectedDeptId !== "all" && (
          <div className="flex items-center justify-between p-3.5 bg-slate-100 border border-slate-300 rounded-xl">
            <div>
              <p className="text-xs font-bold text-slate-900">
                Viewing Submission: {selectedDepartmentObj?.departmentName || `Department #${selectedDeptId}`}
              </p>
              <p className="text-[11px] text-slate-500">
                School: {selectedDepartmentObj?.schoolName || "University Academic Unit"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDeptId("all")}
              className="text-xs font-semibold px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 rounded-lg"
            >
              ← View All Departments List
            </button>
          </div>
        )}

        {/* Unified IQAC Verification Card */}
        {!isLoading && (!isAdmin || selectedDeptId !== "all") && (
          <SubmissionReviewBar
            title={`${config.title} Verification`}
            submissions={submissions.filter((s) =>
              config.metrics.some(
                (m) => m.code === s.criterionCode && s.departmentId === activeDeptId
              )
            )}
            isAdmin={isAdmin}
            onReviewed={loadData}
          />
        )}

        {/* Metrics Forms */}
        {isAdmin && selectedDeptId === "all" ? null : isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Loading criterion metrics...
          </div>
        ) : (
          <div className="space-y-5">
            {config.metrics.map((metric) => {
              const sub = submissions.find(
                (s) =>
                  s.criterionCode === metric.code &&
                  s.departmentId === activeDeptId
              );
              return (
                <MetricCard
                  key={metric.code}
                  metric={metric}
                  academicYear={academicYear}
                  departmentId={activeDeptId}
                  isAdmin={isAdmin}
                  submission={sub}
                  onSaved={loadData}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default GenericCriterion;
