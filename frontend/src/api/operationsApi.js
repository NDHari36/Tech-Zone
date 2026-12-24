import api from "./api";

const operationsApi = {
  getOverview: async (signal) => {
    const response = await api.get("/operations/overview", { signal });
    return response.data;
  },

  getAuditLogs: async (params, signal) => {
    const response = await api.get("/operations/audit-logs", {
      params,
      signal,
    });
    return response.data;
  },
};

export default operationsApi;
