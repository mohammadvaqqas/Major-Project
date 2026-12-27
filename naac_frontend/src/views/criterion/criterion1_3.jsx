import React, { useState, useEffect, useRef, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import CriterionService from "@/service/criterionService";
import UploadService from "@/service/uploadService";
import SubmissionReviewBar from "@/components/SubmissionReviewBar";
import AdminCriterionDirectory, {
  AdminSummaryKpiStrip,
  computeAdminSummary,
} from "@/components/AdminCriterionDirectory";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import ProgramService from "@/service/programService";
import CourseService from "@/service/courseService";
import {
  ArrowLeft,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Calendar,
  ExternalLink,
  X,
  Zap,
  BarChart3,
  Briefcase,
  ChevronUp,
  ChevronDown,
  FileCheck2,
  Info,
  Pencil,
} from "lucide-react";

const Criterion1_3 = () => {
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

  // Active expanded accordion: "1.3.1", "1.3.2", "1.3.3", or null
  const [expandedSection, setExpandedSection] = useState("1.3.1");

  // Storage keys for draft persistence
  const deptIdKey = user?.departmentId || user?.username || "default";
  const storageKey131 = `naac_131_${deptIdKey}_${academicYear}`;
  const storageKey132 = `naac_132_${deptIdKey}_${academicYear}`;
  const storageKey133 = `naac_133_${deptIdKey}_${academicYear}`;

  // =========================================================================
  // METRIC 1.3.1 (QlM) STATE - Weightage: 15
  // =========================================================================
  const [desc131, setDesc131] = useState("");
  const [supportingDoc131, setSupportingDoc131] = useState(null);
  const [webLink131, setWebLink131] = useState("");
  const [additionalFiles131, setAdditionalFiles131] = useState([]);
  const [isSaved131, setIsSaved131] = useState(false);
  const [isSubmitted131, setIsSubmitted131] = useState(false);
  const [isEditing131, setIsEditing131] = useState(false);
  const [updatedAt131, setUpdatedAt131] = useState(null);

  const suppInputRef131 = useRef(null);
  const addInputRef131 = useRef(null);

  const countWords = (text) => {
    if (!text || !text.trim()) return 0;
    return text.trim().split(/\s+/).filter(Boolean).length;
  };
  const words131 = countWords(desc131);
  const maxWords131 = 500;

  // =========================================================================
  // METRIC 1.3.2 (QnM) STATE - Weightage: 30
  // =========================================================================
  const [count132, setCount132] = useState("");
  const [autoCalculatedInfo132, setAutoCalculatedInfo132] = useState(null);
  const [qualifyingItems132, setQualifyingItems132] = useState([]);
  const [isAutoCalculating132, setIsAutoCalculating132] = useState(false);

  const [docTemplate132, setDocTemplate132] = useState(null);
  const [docBrochure132, setDocBrochure132] = useState(null);
  const [docAttendance132, setDocAttendance132] = useState(null);
  const [docCertificates132, setDocCertificates132] = useState(null);
  const [webLink132, setWebLink132] = useState("");
  const [additionalFiles132, setAdditionalFiles132] = useState([]);

  const [isSaved132, setIsSaved132] = useState(false);
  const [isSubmitted132, setIsSubmitted132] = useState(false);
  const [isEditing132, setIsEditing132] = useState(false);
  const [updatedAt132, setUpdatedAt132] = useState(null);

  const docTemplateRef132 = useRef(null);
  const docBrochureRef132 = useRef(null);
  const docAttendanceRef132 = useRef(null);
  const docCertificatesRef132 = useRef(null);
  const addFilesRef132 = useRef(null);

  // =========================================================================
  // METRIC 1.3.3 (QnM) STATE - Weightage: 5
  // =========================================================================
  const [programsWithProjectsCount, setProgramsWithProjectsCount] = useState("");
  const [totalProgramsCount, setTotalProgramsCount] = useState("");
  const [autoCalculatedInfo, setAutoCalculatedInfo] = useState(null);
  const [eligibleProgramsList, setEligibleProgramsList] = useState([]);
  const [isAutoCalculating, setIsAutoCalculating] = useState(false);

  const [docTemplate133, setDocTemplate133] = useState(null);
  const [webLink133, setWebLink133] = useState("");
  const [docBosSyllabus133, setDocBosSyllabus133] = useState(null);
  const [docInternshipLetters133, setDocInternshipLetters133] = useState(null);
  const [docEvaluatedReports133, setDocEvaluatedReports133] = useState(null);
  const [additionalFiles133, setAdditionalFiles133] = useState([]);

  const [isSaved133, setIsSaved133] = useState(false);
  const [isSubmitted133, setIsSubmitted133] = useState(false);
  const [isEditing133, setIsEditing133] = useState(false);
  const [updatedAt133, setUpdatedAt133] = useState(null);

  const docTemplateRef133 = useRef(null);
  const docBosSyllabusRef133 = useRef(null);
  const docInternshipLettersRef133 = useRef(null);
  const docEvaluatedReportsRef133 = useRef(null);
  const addFilesRef133 = useRef(null);

  const calculatedPercentage133 = useMemo(() => {
    const num = parseFloat(programsWithProjectsCount);
    const denom = parseFloat(totalProgramsCount);
    if (!isNaN(num) && !isNaN(denom) && denom > 0) {
      const pct = (num / denom) * 100;
      return pct.toFixed(2);
    }
    return "0.00";
  }, [programsWithProjectsCount, totalProgramsCount]);

  // =========================================================================
  // LOAD SUBMISSION DATA FROM BACKEND
  // =========================================================================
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
          // 1.3.1
          const sub131 = submissions.find(
            (s) =>
              s.criterionCode === "1.3.1" &&
              s.departmentId === parseInt(targetDeptId)
          );
          if (sub131) {
            setDesc131(sub131.description || "");
            setSupportingDoc131(sub131.supportingDoc || null);
            setWebLink131(sub131.supportingDoc?.webLink || "");
            setAdditionalFiles131(sub131.additionalFiles || []);
            setIsSaved131(true);
            setIsSubmitted131(sub131.isSubmitted);
            setIsEditing131(false);
            setUpdatedAt131(sub131.updatedAt);
          } else {
            setIsEditing131(false);
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey131);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setDesc131(parsed.description || "");
                setSupportingDoc131(parsed.supportingDoc || null);
                setWebLink131(parsed.webLink || "");
                setAdditionalFiles131(parsed.additionalFiles || []);
                setIsSaved131(true);
                setIsSubmitted131(false);
                setUpdatedAt131(parsed.updatedAt || null);
              } else {
                resetForm131();
              }
            } else {
              resetForm131();
            }
          }

          // 1.3.2
          const sub132 = submissions.find(
            (s) =>
              s.criterionCode === "1.3.2" &&
              s.departmentId === parseInt(targetDeptId)
          );
          if (sub132) {
            const data = sub132.supportingDoc || {};
            setCount132(data.count132 !== undefined ? String(data.count132) : "");
            setDocTemplate132(data.docTemplate || null);
            setDocBrochure132(data.docBrochure || null);
            setDocAttendance132(data.docAttendance || null);
            setDocCertificates132(data.docCertificates || null);
            setWebLink132(data.webLink || "");
            setAdditionalFiles132(sub132.additionalFiles || []);
            setIsSaved132(true);
            setIsSubmitted132(sub132.isSubmitted);
            setIsEditing132(false);
            setUpdatedAt132(sub132.updatedAt);
            if (data.autoCalculatedInfo132) {
              setAutoCalculatedInfo132(data.autoCalculatedInfo132);
              if (data.autoCalculatedInfo132.items) {
                setQualifyingItems132(data.autoCalculatedInfo132.items);
              }
            }
          } else {
            setIsEditing132(false);
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey132);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setCount132(
                  parsed.count132 !== undefined ? String(parsed.count132) : ""
                );
                setDocTemplate132(parsed.docTemplate || null);
                setDocBrochure132(parsed.docBrochure || null);
                setDocAttendance132(parsed.docAttendance || null);
                setDocCertificates132(parsed.docCertificates || null);
                setWebLink132(parsed.webLink || "");
                setAdditionalFiles132(parsed.additionalFiles || []);
                setIsSaved132(true);
                setIsSubmitted132(false);
                setUpdatedAt132(parsed.updatedAt || null);
                if (parsed.autoCalculatedInfo132) {
                  setAutoCalculatedInfo132(parsed.autoCalculatedInfo132);
                  if (parsed.autoCalculatedInfo132.items) {
                    setQualifyingItems132(parsed.autoCalculatedInfo132.items);
                  }
                }
              } else {
                resetForm132();
              }
            } else {
              resetForm132();
            }
          }

          // 1.3.3
          const sub133 = submissions.find(
            (s) =>
              s.criterionCode === "1.3.3" &&
              s.departmentId === parseInt(targetDeptId)
          );
          if (sub133) {
            const data = sub133.supportingDoc || {};
            setProgramsWithProjectsCount(
              data.programsWithProjectsCount !== undefined
                ? String(data.programsWithProjectsCount)
                : ""
            );
            setTotalProgramsCount(
              data.totalProgramsCount !== undefined
                ? String(data.totalProgramsCount)
                : ""
            );
            setDocTemplate133(data.docTemplate || null);
            setWebLink133(data.webLink || "");
            setDocBosSyllabus133(data.docBosSyllabus || null);
            setDocInternshipLetters133(data.docInternshipLetters || null);
            setDocEvaluatedReports133(data.docEvaluatedReports || null);
            setAdditionalFiles133(sub133.additionalFiles || []);
            setIsSaved133(true);
            setIsSubmitted133(sub133.isSubmitted);
            setIsEditing133(false);
            setUpdatedAt133(sub133.updatedAt);
            if (data.autoCalculatedInfo) {
              setAutoCalculatedInfo(data.autoCalculatedInfo);
              if (data.autoCalculatedInfo.eligiblePrograms) {
                setEligibleProgramsList(data.autoCalculatedInfo.eligiblePrograms);
              }
            }
          } else {
            setIsEditing133(false);
            if (!isAdmin) {
              const localSaved = localStorage.getItem(storageKey133);
              if (localSaved) {
                const parsed = JSON.parse(localSaved);
                setProgramsWithProjectsCount(
                  parsed.programsWithProjectsCount !== undefined
                    ? String(parsed.programsWithProjectsCount)
                    : ""
                );
                setTotalProgramsCount(
                  parsed.totalProgramsCount !== undefined
                    ? String(parsed.totalProgramsCount)
                    : ""
                );
                setDocTemplate133(parsed.docTemplate || null);
                setWebLink133(parsed.webLink || "");
                setDocBosSyllabus133(parsed.docBosSyllabus || null);
                setDocInternshipLetters133(parsed.docInternshipLetters || null);
                setDocEvaluatedReports133(parsed.docEvaluatedReports || null);
                setAdditionalFiles133(parsed.additionalFiles || []);
                setIsSaved133(true);
                setIsSubmitted133(false);
                setUpdatedAt133(parsed.updatedAt || null);
                if (parsed.autoCalculatedInfo) {
                  setAutoCalculatedInfo(parsed.autoCalculatedInfo);
                  if (parsed.autoCalculatedInfo.eligiblePrograms) {
                    setEligibleProgramsList(
                      parsed.autoCalculatedInfo.eligiblePrograms
                    );
                  }
                }
              } else {
                resetForm133();
              }
            } else {
              resetForm133();
            }
          }
        } else if (isAdmin && selectedDeptId === "all") {
          handleConsolidatedAdminCalculation();
        }
      }
    } catch (err) {
      console.error("Failed to load criterion 1.3 submissions:", err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const resetForm131 = () => {
    setDesc131("");
    setSupportingDoc131(null);
    setWebLink131("");
    setAdditionalFiles131([]);
    setIsSaved131(false);
    setIsSubmitted131(false);
    setIsEditing131(false);
    setUpdatedAt131(null);
  };

  const resetForm132 = () => {
    setCount132("");
    setDocTemplate132(null);
    setDocBrochure132(null);
    setDocAttendance132(null);
    setDocCertificates132(null);
    setWebLink132("");
    setAdditionalFiles132([]);
    setIsSaved132(false);
    setIsSubmitted132(false);
    setIsEditing132(false);
    setUpdatedAt132(null);
    setAutoCalculatedInfo132(null);
    setQualifyingItems132([]);
  };

  const resetForm133 = () => {
    setProgramsWithProjectsCount("");
    setTotalProgramsCount("");
    setDocTemplate133(null);
    setWebLink133("");
    setDocBosSyllabus133(null);
    setDocInternshipLetters133(null);
    setDocEvaluatedReports133(null);
    setAdditionalFiles133([]);
    setIsSaved133(false);
    setIsSubmitted133(false);
    setIsEditing133(false);
    setUpdatedAt133(null);
    setAutoCalculatedInfo(null);
    setEligibleProgramsList([]);
  };

  useEffect(() => {
    loadCriterionData();
  }, [isAdmin, selectedDeptId, academicYear, user?.departmentId]);

  // Admin Consolidated Calculation for 1.3.2 & 1.3.3
  const handleConsolidatedAdminCalculation = async () => {
    try {
      const [progRes, courseRes] = await Promise.all([
        ProgramService.getAllPrograms({ academicYear }),
        CourseService.getAllCourses({ academicYear }),
      ]);

      if (progRes?.data?.success) {
        const programs = progRes.data.data || [];
        const eligible133 = programs.filter(
          (p) => p.hasFieldProject || p.hasResearchProject || p.hasInternship
        );
        setTotalProgramsCount(String(programs.length));
        setProgramsWithProjectsCount(String(eligible133.length));
        setEligibleProgramsList(eligible133);

        const diplomaCert = programs.filter(
          (p) => p.level === "Diploma" || p.level === "Certificate"
        );
        const courses = courseRes?.data?.success ? courseRes.data.data : [];
        const vacMooc = courses.filter((c) => c.isValueAdded || c.isOnlineMOOC);

        const combined132 = [
          ...diplomaCert.map((p) => ({
            id: `prog-${p.id}`,
            code: p.code,
            name: p.name,
            type: p.level === "Diploma" ? "Diploma Programme" : "Certificate Programme",
            source: "Programme Management",
          })),
          ...vacMooc.map((c) => ({
            id: `course-${c.id}`,
            code: c.code,
            name: c.name,
            type: c.isValueAdded ? "Value-Added Course (VAC)" : "Online MOOC / SWAYAM / NPTEL",
            source: "Course Management",
          })),
        ];

        setCount132(String(combined132.length));
        setQualifyingItems132(combined132);
      }
    } catch (error) {
      console.error("Failed to aggregate institutional data:", error);
    }
  };

  // AUTO-CALCULATION FOR 1.3.2
  const handleAutoCalculate132 = async () => {
    setIsAutoCalculating132(true);
    try {
      const deptId = user?.departmentId;
      const params = { academicYear };
      if (deptId) params.departmentId = deptId;

      const progRes = await ProgramService.getAllPrograms(params);
      const programs = progRes?.data?.success ? progRes.data.data : [];
      const diplomaCertProgs = programs.filter(
        (p) => p.level === "Diploma" || p.level === "Certificate"
      );

      const courseRes = await CourseService.getAllCourses(params);
      const courses = courseRes?.data?.success ? courseRes.data.data : [];
      const vacMoocCourses = courses.filter(
        (c) => c.isValueAdded || c.isOnlineMOOC
      );

      const combined = [
        ...diplomaCertProgs.map((p) => ({
          id: `prog-${p.id}`,
          code: p.code,
          name: p.name,
          type: p.level === "Diploma" ? "Diploma Programme" : "Certificate Programme",
          source: "Programme Management",
        })),
        ...vacMoocCourses.map((c) => ({
          id: `course-${c.id}`,
          code: c.code,
          name: c.name,
          type: c.isValueAdded ? "Value-Added Course (VAC)" : "Online MOOC / SWAYAM / NPTEL",
          source: "Course Management",
        })),
      ];

      setCount132(String(combined.length));
      setQualifyingItems132(combined);
      setAutoCalculatedInfo132({
        calculatedAt: new Date().toISOString(),
        diplomaCertCount: diplomaCertProgs.length,
        vacMoocCount: vacMoocCourses.length,
        totalCount: combined.length,
        items: combined,
      });

      setIsSaved132(false);
      toast.success(
        `Auto-calculated: ${combined.length} courses (${diplomaCertProgs.length} Diploma/Certificate, ${vacMoocCourses.length} VAC/MOOC)`
      );
    } catch (err) {
      toast.error("Failed to auto-calculate Metric 1.3.2 from database");
    } finally {
      setIsAutoCalculating132(false);
    }
  };

  // AUTO-CALCULATION FOR 1.3.3
  const handleAutoCalculateFromDB = async () => {
    setIsAutoCalculating(true);
    try {
      const deptId = user?.departmentId;
      const params = { academicYear };
      if (deptId) params.departmentId = deptId;

      const res = await ProgramService.getAllPrograms(params);
      if (res?.data?.success) {
        const programs = res.data.data || [];
        const eligible = programs.filter(
          (p) => p.hasFieldProject || p.hasResearchProject || p.hasInternship
        );
        const totalUnique = programs.length;

        setProgramsWithProjectsCount(String(eligible.length));
        setTotalProgramsCount(String(totalUnique));
        setEligibleProgramsList(eligible);

        setAutoCalculatedInfo({
          calculatedAt: new Date().toISOString(),
          scope: deptId ? userDeptName : "All Departments",
          eligibleCount: eligible.length,
          totalCount: totalUnique,
          eligiblePrograms: eligible.map((p) => ({
            id: p.id,
            name: p.name,
            code: p.code,
            level: p.level,
            hasFieldProject: p.hasFieldProject,
            hasResearchProject: p.hasResearchProject,
            hasInternship: p.hasInternship,
          })),
        });

        setIsSaved133(false);
        toast.success(
          `Auto-calculated: ${eligible.length} eligible programmes out of ${totalUnique} total programmes!`
        );
      }
    } catch (error) {
      toast.error("Failed to auto-calculate from programmes database");
    } finally {
      setIsAutoCalculating(false);
    }
  };

  // File Upload Helper
  const handleFileUpload = async (e, setter, label) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const toastId = toast.loading(`Uploading ${file.name}...`);
    try {
      const res = await UploadService.uploadFile(file, "naac/criterion_1_3");
      if (res?.data?.success && res?.data?.data) {
        setter(res.data.data);
        toast.success(`${label} uploaded: ${res.data.data.name}`, { id: toastId });
      } else {
        toast.error(res?.data?.message || "Upload failed", { id: toastId });
      }
    } catch (error) {
      toast.error(error?.data?.message || `Failed to upload ${label}`, { id: toastId });
    }
  };

  // Save 1.3.1
  const handleSave131 = async (isFinalSubmit = false) => {
    const payloadData = {
      description: desc131,
      supportingDoc: supportingDoc131
        ? { ...supportingDoc131, webLink: webLink131 }
        : webLink131
        ? { webLink: webLink131 }
        : null,
      webLink: webLink131,
      additionalFiles: additionalFiles131,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(storageKey131, JSON.stringify(payloadData));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved131(true);
        toast.success(isFinalSubmit ? "1.3.1 submitted" : "1.3.1 draft saved");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.3.1",
        academicYear,
        description: desc131,
        supportingDoc: payloadData.supportingDoc,
        additionalFiles: additionalFiles131,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved131(true);
      setIsSubmitted131(isFinalSubmit);
      setIsEditing131(false);
      setUpdatedAt131(new Date().toISOString());
      toast.success(
        isFinalSubmit
          ? "Criterion 1.3.1 response submitted successfully!"
          : "1.3.1 draft saved successfully!"
      );
      loadCriterionData();
    } catch (err) {
      toast.error("Failed to save 1.3.1 submission");
    }
  };

  // Save 1.3.2
  const handleSave132 = async (isFinalSubmit = false) => {
    const payloadData = {
      count132: parseInt(count132) || 0,
      docTemplate: docTemplate132,
      docBrochure: docBrochure132,
      docAttendance: docAttendance132,
      docCertificates: docCertificates132,
      webLink: webLink132,
      autoCalculatedInfo132,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(storageKey132, JSON.stringify(payloadData));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved132(true);
        toast.success(isFinalSubmit ? "1.3.2 submitted" : "1.3.2 draft saved");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.3.2",
        academicYear,
        description: `Metric 1.3.2: ${count132} certificate, value-added, diploma, and MOOCs courses completed during last 5 years`,
        supportingDoc: payloadData,
        additionalFiles: additionalFiles132,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved132(true);
      setIsSubmitted132(isFinalSubmit);
      setIsEditing132(false);
      setUpdatedAt132(new Date().toISOString());
      toast.success(
        isFinalSubmit
          ? "Criterion 1.3.2 response submitted successfully!"
          : "1.3.2 draft saved successfully!"
      );
      loadCriterionData();
    } catch (err) {
      toast.error("Failed to save 1.3.2 submission");
    }
  };

  // Save 1.3.3
  const handleSave133 = async (isFinalSubmit = false) => {
    const payloadData = {
      programsWithProjectsCount: parseInt(programsWithProjectsCount) || 0,
      totalProgramsCount: parseInt(totalProgramsCount) || 0,
      percentage: parseFloat(calculatedPercentage133) || 0,
      docTemplate: docTemplate133,
      webLink: webLink133,
      docBosSyllabus: docBosSyllabus133,
      docInternshipLetters: docInternshipLetters133,
      docEvaluatedReports: docEvaluatedReports133,
      autoCalculatedInfo,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(storageKey133, JSON.stringify(payloadData));

    try {
      const deptId = user?.departmentId;
      if (!deptId) {
        setIsSaved133(true);
        toast.success(isFinalSubmit ? "1.3.3 submitted" : "1.3.3 draft saved");
        return;
      }

      await CriterionService.saveSubmission({
        departmentId: deptId,
        criterionCode: "1.3.3",
        academicYear,
        description: `Metric 1.3.3: ${programsWithProjectsCount} programmes with project/internship out of ${totalProgramsCount} total programmes (${calculatedPercentage133}%)`,
        supportingDoc: payloadData,
        additionalFiles: additionalFiles133,
        isSubmitted: isFinalSubmit,
      });

      setIsSaved133(true);
      setIsSubmitted133(isFinalSubmit);
      setIsEditing133(false);
      setUpdatedAt133(new Date().toISOString());
      toast.success(
        isFinalSubmit
          ? "Criterion 1.3.3 submitted successfully!"
          : "1.3.3 draft saved successfully!"
      );
      loadCriterionData();
    } catch (err) {
      toast.error("Failed to save 1.3.3 submission");
    }
  };

  const adminSummary = useMemo(
    () =>
      computeAdminSummary(departmentStatuses, ["sub131", "sub132", "sub133"]),
    [departmentStatuses]
  );

  const selectedDepartmentObj = departmentStatuses.find(
    (d) => d.departmentId === parseInt(selectedDeptId)
  );

  const submittedCount =
    (isSubmitted131 ? 1 : 0) +
    (isSubmitted132 ? 1 : 0) +
    (isSubmitted133 ? 1 : 0);

  const wordPct131 = Math.min(100, Math.round((words131 / maxWords131) * 100));

  const docSlots132 = [
    {
      key: "template132",
      title: "1. Institutional Data (Data Template) *",
      badge: "Excel / PDF",
      dropLabel: "Upload Data Template",
      accept: ".xlsx,.xls,.csv,.pdf",
      inputRef: docTemplateRef132,
      file: docTemplate132,
      setter: setDocTemplate132,
      toastLabel: "Data Template",
    },
    {
      key: "brochure132",
      title: "2. Programme Brochure / Notice with Modules & Outcomes *",
      badge: "PDF",
      dropLabel: "Upload Brochure / Notice",
      accept: ".pdf,.doc,.docx",
      inputRef: docBrochureRef132,
      file: docBrochure132,
      setter: setDocBrochure132,
      toastLabel: "Programme Brochure",
    },
    {
      key: "attendance132",
      title: "3. List of Students and Attendance Sheet *",
      badge: "PDF / Excel",
      dropLabel: "Upload Student & Attendance List",
      accept: ".pdf,.xlsx,.xls",
      inputRef: docAttendanceRef132,
      file: docAttendance132,
      setter: setDocAttendance132,
      toastLabel: "Attendance Sheet",
    },
    {
      key: "cert132",
      title: "4. Evidence of Course Completion (Certificates) *",
      badge: "PDF",
      dropLabel: "Upload Certificates (PDF)",
      accept: ".pdf",
      inputRef: docCertificatesRef132,
      file: docCertificates132,
      setter: setDocCertificates132,
      toastLabel: "Completion Certificates",
    },
  ];

  const docSlots133 = [
    {
      key: "template133",
      title: "Institutional Data Template *",
      badge: "Excel / PDF",
      dropLabel: "Upload Data Template",
      accept: ".xlsx,.xls,.csv,.pdf",
      inputRef: docTemplateRef133,
      file: docTemplate133,
      setter: setDocTemplate133,
      toastLabel: "Data Template",
    },
    {
      key: "bos133",
      title: "BOS Approved Syllabus Copy *",
      badge: "PDF",
      dropLabel: "Upload Syllabus Copy",
      accept: ".pdf,.doc,.docx",
      inputRef: docBosSyllabusRef133,
      file: docBosSyllabus133,
      setter: setDocBosSyllabus133,
      toastLabel: "BOS Syllabus Copy",
    },
    {
      key: "letters133",
      title: "Sample Internship Letters",
      badge: "PDF",
      dropLabel: "Upload Internship Letters",
      accept: ".pdf",
      inputRef: docInternshipLettersRef133,
      file: docInternshipLetters133,
      setter: setDocInternshipLetters133,
      toastLabel: "Internship Letters",
    },
    {
      key: "reports133",
      title: "Sample Evaluated Reports",
      badge: "PDF",
      dropLabel: "Upload Evaluated Reports",
      accept: ".pdf",
      inputRef: docEvaluatedReportsRef133,
      file: docEvaluatedReports133,
      setter: setDocEvaluatedReports133,
      toastLabel: "Evaluated Reports",
    },
  ];

  const renderStatusBadge = (isSub, isSavedFlag, hasValue) => {
    if (isSub) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B4332] text-[#CFFBE2] px-3.5 py-1 text-xs font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Submitted</span>
        </span>
      );
    }
    if (isSavedFlag || hasValue) {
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

  const renderDocSlotCard = (slot, isLockedFlag, setSavedFlag) => (
    <div
      key={slot.key}
      className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col justify-between gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-semibold text-[#1A1C1A]">
          {slot.title}
        </span>
        <span className="text-xs text-[#414844] shrink-0">{slot.badge}</span>
      </div>

      {!isAdmin && !isLockedFlag && (
        <input
          type="file"
          ref={slot.inputRef}
          onChange={(e) => {
            handleFileUpload(e, slot.setter, slot.toastLabel);
            setSavedFlag(false);
          }}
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
                <p className="text-[10px] text-[#414844]">{slot.file.size}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {slot.file.url && (
              <a
                href={slot.file.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#012D1D] hover:underline inline-flex items-center gap-1"
              >
                <span>Open</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {!isAdmin && !isLockedFlag && (
              <button
                type="button"
                onClick={() => {
                  slot.setter(null);
                  setSavedFlag(false);
                }}
                aria-label="Remove file"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : isAdmin || isLockedFlag ? (
        <p className="text-xs text-[#414844] italic py-1">No file uploaded.</p>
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
  );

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
                  CRITERION 1.3
                </span>
                {isAdmin && (
                  <span className="font-mono text-xs text-[#414844] tabular-nums">
                    50 Weightage
                  </span>
                )}
              </div>

              <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] font-bold tracking-tight text-[#1A1C1A] mt-1">
                Curriculum Enrichment
              </h1>
              <p className="text-sm text-[#414844] max-w-2xl">
                {isAdmin
                  ? "Search, filter by school, and inspect individual department submissions side-by-side without scrolling a full-page list."
                  : "Enter qualitative & quantitative metrics for 1.3.1, 1.3.2, and 1.3.3 and upload supporting documentation."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isAdmin && (
                <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#414844] px-4 py-1.5 font-mono text-xs tabular-nums">
                  {submittedCount} / 3 Submitted • 50 Weightage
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
            <AdminSummaryKpiStrip criterionLabel="1.3" summary={adminSummary} />
          )}
        </section>

        {/* ADMIN EXCLUSIVE: Filterable & Paginated Department Directory */}
        {isAdmin && (
          <AdminCriterionDirectory
            departmentStatuses={departmentStatuses}
            subKeys={["sub131", "sub132", "sub133"]}
            selectedDeptId={selectedDeptId}
            setSelectedDeptId={setSelectedDeptId}
            summary={adminSummary}
          />
        )}

        {/* IQAC Verification & Review Controls (Unified for 1.3) */}
        {(() => {
          const targetObj = isAdmin
            ? selectedDeptId !== "all"
              ? selectedDepartmentObj
              : null
            : departmentStatuses.find(
                (d) => d.departmentId === user?.departmentId
              );
          if (!targetObj) return null;
          const groupSubs = [
            targetObj.sub131,
            targetObj.sub132,
            targetObj.sub133,
          ].filter((s) => s?.id);
          if (groupSubs.length === 0) return null;
          return (
            <SubmissionReviewBar
              title="Criterion 1.3 Verification (1.3.1, 1.3.2 & 1.3.3)"
              submissions={groupSubs}
              isAdmin={isAdmin}
              onReviewed={loadCriterionData}
            />
          );
        })()}

        {/* ================================================================= */}
        {/* METRIC 1.3.1 WORKSPACE CARD                                       */}
        {/* ================================================================= */}
        <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          <header
            onClick={() =>
              setExpandedSection(expandedSection === "1.3.1" ? null : "1.3.1")
            }
            className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                1.3.1
              </span>
              <span className="text-sm font-medium text-[#1A1C1A]">
                Qualitative Metric (QlM)
              </span>
              <span className="text-[#C1C8C2]" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center justify-center rounded-full bg-[#E8E8E5] text-[#1A1C1A] px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                Weightage: 15
              </span>
              {renderStatusBadge(isSubmitted131, isSaved131, desc131)}
              {updatedAt131 && (
                <span className="text-xs text-[#414844]">
                  (Updated: {new Date(updatedAt131).toLocaleDateString()})
                </span>
              )}
            </div>

            <button
              type="button"
              aria-expanded={expandedSection === "1.3.1"}
              className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
            >
              <span>{expandedSection === "1.3.1" ? "Hide" : "Open"}</span>
              {expandedSection === "1.3.1" ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </header>

          {expandedSection === "1.3.1" && (
            <>
              <div className="p-6 sm:p-8 flex flex-col gap-6">
                {isAdmin && selectedDeptId === "all" ? (
                  <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] text-xs text-[#414844]">
                    Select a department from the overview table above to inspect its 1.3.1 cross-cutting issues narrative and documents.
                  </div>
                ) : (
                  <>
                    {/* Question Callout */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex items-start gap-3">
                      <FileText className="w-5 h-5 text-[#012D1D] shrink-0 mt-0.5" />
                      <p className="text-[15px] font-medium text-[#1A1C1A] leading-relaxed">
                        1.3.1 : Institution integrates cross-cutting issues relevant to Professional Ethics, Gender, Human Values, Environment &amp; Sustainability and other value framework enshrined in Sustainable Development goals and National Education Policy – 2020 into the Curriculum
                      </p>
                    </div>

                    {/* Description */}
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="desc-131"
                          className="text-[15px] font-semibold text-[#1A1C1A]"
                        >
                          Write description in a maximum of 500 words *
                        </label>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-xs tabular-nums ${
                              words131 > maxWords131
                                ? "text-[#BA1A1A] font-semibold"
                                : "text-[#414844]"
                            }`}
                          >
                            Words:{" "}
                            <strong className="text-[#1A1C1A] font-semibold">
                              {words131}
                            </strong>{" "}
                            / {maxWords131}
                          </span>
                          <div
                            className="w-24 h-1.5 rounded-full bg-[#E8E8E5] overflow-hidden"
                            aria-hidden="true"
                          >
                            <div
                              style={{ width: `${wordPct131}%` }}
                              className={`h-full rounded-full transition-all ${
                                words131 > maxWords131
                                  ? "bg-[#BA1A1A]"
                                  : "bg-[#012D1D]"
                              }`}
                            />
                          </div>
                        </div>
                      </div>

                      {isAdmin ? (
                        <div className="min-h-[140px] p-4 text-sm bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] whitespace-pre-wrap text-[#1A1C1A] leading-relaxed">
                          {desc131.trim() ? (
                            desc131
                          ) : (
                            <span className="text-[#717973] italic">
                              No narrative description submitted by this department yet.
                            </span>
                          )}
                        </div>
                      ) : (
                        <textarea
                          id="desc-131"
                          rows={5}
                          value={desc131}
                          disabled={isSubmitted131 && !isEditing131}
                          onChange={(e) => {
                            setDesc131(e.target.value);
                            setIsSaved131(false);
                          }}
                          placeholder="Explain how the curriculum integrates Professional Ethics, Gender equity, Human Values, Environment & Sustainability, SDGs, and NEP 2020 initiatives into course contents..."
                          className={`w-full rounded-[12px] border border-[#C1C8C2] px-4 py-3 text-sm text-[#1A1C1A] placeholder:text-[#414844] focus:outline-none transition-colors resize-y ${
                            isSubmitted131 && !isEditing131
                              ? "bg-[#F3F4F1] text-[#414844] cursor-not-allowed"
                              : "bg-[#F3F4F1] focus:bg-white focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D]"
                          }`}
                        />
                      )}
                    </div>

                    <hr className="border-[#C1C8C2]" />

                    {/* Upload Additional Information & Provide Link (2-Column Balanced Row) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                      <div className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[15px] font-semibold text-[#1A1C1A]">
                            Upload Additional Information
                          </span>
                          <span className="text-xs text-[#414844]">
                            PDF / DOC
                          </span>
                        </div>

                        {!isAdmin && (!isSubmitted131 || isEditing131) && (
                          <input
                            type="file"
                            ref={suppInputRef131}
                            onChange={(e) => {
                              handleFileUpload(
                                e,
                                setSupportingDoc131,
                                "Additional Information"
                              );
                              setIsSaved131(false);
                            }}
                            accept=".pdf,.doc,.docx"
                            className="hidden"
                          />
                        )}

                        {supportingDoc131?.name ? (
                          <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileCheck2 className="w-5 h-5 text-[#012D1D] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#1A1C1A] truncate">
                                  {supportingDoc131.name}
                                </p>
                                {supportingDoc131.size && (
                                  <p className="text-[11px] text-[#414844]">
                                    {supportingDoc131.size}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {supportingDoc131.url && (
                                <a
                                  href={supportingDoc131.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3 py-1 text-xs font-semibold text-[#012D1D] hover:bg-[#DDE4DE]"
                                >
                                  <span>Open</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                              {!isAdmin && (!isSubmitted131 || isEditing131) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSupportingDoc131(null);
                                    setIsSaved131(false);
                                  }}
                                  aria-label="Remove additional information"
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#BA1A1A] transition-colors"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        ) : isAdmin || (isSubmitted131 && !isEditing131) ? (
                          <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 text-xs text-[#414844] italic">
                            No document uploaded.
                          </div>
                        ) : (
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => suppInputRef131.current?.click()}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                suppInputRef131.current?.click();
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
                                Cross-cutting courses &amp; NEP mapping
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="url-131"
                            className="text-[15px] font-semibold text-[#1A1C1A]"
                          >
                            Provide Link for Additional Information
                          </label>
                          <span className="text-xs text-[#414844]">
                            Public URL
                          </span>
                        </div>

                        <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col gap-1.5">
                          <input
                            id="url-131"
                            type="url"
                            value={webLink131}
                            disabled={isAdmin || (isSubmitted131 && !isEditing131)}
                            onChange={(e) => {
                              setWebLink131(e.target.value);
                              setIsSaved131(false);
                            }}
                            placeholder="https://manuu.edu.in/curriculum/cross-cutting-issues"
                            className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none disabled:opacity-70"
                          />
                          <span className="text-xs text-[#414844]">
                            Direct institutional page link verifying cross-cutting integration.
                          </span>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {!isAdmin && (
                <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#414844]">
                    <Info className="w-4 h-4 text-[#414844] shrink-0" />
                    <span>
                      {isSubmitted131 && !isEditing131
                        ? "Submitted and locked for IQAC verification."
                        : desc131.trim()
                        ? "Ready to submit or save as draft."
                        : "Enter your response to enable submission."}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSubmitted131 && !isEditing131 ? (
                      <button
                        type="button"
                        onClick={() => setIsEditing131(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Submission</span>
                      </button>
                    ) : (
                      <>
                        {isSubmitted131 && isEditing131 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditing131(false);
                              loadCriterionData();
                            }}
                            className="inline-flex items-center justify-center rounded-full bg-white text-[#414844] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSave131(false)}
                          disabled={words131 > maxWords131}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB] disabled:opacity-50"
                        >
                          Save 1.3.1 Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave131(true)}
                          disabled={words131 > maxWords131 || !desc131.trim()}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99] disabled:bg-[#E2E3E0] disabled:text-[#414844] disabled:cursor-not-allowed"
                        >
                          {isSubmitted131 && isEditing131
                            ? "Update & Re-Submit 1.3.1"
                            : "Submit 1.3.1"}
                        </button>
                      </>
                    )}
                  </div>
                </footer>
              )}
            </>
          )}
        </article>

        {/* ================================================================= */}
        {/* METRIC 1.3.2 WORKSPACE CARD                                       */}
        {/* ================================================================= */}
        <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          <header
            onClick={() =>
              setExpandedSection(expandedSection === "1.3.2" ? null : "1.3.2")
            }
            className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                1.3.2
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
              {renderStatusBadge(isSubmitted132, isSaved132, count132)}
              {updatedAt132 && (
                <span className="text-xs text-[#414844]">
                  (Updated: {new Date(updatedAt132).toLocaleDateString()})
                </span>
              )}
            </div>

            <button
              type="button"
              aria-expanded={expandedSection === "1.3.2"}
              className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
            >
              <span>{expandedSection === "1.3.2" ? "Hide" : "Open"}</span>
              {expandedSection === "1.3.2" ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </header>

          {expandedSection === "1.3.2" && (
            <>
              <div className="p-6 sm:p-8 flex flex-col gap-6">
                {isAdmin && selectedDeptId === "all" ? (
                  <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] text-xs text-[#414844]">
                    Select a department from the overview table above to inspect its 1.3.2 certificate/value-added/MOOCs courses and evidences.
                  </div>
                ) : (
                  <>
                    {/* Question Callout */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex items-start gap-3">
                      <BarChart3 className="w-5 h-5 text-[#012D1D] shrink-0 mt-0.5" />
                      <p className="text-[15px] font-medium text-[#1A1C1A] leading-relaxed">
                        1.3.2 : Number of certificate / value-added courses / Diploma Programmes offered by the institutions and online courses of MOOCs, SWAYAM / e_Pathshala/ NPTEL and other recognized platforms where the students of the institution have enrolled and successfully completed during the last five years
                      </p>
                    </div>

                    {/* Metric 1.3.2.1 Count Section */}
                    <section
                      aria-label="Metric 1.3.2.1 Count"
                      className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col gap-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[11px] font-semibold text-[#9B4500] uppercase tracking-wider">
                            Metric 1.3.2.1 Count (Without Repeat Count)
                          </span>
                          <h2 className="text-[15px] font-semibold text-[#1A1C1A]">
                            Total Certificate, Value-Added, Diploma &amp; MOOCs Courses
                          </h2>
                        </div>

                        {!isAdmin && (!isSubmitted132 || isEditing132) && (
                          <button
                            type="button"
                            onClick={handleAutoCalculate132}
                            disabled={isAutoCalculating132}
                            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99] disabled:opacity-50 shrink-0"
                          >
                            <Zap className="w-4 h-4" />
                            <span>
                              {isAutoCalculating132
                                ? "Calculating..."
                                : "Auto-Calculate from Programmes & Courses DB"}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5 max-w-sm">
                        <label
                          htmlFor="input-1321"
                          className="text-sm font-medium text-[#1A1C1A]"
                        >
                          Number of eligible courses / programmes:
                        </label>
                        {isAdmin ? (
                          <div className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm font-semibold text-[#1A1C1A] tabular-nums">
                            {count132 || "0"}
                          </div>
                        ) : (
                          <input
                            id="input-1321"
                            type="number"
                            min="0"
                            value={count132}
                            disabled={isSubmitted132 && !isEditing132}
                            onChange={(e) => {
                              setCount132(e.target.value);
                              setIsSaved132(false);
                            }}
                            placeholder="e.g. 14"
                            className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm text-[#1A1C1A] tabular-nums placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none disabled:opacity-70"
                          />
                        )}
                        <span className="text-xs text-[#414844]">
                          Note: No repeat count of courses will be considered.
                        </span>
                      </div>

                      {qualifyingItems132.length > 0 && (
                        <div className="rounded-[12px] bg-white border border-[#C1C8C2] p-3.5 space-y-2">
                          <p className="text-xs font-semibold text-[#012D1D]">
                            Detected Qualifying Courses &amp; Programmes ({qualifyingItems132.length})
                          </p>
                          <div className="max-h-36 overflow-y-auto space-y-1">
                            {qualifyingItems132.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between text-xs py-1 border-b border-[#F3F4F1] last:border-0"
                              >
                                <span className="font-medium text-[#1A1C1A] truncate pr-2">
                                  <span className="font-mono text-[#012D1D] mr-1.5">
                                    {item.code}
                                  </span>
                                  {item.name}
                                </span>
                                <span className="rounded-full bg-[#DDE4DE] text-[#012D1D] px-2 py-0.5 text-[10px] font-medium shrink-0">
                                  {item.type}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Required Evidences */}
                    <section
                      aria-label="Upload Required Evidences"
                      className="flex flex-col gap-4"
                    >
                      <h2 className="text-[17px] font-semibold text-[#1A1C1A]">
                        Required Evidences
                      </h2>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {docSlots132.map((slot) =>
                          renderDocSlotCard(
                            slot,
                            isSubmitted132 && !isEditing132,
                            setIsSaved132
                          )
                        )}
                      </div>

                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-1.5">
                        <label
                          htmlFor="url-132"
                          className="text-[15px] font-semibold text-[#1A1C1A]"
                        >
                          5. Institutional Website Link / Public Disclosure URL
                        </label>
                        <input
                          id="url-132"
                          type="url"
                          value={webLink132}
                          disabled={isAdmin || (isSubmitted132 && !isEditing132)}
                          onChange={(e) => {
                            setWebLink132(e.target.value);
                            setIsSaved132(false);
                          }}
                          placeholder="https://manuu.edu.in/naac/metric-1-3-2"
                          className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none disabled:opacity-70"
                        />
                      </div>
                    </section>
                  </>
                )}
              </div>

              {!isAdmin && (
                <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#414844]">
                    <Info className="w-4 h-4 text-[#414844] shrink-0" />
                    <span>
                      {isSubmitted132 && !isEditing132
                        ? "Submitted and locked for IQAC verification."
                        : count132 !== ""
                        ? "Ready to submit or save as draft."
                        : "Enter eligible course count to enable submission."}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSubmitted132 && !isEditing132 ? (
                      <button
                        type="button"
                        onClick={() => setIsEditing132(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Submission</span>
                      </button>
                    ) : (
                      <>
                        {isSubmitted132 && isEditing132 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditing132(false);
                              loadCriterionData();
                            }}
                            className="inline-flex items-center justify-center rounded-full bg-white text-[#414844] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSave132(false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                        >
                          Save 1.3.2 Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave132(true)}
                          disabled={count132 === ""}
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99] disabled:bg-[#E2E3E0] disabled:text-[#414844] disabled:cursor-not-allowed"
                        >
                          {isSubmitted132 && isEditing132
                            ? "Update & Re-Submit 1.3.2"
                            : "Submit 1.3.2"}
                        </button>
                      </>
                    )}
                  </div>
                </footer>
              )}
            </>
          )}
        </article>

        {/* ================================================================= */}
        {/* METRIC 1.3.3 WORKSPACE CARD                                       */}
        {/* ================================================================= */}
        <article className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          <header
            onClick={() =>
              setExpandedSection(expandedSection === "1.3.3" ? null : "1.3.3")
            }
            className="px-6 sm:px-8 py-4 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4 cursor-pointer hover:bg-[#F3F4F1]/50 transition-colors select-none"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#012D1D] text-white px-3.5 py-1 font-mono text-xs font-medium tabular-nums">
                1.3.3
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
              {renderStatusBadge(
                isSubmitted133,
                isSaved133,
                programsWithProjectsCount
              )}
              {updatedAt133 && (
                <span className="text-xs text-[#414844]">
                  (Updated: {new Date(updatedAt133).toLocaleDateString()})
                </span>
              )}
            </div>

            <button
              type="button"
              aria-expanded={expandedSection === "1.3.3"}
              className="inline-flex items-center justify-center gap-1.5 rounded-full text-[#414844] px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[#F3F4F1] hover:text-[#1A1C1A]"
            >
              <span>{expandedSection === "1.3.3" ? "Hide" : "Open"}</span>
              {expandedSection === "1.3.3" ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </header>

          {expandedSection === "1.3.3" && (
            <>
              <div className="p-6 sm:p-8 flex flex-col gap-6">
                {isAdmin && selectedDeptId === "all" ? (
                  <div className="p-8 text-center bg-[#F3F4F1] border border-[#C1C8C2] rounded-[12px] text-xs text-[#414844]">
                    Select a department from the overview table above to inspect its 1.3.3 field projects &amp; internships percentage and evidences.
                  </div>
                ) : (
                  <>
                    {/* Question Callout */}
                    <div className="rounded-[12px] bg-[#F3F4F1] p-4 flex items-start gap-3">
                      <Briefcase className="w-5 h-5 text-[#012D1D] shrink-0 mt-0.5" />
                      <p className="text-[15px] font-medium text-[#1A1C1A] leading-relaxed">
                        1.3.3 : Percentage of Programmes that have components of field projects / research projects / internships during last five years
                      </p>
                    </div>

                    {/* Numerical Counts & Formula Section */}
                    <section
                      aria-label="Numerical Counts"
                      className="flex flex-col gap-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-0.5">
                          <h2 className="text-[17px] font-semibold text-[#1A1C1A]">
                            Numerical Counts
                          </h2>
                          <p className="text-xs text-[#414844]">
                            Auto-calculate directly from registered degree programmes.
                          </p>
                        </div>

                        {!isAdmin && (!isSubmitted133 || isEditing133) && (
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
                                : "Auto-Calculate from Programmes DB"}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col justify-between gap-2.5">
                          <label
                            htmlFor="input-1331"
                            className="text-[15px] font-semibold text-[#1A1C1A]"
                          >
                            1.3.3.1 : Number of programmes with projects/internships
                          </label>
                          {isAdmin ? (
                            <div className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm font-semibold text-[#1A1C1A] tabular-nums">
                              {programsWithProjectsCount || "0"}
                            </div>
                          ) : (
                            <input
                              id="input-1331"
                              type="number"
                              min="0"
                              value={programsWithProjectsCount}
                              disabled={isSubmitted133 && !isEditing133}
                              onChange={(e) => {
                                setProgramsWithProjectsCount(e.target.value);
                                setIsSaved133(false);
                              }}
                              placeholder="e.g. 6"
                              className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm text-[#1A1C1A] tabular-nums placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none disabled:opacity-70"
                            />
                          )}
                        </div>

                        <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-5 flex flex-col justify-between gap-2.5">
                          <label
                            htmlFor="input-1332"
                            className="text-[15px] font-semibold text-[#1A1C1A]"
                          >
                            1.3.3.2 : Total programmes offered (without repeat count)
                          </label>
                          {isAdmin ? (
                            <div className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm font-semibold text-[#1A1C1A] tabular-nums">
                              {totalProgramsCount || "0"}
                            </div>
                          ) : (
                            <input
                              id="input-1332"
                              type="number"
                              min="0"
                              value={totalProgramsCount}
                              disabled={isSubmitted133 && !isEditing133}
                              onChange={(e) => {
                                setTotalProgramsCount(e.target.value);
                                setIsSaved133(false);
                              }}
                              placeholder="e.g. 8"
                              className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-4 py-2 font-mono text-sm text-[#1A1C1A] tabular-nums placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none disabled:opacity-70"
                            />
                          )}
                        </div>
                      </div>

                      {/* Formula & Live Result Strip */}
                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[11px] font-medium text-[#414844] uppercase tracking-wider">
                            Formula &amp; Calculation
                          </span>
                          <span className="inline-flex items-center rounded-[8px] bg-white border border-[#C1C8C2] px-3 py-1.5 font-mono text-xs text-[#1A1C1A] tabular-nums">
                            Percentage = (1.3.3.1 ÷ 1.3.3.2) × 100
                          </span>
                        </div>

                        <div className="flex items-center gap-4 pl-6 border-l border-[#C1C8C2]">
                          <div className="flex flex-col items-end">
                            <span className="text-[11px] font-medium text-[#414844] uppercase tracking-wider">
                              Calculated Percentage
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-headline text-[28px] leading-[36px] font-bold text-[#012D1D] tabular-nums">
                                {calculatedPercentage133}%
                              </span>
                              <span className="font-mono text-xs text-[#414844] tabular-nums">
                                {programsWithProjectsCount || 0} /{" "}
                                {totalProgramsCount || 0} programmes eligible
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {eligibleProgramsList.length > 0 && (
                        <div className="rounded-[12px] bg-[#DDE4DE]/40 border border-[#C1C8C2] p-3.5 space-y-2">
                          <p className="text-xs font-semibold text-[#012D1D]">
                            Eligible Programmes ({eligibleProgramsList.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {eligibleProgramsList.map((p) => (
                              <span
                                key={p.id}
                                className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3 py-1 text-xs font-medium text-[#1A1C1A]"
                              >
                                <span className="font-mono text-[#012D1D]">
                                  {p.code}
                                </span>
                                <span>— {p.name}</span>
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </section>

                    <hr className="border-[#C1C8C2]" />

                    {/* Required Evidences (1.3.3) */}
                    <section
                      aria-label="Required Evidences 1.3.3"
                      className="flex flex-col gap-4"
                    >
                      <h2 className="text-[17px] font-semibold text-[#1A1C1A]">
                        Required Evidences
                      </h2>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {docSlots133.map((slot) =>
                          renderDocSlotCard(
                            slot,
                            isSubmitted133 && !isEditing133,
                            setIsSaved133
                          )
                        )}
                      </div>

                      <div className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-1.5">
                        <label
                          htmlFor="url-133"
                          className="text-[15px] font-semibold text-[#1A1C1A]"
                        >
                          Institutional Website Public Disclosure Link
                        </label>
                        <input
                          id="url-133"
                          type="url"
                          value={webLink133}
                          disabled={isAdmin || (isSubmitted133 && !isEditing133)}
                          onChange={(e) => {
                            setWebLink133(e.target.value);
                            setIsSaved133(false);
                          }}
                          placeholder="https://manuu.edu.in/naac/metric-1-3-3"
                          className="w-full rounded-[12px] bg-white border border-[#C1C8C2] px-3.5 py-2 text-xs text-[#1A1C1A] placeholder:text-[#414844] focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] focus:outline-none disabled:opacity-70"
                        />
                      </div>
                    </section>
                  </>
                )}
              </div>

              {!isAdmin && (
                <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs text-[#414844]">
                    <Info className="w-4 h-4 text-[#414844] shrink-0" />
                    <span>
                      {isSubmitted133 && !isEditing133
                        ? "Submitted and locked for IQAC verification."
                        : programsWithProjectsCount !== "" &&
                          totalProgramsCount !== ""
                        ? "Ready to submit or save as draft."
                        : "Enter programme counts to enable submission."}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSubmitted133 && !isEditing133 ? (
                      <button
                        type="button"
                        onClick={() => setIsEditing133(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit Submission</span>
                      </button>
                    ) : (
                      <>
                        {isSubmitted133 && isEditing133 && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditing133(false);
                              loadCriterionData();
                            }}
                            className="inline-flex items-center justify-center rounded-full bg-white text-[#414844] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSave133(false)}
                          className="inline-flex items-center justify-center rounded-full bg-white text-[#1A1C1A] border border-[#C1C8C2] px-5 py-2 text-sm font-medium transition-colors hover:bg-[#EEEEEB]"
                        >
                          Save 1.3.3 Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSave133(true)}
                          disabled={
                            programsWithProjectsCount === "" ||
                            totalProgramsCount === ""
                          }
                          className="inline-flex items-center justify-center rounded-full bg-[#012D1D] hover:bg-[#1B4332] text-white px-5 py-2 text-sm font-medium transition-colors active:scale-[0.99] disabled:bg-[#E2E3E0] disabled:text-[#414844] disabled:cursor-not-allowed"
                        >
                          {isSubmitted133 && isEditing133
                            ? "Update & Re-Submit 1.3.3"
                            : "Submit 1.3.3"}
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

export default Criterion1_3;
