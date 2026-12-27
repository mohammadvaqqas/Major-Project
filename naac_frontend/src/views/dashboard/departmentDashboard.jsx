import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import FacultyService from "@/service/facultyService";
import DashboardService from "@/service/dashboardService";
import ProgramService from "@/service/programService";
import useAcademicSessions from "@/hooks/useAcademicSessions";
import {
  Calendar,
  ArrowRight,
  ChevronRight,
  FileEdit,
  GraduationCap,
  BookOpen,
  Clock,
  Circle,
} from "lucide-react";
import toast from "react-hot-toast";

const DepartmentDashboard = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [facultyCount, setFacultyCount] = useState(0);
  const [totalResearch, setTotalResearch] = useState(0);
  const [enrolledStudents, setEnrolledStudents] = useState(0);
  const [programCount, setProgramCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const { sessions, activeYear } = useAcademicSessions((activeYr) => {
    setSelectedPeriod(activeYr);
  });
  const [selectedPeriod, setSelectedPeriod] = useState(activeYear);
  const latestRequestRef = useRef(0);
  const [criteria, setCriteria] = useState([]);

  const deptName =
    user?.department?.name || user?.username || "Academic Department";
  const schoolName =
    user?.department?.school?.name || "School of Study";
  const hodName =
    user?.department?.hodName || user?.username || "Head of Department";

  const fetchDepartmentData = async () => {
    const reqId = ++latestRequestRef.current;
    setIsLoading(true);
    try {
      const params = {};
      if (user?.departmentId) {
        params.departmentId = user.departmentId;
      } else if (user?.department?.name) {
        params.department = user.department.name;
      }

      const facultyRes = await FacultyService.getAllFaculty(params);
      if (reqId !== latestRequestRef.current) return;
      if (facultyRes?.data?.success) {
        const list = facultyRes.data.data.faculties || [];
        setFacultyCount(list.length);
        const sumResearch = list.reduce(
          (acc, f) => acc + (f.researchCount || 0),
          0
        );
        setTotalResearch(sumResearch);
      }

      if (user?.departmentId) {
        const progRes = await ProgramService.getAllPrograms({
          departmentId: user.departmentId,
          academicYear: selectedPeriod,
        });
        if (reqId !== latestRequestRef.current) return;
        if (progRes?.data?.success) {
          const progs = progRes.data.data || [];
          setProgramCount(progs.length);
          const totalEnrolled = progs.reduce(
            (sum, p) => sum + (p.enrolledStudents || 0),
            0
          );
          setEnrolledStudents(totalEnrolled);
        }
      }

      const dashRes = await DashboardService.getMetrics(selectedPeriod);
      if (reqId !== latestRequestRef.current) return;
      if (dashRes?.data?.success) {
        setCriteria(dashRes.data.data.criteria || []);
      }
    } catch (error) {
      console.error("Error fetching department dashboard data:", error);
      toast.error("Failed to load department metrics");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartmentData();
  }, [user, selectedPeriod]);

  const departmentMetrics = [
    {
      title: "Students Enrolled",
      value: isLoading ? "—" : enrolledStudents.toLocaleString(),
      subtitle: `Intake (${selectedPeriod})`,
      href: "/dashboard/programmes",
      actionText: "Manage Intake",
    },
    {
      title: "Degree Programmes",
      value: isLoading ? "—" : programCount.toString(),
      subtitle: "Offered by Dept",
      href: "/dashboard/programmes",
      actionText: "View Programs",
    },
    {
      title: "Teaching Faculty",
      value: isLoading ? "—" : facultyCount.toString(),
      subtitle: "Registered in Dept",
      href: "/dashboard/faculty",
      actionText: "Manage Faculty",
    },
    {
      title: "Publications",
      value: isLoading ? "—" : totalResearch.toString(),
      subtitle: "Scopus / UGC CARE",
      href: "/dashboard/criterion/3/3",
      actionText: "View Research",
    },
  ];

  const completedWeightage = criteria.reduce(
    (sum, c) => sum + Math.round(((c.score || 0) / 100) * (c.weightage || 0)),
    0
  );

  return (
    <div className="min-h-screen bg-[#F9FAF6] text-[#1A1C1A] p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        {/* Department Header Card */}
        <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-[13px] font-medium text-[#414844]">
              {schoolName}
            </span>

            <div className="flex flex-wrap items-center gap-3">
              {/* Academic Year Pill Selector */}
              <label className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-1.5 cursor-pointer transition-colors hover:border-[#012D1D]">
                <Calendar className="w-4 h-4 text-[#012D1D]" />
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  aria-label="Academic Year"
                  className="bg-transparent border-none p-0 pr-2 text-sm font-medium text-[#1A1C1A] focus:outline-none cursor-pointer"
                >
                  {sessions.map((s) => (
                    <option key={s.year} value={s.year}>
                      Academic Year {s.year} {s.isActive ? "(Active)" : ""}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-2xl sm:text-[28px] font-semibold leading-tight tracking-tight text-[#1A1C1A]">
              {deptName}
            </h1>
          </div>
        </section>

        {/* 4 Key Departmental Metrics */}
        <section
          aria-label="Department Key Metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {departmentMetrics.map((item, idx) => (
            <article
              key={idx}
              onClick={() => item.href && navigate(item.href)}
              className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col justify-between gap-4 cursor-pointer transition-colors hover:border-[#012D1D]"
            >
              <span className="text-sm font-medium text-[#414844]">
                {item.title}
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-headline text-[28px] font-semibold leading-9 text-[#1A1C1A] tabular-nums">
                  {item.value}
                </span>
                <span className="text-[13px] text-[#414844]">
                  {item.subtitle}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#012D1D] hover:underline">
                {item.actionText}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </article>
          ))}
        </section>

        {/* Main Split Workspace: NAAC 7 Criteria + Readiness Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: NAAC 7 Criteria Assessment */}
          <section className="lg:col-span-7 rounded-[20px] bg-white border border-[#C1C8C2] p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#C1C8C2]">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-[22px] font-semibold text-[#1A1C1A]">
                  NAAC 7 Criteria Assessment
                </h2>
                <p className="text-[13px] text-[#414844]">
                  Departmental data submission and metrics evaluation
                </p>
              </div>
              <span className="inline-flex items-center justify-center rounded-full bg-[#DDE4DE] text-[#012D1D] px-4 py-1 font-mono text-xs font-medium tabular-nums">
                1000 Total Weightage
              </span>
            </header>

            <div className="flex flex-col gap-2.5">
              {criteria.length === 0 ? (
                <p className="text-xs text-[#414844] py-8 text-center">
                  Loading criteria indicators...
                </p>
              ) : (
                criteria.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      navigate(`/dashboard/criterion/${item.number}/1`)
                    }
                    className="group w-full text-left rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex flex-col gap-2.5 transition-colors hover:bg-[#DDE4DE] hover:border-[#012D1D]"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#012D1D] text-white flex items-center justify-center shrink-0 font-mono text-xs font-medium tabular-nums">
                          {item.number}
                        </span>
                        <span className="text-base font-semibold text-[#1A1C1A] truncate">
                          {item.criteria}
                        </span>
                        <span className="font-mono text-xs text-[#414844] tabular-nums shrink-0">
                          ({item.weightage} pts)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs font-medium text-[#1A1C1A] tabular-nums">
                          {item.score}%
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#414844] group-hover:text-[#012D1D] transition-colors" />
                      </div>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-[#E8E8E5] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#012D1D] transition-all duration-300"
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </button>
                ))
              )}
            </div>
          </section>

          {/* Right 5 Columns: SSR Readiness & Quick Actions */}
          <aside className="lg:col-span-5 flex flex-col gap-6">
            {/* SSR Submission Readiness Card */}
            <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#1A1C1A]">
                  SSR Readiness
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEDE5] text-[#682C00] px-3 py-1 text-xs font-semibold">
                  <Clock className="w-3.5 h-3.5 text-[#9B4500]" />
                  In Progress
                </span>
              </div>

              <div className="rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] p-4 flex items-baseline justify-between gap-2">
                <span className="text-[13px] text-[#414844]">
                  Completed Weightage
                </span>
                <span className="font-mono text-[13px] font-medium text-[#1A1C1A] tabular-nums">
                  {completedWeightage} / 1000 pts
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold text-[#414844] uppercase tracking-wider">
                  Priority Milestones
                </span>
                <ul className="flex flex-col gap-2">
                  <li className="flex items-center gap-2 text-[13px] text-[#1A1C1A]">
                    <Circle className="w-3.5 h-3.5 text-[#9B4500] shrink-0" />
                    <span>Submit Criterion 1.1.1 narrative &amp; BoS PDF</span>
                  </li>
                  <li className="flex items-center gap-2 text-[13px] text-[#1A1C1A]">
                    <Circle className="w-3.5 h-3.5 text-[#9B4500] shrink-0" />
                    <span>Complete Criterion 2.1.1 enrollment &amp; 3 docs</span>
                  </li>
                  <li className="flex items-center gap-2 text-[13px] text-[#1A1C1A]">
                    <Circle className="w-3.5 h-3.5 text-[#9B4500] shrink-0" />
                    <span>Verify {totalResearch} Scopus / UGC publications</span>
                  </li>
                </ul>
              </div>
            </section>

            {/* Quick Actions */}
            <section className="rounded-[20px] bg-white border border-[#C1C8C2] p-6 shadow-sm flex flex-col gap-4">
              <h2 className="text-lg font-semibold text-[#1A1C1A]">
                Quick Actions
              </h2>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard/criterion/1/1")}
                  className="rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 flex items-center justify-between gap-2 transition-colors hover:bg-[#DDE4DE] hover:border-[#012D1D] text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <FileEdit className="w-4 h-4 text-[#012D1D] shrink-0" />
                    <span className="text-sm font-medium text-[#1A1C1A]">
                      Open Metric 1.1.1
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#414844]" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/dashboard/faculty")}
                  className="rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 flex items-center justify-between gap-2 transition-colors hover:bg-[#DDE4DE] hover:border-[#012D1D] text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <GraduationCap className="w-4 h-4 text-[#012D1D] shrink-0" />
                    <span className="text-sm font-medium text-[#1A1C1A]">
                      Faculty Directory
                    </span>
                  </div>
                  <span className="rounded-full bg-[#E8E8E5] px-2.5 py-0.5 font-mono text-xs font-medium text-[#1A1C1A] tabular-nums">
                    {facultyCount} Active
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/dashboard/programmes")}
                  className="rounded-xl bg-[#F3F4F1] border border-[#C1C8C2] px-4 py-3 flex items-center justify-between gap-2 transition-colors hover:bg-[#DDE4DE] hover:border-[#012D1D] text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="w-4 h-4 text-[#012D1D] shrink-0" />
                    <span className="text-sm font-medium text-[#1A1C1A]">
                      Programme Management
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#414844]" />
                </button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default DepartmentDashboard;
