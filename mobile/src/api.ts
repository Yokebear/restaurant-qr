// API base URL — picked automatically based on platform:
// - Web preview / iOS simulator: localhost
// - Android emulator: 10.0.2.2 (special alias the emulator uses for the host machine)
// - Physical phone: set EXPO_PUBLIC_API_BASE in your shell, e.g.
//     $env:EXPO_PUBLIC_API_BASE = "http://192.168.1.15:5000"
import { Platform } from "react-native";

const DEFAULT_BASE = Platform.OS === "android" ? "http://10.0.2.2:5000" : "http://localhost:5000";
export const API_BASE = process.env.EXPO_PUBLIC_API_BASE || DEFAULT_BASE;

export type MenuItem = {
  id: number;
  name: string;
  price: number;
  category_id: number;
  category_name: string;
  image_url: string | null;
  is_available: boolean;
};

export type Category = {
  id: number;
  name: string;
  display_order: number;
};

export type Order = {
  id: number;
  table_number: number;
  status: "pending" | "cooking" | "served" | "paid" | "cancelled";
  total_price: number;
  created_at: string;
};

export type LoginResult = {
  token: string;
  user_id: number;
  username: string;
  role: "admin" | "staff";
};

let authToken: string | null = null;
export function setToken(token: string | null) { authToken = token; }
export function getToken() { return authToken; }

function authHeaders(): Record<string, string> {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

async function request(path: string, init: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(init.headers || {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    authToken = null;
    throw new Error("Authentication required");
  }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  // DELETE responses still return JSON in this API; if they didn't we'd guard here.
  return res.json();
}

export async function login(username: string, password: string): Promise<LoginResult> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error("Login failed");
  const data: LoginResult = await res.json();
  authToken = data.token;
  return data;
}

export function fetchMenu(): Promise<MenuItem[]> {
  return request("/menu");
}

export function fetchOrders(): Promise<Order[]> {
  return request("/admin/orders");
}

export function updateOrderStatus(orderId: number, status: Order["status"]) {
  return request(`/order/${orderId}/status`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

// ----- Admin menu management -----

export function fetchAdminMenu(): Promise<MenuItem[]> {
  return request("/admin/menu");
}

export function fetchCategories(): Promise<Category[]> {
  return request("/admin/categories");
}

export type MenuItemInput = {
  name: string;
  price: number;
  category_id: number;
  image_url: string | null;
  is_available: boolean;
};

export function createMenuItem(payload: MenuItemInput) {
  return request("/admin/menu", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateMenuItem(id: number, payload: MenuItemInput) {
  return request(`/admin/menu/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteMenuItem(id: number) {
  return request(`/admin/menu/${id}`, { method: "DELETE" });
}

// ----- Tables / QR codes -----

export type Table = {
  id: number;
  table_number: number;
  seats: number;
  qr_code: string | null;
};

export type TableQR = {
  table_id: number;
  table_number: number;
  url: string;
  data_url: string;
};

export function fetchTables(): Promise<Table[]> {
  return request("/admin/tables");
}

export function fetchTableQR(tableId: number, base?: string): Promise<TableQR> {
  const q = base ? `?base=${encodeURIComponent(base)}` : "";
  return request(`/admin/tables/${tableId}/qr${q}`);
}
