import axios from "axios";

// Shared backend client. NEXT_PUBLIC_API_URL can override the local development URL.
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1",
  timeout: 10_000,
  // Include browser cookies when the backend uses cookie-based authentication.
  withCredentials: true,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

export async function getApiData<T>(path: string): Promise<T> {
  const { data } = await api.get<T>(path);
  return data;
}

export async function getApiDataOrNull<T>(path: string): Promise<T | null> {
  try {
    return await getApiData<T>(path);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}
