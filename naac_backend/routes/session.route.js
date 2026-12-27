const Router = require("express").Router();
const { verifyToken, authenticateAdmin } = require("../middleware/auth.middleware");
const {
  getSessions,
  createSession,
  activateSession,
} = require("../controller/session.controller");

Router.get("/", verifyToken, getSessions);
Router.post("/", authenticateAdmin, createSession);
Router.put("/:id/activate", authenticateAdmin, activateSession);

module.exports = Router;
