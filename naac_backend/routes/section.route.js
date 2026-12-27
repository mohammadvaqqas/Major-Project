const Router = require("express").Router();
const { verifyToken, authenticateAdmin } = require("../middleware/auth.middleware");
const {
  getAllSections,
  createSection,
  updateSection,
  getSectionDependencies,
  deleteSection,
} = require("../controller/section.controller");

Router.get("/", verifyToken, getAllSections);
Router.get("/:id/dependencies", authenticateAdmin, getSectionDependencies);
Router.post("/", authenticateAdmin, createSection);
Router.put("/:id", authenticateAdmin, updateSection);
Router.delete("/:id", authenticateAdmin, deleteSection);

module.exports = Router;
