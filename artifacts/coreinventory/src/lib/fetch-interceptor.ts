/**
 * Global fetch interceptor to automatically attach the JWT token
 * to all API requests and handle 401 Unauthorized redirects.
 */
const originalFetch = window.fetch;

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const token = localStorage.getItem("token");
  const newInit: RequestInit = { ...init };

  // Use new Headers() to correctly handle Headers instances, plain objects,
  // and arrays — spreading a Headers instance gives {}, losing all headers.
  const headers = new Headers(newInit.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  newInit.headers = headers;

  const response = await originalFetch(input, newInit);

  if (response.status === 401) {
    const currentPath = window.location.pathname;
    if (currentPath !== "/login" && currentPath !== "/register") {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
  }

  return response;
};
