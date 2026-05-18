// Shared login helper for the staff-facing web pages (admin, kitchen).
// Stores the JWT in localStorage and exposes authFetch() which adds the
// Authorization header. If the token is missing or rejected, it shows a
// blocking login overlay.
const API = "http://localhost:5000";
const TOKEN_KEY = "restaurant_qr_token";
const ROLE_KEY = "restaurant_qr_role";

export function getToken() { return localStorage.getItem(TOKEN_KEY); }
export function getRole()  { return localStorage.getItem(ROLE_KEY); }
export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  showLogin();
}

export async function authFetch(path, options = {}) {
  const token = getToken();
  if (!token) {
    showLogin();
    throw new Error("not authenticated");
  }
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      "Authorization": `Bearer ${token}`,
    },
  });
  if (res.status === 401 || res.status === 403) {
    logout();
    throw new Error("authentication rejected");
  }
  return res;
}

export function showLogin({ requiredRole } = {}) {
  if (document.getElementById("login-overlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "login-overlay";
  overlay.innerHTML = `
    <form id="login-form">
      <h2>Sign in</h2>
      <p id="login-error"></p>
      <input name="username" placeholder="Username" autocomplete="username" required />
      <input name="password" type="password" placeholder="Password" autocomplete="current-password" required />
      <button type="submit">Sign in</button>
    </form>
  `;
  document.body.appendChild(overlay);

  const style = document.createElement("style");
  style.textContent = `
    #login-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,0.6);
      display: flex; align-items: center; justify-content: center;
      z-index: 9999;
    }
    #login-form {
      background: white; padding: 2rem; border-radius: 8px;
      width: 320px; max-width: 90vw;
      display: flex; flex-direction: column; gap: 0.6rem;
      color: #222;
    }
    #login-form input {
      padding: 0.6rem; border: 1px solid #ccc; border-radius: 4px;
    }
    #login-form button {
      padding: 0.7rem; background: #c0392b; color: white;
      border: none; border-radius: 4px; cursor: pointer;
    }
    #login-error { color: #c0392b; margin: 0; min-height: 1.2em; }
  `;
  document.head.appendChild(style);

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const errorEl = document.getElementById("login-error");
    errorEl.textContent = "";
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: fd.get("username"), password: fd.get("password") }),
      });
      if (!res.ok) {
        errorEl.textContent = "Invalid credentials";
        return;
      }
      const data = await res.json();
      if (requiredRole && data.role !== requiredRole) {
        errorEl.textContent = `Requires role: ${requiredRole}`;
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(ROLE_KEY, data.role);
      overlay.remove();
      window.dispatchEvent(new CustomEvent("auth:login", { detail: data }));
    } catch (err) {
      errorEl.textContent = "Network error";
    }
  });
}

export function ensureAuth({ requiredRole } = {}) {
  if (!getToken() || (requiredRole && getRole() !== requiredRole)) {
    showLogin({ requiredRole });
    return false;
  }
  return true;
}
