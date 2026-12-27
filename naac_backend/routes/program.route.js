const Router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const {
  getAllPrograms,
  createProgram,
  updateProgram,
  deleteProgram,
} = require("../controller/program.controller");

Router.use(verifyToken);

Router.get("/", getAllPrograms);
Router.post("/", createProgram);
Router.put("/:id", updateProgram);
Router.delete("/:id", deleteProgram);

module.exports = Router;
