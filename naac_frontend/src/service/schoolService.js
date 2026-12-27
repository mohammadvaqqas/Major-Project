import Request from "@/config/apiConfig";

const getAllSchools = async () =>
  Request({
    url: "schools",
    method: "GET",
  });

const createSchool = async (data) =>
  Request({
    url: "schools",
    method: "POST",
    data,
  });

const updateSchool = async (id, data) =>
  Request({
    url: `schools/${id}`,
    method: "PUT",
    data,
  });

const getSchoolDependencies = async (id) =>
  Request({
    url: `schools/${id}/dependencies`,
    method: "GET",
  });

const deleteSchool = async (id, password) =>
  Request({
    url: `schools/${id}`,
    method: "DELETE",
    data: { password },
  });

const SchoolService = {
  getAllSchools,
  createSchool,
  updateSchool,
  getSchoolDependencies,
  deleteSchool,
};

export default SchoolService;
