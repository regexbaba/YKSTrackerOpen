import { memo, useMemo, useEffect, useRef, useState } from "react";
import { ImagePlus, Volume2, Sparkles, X } from "lucide-react";
import { db, type L } from "./account";
import { Solution } from "./Solution";
import { english, type Topic, byId, type State } from "./domain";

type Engine = "cloud" | "gpu" | "cpu";
type Photo = { mime: string; data: string; url: string; file: File };
type Check = { ok: boolean; answer?: string; note?: string } | null;
type Msg = { role: string; content: string };

// Downscale photos before upload: keeps requests small and fast.
async function prepare(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { mime: "image/jpeg", data: url.split(",")[1], url, file };
}

class CloudError extends Error {}

async function cloud(body: object, onText?: (t: string) => void) {
  const token = (await db?.auth.getSession())?.data.session?.access_token;
  if (!token) throw new CloudError("auth");
  const res = await fetch("/api/tutor", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new CloudError("network");
  });
  if (!res.ok)
    throw new CloudError(
      (await res.json().catch(() => null))?.error || String(res.status),
    );
  const remaining = Number(res.headers.get("x-remaining"));
  if (!onText) return { remaining, data: await res.json() };
  // Gemini SSE: "data: {...}\n\n" events; skip thought parts.
  const reader = res.body!.getReader(),
    decoder = new TextDecoder();
  let buffer = "",
    text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let i;
    while ((i = buffer.indexOf("\n\n")) >= 0) {
      const event = buffer.slice(0, i);
      buffer = buffer.slice(i + 2);
      for (const line of event.split("\n")) {
        if (!line.startsWith("data:")) continue;
        try {
          const parts = JSON.parse(line.slice(5)).candidates?.[0]?.content
            ?.parts as { text?: string; thought?: boolean }[] | undefined;
          for (const p of parts || [])
            if (p.text && !p.thought) onText((text += p.text));
        } catch {
          /* partial or non-JSON line */
        }
      }
    }
  }
  if (!text.trim()) throw new CloudError("empty");
  return { remaining, data: text };
}

const PastSolution = memo(function PastSolution({
  entry,
}: {
  entry: State["history"][number];
}) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{entry.q}</summary>
      {open && <Solution text={entry.a} />}
    </details>
  );
});
export default function Teacher({
  s,
  l,
  save,
  suggestion,
  lessonTopic,
  topics,
  signedIn,
}: {
  s: State;
  l: L;
  save: (v: Partial<State>) => void;
  suggestion: string;
  lessonTopic?: Topic;
  topics: Topic[];
  signedIn: boolean;
}) {
  const [q, ask] = useState(
      lessonTopic
        ? l(
            `${lessonTopic.exam} ${lessonTopic.subject} – ${lessonTopic.name} konusunu temelden başlayarak ayrıntılı anlat. Bir örneği adım adım çöz ve sık yapılan bir hatayı açıkla.`,
            `Explain ${lessonTopic.exam} – ${lessonTopic.en} in depth from the basics. Work through one example and explain a common mistake.`,
          )
        : "",
    ),
    [answer, show] = useState(""),
    [busy, set] = useState(""),
    [msg, say] = useState(""),
    [id, choose] = useState(lessonTopic?.id || ""),
    [photo, attach] = useState<Photo | null>(null),
    [check, verdict] = useState<Check>(null),
    [left, remain] = useState<number | null>(null);
  const local: Engine = navigator.gpu ? "gpu" : "cpu";
  const [engine, mode] = useState<Engine>(signedIn && db ? "cloud" : local);
  const worker = useRef<Worker | null>(null),
    run = useRef(0);
  const stop = () => {
    run.current++;
    worker.current?.terminate();
    worker.current = null;
    set("");
  };
  useEffect(
    () => () => {
      worker.current?.terminate();
      window.speechSynthesis?.cancel();
    },
    [],
  );
  const actions = [
    l("Adım adım çöz", "Solve step by step"),
    l("Sadece ipucu", "Hint only"),
    l("Benzer soru üret", "Create a similar question"),
    l("Daha basit anlat", "Explain simply"),
    l("Başka yöntemle çöz", "Use another method"),
    l("Konu tespiti", "Identify topic"),
    l("Çalışma koçu", "Study coach"),
  ];
  const system = l(
    "Türkçe yanıt veren bir YKS öğretmenisin. Konuyu belirt. Emin değilsen açıkça söyle.",
    "You are a YKS tutor. Answer in English. Identify the topic and disclose uncertainty.",
  );

  // Runs the on-device model once; resolves with the final answer.
  function localRun(
    cpu: boolean,
    messages: Msg[],
    onText: (t: string) => void,
    tokens?: number,
  ) {
    const ticket = run.current;
    return new Promise<string>((resolve, reject) => {
      const w = (worker.current ??= new Worker(
        new URL("./teacher.worker.ts", import.meta.url),
        { type: "module" },
      ));
      let text = "";
      w.onerror = () =>
        reject(new Error(l("Model yüklenemedi.", "Model failed to load.")));
      w.onmessage = ({ data }) => {
        if (ticket !== run.current) return;
        if (typeof data.chunk === "string") return onText((text += data.chunk));
        if (data.progress !== undefined)
          return set(
            data.progress < 100
              ? l("Model indiriliyor ", "Downloading model ") +
                  data.progress +
                  "%"
              : l("Düşünüyor…", "Thinking…"),
          );
        if (data.answer) resolve(data.answer);
        else
          reject(new Error(data.error || l("Yanıt alınamadı", "No response")));
      };
      w.postMessage({ cpu, messages, tokens });
    });
  }

  const readings = useRef(
    new WeakMap<File, { language: string; text: string }>(),
  );
  async function ocr(file: File) {
    const language = l("tur", "eng");
    const cached = readings.current.get(file);
    if (cached?.language === language) return cached.text;
    set("OCR…");
    const { recognize } = await import("tesseract.js");
    const text = (await recognize(file, language)).data.text.slice(0, 3000);
    readings.current.set(file, { language, text });
    return text;
  }

  async function solveLocally(i: number, prompt: string, cpu: boolean) {
    if (
      !cpu &&
      (!navigator.gpu ||
        !(await navigator.gpu.requestAdapter().catch(() => null)))
    )
      throw new Error(
        l(
          "WebGPU destekli bir tarayıcı ve GPU gerekiyor. CPU modunu seç.",
          "A WebGPU capable browser and GPU are required. Choose CPU mode.",
        ),
      );
    let text = prompt;
    if (photo && i !== 6) {
      const read = await ocr(photo.file);
      text = prompt && prompt !== read ? prompt + "\n" + read : read;
      if (!prompt) ask(read);
    }
    set(l("Model hazırlanıyor…", "Preparing model…"));
    const result = await localRun(
      cpu,
      [
        { role: "system", content: system },
        {
          role: "user",
          content:
            actions[i] +
            "\n" +
            text +
            ([3, 4].includes(i) ? "\n" + answer : ""),
        },
      ],
      show,
    );
    show(result);
    if (i !== 0) return result;
    // Second pass: the same local model re-checks the final answer.
    set(l("Cevap kontrol ediliyor…", "Checking the answer…"));
    try {
      const review = await localRun(
        cpu,
        [
          { role: "system", content: system },
          {
            role: "user",
            content:
              l(
                "Aşağıdaki çözümü kontrol et. Sonuç doğruysa yalnızca DOĞRU yaz. Yanlışsa YANLIŞ yaz, doğru sonucu ve bir cümlelik nedenini ekle.\n\nSoru:\n",
                "Check the solution below. If the result is right, reply only CORRECT. If wrong, reply WRONG with the right result and a one-sentence reason.\n\nQuestion:\n",
              ) +
              text +
              "\n\n" +
              l("Çözüm:\n", "Solution:\n") +
              result,
          },
        ],
        () => {},
        200,
      );
      const ok = /^\s*(DOĞRU|DOGRU|CORRECT)\b/i.test(review);
      verdict({ ok, note: ok ? undefined : review.trim().slice(0, 400) });
    } catch {
      /* the check is optional: keep the answer */
    }
    return result;
  }

  async function solveInCloud(i: number, prompt: string) {
    set(l("Gemini çözüyor…", "Gemini is solving…"));
    const image =
      photo && i !== 6 ? { mime: photo.mime, data: photo.data } : undefined;
    const text = prompt + ([3, 4].includes(i) ? "\n\n" + answer : "");
    const { data, remaining } = await cloud(
      { mode: "solve", lang: l("tr", "en"), task: actions[i], text, image },
      show,
    );
    remain(remaining);
    const result = data as string;
    show(result);
    if ([0, 3, 4].includes(i)) {
      set(
        l("Cevap ikinci kez kontrol ediliyor…", "Double-checking the answer…"),
      );
      try {
        const checked = await cloud({
          mode: "check",
          lang: l("tr", "en"),
          text: prompt,
          solution: result.slice(-12000),
          image,
        });
        remain(checked.remaining);
        const raw = (
          checked.data.candidates?.[0]?.content?.parts as
            { text?: string }[] | undefined
        )
          ?.map((p) => p.text || "")
          .join("");
        const c = raw ? JSON.parse(raw) : null;
        if (c && typeof c.ok === "boolean")
          verdict({
            ok: c.ok,
            answer: String(c.answer || "").slice(0, 200),
            note: String(c.note || "").slice(0, 400),
          });
      } catch {
        /* the check is optional: keep the answer */
      }
    }
    return result;
  }

  async function send(i: number) {
    const prompt = i === 6 ? suggestion : q;
    const ticket = ++run.current;
    show("");
    say("");
    verdict(null);
    let result = "";
    try {
      if (engine === "cloud") {
        try {
          result = await solveInCloud(i, prompt);
        } catch (e) {
          if (!(e instanceof CloudError) || ticket !== run.current) throw e;
          const reason: Record<string, string> = {
            daily: l(
              "Bugünkü bulut hakkın bitti (günde 20 soru).",
              "Today's cloud limit is used up (20 questions/day).",
            ),
            busy: l(
              "Bulut kotası şu an dolu.",
              "Cloud quota is full right now.",
            ),
            disabled: l(
              "Bulut çözüm henüz açık değil.",
              "Cloud solving is not enabled yet.",
            ),
            auth: l(
              "Bulut için tekrar giriş yap.",
              "Log in again for cloud solving.",
            ),
            network: l("İnternet bağlantısı yok.", "No internet connection."),
          };
          say(
            (reason[e.message] ||
              l("Bulut yanıt vermedi.", "Cloud did not respond.")) +
              " " +
              l(
                "Cihazdaki modele geçildi; şekiller okunmaz.",
                "Switched to the on-device model; figures are not read.",
              ),
          );
          show("");
          // Fall back to the best on-device engine this browser supports.
          const gpu =
            !!navigator.gpu &&
            !!(await navigator.gpu.requestAdapter().catch(() => null));
          result = await solveLocally(i, prompt, !gpu);
        }
      } else result = await solveLocally(i, prompt, engine === "cpu");
      if (ticket !== run.current) return;
      const asked = prompt || (photo ? l("[Fotoğraf]", "[Photo]") : "");
      if (prompt) ask(prompt);
      save({
        history: [{ q: asked, a: result }, ...s.history].slice(0, 50),
      });
    } catch (e) {
      if (ticket === run.current)
        say(
          e instanceof Error ? e.message : l("Yanıt alınamadı", "No response"),
        );
      worker.current?.terminate();
      worker.current = null;
    } finally {
      if (ticket === run.current) set("");
    }
  }

  const language = l("tr", "en");
  const options = useMemo(
    () =>
      topics.map((t) => (
        <option key={t.id} value={t.id}>
          {t.exam} · {l(t.subject, english[t.subject])} · {l(t.name, t.en)}
        </option>
      )),
    [topics, language],
  );
  const ready = !!q.trim() || !!photo;
  return (
    <div className="stack">
      <section>
        <h2>
          <Sparkles />
          {l("Yapay zekâ öğretmeni", "AI tutor")}
        </h2>
        <p>
          {engine === "cloud"
            ? l(
                "Bulut modu fotoğraftaki şekilleri, grafikleri ve tabloları görür. Soru ve fotoğraf Google Gemini'ye gönderilir; ücretsiz katmanda Google bu verileri ürünlerini geliştirmek için kullanabilir, kişisel bilgi içeren fotoğraf yükleme. Günde 20 soru hakkın var; dolarsa cihazdaki modele geçilir. Çözüm hatalı olabilir, kontrol sonucunu oku.",
                "Cloud mode reads figures, graphs and tables in photos. Questions and photos are sent to Google Gemini; on the free tier Google may use them to improve its products, so don't upload personal information. 20 questions per day; after that the on-device model is used. Answers can be wrong; read the check result.",
              )
            : l(
                "İlk istekte Qwen 2.5 modeli indirilir (CPU 786 MB, WebGPU 1,79 GB). Fotoğraftaki yazı okunur ama şekiller okunmaz. Çözüm cihazında üretilir ve hatalı olabilir.",
                "First request downloads Qwen 2.5 (CPU 786 MB, WebGPU 1.79 GB). Text in photos is read, figures are not. Answers are generated locally and can be incorrect.",
              )}{" "}
          {l(
            "Hesapla giriş yaptıysan son 50 metin ve yanıt senkronize edilir.",
            "When signed in, the last 50 texts and answers sync.",
          )}
        </p>
        <select
          disabled={!!busy}
          value={engine}
          onChange={(e) => {
            stop();
            mode(e.target.value as Engine);
          }}
        >
          {signedIn && db && (
            <option value="cloud">
              {l(
                "Bulut · Gemini (şekilleri görür)",
                "Cloud · Gemini (reads figures)",
              )}
            </option>
          )}
          <option value="gpu">WebGPU · Qwen 1.5B</option>
          <option value="cpu">CPU · Qwen 0.5B</option>
        </select>
        {!signedIn && db && (
          <small>
            {l(
              "Şekilleri gören bulut modu için giriş yap.",
              "Log in to use the cloud mode that reads figures.",
            )}
          </small>
        )}
        <textarea
          className="mt-4"
          disabled={!!busy}
          rows={5}
          maxLength={3000}
          value={q}
          onChange={(e) => {
            ask(e.target.value);
            show("");
          }}
          placeholder={l(
            "Sorunu yaz veya fotoğrafını ekle…",
            "Enter a question or add a photo…",
          )}
        />
        {photo && (
          <div className="photo">
            <img src={photo.url} alt={l("Soru fotoğrafı", "Question photo")} />
            <button
              aria-label={l("Fotoğrafı kaldır", "Remove photo")}
              disabled={!!busy}
              onClick={() => attach(null)}
            >
              <X />
            </button>
          </div>
        )}
        <label className="btn">
          <ImagePlus />
          {l("Fotoğraf ekle", "Add photo")}
          <input
            hidden
            type="file"
            accept="image/*"
            disabled={!!busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              show("");
              verdict(null);
              try {
                attach(await prepare(file));
                say(
                  engine === "cloud"
                    ? l(
                        "Fotoğraf eklendi. İstersen soruya not yaz, sonra bir işlem seç.",
                        "Photo added. Add a note if you like, then pick an action.",
                      )
                    : l(
                        "Fotoğraf eklendi. Cihaz modunda yalnızca yazı okunur, şekiller okunmaz.",
                        "Photo added. On-device mode reads text only, not figures.",
                      ),
                );
              } catch {
                say(l("Fotoğraf okunamadı", "Photo failed"));
              }
            }}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {actions.map((a, i) => (
            <button
              key={a}
              className={i === 0 ? "primary" : "btn"}
              disabled={!!busy || (!ready && i !== 6)}
              onClick={() => send(i)}
            >
              {a}
            </button>
          ))}
        </div>
        {busy && (
          <p>
            {busy}{" "}
            {busy !== "OCR…" && (
              <button onClick={stop}>{l("Durdur", "Stop")}</button>
            )}
          </p>
        )}
        <p role="status">{msg}</p>
        {engine === "cloud" && left !== null && (
          <small>
            {l("Bugün kalan bulut hakkı: ", "Cloud calls left today: ") +
              Math.max(0, left)}
          </small>
        )}
        {answer && (
          <>
            {busy ? (
              <div className="whitespace-pre-wrap my-4 overflow-x-auto leading-7">
                {answer}
              </div>
            ) : (
              <Solution text={answer} />
            )}
            {check && (
              <p className={check.ok ? "check ok" : "check warn"} role="status">
                {check.ok
                  ? l(
                      "✓ İkinci kontrol aynı sonuca ulaştı.",
                      "✓ The second check reached the same result.",
                    )
                  : l(
                      "⚠ İkinci kontrol farklı bir sonuç buldu",
                      "⚠ The second check found a different result",
                    ) +
                    (check.answer ? ": " + check.answer : "") +
                    (check.note ? " — " + check.note : "") +
                    l(
                      " Çözümü dikkatle incele.",
                      " Review the solution carefully.",
                    )}
              </p>
            )}
            <button
              className="btn"
              onClick={() => {
                speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(answer);
                u.lang = l("tr-TR", "en-US");
                speechSynthesis.speak(u);
              }}
            >
              <Volume2 />
              {l("Sesli oku", "Read aloud")}
            </button>
          </>
        )}
        <select value={id} onChange={(e) => choose(e.target.value)}>
          <option value="">
            {l("Yanlış defteri için konu seç", "Choose topic for mistakes")}
          </option>
          {options}
        </select>
        <button
          disabled={!(q || answer) || !byId[id]}
          onClick={() => {
            save({
              mistakes: [{ id, text: q + "\n" + answer }, ...s.mistakes],
            });
            say(l("Kaydedildi", "Saved"));
          }}
        >
          {l("Yanlış defterine ekle", "Save mistake")}
        </button>
      </section>
      <section>
        <h2>{l("Çözüm geçmişi", "History")}</h2>
        {s.history.map((h, i) => (
          <PastSolution key={i + "-" + h.q} entry={h} />
        ))}
      </section>
    </div>
  );
}
