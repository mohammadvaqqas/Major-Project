import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";

const DEPTS_PER_PAGE = 8;

export const getDeptStatus = (dept, subKeys) => {
  const isSub = subKeys.some((k) => dept?.[k]?.status === "SUBMITTED");
  if (isSub) return "submitted";
  const isDraft = subKeys.some(
    (k) => dept?.[k]?.status === "DRAFT" || dept?.[k]?.hasContent
  );
  if (isDraft) return "draft";
  return "not-started";
};

export const computeAdminSummary = (departmentStatuses = [], subKeys = []) => {
  let submittedCount = 0;
  let draftCount = 0;
  let notStartedCount = 0;

  departmentStatuses.forEach((d) => {
    const st = getDeptStatus(d, subKeys);
    if (st === "submitted") submittedCount++;
    else if (st === "draft") draftCount++;
    else notStartedCount++;
  });

  return {
    totalDepts: departmentStatuses.length,
    submittedCount,
    draftCount,
    notStartedCount,
  };
};

export const AdminSummaryKpiStrip = ({ criterionLabel, summary }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch pt-1">
      <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#414844]">
          Total Departments
        </span>
        <span className="font-headline text-lg font-bold text-[#1A1C1A] tabular-nums">
          {summary.totalDepts}
        </span>
      </div>
      <div className="h-full rounded-[12px] bg-[#DDE4DE]/60 border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#012D1D]">
          Submitted ({criterionLabel})
        </span>
        <span className="font-headline text-lg font-bold text-[#012D1D] tabular-nums">
          {summary.submittedCount}
        </span>
      </div>
      <div className="h-full rounded-[12px] bg-[#FFEDE5]/80 border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#682C00]">
          In Progress / Draft
        </span>
        <span className="font-headline text-lg font-bold text-[#682C00] tabular-nums">
          {summary.draftCount}
        </span>
      </div>
      <div className="h-full rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#414844]">Not Started</span>
        <span className="font-headline text-lg font-bold text-[#1A1C1A] tabular-nums">
          {summary.notStartedCount}
        </span>
      </div>
    </div>
  );
};

const AdminCriterionDirectory = ({
  departmentStatuses = [],
  subKeys = [],
  selectedDeptId,
  setSelectedDeptId,
  summary,
}) => {
  const [deptSearch, setDeptSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptPage, setDeptPage] = useState(1);

  const filteredAdminDepts = useMemo(() => {
    const q = deptSearch.trim().toLowerCase();
    return departmentStatuses.filter((d) => {
      const st = getDeptStatus(d, subKeys);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        String(d.departmentName || "")
          .toLowerCase()
          .includes(q) ||
        String(d.schoolName || "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [departmentStatuses, deptSearch, statusFilter, subKeys]);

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

  useEffect(() => {
    if (selectedDeptId === "all" && departmentStatuses.length > 0) {
      setSelectedDeptId(String(departmentStatuses[0].departmentId));
    }
  }, [selectedDeptId, departmentStatuses, setSelectedDeptId]);

  const selectedDepartmentObj = departmentStatuses.find(
    (d) => String(d.departmentId) === String(selectedDeptId)
  );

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

  return (
    <>
      {/* Full-Width Filterable & Paginated Department Directory */}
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
                { key: "all", label: `All (${summary.totalDepts})` },
                {
                  key: "submitted",
                  label: `Submitted (${summary.submittedCount})`,
                },
                { key: "draft", label: `Draft (${summary.draftCount})` },
                {
                  key: "not-started",
                  label: `Not Started (${summary.notStartedCount})`,
                },
              ].map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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
        <div
          className="divide-y divide-[#C1C8C2]"
          role="listbox"
          aria-label="Departments"
        >
          {paginatedAdminDepts.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#414844]">
              No departments match your search or status filter.
            </div>
          ) : (
            paginatedAdminDepts.map((dept, i) => {
              const globalIdx = (safeDeptPage - 1) * DEPTS_PER_PAGE + i + 1;
              const isSelected =
                String(dept.departmentId) === String(selectedDeptId);
              const st = getDeptStatus(dept, subKeys);

              return (
                <button
                  key={dept.departmentId}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => setSelectedDeptId(String(dept.departmentId))}
                  className={`w-full text-left px-5 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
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
              className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3.5 py-1 text-xs font-medium text-[#1A1C1A] hover:bg-[#EEEEEB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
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
              className="inline-flex items-center gap-1 rounded-full bg-white border border-[#C1C8C2] px-3.5 py-1 text-xs font-medium text-[#1A1C1A] hover:bg-[#EEEEEB] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Selected Department Context Banner for Admin */}
      {selectedDeptId !== "all" && selectedDepartmentObj && (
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
                {selectedDepartmentObj.schoolName || "University Academic Unit"}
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
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] hover:border-[#012D1D] transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepDept(1)}
              aria-label="Next department"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] hover:border-[#012D1D] transition-colors cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminCriterionDirectory;
