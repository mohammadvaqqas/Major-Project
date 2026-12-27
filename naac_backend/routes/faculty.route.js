const Router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const {
  getAllFaculty,
  createFaculty,
  updateFaculty,
  deleteFaculty,
} = require("../controller/faculty.controller");

Router.use(verifyToken);

Router.get("/", getAllFaculty);
Router.post("/", createFaculty);
Router.put("/:id", updateFaculty);
Router.delete("/:id", deleteFaculty);

module.exports = Router;
