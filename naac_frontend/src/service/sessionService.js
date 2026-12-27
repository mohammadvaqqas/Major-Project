import Request from "@/config/apiConfig";

const getSessions = async () =>
  Request({
    url: "sessions",
    method: "GET",
  });

const createSession = async (payload) =>
  Request({
    url: "sessions",
    method: "POST",
    data: payload,
  });

const activateSession = async (id) =>
  Request({
    url: `sessions/${id}/activate`,
    method: "PUT",
  });

const SessionService = {
  getSessions,
  createSession,
  activateSession,
};

export default SessionService;
