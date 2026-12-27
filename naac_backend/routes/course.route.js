const Router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const {
  getAllCourses,
  createCourse,
  updateCourse,
  deleteCourse,
} = require("../controller/course.controller");

Router.use(verifyToken);

Router.get("/", getAllCourses);
Router.post("/", createCourse);
Router.put("/:id", updateCourse);
Router.delete("/:id", deleteCourse);

module.exports = Router;
