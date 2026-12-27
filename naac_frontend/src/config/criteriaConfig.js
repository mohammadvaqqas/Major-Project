import ProgramService from "@/service/programService";
import FacultyService from "@/service/facultyService";

const sumColumn = (rows, key) =>
  rows.reduce((acc, r) => acc + (parseFloat(r?.[key]) || 0), 0);

/**
 * Config-driven registry for NAAC Criteria sub-modules.
 * Key format: "<criterionNumber>/<subNumber>" matching /dashboard/criterion/:critNum/:subNum
 */
const CRITERIA_CONFIG = {
  "2/1": {
    criterionNumber: 2,
    title: "2.1 Student Enrolment and Profile",
    subtitle: "Enrollment percentage against sanctioned seats and reserved category admissions",
    weightage: 10,
    metrics: [
      {
        code: "2.1.1",
        title: "Enrollment Percentage",
        type: "QnM",
        weightage: 5,
        description:
          "Number of sanctioned seats and seats filled (only fresh first-year admissions) year-wise during the last five years.",
        autoFillLabel: "Auto-Fill from Programmes",
        documents: [
          {
            key: "dataTemplate",
            label: "1. Institutional Data in Prescribed Format (Data Template)",
            shortLabel: "Data Template",
            required: true,
          },
          {
            key: "sanctionDocument",
            label: "2. Document Relating to Sanction of Intake (Competent Authority)",
            shortLabel: "Sanction Letter",
            required: true,
          },
          {
            key: "admissionExtract",
            label: "3. Admission Extract Signed by Competent Authority (Fresh Admissions)",
            shortLabel: "Admission Extract",
            required: true,
          },
        ],
        required: {
          table: true,
          supportingDoc: true,
          webLink: false,
        },
        columns: [
          { key: "sanctionedSeats", label: "Number of Sanctioned Seats", type: "number" },
          { key: "seatsFilled", label: "Number of Seats Filled (1st Year)", type: "number" },
        ],
        onAutoFill: async (fiveYears, departmentId) => {
          const res = await ProgramService.getAllPrograms({
            departmentId,
            includeAll: "true",
          });
          const programs = res?.data?.data || [];

          return fiveYears.map((yr) => {
            const yrStart = parseInt(String(yr).split("-")[0], 10);
            const activeInYear = programs.filter(
              (p) => !p.yearOfIntroduction || isNaN(yrStart) || p.yearOfIntroduction <= yrStart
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
        },
        computeResult: (rows) => {
          const filled = sumColumn(rows, "seatsFilled");
          const sanctioned = sumColumn(rows, "sanctionedSeats");
          const pct = sanctioned > 0 ? ((filled / sanctioned) * 100).toFixed(2) : "0.00";
          return {
            label: "5-Year Enrollment Percentage (2.1.1)",
            subtext: `Total Filled: ${filled} / Total Sanctioned: ${sanctioned}`,
            value: `${pct}%`,
          };
        },
      },
      {
        code: "2.1.2",
        title: "Seats Filled Against Reserved Categories (SC, ST, OBC, Divyangjan, etc.)",
        type: "QnM",
        weightage: 5,
        description:
          "Percentage of seats filled against reserved categories as per GOI/State Government reservation policy for first-year admissions during the last five years.",
        required: {
          table: true,
          supportingDoc: true,
          webLink: false,
        },
        columns: [
          {
            key: "reservedFilled",
            label: "Seats Filled Against Reserved Category",
            type: "number",
          },
          {
            key: "reservedEarmarked",
            label: "Reserved Seats Earmarked (GOI / State Norms)",
            type: "number",
          },
        ],
        computeResult: (rows) => {
          const filled = sumColumn(rows, "reservedFilled");
          const earmarked = sumColumn(rows, "reservedEarmarked");
          const pct = earmarked > 0 ? ((filled / earmarked) * 100).toFixed(2) : "0.00";
          return {
            label: "Reserved Category Enrollment Percentage (2.1.2)",
            subtext: `Reserved Filled: ${filled} / Earmarked: ${earmarked}`,
            value: `${pct}%`,
          };
        },
      },
    ],
  },
  "2/2": {
    criterionNumber: 2,
    title: "2.2 Catering to Student Diversity",
    subtitle: "Learning level assessment programmes and Student - Full-time Teacher ratio",
    weightage: 20,
    metrics: [
      {
        code: "2.2.1",
        title:
          "Assessment of Learning Levels & Special Programmes for Differential Learning Needs",
        type: "QlM",
        weightage: 5,
        maxWords: 500,
        description:
          "Describe how the institution assesses the learning levels of students and organises special programmes to cater to differential learning needs (slow and advanced learners) in maximum 500 words.",
        required: {
          description: true,
          supportingDoc: false,
          webLink: false,
        },
      },
      {
        code: "2.2.2",
        title: "Student - Full-Time Teacher Ratio (Latest Completed Academic Year)",
        type: "QnM",
        weightage: 15,
        description:
          "Ratio of total enrolled students to full-time teachers (employed for at least 90% of statutory hours, including contractual) for the latest completed academic year. Supporting document: Certified list of full-time teachers and programme-wise student counts.",
        autoFillLabel: "Auto-Fill from Dept Data",
        singleInputs: [
          {
            key: "totalStudents",
            label: "Total Enrolled Students (Latest Completed Year)",
            type: "number",
          },
          {
            key: "fullTimeTeachers",
            label: "Total Full-Time Teachers",
            type: "number",
            minValue: 1,
            minError: "Total Full-Time Teachers must be at least 1 to compute a valid ratio.",
          },
        ],
        required: {
          singleInputs: true,
          supportingDoc: true,
          webLink: false,
        },
        onAutoFill: async (academicYear, departmentId) => {
          const [progRes, facRes] = await Promise.all([
            ProgramService.getAllPrograms({ departmentId, academicYear }),
            FacultyService.getAllFaculty({ departmentId }),
          ]);
          const programs = progRes?.data?.data || [];
          const faculties = facRes?.data?.data?.faculties || [];
          const totalStudents = programs.reduce(
            (sum, p) => sum + (parseInt(p.enrolledStudents, 10) || 0),
            0
          );
          const fullTimeTeachers = faculties.filter((f) => {
            if (f.status === "Inactive") return false;
            const desig = String(f.designation || "").toLowerCase();
            return (
              !desig.includes("guest") &&
              !desig.includes("visiting") &&
              !desig.includes("part-time") &&
              !desig.includes("adjunct")
            );
          }).length;

          return {
            totalStudents: String(totalStudents),
            fullTimeTeachers: String(fullTimeTeachers),
          };
        },
        computeResult: (values) => {
          const students = parseFloat(values?.totalStudents) || 0;
          const teachers = parseFloat(values?.fullTimeTeachers) || 0;
          if (teachers <= 0) {
            return {
              label: "Student : Full-Time Teacher Ratio (2.2.2)",
              subtext: "Enter at least 1 full-time teacher to calculate ratio",
              value: "N/A",
            };
          }
          const ratio = (students / teachers).toFixed(2);
          return {
            label: "Student : Full-Time Teacher Ratio (2.2.2)",
            subtext: `Students: ${students} | Full-Time Teachers: ${teachers}`,
            value: `${ratio} : 1`,
          };
        },
      },
    ],
  },
  "2/3": {
    criterionNumber: 2,
    title: "2.3 Teaching-Learning Process",
    subtitle: "Student-centric methodologies, ICT-enabled tools, and Mentor-Mentee schemes",
    weightage: 20,
    metrics: [
      {
        code: "2.3.1",
        title: "Student-Centric Methods & ICT-Enabled Teaching-Learning Tools",
        type: "QlM",
        weightage: 10,
        maxWords: 500,
        description:
          "Explain how student-centric methods (experiential learning, participative learning, problem-solving methodologies) and ICT-enabled tools including online resources are used for enhancing the learning experience (maximum 500 words).",
        required: {
          description: true,
          supportingDoc: false,
          webLink: false,
        },
      },
      {
        code: "2.3.2",
        title: "Mentor-Mentee Schemes for Academic & Psychological Support",
        type: "QlM",
        weightage: 10,
        maxWords: 500,
        description:
          "Describe how the institution adopts effective Mentor-Mentee schemes to address academic and student-psychological issues (maximum 500 words). Upload the List of Active Mentors as supporting document.",
        required: {
          description: true,
          supportingDoc: true,
          webLink: false,
        },
      },
    ],
  },
};

export default CRITERIA_CONFIG;
