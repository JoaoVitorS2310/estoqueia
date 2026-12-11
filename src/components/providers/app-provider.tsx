"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { DataClient, LoadResult } from "@/lib/data/client";
import { NoCompanyError } from "@/lib/data/client";
import { demoClient } from "@/lib/data/demo-client";
import { SupabaseDataClient } from "@/lib/data/supabase-client";
import { getDemoSession } from "@/lib/demo/session";
import { subscribeDemoDb } from "@/lib/demo/db";
import { isDemoMode } from "@/lib/env";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

type Status = "loading" | "unauthenticated" | "no-company" | "ready" | "error";

type AppContextValue = {
  status: Status;
  data: LoadResult | null;
  error: string | null;
  mode: "demo" | "supabase";
  client: DataClient;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const demo = isDemoMode();
  const client = useMemo<DataClient>(
    () => (demo ? demoClient : new SupabaseDataClient()),
    [demo],
  );
  const [status, setStatus] = useState<Status>("loading");
  const [data, setData] = useState<LoadResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);
  const loadingRef = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runLoad = useCallback(
    async (options?: { silent?: boolean }) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (!options?.silent) setStatus((current) => (current === "ready" ? current : "loading"));
      setError(null);

      try {
        if (demo) {
          const session = getDemoSession();
          if (!session) {
            if (mounted.current) setStatus("unauthenticated");
            return;
          }
        } else {
          const supabase = getSupabaseBrowser();
          const { data: sessionData } = (await supabase?.auth.getSession()) ?? {
            data: { session: null },
          };
          if (!sessionData.session) {
            if (mounted.current) setStatus("unauthenticated");
            return;
          }
        }

        const result = await client.load();
        if (mounted.current) {
          setData(result);
          setStatus("ready");
        }
      } catch (loadError) {
        if (!mounted.current) return;
        if (loadError instanceof NoCompanyError) {
          setStatus("no-company");
          return;
        }
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Não foi possível carregar os dados da empresa.",
        );
        setStatus("error");
      } finally {
        loadingRef.current = false;
      }
    },
    [client, demo],
  );

  useEffect(() => {
    void runLoad();
  }, [runLoad]);

  useEffect(() => {
    if (demo) {
      return subscribeDemoDb(() => {
        void runLoad({ silent: true });
      });
    }

    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setData(null);
        setStatus("unauthenticated");
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        void runLoad({ silent: true });
      }
    });

    return () => listener.subscription.unsubscribe();
  }, [demo, runLoad]);

  const refresh = useCallback(
    async (options?: { silent?: boolean }) => {
      await runLoad(options ?? { silent: true });
    },
    [runLoad],
  );

  const value = useMemo<AppContextValue>(
    () => ({ status, data, error, mode: demo ? "demo" : "supabase", client, refresh }),
    [status, data, error, demo, client, refresh],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp precisa estar dentro de AppProvider.");
  return context;
}

export function useAppData() {
  const { data } = useApp();
  if (!data) throw new Error("Os dados da empresa ainda não foram carregados.");
  return data;
}
