const Router = require("express").Router();
const { verifyToken, authenticateAdmin } = require("../middleware/auth.middleware");
const {
  getAllSchools,
  createSchool,
  updateSchool,
  getSchoolDependencies,
  deleteSchool,
} = require("../controller/school.controller");

Router.get("/", verifyToken, getAllSchools);
Router.get("/:id/dependencies", authenticateAdmin, getSchoolDependencies);
Router.post("/", authenticateAdmin, createSchool);
Router.put("/:id", authenticateAdmin, updateSchool);
Router.delete("/:id", authenticateAdmin, deleteSchool);

module.exports = Router;
