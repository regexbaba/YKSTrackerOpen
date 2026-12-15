// Unit tests for netlify/edge-functions/tutor.ts with mocked Supabase + Gemini.
import test from "node:test";
import assert from "node:assert/strict";
import { transform } from "esbuild";
import { readFile } from "node:fs/promises";

const source = await readFile(
  new URL("../netlify/edge-functions/tutor.ts", import.meta.url),
  "utf8",
);
const { code } = await transform(source, { loader: "ts", format: "esm" });
const { default: handler } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);

const env = {
  GEMINI_API_KEY: "test-key",
  VITE_SUPABASE_URL: "https://db.test",
  VITE_SUPABASE_PUBLISHABLE_KEY: "pk",
};
globalThis.Netlify = { env: { get: (k) => env[k] } };
const jwt = "Bearer aaa.bbb.ccc";
let calls, quotaLeft, gemini;
globalThis.fetch = async (url, init) => {
  calls.push(String(url));
  if (String(url).endsWith("/rpc/use_ai_quota")) {
    if (init.headers.authorization !== jwt)
      return new Response("", { status: 401 });
    return new Response(String(quotaLeft));
  }
  assert.equal(init.headers["x-goog-api-key"], "test-key");
  return gemini(String(url), JSON.parse(init.body));
};
const post = (body, auth = jwt) =>
  handler(
    new Request("https://x.test/api/tutor", {
      method: "POST",
      headers: { authorization: auth, "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
const reset = () => {
  calls = [];
  quotaLeft = 10;
  gemini = () => new Response("data: {}\n\n");
};

test("rejects requests without a session", async () => {
  reset();
  assert.equal((await post({ mode: "solve", text: "x" }, "")).status, 401);
  assert.equal(calls.length, 0);
});

test("rejects bad input before spending quota", async () => {
  reset();
  for (const body of [
    { mode: "other", text: "x" },
    { mode: "solve" },
    { mode: "solve", text: "x".repeat(5000) },
    { mode: "solve", image: { mime: "image/svg+xml", data: "AAAA" } },
    { mode: "solve", image: { mime: "image/jpeg", data: "<script>" } },
  ])
    assert.equal((await post(body)).status, 400, JSON.stringify(body));
  assert.equal(calls.length, 0);
});

test("stops at the daily limit without calling Gemini", async () => {
  reset();
  quotaLeft = -1;
  const res = await post({ mode: "solve", text: "2+2" });
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { error: "daily" });
  assert.equal(calls.length, 1);
});

test("streams the solution with image and remaining quota", async () => {
  reset();
  let sent;
  gemini = (url, body) => {
    sent = { url, body };
    return new Response('data: {"candidates":[]}\n\n');
  };
  const res = await post({
    mode: "solve",
    lang: "tr",
    task: "Adım adım çöz",
    text: "Şekilde x kaç derece?",
    image: { mime: "image/jpeg", data: "AAAA" },
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("x-remaining"), "10");
  assert.match(sent.url, /gemini-3\.8-flash:streamGenerateContent\?alt=sse$/);
  assert.equal(sent.body.contents[0].parts[0].inline_data.data, "AAAA");
  assert.match(sent.body.system_instruction.parts[0].text, /şekli/);
});

test("falls back to the second model when the first is out of quota", async () => {
  reset();
  const models = [];
  gemini = (url) => {
    models.push(url.match(/models\/([^:]+)/)[1]);
    return new Response("{}", { status: models.length === 1 ? 429 : 200 });
  };
  const res = await post({ mode: "solve", text: "2+2" });
  assert.equal(res.status, 200);
  assert.deepEqual(models, ["gemini-3.8-flash", "gemini-3.6-flash"]);
  assert.equal(res.headers.get("x-model"), "gemini-3.6-flash");
});

test("reports busy when every model is out of quota", async () => {
  reset();
  gemini = () => new Response("{}", { status: 429 });
  const res = await post({ mode: "solve", text: "2+2" });
  assert.deepEqual([res.status, await res.json()], [429, { error: "busy" }]);
});

test("check mode uses the lite model and asks for JSON", async () => {
  reset();
  let sent;
  gemini = (url, body) => {
    sent = { url, body };
    return new Response('{"candidates":[]}');
  };
  const res = await post({ mode: "check", text: "q", solution: "Cevap: C" });
  assert.equal(res.status, 200);
  assert.match(sent.url, /gemini-3\.1-flash-lite:generateContent$/);
  assert.equal(sent.body.generationConfig.responseMimeType, "application/json");
});

test("is disabled until the Gemini key is set", async () => {
  reset();
  delete env.GEMINI_API_KEY;
  assert.equal((await post({ mode: "solve", text: "x" })).status, 503);
  env.GEMINI_API_KEY = "test-key";
});
