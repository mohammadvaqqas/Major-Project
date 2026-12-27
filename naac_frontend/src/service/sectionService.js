import Request from "@/config/apiConfig";

const getAllSections = async () =>
  Request({
    url: "sections",
    method: "GET",
  });

const createSection = async (data) =>
  Request({
    url: "sections",
    method: "POST",
    data,
  });

const updateSection = async (id, data) =>
  Request({
    url: `sections/${id}`,
    method: "PUT",
    data,
  });

const getSectionDependencies = async (id) =>
  Request({
    url: `sections/${id}/dependencies`,
    method: "GET",
  });

const deleteSection = async (id, password) =>
  Request({
    url: `sections/${id}`,
    method: "DELETE",
    data: { password },
  });

const SectionService = {
  getAllSections,
  createSection,
  updateSection,
  getSectionDependencies,
  deleteSection,
};

export default SectionService;
