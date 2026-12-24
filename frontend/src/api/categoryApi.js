import api from "./api";

const categoryApi = {
  getAll: async () => {
    const response = await api.get("/categories");
    return response.data;
  },
};

export default categoryApi;
