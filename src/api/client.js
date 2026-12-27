import axios from "axios";

const baseURL = import.meta.env.DEV
  ? "/api"
  : `${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api`;

const api = axios.create({
  baseURL,
  withCredentials: true, // send cookies with every request (Better Auth sessions)
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Do NOT auto-redirect on 401 — guest users handle auth inline via AuthModal / guestStore.
    return Promise.reject(error);
  }
);

export default api;
