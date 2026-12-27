const prisma = require("../config/db.config");
const httpstatusConstant = require("../constant/httpstatus.constant");
const { deleteSubmissionFiles } = require("../utils/fileCleanup.utils");

const LEGACY_CODES = [
  "1.1.1",
  "1.1.2",
  "1.2.1",
  "1.3.1",
  "1.3.2",
  "1.3.3",
  "1.4.1",
  "4.1.1",
  "4.1.2",
];

const formatSubmissionStatus = (sub) =>
  sub
    ? {
        id: sub.id,
        source: sub.source || "MAIN",
        status: sub.isSubmitted ? "SUBMITTED" : "DRAFT",
        reviewStatus: sub.reviewStatus || "PENDING",
        reviewerRemarks: sub.reviewerRemarks || null,
        reviewedAt: sub.reviewedAt || null,
        updatedAt: sub.updatedAt,
        hasContent: Boolean(sub.description?.trim()),
      }
    : {
        id: null,
        source: null,
        status: "NOT_STARTED",
        reviewStatus: "PENDING",
        reviewerRemarks: null,
        reviewedAt: null,
        updatedAt: null,
        hasContent: false,
      };

// Merge temp (pending/draft/rejected) and main (approved) submissions.
// Temp takes precedence per (departmentId, criterionCode) if department is actively editing/submitting.
const mergeTempAndMain = (tempList, mainList) => {
  const map = new Map();
  mainList.forEach((item) => {
    map.set(`${item.departmentId}_${item.criterionCode}`, {
      ...item,
      source: "MAIN",
    });
  });
  tempList.forEach((item) => {
    map.set(`${item.departmentId}_${item.criterionCode}`, {
      ...item,
      source: "TEMP",
    });
  });
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );
};

// GET /api/criterion/submissions
const getSubmissions = async (req, res) => {
  try {
    const { criterionCode, academicYear = "2024-25", departmentId } = req.query;

    const where = {};
    if (criterionCode) where.criterionCode = criterionCode;
    if (academicYear) where.academicYear = academicYear;
    if (departmentId) where.departmentId = parseInt(departmentId, 10);

    const deptInclude = {
      department: {
        select: {
          id: true,
          name: true,
          code: true,
          school: {
            select: { id: true, name: true, code: true },
          },
        },
      },
    };

    const [tempSubs, mainSubs, departments, allTempSubs, allMainSubs] =
      await Promise.all([
        prisma.tempCriterionSubmission.findMany({ where, include: deptInclude }),
        prisma.criterionSubmission.findMany({ where, include: deptInclude }),
        prisma.department.findMany({
          select: {
            id: true,
            name: true,
            code: true,
            school: { select: { id: true, name: true, code: true } },
          },
          orderBy: { name: "asc" },
        }),
        prisma.tempCriterionSubmission.findMany({
          where: { academicYear },
          select: {
            id: true,
            departmentId: true,
            criterionCode: true,
            isSubmitted: true,
            reviewStatus: true,
            reviewerRemarks: true,
            reviewedAt: true,
            updatedAt: true,
            description: true,
          },
        }),
        prisma.criterionSubmission.findMany({
          where: { academicYear },
          select: {
            id: true,
            departmentId: true,
            criterionCode: true,
            isSubmitted: true,
            reviewStatus: true,
            reviewerRemarks: true,
            reviewedAt: true,
            updatedAt: true,
            description: true,
          },
        }),
      ]);

    const submissions = mergeTempAndMain(tempSubs, mainSubs);
    const allMergedSubs = mergeTempAndMain(allTempSubs, allMainSubs);

    const departmentStatusList = departments.map((dept) => {
      const deptSubs = allMergedSubs.filter((s) => s.departmentId === dept.id);

      const statuses = {};
      deptSubs.forEach((sub) => {
        statuses[sub.criterionCode] = formatSubmissionStatus(sub);
      });

      const legacyFields = {};
      LEGACY_CODES.forEach((code) => {
        const key = `sub${code.replace(/\./g, "")}`;
        const found = deptSubs.find((s) => s.criterionCode === code);
        legacyFields[key] = formatSubmissionStatus(found);
      });

      return {
        departmentId: dept.id,
        departmentName: dept.name,
        departmentCode: dept.code,
        schoolName: dept.school?.name,
        statuses,
        ...legacyFields,
      };
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      data: submissions,
      departments: departmentStatusList,
    });
  } catch (error) {
    console.error("Error getting criterion submissions:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to fetch criterion submissions",
      error: error.message,
    });
  }
};

// POST /api/criterion/save
// Saves drafts and department submissions ONLY to temporary staging table until Admin approves.
const saveSubmission = async (req, res) => {
  try {
    const {
      departmentId,
      criterionCode,
      academicYear = "2024-25",
      description,
      supportingDoc,
      additionalFiles,
      isSubmitted = false,
    } = req.body;

    if (!departmentId || !criterionCode) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "departmentId and criterionCode are required",
      });
    }

    const deptId = parseInt(departmentId, 10);

    const tempSubmission = await prisma.tempCriterionSubmission.upsert({
      where: {
        departmentId_criterionCode_academicYear: {
          departmentId: deptId,
          criterionCode,
          academicYear,
        },
      },
      update: {
        description,
        supportingDoc: supportingDoc || null,
        additionalFiles: additionalFiles || [],
        isSubmitted: Boolean(isSubmitted),
        reviewStatus: "PENDING",
        reviewerRemarks: null,
        reviewedBy: null,
        reviewedAt: null,
        updatedAt: new Date(),
      },
      create: {
        departmentId: deptId,
        criterionCode,
        academicYear,
        description,
        supportingDoc: supportingDoc || null,
        additionalFiles: additionalFiles || [],
        isSubmitted: Boolean(isSubmitted),
        reviewStatus: "PENDING",
      },
      include: {
        department: {
          select: { id: true, name: true, code: true },
        },
      },
    });

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: isSubmitted
        ? "Submitted to IQAC staging queue for verification"
        : "Draft saved in staging",
      data: { ...tempSubmission, source: "TEMP" },
    });
  } catch (error) {
    console.error("Error saving criterion submission:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to save criterion submission",
      error: error.message,
    });
  }
};

// Shared helper to process Approve (Temp -> Main) or Reject (Delete files + stay in Temp)
const processReviewForIds = async (ids, reviewStatus, reviewerRemarks, adminId) => {
  const tempItems = await prisma.tempCriterionSubmission.findMany({
    where: { id: { in: ids } },
  });

  if (tempItems.length === 0) {
    // Fallback if admin is reviewing an already-approved main record
    const result = await prisma.criterionSubmission.updateMany({
      where: { id: { in: ids } },
      data: {
        reviewStatus,
        reviewerRemarks: reviewerRemarks?.trim() || null,
        reviewedBy: adminId || null,
        reviewedAt: new Date(),
      },
    });
    return result.count;
  }

  if (reviewStatus === "APPROVED") {
    await prisma.$transaction(async (tx) => {
      for (const item of tempItems) {
        await tx.criterionSubmission.upsert({
          where: {
            departmentId_criterionCode_academicYear: {
              departmentId: item.departmentId,
              criterionCode: item.criterionCode,
              academicYear: item.academicYear,
            },
          },
          update: {
            description: item.description,
            supportingDoc: item.supportingDoc,
            additionalFiles: item.additionalFiles,
            isSubmitted: true,
            reviewStatus: "APPROVED",
            reviewerRemarks: reviewerRemarks?.trim() || null,
            reviewedBy: adminId || null,
            reviewedAt: new Date(),
          },
          create: {
            departmentId: item.departmentId,
            criterionCode: item.criterionCode,
            academicYear: item.academicYear,
            description: item.description,
            supportingDoc: item.supportingDoc,
            additionalFiles: item.additionalFiles,
            isSubmitted: true,
            reviewStatus: "APPROVED",
            reviewerRemarks: reviewerRemarks?.trim() || null,
            reviewedBy: adminId || null,
            reviewedAt: new Date(),
          },
        });
      }

      await tx.tempCriterionSubmission.deleteMany({
        where: { id: { in: tempItems.map((t) => t.id) } },
      });
    });

    return tempItems.length;
  }

  if (reviewStatus === "REVISION_REQUIRED") {
    // Delete uploaded files for rejected temporary submissions
    await Promise.all(tempItems.map((item) => deleteSubmissionFiles(item)));

    await prisma.tempCriterionSubmission.updateMany({
      where: { id: { in: tempItems.map((t) => t.id) } },
      data: {
        reviewStatus: "REVISION_REQUIRED",
        reviewerRemarks: reviewerRemarks?.trim() || null,
        reviewedBy: adminId || null,
        reviewedAt: new Date(),
        isSubmitted: false,
        supportingDoc: null,
        additionalFiles: [],
      },
    });

    return tempItems.length;
  }

  await prisma.tempCriterionSubmission.updateMany({
    where: { id: { in: tempItems.map((t) => t.id) } },
    data: {
      reviewStatus: "PENDING",
      reviewerRemarks: reviewerRemarks?.trim() || null,
      reviewedBy: adminId || null,
      reviewedAt: new Date(),
    },
  });
  return tempItems.length;
};

// PUT /api/criterion/review/:id
const reviewSubmission = async (req, res) => {
  try {
    const submissionId = parseInt(req.params.id, 10);
    const { reviewStatus, reviewerRemarks } = req.body;

    if (isNaN(submissionId)) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "Valid submission ID is required",
      });
    }

    const allowedStatuses = ["APPROVED", "REVISION_REQUIRED", "PENDING"];
    if (!allowedStatuses.includes(reviewStatus)) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "reviewStatus must be APPROVED, REVISION_REQUIRED, or PENDING",
      });
    }

    if (reviewStatus === "REVISION_REQUIRED" && !reviewerRemarks?.trim()) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "Please provide remarks when requesting a revision",
      });
    }

    const count = await processReviewForIds(
      [submissionId],
      reviewStatus,
      reviewerRemarks,
      req.user?.id
    );

    if (count === 0) {
      return res.status(httpstatusConstant.NOT_FOUND).json({
        success: false,
        message: "Submission not found",
      });
    }

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message:
        reviewStatus === "APPROVED"
          ? "Submission approved and saved to main database"
          : reviewStatus === "REVISION_REQUIRED"
          ? "Submission rejected — uploaded files deleted & revision requested"
          : "Review status reset to pending",
      data: { count },
    });
  } catch (error) {
    console.error("Error reviewing criterion submission:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update review status",
      error: error.message,
    });
  }
};

// PUT /api/criterion/review-group
const reviewSubmissionGroup = async (req, res) => {
  try {
    const { submissionIds, reviewStatus, reviewerRemarks } = req.body;

    if (!Array.isArray(submissionIds) || submissionIds.length === 0) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "submissionIds array is required",
      });
    }

    const ids = submissionIds
      .map((id) => parseInt(id, 10))
      .filter((id) => !isNaN(id));

    if (ids.length === 0) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "No valid submission IDs provided",
      });
    }

    const allowedStatuses = ["APPROVED", "REVISION_REQUIRED", "PENDING"];
    if (!allowedStatuses.includes(reviewStatus)) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "reviewStatus must be APPROVED, REVISION_REQUIRED, or PENDING",
      });
    }

    if (reviewStatus === "REVISION_REQUIRED" && !reviewerRemarks?.trim()) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "Please provide remarks when requesting a revision",
      });
    }

    const count = await processReviewForIds(
      ids,
      reviewStatus,
      reviewerRemarks,
      req.user?.id
    );

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message:
        reviewStatus === "APPROVED"
          ? `Approved ${count} submission(s) and saved to main database`
          : reviewStatus === "REVISION_REQUIRED"
          ? `Rejected ${count} submission(s) — uploaded files deleted & revision requested`
          : "Review status reset to pending",
      data: { count },
    });
  } catch (error) {
    console.error("Error reviewing submission group:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to update group review status",
      error: error.message,
    });
  }
};

module.exports = {
  getSubmissions,
  saveSubmission,
  reviewSubmission,
  reviewSubmissionGroup,
};
