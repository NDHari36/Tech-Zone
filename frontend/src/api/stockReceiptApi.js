import api from "./api";

const stockReceiptApi = {
  getProducts: async () => {
    const response = await api.get("/stock-receipts/products");
    return response.data;
  },
  getAll: async () => {
    const response = await api.get("/stock-receipts");
    return response.data;
  },
  getById: async (id) => {
    const response = await api.get(`/stock-receipts/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await api.post("/stock-receipts", data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await api.patch(`/stock-receipts/${id}`, data);
    return response.data;
  },
  complete: async (id) => {
    const response = await api.post(`/stock-receipts/${id}/complete`);
    return response.data;
  },
  cancel: async (id) => {
    const response = await api.post(`/stock-receipts/${id}/cancel`);
    return response.data;
  },
};

export default stockReceiptApi;
