import Request from "@/config/apiConfig";

const getAllDepartments = async (schoolId) =>
  Request({
    url: `departments${schoolId ? `?schoolId=${schoolId}` : ""}`,
    method: "GET",
  });

const createDepartment = async (data) =>
  Request({
    url: "departments",
    method: "POST",
    data,
  });

const updateDepartment = async (id, data) =>
  Request({
    url: `departments/${id}`,
    method: "PUT",
    data,
  });

const getDepartmentDependencies = async (id) =>
  Request({
    url: `departments/${id}/dependencies`,
    method: "GET",
  });

const deleteDepartment = async (id, password) =>
  Request({
    url: `departments/${id}`,
    method: "DELETE",
    data: { password },
  });

const DepartmentService = {
  getAllDepartments,
  createDepartment,
  updateDepartment,
  getDepartmentDependencies,
  deleteDepartment,
};

export default DepartmentService;
