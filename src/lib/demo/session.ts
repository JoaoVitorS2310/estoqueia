import { DEMO_ADMIN_EMAIL } from "./seed";

const SESSION_KEY = "estoqueia.demo.session.v1";

export type DemoSession = {
  userId: string;
  email: string;
  startedAt: string;
};

export function getDemoSession(): DemoSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoSession;
    if (!parsed?.userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function startDemoSession(email = DEMO_ADMIN_EMAIL): DemoSession {
  const session: DemoSession = {
    userId: "demo-admin",
    email,
    startedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function endDemoSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
}
