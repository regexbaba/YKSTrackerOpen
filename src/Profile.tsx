import type { User } from "@supabase/supabase-js";
import { useState } from "react";
import { db, type L } from "./account";

// Custom metadata keys: Google overwrites full_name/avatar_url on every login,
// so user choices live under "username" and "avatar".
export function profileOf(user: User | null, guest: string) {
  const m = user?.user_metadata || {};
  const name =
    (typeof m.username === "string" && m.username) ||
    (typeof m.full_name === "string" && m.full_name) ||
    user?.email?.split("@")[0] ||
    guest;
  const raw = [m.avatar, m.avatar_url, m.picture].find(
    (v) => typeof v === "string" && v,
  ) as string | undefined;
  // Only render https images; never javascript:/data: URLs from metadata.
  const avatar = raw && /^https:\/\//i.test(raw) ? raw : undefined;
  return { name, avatar };
}

export function Avatar({ name, src }: { name: string; src?: string }) {
  const [broken, fail] = useState("");
  return src && broken !== src ? (
    <img
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => fail(src)}
    />
  ) : (
    <>{(name[0] || "?").toLocaleUpperCase()}</>
  );
}

const NAME = /^[\p{L}\p{N}._ -]{3,24}$/u;
const MAX_FILE = 5 * 1024 * 1024;

async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const size = 256,
    side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
  bitmap.close();
  return new Promise<Blob>((done, fail) =>
    canvas.toBlob(
      (b) => (b ? done(b) : fail(new Error("encode"))),
      "image/webp",
      0.92,
    ),
  );
}

export function ProfileSettings({ user, l }: { user: User; l: L }) {
  const { name, avatar } = profileOf(user, "");
  const [busy, set] = useState(false),
    [msg, say] = useState("");
  const google = user.app_metadata?.provider === "google";
  async function update(data: Record<string, string | null>) {
    const { error } = await db!.auth.updateUser({ data });
    if (error) throw error;
  }
  async function run(task: () => Promise<void>, ok: string) {
    set(true);
    say("");
    try {
      await task();
      say(ok);
    } catch (e) {
      say(
        e instanceof Error && e.message !== "encode"
          ? e.message
          : l("İşlem başarısız.", "Something went wrong."),
      );
    } finally {
      set(false);
    }
  }
  if (!db) return null;
  return (
    <section>
      <h2>{l("Profil", "Profile")}</h2>
      {user.email && (
        <p className="accountEmail">
          {l("E-posta", "Email")} · {user.email}
        </p>
      )}
      <div className="row mt-4">
        <span className="avatar">
          <Avatar name={name} src={avatar} />
        </span>
        <label className="btn">
          {l("Fotoğraf yükle", "Upload photo")}
          <input
            hidden
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (!file.type.startsWith("image/") || file.size > MAX_FILE) {
                say(
                  l(
                    "En fazla 5 MB'lık bir görsel seç.",
                    "Pick an image up to 5 MB.",
                  ),
                );
                return;
              }
              run(
                async () => {
                  const blob = await shrink(file);
                  const path = user.id + "/avatar";
                  const bucket = db!.storage.from("avatars");
                  const { error } = await bucket.upload(path, blob, {
                    upsert: true,
                    contentType: blob.type,
                    cacheControl: "3600",
                  });
                  if (error) throw error;
                  const url = bucket.getPublicUrl(path).data.publicUrl;
                  await update({ avatar: url + "?v=" + Date.now() });
                },
                l("Fotoğraf güncellendi.", "Photo updated."),
              );
            }}
          />
        </label>
        {typeof user.user_metadata?.avatar === "string" && (
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() =>
              run(
                async () => {
                  await db!.storage
                    .from("avatars")
                    .remove([user.id + "/avatar"]);
                  await update({ avatar: null });
                },
                l("Fotoğraf kaldırıldı.", "Photo removed."),
              )
            }
          >
            {google
              ? l("Google fotoğrafına dön", "Use Google photo")
              : l("Fotoğrafı kaldır", "Remove photo")}
          </button>
        )}
      </div>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          const value = String(
            new FormData(e.currentTarget).get("username") || "",
          )
            .trim()
            .replace(/\s+/g, " ");
          if (!NAME.test(value)) {
            say(
              l(
                "Kullanıcı adı 3–24 karakter olmalı; harf, rakam, boşluk, nokta, alt çizgi ve tire kullanılabilir.",
                "Username must be 3–24 characters: letters, digits, spaces, dot, underscore or dash.",
              ),
            );
            return;
          }
          run(
            () => update({ username: value }),
            l("Kullanıcı adı kaydedildi.", "Username saved."),
          );
        }}
      >
        <label>
          {l("Kullanıcı adı", "Username")}
          <input
            name="username"
            defaultValue={name}
            minLength={3}
            maxLength={24}
            required
            autoComplete="nickname"
          />
        </label>
        <button className="primary" disabled={busy}>
          {l("Kaydet", "Save")}
        </button>
      </form>
      <p aria-live="polite">{msg}</p>
    </section>
  );
}
