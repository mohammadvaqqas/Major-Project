import store from "@/redux/store";
import { logout } from "@/redux/slices/authSlice";
import toast from "react-hot-toast";
import axios from "axios";

const Request = async (httpOptions) => {
  const token = localStorage.getItem("access_token");
  if (!httpOptions.exact) {
    httpOptions.url = import.meta.env.VITE_API_URL + "/" + httpOptions.url;
  }
  httpOptions.headers = {
    "Content-Type": httpOptions.files
      ? "multipart/form-data"
      : "application/json",
    Accept: "application/json",
    ...httpOptions.headers,
  };
  if (token && httpOptions.secure !== false) {
    httpOptions.headers.Authorization = `Bearer ${token}`;
  }

  const handleRequestErrors = (error) => {
    if (error.response) {
      const { status, data } = error?.response;
      if (
        status === 401 &&
        !httpOptions.skipAuthRedirect &&
        data?.code !== "INVALID_CONFIRMATION_PASSWORD"
      ) {
        store.dispatch(logout());
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        window.location.replace("/login");
      } else if (status === 403) {
        toast.error(data?.message || "Access denied");
      } else if (status == 413) {
        toast.error("File size exceeds the limit");
      }
    } else if (error.request) {
      console.log("error request", error.request);
    } else {
      console.log("error message", error.message);
    }
  };

  return axios(httpOptions)
    .then((response) => response)
    .catch((error) => {
      handleRequestErrors(error);
      throw error?.response;
    });
};

export default Request;