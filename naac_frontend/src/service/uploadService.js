import Request from "@/config/apiConfig";

const uploadFile = async (file, folder = "naac_documents") => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("folder", folder);

  return Request({
    url: "upload",
    method: "POST",
    data: formData,
    files: true,
  });
};

const uploadMultipleFiles = async (files, folder = "naac_documents") => {
  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append("files", file);
  });
  formData.append("folder", folder);

  return Request({
    url: "upload/multiple",
    method: "POST",
    data: formData,
    files: true,
  });
};

const UploadService = {
  uploadFile,
  uploadMultipleFiles,
};

export default UploadService;
