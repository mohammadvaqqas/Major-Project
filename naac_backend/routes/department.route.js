const Router = require("express").Router();
const { verifyToken, authenticateAdmin } = require("../middleware/auth.middleware");
const {
  getAllDepartments,
  createDepartment,
  updateDepartment,
  getDepartmentDependencies,
  deleteDepartment,
} = require("../controller/department.controller");

Router.get("/", verifyToken, getAllDepartments);
Router.get("/:id/dependencies", authenticateAdmin, getDepartmentDependencies);
Router.post("/", authenticateAdmin, createDepartment);
Router.put("/:id", authenticateAdmin, updateDepartment);
Router.delete("/:id", authenticateAdmin, deleteDepartment);

module.exports = Router;
