import axios, { AxiosHeaders } from "axios";
import { clearAuth, getAuth } from "@/services/authStorage";

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8080",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

http.interceptors.request.use((config) => {
  const token = getAuth()?.token;
  const headers = config.headers;

  if (typeof headers?.set === "function") {
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    } else if (typeof headers.delete === "function") {
      headers.delete("Authorization");
    }

    return config;
  }

  const nextHeaders = new AxiosHeaders(headers);

  if (token) {
    nextHeaders.set("Authorization", `Bearer ${token}`);
  } else {
    nextHeaders.delete("Authorization");
  }

  config.headers = nextHeaders;

  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearAuth();
    }

    return Promise.reject(error);
  }
);
