// Cloud AI tutor proxy. Keeps the Gemini key server-side, requires a signed-in
// Supabase user and enforces a per-user daily quota (supabase/schema.sql).
// Runs as an Edge Function: billed per request, no compute GB-hours.
declare const Netlify: { env: { get(key: string): string | undefined } };

const GEMINI = "https://generativelanguage.googleapis.com/v1beta/models/";
const MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE = 1_500_000; // base64 chars (~1.1 MB image)
const MAX_TEXT = 4000;

type Body = {
  mode?: "solve" | "check";
  lang?: "tr" | "en";
  task?: string;
  text?: string;
  solution?: string;
  image?: { mime: string; data: string };
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  });

function prompt(b: Body) {
  const tr = b.lang !== "en";
  if (b.mode === "check")
    return {
      system: tr
        ? "Bir YKS sorusunun çözümünü bağımsız olarak denetleyen titiz bir öğretmensin. Soruyu (ve varsa şekli) kendin çöz, sonucu verilen çözümle karşılaştır. Yalnızca JSON döndür."
        : "You are a strict YKS teacher who independently verifies a solution. Solve the question (and figure, if any) yourself and compare. Return JSON only.",
      text:
        (tr ? "Soru:\n" : "Question:\n") +
        (b.text || "-") +
        (tr ? "\n\nVerilen çözüm:\n" : "\n\nGiven solution:\n") +
        (b.solution || "") +
        (tr
          ? '\n\nJSON biçimi: {"ok": true|false, "answer": "bulduğun sonuç veya şık", "note": "en fazla 2 cümle, farklıysa nedeni"}'
          : '\n\nJSON format: {"ok": true|false, "answer": "your result or choice", "note": "max 2 sentences, why if different"}'),
    };
  return {
    system: tr
      ? "Türkçe yanıt veren uzman bir YKS öğretmenisin. Görseldeki şekli (açılar, uzunluklar, işaretli noktalar, grafikler) dikkatle oku ve kullandığın verileri başta kısaca listele. Konuyu belirt. Çözümü adım adım, lise öğrencisinin anlayacağı dille yaz; formülleri LaTeX ile $...$ içinde ver. Şıklı soruda sonucu şıklarla karşılaştırıp en sona 'Cevap: X' yaz. Emin olmadığın yeri açıkça söyle."
      : "You are an expert YKS tutor answering in English. Read the figure carefully (angles, lengths, marked points, graphs) and briefly list the data you use first. Name the topic. Explain step by step for a high-school student; use LaTeX in $...$. For multiple choice, compare with the choices and end with 'Answer: X'. Say clearly where you are unsure.",
    text: (b.task || "") + "\n" + (b.text || ""),
  };
}

function gemini(model: string, key: string, b: Body, stream: boolean) {
  const p = prompt(b);
  const parts: unknown[] = [];
  if (b.image)
    parts.push({
      inline_data: { mime_type: b.image.mime, data: b.image.data },
    });
  parts.push({ text: p.text });
  return fetch(
    GEMINI +
      model +
      (stream ? ":streamGenerateContent?alt=sse" : ":generateContent"),
    {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: p.system }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          maxOutputTokens: b.mode === "check" ? 1024 : 4096,
          ...(b.mode === "check"
            ? { responseMimeType: "application/json" }
            : {}),
        },
      }),
    },
  );
}

export default async (req: Request) => {
  if (req.method !== "POST") return json(405, { error: "method" });
  const key = Netlify.env.get("GEMINI_API_KEY");
  const url = Netlify.env.get("VITE_SUPABASE_URL");
  const anon =
    Netlify.env.get("VITE_SUPABASE_PUBLISHABLE_KEY") ||
    Netlify.env.get("VITE_SUPABASE_ANON_KEY");
  if (!key || !url || !anon) return json(503, { error: "disabled" });

  const auth = req.headers.get("authorization") || "";
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth))
    return json(401, { error: "auth" });

  let b: Body;
  try {
    b = await req.json();
  } catch {
    return json(400, { error: "body" });
  }
  if (
    (b.mode !== "solve" && b.mode !== "check") ||
    (b.text?.length || 0) > MAX_TEXT ||
    (b.solution?.length || 0) > 12000 ||
    (b.task?.length || 0) > 200 ||
    (b.image &&
      (!MIME.has(b.image.mime) ||
        typeof b.image.data !== "string" ||
        b.image.data.length > MAX_IMAGE ||
        !/^[A-Za-z0-9+/=]+$/.test(b.image.data))) ||
    (!b.image && !b.text?.trim())
  )
    return json(400, { error: "input" });

  // Verifies the JWT (auth.uid()) and counts the call in one round trip.
  const quota = await fetch(url + "/rest/v1/rpc/use_ai_quota", {
    method: "POST",
    headers: {
      apikey: anon,
      authorization: auth,
      "content-type": "application/json",
    },
    body: "{}",
  });
  if (quota.status === 401 || quota.status === 403)
    return json(401, { error: "auth" });
  if (!quota.ok) return json(502, { error: "quota_check" });
  const remaining = Number(await quota.text());
  if (!(remaining >= 0)) return json(429, { error: "daily" });

  const models =
    b.mode === "check"
      ? [Netlify.env.get("GEMINI_CHECK_MODEL") || "gemini-3.1-flash-lite"]
      : [
          Netlify.env.get("GEMINI_MODEL") || "gemini-3.8-flash",
          Netlify.env.get("GEMINI_FALLBACK_MODEL") || "gemini-3.6-flash",
        ];
  for (const model of models) {
    const res = await gemini(model, key, b, b.mode === "solve");
    if (res.ok)
      return new Response(res.body, {
        headers: {
          "content-type":
            b.mode === "solve" ? "text/event-stream" : "application/json",
          "cache-control": "no-store",
          "x-remaining": String(remaining),
          "x-model": model,
        },
      });
    await res.body?.cancel();
    // Only try the next model when this one is out of quota or busy.
    if (res.status !== 429 && res.status !== 503)
      return json(502, { error: "upstream" });
  }
  return json(429, { error: "busy" });
};

export const config = { path: "/api/tutor" };
