import type { SupabaseClient, User } from "@supabase/supabase-js";
import { useEffect, useState, useRef } from "react";
import { initial, type State } from "./domain";
const url = import.meta.env.VITE_SUPABASE_URL;
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;
export let db: SupabaseClient | null = null;
const client =
  url && key
    ? import("@supabase/supabase-js").then(
        ({ createClient }) => (db = createClient(url, key)),
      )
    : null;
export type L = (tr: string, en: string) => string;
export function useAccount() {
  const [user, set] = useState<User | null>(null),
    [ready, start] = useState(!client),
    [recover, reset] = useState(false);
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    client
      ?.then((connection) => {
        if (!active) return;
        const sub = connection.auth.onAuthStateChange((event, session) => {
          if (event === "PASSWORD_RECOVERY") reset(true);
          set(session?.user || null);
          start(true);
        });
        unsubscribe = () => sub.data.subscription.unsubscribe();
      })
      .catch(() => {
        if (active) start(true);
      });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);
  return { user, ready, recover, reset };
}
export function useStudy(id?: string) {
  const [s, set] = useState<State>(() => {
    if (id) return initial;
    try {
      const saved = JSON.parse(localStorage.getItem("guest") || "null");
      return saved && typeof saved === "object" && !Array.isArray(saved)
        ? { ...initial, ...saved }
        : initial;
    } catch {
      return initial;
    }
  });
  const [status, mark] = useState(id ? "loading" : "ok");
  const rev = useRef(0),
    current = useRef(s),
    pending = useRef(Promise.resolve()),
    failed = useRef(false);
  useEffect(() => {
    if (!id || !db) return;
    let ignore = false;
    db.from("study")
      .select()
      .eq("user_id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (ignore) return;
        if (error) {
          mark("error");
          return;
        }
        rev.current = data?.revision || 0;
        current.current = { ...initial, ...data?.data };
        set(current.current);
        mark("ok");
      });
    return () => {
      ignore = true;
    };
  }, [id]);
  useEffect(() => {
    function protect(e: BeforeUnloadEvent) {
      if (["saving", "conflict"].includes(status)) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [status]);
  function save(delta: Partial<State>) {
    const data = { ...current.current, ...delta };
    current.current = data;
    set(data);
    if (!id) {
      try {
        localStorage.setItem("guest", JSON.stringify(data));
      } catch {
        mark("conflict");
      }
      return;
    }
    if (failed.current) return;
    mark("saving");
    pending.current = pending.current
      .then(async () => {
        // A newer queued snapshot already contains all preceding edits.
        if (failed.current || !db || current.current !== data) return;
        const next = rev.current + 1;
        const table = db.from("study");
        const query = rev.current
          ? table
              .update({ data, revision: next })
              .eq("user_id", id)
              .eq("revision", rev.current)
          : table.insert({ user_id: id, data });
        const { error } = await query.select("revision").single();
        if (error) throw error;
        rev.current = next;
        if (current.current === data) mark("ok");
      })
      .catch(() => {
        failed.current = true;
        mark("conflict");
      });
  }
  return { s, save, status };
}
export function Account({
  l,
  recover,
  finish,
}: {
  l: L;
  recover: boolean;
  finish: () => void;
}) {
  const [mode, set] = useState(recover ? 3 : 0),
    [msg, say] = useState("");
  const names = [
    l("Giriş yap", "Log in"),
    l("Kayıt ol", "Sign up"),
    l("Şifremi unuttum", "Reset password"),
    l("Şifreyi değiştir", "Change password"),
  ];
  if (!db)
    return (
      <p>
        {l(
          "Bu kurulum yerel modda. Hesap ve senkronizasyon için Supabase bağlantısı gerekiyor.",
          "Local mode. Connect Supabase to enable accounts and sync.",
        )}
      </p>
    );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          email = String(f.get("email")),
          password = String(f.get("password"));
        const auth = db!.auth;
        const { error } = await (mode === 3
          ? auth.updateUser({ password })
          : mode === 2
            ? auth.resetPasswordForEmail(email, { redirectTo: location.origin })
            : mode === 1
              ? auth.signUp({ email, password })
              : auth.signInWithPassword({ email, password }));
        if (error) say(error.message);
        else if (mode === 3 || mode === 0) finish();
        else say(l("E-postanı kontrol et.", "Check your email."));
      }}
    >
      {mode !== 3 && (
        <input type="email" name="email" required placeholder="Email" />
      )}
      {mode !== 2 && (
        <input
          name="password"
          type="password"
          minLength={8}
          required
          placeholder={l(
            "Şifre · en az 8 karakter",
            "Password · 8 characters minimum",
          )}
        />
      )}
      <button className="primary">{names[mode]}</button>
      {msg}
      {mode !== 3 && (
        <>
          {names.slice(0, 3).map(
            (n, i) =>
              mode !== i && (
                <button
                  type="button"
                  key={n}
                  onClick={() => {
                    set(i);
                    say("");
                  }}
                >
                  {n}
                </button>
              ),
          )}
          <button
            type="button"
            onClick={() =>
              db!.auth.signInWithOAuth({
                provider: "google",
                options: { redirectTo: location.origin },
              })
            }
          >
            Google {l("ile devam et", "sign in")}
          </button>
          <small>
            {l(
              "Misafir verileri bu cihazda ayrı kalır.",
              "Guest data stays separate on this device.",
            )}
          </small>
        </>
      )}
    </form>
  );
}
