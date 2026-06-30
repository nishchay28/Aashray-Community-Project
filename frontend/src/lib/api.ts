const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function getAuthToken() {
  return localStorage.getItem("aashray:token");
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("aashray:token", token);
  } else {
    localStorage.removeItem("aashray:token");
  }
}

export function getUserSession() {
  const user = localStorage.getItem("aashray:user");
  return user ? JSON.parse(user) : null;
}

export function setUserSession(user: any) {
  if (user) {
    localStorage.setItem("aashray:user", JSON.stringify(user));
  } else {
    localStorage.removeItem("aashray:user");
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    setAuthToken(null);
    setUserSession(null);
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new Error("Unauthorized: Please log in again.");
  }

  const contentType = response.headers.get("content-type");
  const isJson = contentType && contentType.includes("application/json");
  const data = isJson ? await response.json().catch(() => ({})) : await response.text();

  if (!response.ok) {
    const errorMsg = typeof data === "object" && data !== null ? data.message || data.errors?.[0]?.message : data;
    throw new Error(errorMsg || `API error (${response.status})`);
  }

  return data as T;
}
