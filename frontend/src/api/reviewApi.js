import api from "./api";

const reviewApi = {
  getForManagement: async (params, signal) => {
    const response = await api.get("/reviews", { params, signal });
    return response.data;
  },

  setVisibility: async (id, isVisible) => {
    const response = await api.patch(`/reviews/${id}/visibility`, {
      is_visible: isVisible,
    });
    return response.data;
  },
};

export default reviewApi;
