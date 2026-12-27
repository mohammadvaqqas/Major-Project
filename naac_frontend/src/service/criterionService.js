import Request from "@/config/apiConfig";

const getSubmissions = async (params) => {
  const query = new URLSearchParams(params).toString();
  return Request({
    url: `criterion/submissions${query ? `?${query}` : ""}`,
    method: "GET",
  });
};

const saveSubmission = async (data) =>
  Request({
    url: "criterion/save",
    method: "POST",
    data,
  });

const reviewSubmission = async (id, data) =>
  Request({
    url: `criterion/review/${id}`,
    method: "PUT",
    data,
  });

const reviewSubmissionGroup = async (data) =>
  Request({
    url: "criterion/review-group",
    method: "PUT",
    data,
  });

const CriterionService = {
  getSubmissions,
  saveSubmission,
  reviewSubmission,
  reviewSubmissionGroup,
};

export default CriterionService;
