import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Plus, RefreshCw, X } from "lucide-react";
import DashboardService from "@/service/dashboardService";
import SessionService from "@/service/sessionService";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import toast from "react-hot-toast";

const CRITERION_ROUTES = {
  1: "/dashboard/criteria/1/1.1",
  2: "/dashboard/criteria/2/2.1",
  4: "/dashboard/criteria/4/4.1",
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { sessions, activeYear, reloadSessions } = useAcademicSessions(
    (activeYr) => {
      setSelectedPeriod(activeYr);
    }
  );
  const [selectedPeriod, setSelectedPeriod] = useState(activeYear);
  const [isLoading, setIsLoading] = useState(true);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [newSessionYear, setNewSessionYear] = useState("");
  const [setAsActive, setSetAsActive] = useState(true);
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  const [metrics, setMetrics] = useState({
    totalSchools: 0,
    totalDepartments: 0,
    totalSections: 0,
    totalFaculty: 0,
    totalStudents: 0,
    totalResearchPapers: 0,
    cgpa: 0,
    cgpaScale: "4.0",
    grade: "—",
    accreditationStatus: "Loading...",
  });

  const [naacCriteria, setNaacCriteria] = useState([]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const res = await DashboardService.getMetrics(selectedPeriod);
      if (res?.data?.success) {
        setMetrics(res.data.data.keyMetrics);
        setNaacCriteria(res.data.data.criteria || []);
      }
    } catch (error) {
      console.error("Dashboard fetch error:", error);
      toast.error("Failed to fetch live metrics");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [selectedPeriod]);

  const handleCreateSession = async (e) => {
    e.preventDefault();
    const trimmed = newSessionYear.trim();
    if (!/^\d{4}-\d{2}$/.test(trimmed)) {
      toast.error('Use YYYY-YY format (e.g. "2025-26")');
      return;
    }
    setIsCreatingSession(true);
    try {
      const res = await SessionService.createSession({
        year: trimmed,
        setAsActive,
      });
      if (res?.data?.success) {
        toast.success(res.data.message);
        setShowSessionModal(false);
        setNewSessionYear("");
        await reloadSessions();
        if (setAsActive) setSelectedPeriod(trimmed);
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to start new session");
    } finally {
      setIsCreatingSession(false);
    }
  };

  const selectedSessionObj = sessions.find((s) => s.year === selectedPeriod);

  const handleActivateSelectedSession = async () => {
    if (!selectedSessionObj?.id) return;
    try {
      const res = await SessionService.activateSession(selectedSessionObj.id);
      if (res?.data?.success) {
        toast.success(res.data.message);
        reloadSessions();
      }
    } catch (err) {
      toast.error(err?.data?.message || "Failed to activate session");
    }
  };

  const { earnedPoints, totalPoints } = useMemo(() => {
    const total =
      naacCriteria.reduce((acc, c) => acc + (Number(c.weightage) || 0), 0) ||
      1000;
    const earned = naacCriteria.reduce(
      (acc, c) =>
        acc + Math.round(((Number(c.score) || 0) / 100) * (Number(c.weightage) || 0)),
      0
    );
    return { earnedPoints: earned, totalPoints: total };
  }, [naacCriteria]);

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Top Accreditation Header Card */}
        <header className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-[0.4px] text-[#012D1D]">
              MANUU • Internal Quality Assurance Cell (IQAC)
            </span>
            <h1 className="font-headline text-2xl sm:text-[28px] leading-[36px] tracking-[-0.25px] font-semibold text-[#1A1C1A] text-balance">
              University Accreditation Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Academic Year Selector */}
            <label className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 cursor-pointer transition-colors duration-150 hover:border-[#012D1D]">
              <Calendar className="w-4 h-4 text-[#012D1D]" aria-hidden="true" />
              <select
                aria-label="Academic Year"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="bg-transparent border-none p-0 pr-2 text-sm font-medium text-[#1A1C1A] focus:outline-none cursor-pointer"
              >
                {sessions.map((s) => (
                  <option key={s.year} value={s.year}>
                    Academic Year {s.year}{" "}
                    {s.isActive ? "(Active)" : "(Archived)"}
                  </option>
                ))}
              </select>
            </label>

            {selectedSessionObj && !selectedSessionObj.isActive && (
              <button
                type="button"
                onClick={handleActivateSelectedSession}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#DDE4DE] text-[#012D1D] hover:bg-[#1B4332] hover:text-[#CFFBE2] px-4 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer"
              >
                Set Active
              </button>
            )}

            {/* New Session CTA */}
            <button
              type="button"
              onClick={() => setShowSessionModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] text-white px-5 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#1B4332] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012D1D] cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Session</span>
            </button>

            {/* Sync Data Action */}
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] text-[#1A1C1A] px-5 py-2 text-sm font-medium transition-colors duration-150 hover:bg-[#E8E8E5] cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#012D1D] ${
                  isLoading ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
              <span>{isLoading ? "Syncing..." : "Sync Data"}</span>
            </button>
          </div>
        </header>

        {/* Consolidated 4-Card KPI Strip */}
        <section
          aria-label="Institutional Summary Metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
        >
          <article
            onClick={() => navigate("/dashboard/departments")}
            className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 flex flex-col justify-between gap-2 cursor-pointer transition-colors duration-150 hover:border-[#012D1D]"
          >
            <span className="text-xs font-semibold tracking-[0.25px] text-[#414844]">
              University Structure
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-[28px] leading-[36px] font-semibold tabular-nums text-[#1A1C1A]">
                {isLoading ? "—" : metrics.totalDepartments ?? 0}
              </span>
              <span className="text-[13px] leading-[18px] text-[#414844]">
                Departments
              </span>
            </div>
          </article>

          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 flex flex-col justify-between gap-2">
            <span className="text-xs font-semibold tracking-[0.25px] text-[#414844]">
              Academic Community
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-[28px] leading-[36px] font-semibold tabular-nums text-[#1A1C1A]">
                {isLoading
                  ? "—"
                  : (metrics.totalStudents ?? 0).toLocaleString()}
              </span>
              <span className="text-[13px] leading-[18px] text-[#414844]">
                Students Enrolled
              </span>
            </div>
          </article>

          <article className="h-full rounded-[20px] bg-white border border-[#C1C8C2] p-6 flex flex-col justify-between gap-2">
            <span className="text-xs font-semibold tracking-[0.25px] text-[#414844]">
              Accreditation CGPA
            </span>
            <div className="flex items-baseline gap-1">
              <span className="font-headline text-[28px] leading-[36px] font-semibold tabular-nums text-[#1A1C1A]">
                {isLoading ? "—" : Number(metrics.cgpa ?? 0).toFixed(2)}
              </span>
              <span className="text-sm tabular-nums text-[#414844]">
                / 4.00
              </span>
            </div>
          </article>

          <article className="h-full rounded-[20px] bg-[#012D1D] text-white p-6 flex flex-col justify-between gap-2">
            <span className="text-xs font-semibold tracking-[0.25px] text-[#CFFBE2]">
              Projected NAAC Grade
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-[28px] leading-[36px] font-semibold text-white">
                {isLoading
                  ? "—"
                  : metrics.grade === "—"
                  ? "—"
                  : `Grade ${metrics.grade}`}
              </span>
            </div>
          </article>
        </section>

        {/* NAAC 7 Criteria Assessment */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden flex flex-col">
          <header className="px-6 sm:px-8 py-6 border-b border-[#C1C8C2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-[18px] leading-[26px] font-semibold text-[#1A1C1A]">
                NAAC 7 Criteria Assessment
              </h2>
              <p className="text-[13px] leading-[18px] text-[#414844] text-pretty">
                Evaluation progress across {totalPoints.toLocaleString()} total
                institutional weightage points
              </p>
            </div>
            <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 font-mono text-[13px] tabular-nums text-[#1A1C1A]">
              {earnedPoints} / {totalPoints} pts
            </span>
          </header>

          <div className="divide-y divide-[#C1C8C2]">
            {naacCriteria.length === 0 ? (
              <div className="px-8 py-10 text-center text-sm text-[#414844]">
                {isLoading ? "Loading criteria..." : "No criteria data available."}
              </div>
            ) : (
              naacCriteria.map((item) => {
                const targetRoute = CRITERION_ROUTES[item.number];
                const scoreVal = Math.min(100, Math.max(0, Number(item.score) || 0));
                const statusLabel = item.status
                  ? item.status.replace(/_/g, " ")
                  : "Pending";

                return (
                  <div
                    key={item.id || item.number}
                    onClick={() => targetRoute && navigate(targetRoute)}
                    className={`px-6 sm:px-8 py-4 flex flex-col gap-2.5 transition-colors duration-150 ${
                      targetRoute
                        ? "hover:bg-[#F3F4F1] cursor-pointer"
                        : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <span className="w-8 h-8 rounded-full bg-[#012D1D] text-white inline-flex items-center justify-center font-mono text-xs tabular-nums shrink-0">
                          {item.number}
                        </span>
                        <div className="flex flex-col">
                          <span className="text-[16px] leading-[24px] font-semibold text-[#1A1C1A]">
                            {item.criteria}
                          </span>
                          <span className="text-[13px] leading-[18px] text-[#414844] tabular-nums">
                            Weightage: {item.weightage} points
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[13px] tabular-nums text-[#1A1C1A]">
                          {scoreVal}%
                        </span>
                        <span className="inline-flex items-center rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-3 py-1 text-xs font-semibold capitalize text-[#414844]">
                          {statusLabel.toLowerCase()}
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-2 rounded-full bg-[#E8E8E5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#012D1D] transition-all duration-300"
                        style={{ width: `${scoreVal}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Start New Academic Session Modal */}
      {showSessionModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1C1A]/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-session-modal-title"
        >
          <div className="w-full max-w-lg rounded-[24px] bg-white border border-[#C1C8C2] shadow-xl overflow-hidden flex flex-col">
            {/* Modal Header */}
            <header className="px-6 sm:px-8 py-5 border-b border-[#C1C8C2] bg-[#F3F4F1] flex items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="inline-flex w-fit items-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                  Academic Session
                </span>
                <h3
                  id="new-session-modal-title"
                  className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-[#1A1C1A]"
                >
                  Start New Academic Session
                </h3>
                <p className="text-[13px] leading-[18px] text-[#414844] text-pretty">
                  Departments will be able to submit data for this session while
                  all previous session records remain preserved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSessionModal(false)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <form onSubmit={handleCreateSession} className="flex flex-col">
              {/* Modal Body */}
              <div className="p-6 sm:p-8 flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="new-session-year"
                    className="inline-flex items-center gap-1.5 text-[14px] leading-[20px] font-medium text-[#1A1C1A]"
                  >
                    <Calendar
                      className="w-4 h-4 text-[#012D1D]"
                      aria-hidden="true"
                    />
                    <span>Academic Year (YYYY-YY)</span>
                  </label>
                  <input
                    id="new-session-year"
                    type="text"
                    value={newSessionYear}
                    onChange={(e) => setNewSessionYear(e.target.value)}
                    placeholder="e.g. 2025-26 or 2026-27"
                    className="w-full px-4 py-3 rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] font-mono text-[15px] text-[#1A1C1A] placeholder:font-sans placeholder:text-[#414844]/70 focus:bg-white focus:outline-none focus:border-[#012D1D] focus:ring-1 focus:ring-[#012D1D] transition-colors"
                    required
                  />
                  <span className="text-[12px] leading-[16px] text-[#414844]">
                    Use standard format like{" "}
                    <span className="font-mono font-medium text-[#1A1C1A]">
                      2025-26
                    </span>{" "}
                    or{" "}
                    <span className="font-mono font-medium text-[#1A1C1A]">
                      2026-27
                    </span>
                    .
                  </span>
                </div>

                <label className="rounded-[12px] bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex items-start gap-3 cursor-pointer transition-colors hover:border-[#012D1D]">
                  <input
                    type="checkbox"
                    checked={setAsActive}
                    onChange={(e) => setSetAsActive(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-[#C1C8C2] text-[#012D1D] accent-[#012D1D] focus:ring-[#012D1D] cursor-pointer"
                  />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] leading-[20px] font-medium text-[#1A1C1A]">
                      Set as currently active session
                    </span>
                    <span className="text-[12px] leading-[16px] text-[#414844]">
                      All departments and criteria workspaces will default to
                      this academic year.
                    </span>
                  </div>
                </label>
              </div>

              {/* Modal Footer */}
              <footer className="px-6 sm:px-8 py-4 bg-[#F3F4F1] border-t border-[#C1C8C2] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSessionModal(false)}
                  className="rounded-full border border-[#C1C8C2] bg-white px-5 py-2.5 text-sm font-medium text-[#1A1C1A] hover:bg-[#EEEEEB] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingSession}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#012D1D] hover:bg-[#1B4332] px-6 py-2.5 text-sm font-medium text-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isCreatingSession ? "Starting..." : "Start Session"}
                  </span>
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
