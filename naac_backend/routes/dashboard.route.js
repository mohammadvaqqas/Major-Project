const Router = require("express").Router();
const { verifyToken, authenticateAdmin } = require("../middleware/auth.middleware");
const {
  getDashboardMetrics,
  updateCriterionScore,
} = require("../controller/dashboard.controller");

Router.get("/metrics", verifyToken, getDashboardMetrics);
Router.put("/criteria/:id", authenticateAdmin, updateCriterionScore);

module.exports = Router;
