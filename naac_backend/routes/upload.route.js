const Router = require("express").Router();
const { verifyToken } = require("../middleware/auth.middleware");
const { upload, handleMulterError } = require("../middleware/multer.middleware");
const {
  uploadSingleFile,
  uploadMultipleFiles,
} = require("../controller/upload.controller");

Router.use(verifyToken);

Router.post("/", upload.single("file"), handleMulterError, uploadSingleFile);
Router.post(
  "/multiple",
  upload.array("files", 10),
  handleMulterError,
  uploadMultipleFiles
);

module.exports = Router;
