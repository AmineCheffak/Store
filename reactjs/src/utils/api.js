import axios from "axios";
import Cookies from "js-cookie";

const api = axios.create({
    baseURL: "/api",
});

api.interceptors.request.use((config) => {
    const token = Cookies.get("token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export function getApiErrorMessage(error) {
    const responseData = error.response?.data;
    const backendErrors = responseData?.errors;
    const errorMessages = Array.isArray(backendErrors)
        ? backendErrors.map((item) => item?.message).filter(Boolean).join(", ")
        : "";

    return errorMessages || responseData?.message || error.message || "Request failed";
}

export default api;
