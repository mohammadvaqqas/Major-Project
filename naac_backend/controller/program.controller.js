const prisma = require("../config/db.config");
const httpstatusConstant = require("../constant/httpstatus.constant");

// GET /api/programs
const getAllPrograms = async (req, res) => {
  try {
    const { departmentId, search, academicYear, includeAll } = req.query;
    const currentYear = academicYear || "2024-25";
    const where = {};
    const andConditions = [];

    if (departmentId) {
      where.departmentId = parseInt(departmentId);
    }

    if (includeAll !== "true" && academicYear) {
      const sessionStartYear = parseInt(String(academicYear).split("-")[0], 10);
      if (!isNaN(sessionStartYear)) {
        andConditions.push({
          OR: [
            { yearOfIntroduction: null },
            { yearOfIntroduction: { lte: sessionStartYear } },
          ],
        });
      }
    }

    if (search) {
      andConditions.push({
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { code: { contains: search, mode: "insensitive" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    const programs = await prisma.program.findMany({
      where,
      include: {
        department: {
          select: { id: true, name: true, code: true },
        },
        enrollments: true,
        courses: {
          select: { id: true, name: true, code: true },
          orderBy: { code: "asc" },
        },
        _count: {
          select: { courses: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      data: programs.map((p) => {
        const currentEnrollment = p.enrollments?.find(
          (e) => e.academicYear === currentYear
        );
        return {
          ...p,
          departmentName: p.department?.name,
          coursesCount: p._count.courses,
          academicYear: currentYear,
          enrolledStudents: currentEnrollment ? currentEnrollment.enrolledStudents : 0,
          allEnrollments: p.enrollments || [],
        };
      }),
    });
  } catch (error) {
    console.error("Error fetching programs:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch programs",
      error: error.message,
    });
  }
};

// POST /api/programs
const createProgram = async (req, res) => {
  try {
    const {
      name,
      code,
      level,
      yearOfIntroduction,
      sanctionedSeats,
      departmentId,
      academicYear,
      enrolledStudents,
      hasFieldProject,
      hasResearchProject,
      hasInternship,
    } = req.body;

    if (!name || !code || !departmentId) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "Program name, code, and department are required",
      });
    }

    const existing = await prisma.program.findUnique({
      where: {
        departmentId_code: {
          departmentId: parseInt(departmentId),
          code: code.toUpperCase(),
        },
      },
    });

    if (existing) {
      return res.status(httpstatusConstant.CONFLICT).json({
        success: false,
        message: "A programme with this code already exists in this department",
      });
    }

    const targetYear = academicYear || "2024-25";
    const studentCount = parseInt(enrolledStudents) || 0;

    const newProgram = await prisma.program.create({
      data: {
        name,
        code: code.toUpperCase(),
        level: level || "PG",
        yearOfIntroduction: yearOfIntroduction
          ? parseInt(yearOfIntroduction)
          : 2020,
        sanctionedSeats: parseInt(sanctionedSeats) || 0,
        departmentId: parseInt(departmentId),
        hasFieldProject: Boolean(hasFieldProject),
        hasResearchProject: Boolean(hasResearchProject),
        hasInternship: Boolean(hasInternship),
        enrollments: {
          create: [
            {
              academicYear: targetYear,
              enrolledStudents: studentCount,
            },
          ],
        },
      },
      include: {
        enrollments: true,
      },
    });

    return res.status(httpstatusConstant.CREATED).json({
      success: true,
      message: "Programme created successfully",
      data: newProgram,
    });
  } catch (error) {
    console.error("Error creating program:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to create programme",
      error: error.message,
    });
  }
};

// PUT /api/programs/:id
const updateProgram = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      code,
      level,
      yearOfIntroduction,
      status,
      academicYear,
      enrolledStudents,
      sanctionedSeats,
      hasFieldProject,
      hasResearchProject,
      hasInternship,
    } = req.body;

    const progId = parseInt(id);

    // 1. Update basic program details
    const updated = await prisma.program.update({
      where: { id: progId },
      data: {
        name,
        code: code ? code.toUpperCase() : undefined,
        level,
        yearOfIntroduction: yearOfIntroduction
          ? parseInt(yearOfIntroduction)
          : undefined,
        sanctionedSeats:
          sanctionedSeats !== undefined ? parseInt(sanctionedSeats) || 0 : undefined,
        status,
        hasFieldProject:
          hasFieldProject !== undefined ? Boolean(hasFieldProject) : undefined,
        hasResearchProject:
          hasResearchProject !== undefined
            ? Boolean(hasResearchProject)
            : undefined,
        hasInternship:
          hasInternship !== undefined ? Boolean(hasInternship) : undefined,
      },
    });

    // 2. If academicYear is provided, upsert enrollment for that year
    // This guarantees other academic years are preserved!
    if (academicYear !== undefined && enrolledStudents !== undefined) {
      const studentCount = parseInt(enrolledStudents) || 0;
      await prisma.programEnrollment.upsert({
        where: {
          programId_academicYear: {
            programId: progId,
            academicYear: academicYear.trim(),
          },
        },
        update: {
          enrolledStudents: studentCount,
        },
        create: {
          programId: progId,
          academicYear: academicYear.trim(),
          enrolledStudents: studentCount,
        },
      });
    }

    const freshProgram = await prisma.program.findUnique({
      where: { id: progId },
      include: {
        enrollments: true,
      },
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: "Programme updated successfully",
      data: freshProgram,
    });
  } catch (error) {
    console.error("Error updating program:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update programme",
      error: error.message,
    });
  }
};

// DELETE /api/programs/:id
const deleteProgram = async (req, res) => {
  try {
    const progId = parseInt(req.params.id, 10);

    const attachedCourses = await prisma.course.findMany({
      where: { programId: progId },
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    });

    if (attachedCourses.length > 0) {
      return res.status(httpstatusConstant.CONFLICT).json({
        success: false,
        message: `Cannot delete this programme because ${attachedCourses.length} course(s) are attached to it. Please delete the attached courses first.`,
        attachedCourses,
      });
    }

    await prisma.program.delete({
      where: { id: progId },
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: "Programme deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting program:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to delete programme",
      error: error.message,
    });
  }
};

module.exports = {
  getAllPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
};
