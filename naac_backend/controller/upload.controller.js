const fs = require("fs");
const path = require("path");
const cloudinary = require("../config/cloudinary.config");
const httpstatusConstant = require("../constant/httpstatus.constant");

const formatFileSize = (bytes) => {
  if (!bytes || isNaN(bytes)) return "0.00 MB";
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const uploadBufferToCloudinary = (file, folder = "naac_documents") => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          name: file.originalname,
          size: formatFileSize(file.size),
          url: result.secure_url,
          publicId: result.public_id,
          mimeType: file.mimetype,
        });
      }
    );

    stream.end(file.buffer);
  });
};

const saveBufferLocally = async (file, req, folder = "naac_documents") => {
  const safeFolder = String(folder).replace(/[^a-zA-Z0-9/_-]/g, "");
  const uploadDir = path.join(__dirname, "..", "uploads", safeFolder);
  await fs.promises.mkdir(uploadDir, { recursive: true });

  const ext = path.extname(file.originalname);
  const baseName = path
    .basename(file.originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  const uniqueName = `${Date.now()}_${baseName}${ext}`;
  const fullPath = path.join(uploadDir, uniqueName);

  await fs.promises.writeFile(fullPath, file.buffer);

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const relativePath = safeFolder ? `${safeFolder}/${uniqueName}` : uniqueName;

  return {
    name: file.originalname,
    size: formatFileSize(file.size),
    url: `${baseUrl}/uploads/${relativePath}`,
    publicId: relativePath,
    mimeType: file.mimetype,
  };
};

const storeFile = async (file, req, folder) => {
  if (isCloudinaryConfigured()) {
    return uploadBufferToCloudinary(file, folder);
  }
  return saveBufferLocally(file, req, folder);
};

// POST /api/upload
const uploadSingleFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "No file provided",
      });
    }

    const folder = req.body?.folder || "naac_documents";
    const uploaded = await storeFile(req.file, req, folder);

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: "File uploaded successfully",
      data: uploaded,
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to upload file",
      error: error.message,
    });
  }
};

// POST /api/upload/multiple
const uploadMultipleFiles = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(httpstatusConstant.BAD_REQUEST).json({
        success: false,
        message: "No files provided",
      });
    }

    const folder = req.body?.folder || "naac_documents";
    const uploadedList = await Promise.all(
      req.files.map((file) => storeFile(file, req, folder))
    );

    return res.status(httpstatusConstant.OK).json({
      success: true,
      message: `${uploadedList.length} file(s) uploaded successfully`,
      data: uploadedList,
    });
  } catch (error) {
    console.error("Error uploading multiple files:", error);
    return res.status(httpstatusConstant.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Failed to upload files",
      error: error.message,
    });
  }
};

module.exports = {
  uploadSingleFile,
  uploadMultipleFiles,
};
