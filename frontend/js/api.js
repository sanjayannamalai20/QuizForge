// Render Backend API URL
const API_BASE = "https://YOUR-RENDER-URL.onrender.com/api";

/**
 * Common API request handler
 */
async function fetchAPI(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  const config = {
    ...options,
    headers,
    credentials: "include",
  };

  try {
    const response = await fetch(url, config);
    const result = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        const isAuthPage = window.location.pathname.includes("login.html");

        if (!isAuthPage) {
          const isAdmin = window.location.pathname.includes("/admin/");

          window.location.href = isAdmin
            ? "/admin/login.html"
            : "/student/login.html";
        }
      }

      const errorMsg =
        result.message ||
        (result.errors && result.errors.length > 0
          ? result.errors[0].message || result.errors[0]
          : "Request failed");

      throw new Error(errorMsg);
    }

    return result;
  } catch (err) {
    throw err;
  }
}

const api = {
  get: (endpoint) => fetchAPI(endpoint, { method: "GET" }),

  post: (endpoint, body) =>
    fetchAPI(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  put: (endpoint, body) =>
    fetchAPI(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  patch: (endpoint, body) =>
    fetchAPI(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  delete: (endpoint) => fetchAPI(endpoint, { method: "DELETE" }),
};
