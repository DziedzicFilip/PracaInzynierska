import apiClient from "./apiClient";

export const createCrudService = (endpoint, keyFields = ["id"]) => {
  const itemPath = (item) =>
    keyFields.map((field) => encodeURIComponent(item[field])).join("/");

  return {
    getAll: (config) => apiClient.get(endpoint, config),
    create: (data) => apiClient.post(endpoint, data),
    update: (item, data) => apiClient.put(`${endpoint}/${itemPath(item)}`, data),
    remove: (item) => apiClient.delete(`${endpoint}/${itemPath(item)}`),
  };
};
