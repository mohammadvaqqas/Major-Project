const prisma = require("../config/db.config");
const httpstatusConstant = require("../constant/httpstatus.constant");

const DEFAULT_CRITERIA = [
  { criterionNumber: 1, title: "Curricular Aspects", description: "Curriculum design, flexibility, enrichment & feedback", weightage: 150 },
  { criterionNumber: 2, title: "Teaching-Learning and Evaluation", description: "Student enrollment, diversity, teaching quality & outcomes", weightage: 300 },
  { criterionNumber: 3, title: "Research, Innovations and Extension", description: "Resource mobilization, publications, awards & extension", weightage: 150 },
  { criterionNumber: 4, title: "Infrastructure and Learning Resources", description: "Physical facilities, library & IT infrastructure", weightage: 100 },
  { criterionNumber: 5, title: "Student Support and Progression", description: "Scholarships, placements, progression & alumni", weightage: 100 },
  { criterionNumber: 6, title: "Governance, Leadership and Management", description: "Institutional vision, faculty empowerment & IQAC", weightage: 100 },
  { criterionNumber: 7, title: "Institutional Values and Best Practices", description: "Gender equity, green campus, best practices & distinctiveness", weightage: 100 },
];

const ensureDefaultSessions = async () => {
  const count = await prisma.academicSession.count();
  if (count === 0) {
    await prisma.academicSession.createMany({
      data: [
        { year: "2024-25", isActive: true },
        { year: "2023-24", isActive: false },
        { year: "2022-23", isActive: false },
      ],
      skipDuplicates: true,
    });
  }
};

const seedCriteriaForYear = async (academicYear) => {
  const existing = await prisma.naacCriterion.count({
    where: { academicYear },
  });
  if (existing === 0) {
    await prisma.naacCriterion.createMany({
      data: DEFAULT_CRITERIA.map((c) => ({
        ...c,
        score: 0,
        academicYear,
      })),
    });
  }
};

// GET /api/sessions
const getSessions = async (req, res) => {
  try {
    await ensureDefaultSessions();

    const sessions = await prisma.academicSession.findMany({
      orderBy: { year: "desc" },
    });
    const activeSession = sessions.find((s) => s.isActive) || sessions[0] || null;

    return res.status(httpstatusConstant.OK).json({
      success: true,
      data: {
        sessions,
        activeSession,
      },
    });
  } catch (error) {
    console.error("Error fetching academic sessions:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch academic sessions",
      error: error.message,
    });
  }
};

// POST /api/sessions (Admin only)
const createSession = async (req, res) => {
  try {
    const { year, setAsActive = true } = req.body;
    const trimmedYear = String(year || "").trim();

    if (!/^\d{4}-\d{2}$/.test(trimmedYear)) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: 'Invalid format. Use YYYY-YY format (e.g. "2025-26")',
      });
    }

    const existing = await prisma.academicSession.findUnique({
      where: { year: trimmedYear },
    });
    if (existing) {
      return res.status(httpstatusConstant.CONFLICT).json({
        success: false,
        message: `Academic session ${trimmedYear} already exists`,
      });
    }

    const session = await prisma.$transaction(async (tx) => {
      if (setAsActive) {
        await tx.academicSession.updateMany({
          data: { isActive: false },
        });
      }
      return tx.academicSession.create({
        data: {
          year: trimmedYear,
          isActive: Boolean(setAsActive),
          createdBy: req.user?.id || null,
        },
      });
    });

    await seedCriteriaForYear(trimmedYear);

    return res.status(httpstatusConstant.CREATED).json({
      success: true,
      message: `Academic session ${trimmedYear} started successfully`,
      data: session,
    });
  } catch (error) {
    console.error("Error creating academic session:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to start new academic session",
      error: error.message,
    });
  }
};

// PUT /api/sessions/:id/activate (Admin only)
const activateSession = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "Valid session ID is required",
      });
    }

    const target = await prisma.academicSession.findUnique({ where: { id } });
    if (!target) {
      return res.status(httpstatusConstant.NOT_FOUND).json({
        success: false,
        message: "Academic session not found",
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.academicSession.updateMany({ data: { isActive: false } });
      return tx.academicSession.update({
        where: { id },
        data: { isActive: true },
      });
    });

    await seedCriteriaForYear(updated.year);

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: `Academic session ${updated.year} is now active`,
      data: updated,
    });
  } catch (error) {
    console.error("Error activating academic session:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to activate academic session",
      error: error.message,
    });
  }
};

module.exports = {
  getSessions,
  createSession,
  activateSession,
};
