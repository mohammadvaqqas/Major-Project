const Router = require("express").Router();
const { verifyToken, authenticateAdmin } = require("../middleware/auth.middleware");
const {
  getSubmissions,
  saveSubmission,
  reviewSubmission,
  reviewSubmissionGroup,
} = require("../controller/criterion.controller");

Router.use(verifyToken);

Router.get("/submissions", getSubmissions);
Router.post("/save", saveSubmission);
Router.put("/review-group", authenticateAdmin, reviewSubmissionGroup);
Router.put("/review/:id", authenticateAdmin, reviewSubmission);

module.exports = Router;
