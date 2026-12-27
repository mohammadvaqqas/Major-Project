const prisma = require("../config/db.config");
const httpstatusConstant = require("../constant/httpstatus.constant");
const { verifyLoggedInUserPassword } = require("../utils/verifyPassword.utils");

async function fetchSchoolDependencies(schoolId, schoolName) {
  const [departments, sections] = await Promise.all([
    prisma.department.findMany({
      where: { schoolId },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.section.findMany({
      where: { schoolName },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return {
    canDelete: departments.length === 0 && sections.length === 0,
    departments,
    sections,
  };
}

// GET /api/schools
const getAllSchools = async (req, res) => {
  try {
    const schools = await prisma.school.findMany({
      include: {
        _count: {
          select: { departments: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      data: schools.map((s) => ({
        ...s,
        departmentsCount: s._count.departments,
      })),
    });
  } catch (error) {
    console.error("Error fetching schools:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch schools",
      error: error.message,
    });
  }
};

// POST /api/schools
const createSchool = async (req, res) => {
  try {
    const { name, code, deanName, deanEmail } = req.body;

    if (!name || !code) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "School name and code are required",
      });
    }

    const existingName = await prisma.school.findUnique({ where: { name } });
    if (existingName) {
      return res.status(httpstatusConstant.CONFLICT).json({
        success: false,
        message: "A school with this name already exists",
      });
    }

    const existingCode = await prisma.school.findUnique({ where: { code } });
    if (existingCode) {
      return res.status(httpstatusConstant.CONFLICT).json({
        success: false,
        message: "A school with this code already exists",
      });
    }

    const school = await prisma.school.create({
      data: {
        name,
        code: code.toUpperCase(),
        deanName: deanName || null,
        deanEmail: deanEmail || null,
      },
    });

    return res.status(httpstatusConstant.CREATED).json({
      success: true,
      message: "School created successfully",
      data: school,
    });
  } catch (error) {
    console.error("Error creating school:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to create school",
      error: error.message,
    });
  }
};

// PUT /api/schools/:id
const updateSchool = async (req, res) => {
  try {
    const schoolId = parseInt(req.params.id, 10);
    const { name, code, deanName, deanEmail } = req.body;

    const oldSchool = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!oldSchool) {
      return res.status(httpstatusConstant.NOT_FOUND).json({
        success: false,
        message: "School not found",
      });
    }

    const school = await prisma.$transaction(async (tx) => {
      const updated = await tx.school.update({
        where: { id: schoolId },
        data: {
          name,
          code: code ? code.toUpperCase() : undefined,
          deanName,
          deanEmail,
        },
      });
      if (name && name !== oldSchool.name) {
        await tx.section.updateMany({
          where: { schoolName: oldSchool.name },
          data: { schoolName: name },
        });
      }
      return updated;
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: "School updated successfully",
      data: school,
    });
  } catch (error) {
    console.error("Error updating school:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update school",
      error: error.message,
    });
  }
};

// GET /api/schools/:id/dependencies
const getSchoolDependencies = async (req, res) => {
  try {
    const schoolId = parseInt(req.params.id, 10);
    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!school) {
      return res.status(httpstatusConstant.NOT_FOUND).json({
        success: false,
        message: "School not found",
      });
    }

    const dependencies = await fetchSchoolDependencies(school.id, school.name);
    return res.status(httpstatusConstant.OK).json({
      success: true,
      data: dependencies,
    });
  } catch (error) {
    console.error("Error checking school dependencies:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to check school dependencies",
      error: error.message,
    });
  }
};

// DELETE /api/schools/:id
const deleteSchool = async (req, res) => {
  try {
    const schoolId = parseInt(req.params.id, 10);
    const school = await prisma.school.findUnique({ where: { id: schoolId } });
    if (!school) {
      return res.status(httpstatusConstant.NOT_FOUND).json({
        success: false,
        message: "School not found",
      });
    }

    const dependencies = await fetchSchoolDependencies(school.id, school.name);
    if (!dependencies.canDelete) {
      return res.status(httpstatusConstant.CONFLICT).json({
        success: false,
        message:
          "Cannot delete this school while departments or sections are still linked to it. Reassign or remove them first.",
        dependencies,
      });
    }

    const authCheck = await verifyLoggedInUserPassword(
      req.user,
      req.body?.password
    );
    if (!authCheck.ok) {
      return res.status(authCheck.status).json({
        success: false,
        message: authCheck.message,
      });
    }

    await prisma.school.delete({
      where: { id: schoolId },
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: "School deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting school:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to delete school",
      error: error.message,
    });
  }
};

module.exports = {
  getAllSchools,
  createSchool,
  updateSchool,
  getSchoolDependencies,
  deleteSchool,
};
