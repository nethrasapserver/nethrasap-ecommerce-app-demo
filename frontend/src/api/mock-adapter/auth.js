/* Mock auth — login/signup/me/logout backed by localStorage.
 *
 * Sessions live under `nethrasap.mock.v1.session` and the JWT-like access
 * token is mirrored to `localStorage["nethrasap.token"]` so the existing
 * fetch wrapper (lib/api.js) keeps working unchanged.
 */

import * as store from "@/data/mocks/storage";
import { DEMO_USERS, DEMO_PASSWORD } from "@/data/mocks/users";
import { withLatency, withError, makeToken } from "./_util";

const TOKEN_KEY = "nethrasap.token";
const REFRESH_KEY = "nethrasap.refresh";

function setBrowserToken(token) {
  if (typeof window === "undefined") return;
  if (token) {
    window.NETHRA_TOKEN = token;
    try { window.localStorage.setItem(TOKEN_KEY, token); } catch (_) {}
  } else {
    delete window.NETHRA_TOKEN;
    try { window.localStorage.removeItem(TOKEN_KEY); } catch (_) {}
  }
}

function persistSession(user) {
  const access_token = makeToken("access");
  const refresh_token = makeToken("refresh");
  store.set("session", {
    user_id: user.id,
    role: user.role,
    email: user.email,
    token: access_token,
    refresh: refresh_token,
    expires: Date.now() + 60 * 60 * 1000,
  });
  setBrowserToken(access_token);
  try { window.localStorage.setItem(REFRESH_KEY, refresh_token); } catch (_) {}
  return { access_token, refresh_token, user };
}

function findUser(email) {
  const seedMatch = DEMO_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (seedMatch) return seedMatch;
  const customs = store.get("users", []) || [];
  return customs.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
}

export async function login({ email, password }) {
  const user = findUser(email);
  if (!user) return withError("Invalid email or password", 401);
  // Seed accounts use DEMO_PASSWORD; custom signups store their own password.
  const expected = user.__password || DEMO_PASSWORD;
  if (password !== expected) return withError("Invalid email or password", 401);
  if (user.status === "suspended") return withError("Account suspended", 403);
  return withLatency(persistSession(user));
}

export async function signup({ email, password, role, name, phone }) {
  if (!email || !password) return withError("Email and password required", 400);
  if (findUser(email)) return withError("Email already registered", 409);
  const newUser = {
    id: "u-" + Math.random().toString(36).slice(2, 10),
    email,
    phone: phone || null,
    role: role || "customer",
    status: "active",
    email_verified: false,
    last_login_at: null,
    profile: { full_name: name || email.split("@")[0], avatar_url: null, attributes: {} },
    permissions: ["catalog.view", "cart.use", "orders.self"],
    __password: password,
  };
  const list = store.get("users", []) || [];
  store.set("users", list.concat(newUser));
  return withLatency(persistSession(newUser));
}

export async function me() {
  const session = store.get("session", null);
  if (!session) return withError("Not authenticated", 401);
  const user = findUser(session.email);
  if (!user) return withError("Session user not found", 401);
  return withLatency({
    id: user.id,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    email_verified: !!user.email_verified,
    last_login_at: user.last_login_at,
    profile: user.profile,
    permissions: user.permissions,
  });
}

export async function logout() {
  store.remove("session");
  setBrowserToken(null);
  try { window.localStorage.removeItem(REFRESH_KEY); } catch (_) {}
  return withLatency({ ok: true });
}

export async function refresh() {
  const session = store.get("session", null);
  if (!session) return withError("Not authenticated", 401);
  const access_token = makeToken("access");
  store.set("session", { ...session, token: access_token });
  setBrowserToken(access_token);
  return withLatency({ access_token, refresh_token: session.refresh });
}

export async function forgot({ email } = {}) {
  // Always succeed silently — no mail is sent.
  return withLatency({ sent: true, email });
}

export async function reset(payload) {
  return withLatency({ ok: true });
}
