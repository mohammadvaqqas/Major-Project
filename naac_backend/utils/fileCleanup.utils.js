const fs = require("fs");
const path = require("path");
const cloudinary = require("../config/cloudinary.config");

const UPLOADS_ROOT = path.resolve(__dirname, "..", "uploads");

const collectFileObjects = (value, out = []) => {
  if (!value) return out;
  if (Array.isArray(value)) {
    value.forEach((item) => collectFileObjects(item, out));
    return out;
  }
  if (typeof value === "object") {
    if (value.url || value.publicId) {
      out.push(value);
    }
    if (value.file) collectFileObjects(value.file, out);
    if (value.doc) collectFileObjects(value.doc, out);
    if (value.documents && typeof value.documents === "object") {
      Object.values(value.documents).forEach((d) => collectFileObjects(d, out));
    }
  }
  return out;
};

const deleteStoredFile = async (fileObj) => {
  if (!fileObj || typeof fileObj !== "object") return;

  try {
    const url = String(fileObj.url || "");
    const publicId = fileObj.publicId ? String(fileObj.publicId) : "";

    // 1. Cloudinary file
    if (url.includes("res.cloudinary.com") && publicId) {
      await cloudinary.uploader.destroy(publicId).catch(() => {});
      return;
    }

    // 2. Local disk file inside uploads/
    let relativePath = publicId;
    if (!relativePath && url.includes("/uploads/")) {
      relativePath = url.split("/uploads/")[1];
    }

    if (relativePath) {
      const targetPath = path.resolve(UPLOADS_ROOT, relativePath);
      if (targetPath.startsWith(UPLOADS_ROOT + path.sep)) {
        await fs.promises.unlink(targetPath).catch(() => {});
      }
    }
  } catch (err) {
    console.warn("File cleanup warning:", err.message);
  }
};

const deleteSubmissionFiles = async (submission) => {
  if (!submission) return;
  const files = [
    ...collectFileObjects(submission.supportingDoc),
    ...collectFileObjects(submission.additionalFiles),
  ];
  await Promise.all(files.map((f) => deleteStoredFile(f)));
};

module.exports = {
  deleteStoredFile,
  deleteSubmissionFiles,
};
