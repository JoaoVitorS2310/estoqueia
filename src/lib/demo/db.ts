import {
  createSeedDatabase,
  DEMO_STORAGE_KEY,
  DEMO_VERSION,
  type DemoDb,
} from "./seed";

const CHANGE_EVENT = "estoqueia:demo-change";

function canUseStorage() {
  return typeof window !== "undefined" && !!window.localStorage;
}

export function readDemoDb(): DemoDb {
  if (!canUseStorage()) return createSeedDatabase();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as DemoDb;
    if (!parsed || parsed.version !== DEMO_VERSION) {
      const seeded = createSeedDatabase();
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    if (!Array.isArray(parsed.customers)) parsed.customers = [];
    if (!Array.isArray((parsed as unknown as { debts?: unknown[] }).debts)) {
      (parsed as unknown as { debts: unknown[] }).debts = [];
    }
    if (!Array.isArray((parsed as unknown as { systemRecords?: unknown[] }).systemRecords)) {
      (parsed as unknown as { systemRecords: unknown[] }).systemRecords = [];
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function writeDemoDb(db: DemoDb) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {
    throw new Error(
      "O armazenamento local do navegador está cheio. Remova fotos grandes ou use a versão com Supabase.",
    );
  }
}

export function mutateDemoDb<T>(mutator: (db: DemoDb) => T): T {
  const db = readDemoDb();
  const result = mutator(db);
  writeDemoDb(db);
  return result;
}

export function resetDemoDb() {
  if (!canUseStorage()) return;
  window.localStorage.removeItem(DEMO_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function subscribeDemoDb(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

const IDS_COOKIE = "estoqueia.demo.ids";

/** Registra IDs criados no demo para que o servidor possa devolver 404 real só para IDs inexistentes. */
export function rememberDemoId(id: string) {
  if (!canUseStorage()) return;
  try {
    const found = document.cookie
      .split("; ")
      .find((item) => item.startsWith(`${IDS_COOKIE}=`));
    let ids: string[] = [];
    if (found) ids = JSON.parse(decodeURIComponent(found.slice(IDS_COOKIE.length + 1))) as string[];
    if (!Array.isArray(ids)) ids = [];
    if (!ids.includes(id)) ids.push(id);
    document.cookie = `${IDS_COOKIE}=${encodeURIComponent(JSON.stringify(ids.slice(-200)))}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Cookies são apenas um apoio; a falha não impede o uso do demo.
  }
}

export function newId(prefix = "x") {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
