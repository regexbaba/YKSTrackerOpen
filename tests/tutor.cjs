// AI tutor cloud flow: photo upload, streamed Gemini answer, second check,
// daily-limit fallback to the on-device model. Supabase and /api/tutor are mocked.
// Build first with the test env from docs/gelistirme.md (outDir test-results/auth).
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
(async () => {
  const { preview } = await import("vite");
  const server = await preview({
    build: { outDir: "test-results/auth" },
    preview: { host: "127.0.0.1", port: 0 },
  });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(8000);
    const user = {
      id: "11111111-1111-4111-8111-111111111111",
      email: "demo@example.com",
      role: "authenticated",
      aud: "authenticated",
      app_metadata: { provider: "email" },
      user_metadata: {},
    };
    await page.route("https://study-test.supabase.co/**", async (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname;
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
      };
      if (req.method() === "OPTIONS")
        return r.fulfill({ headers, status: 200 });
      if (path.endsWith("/token"))
        return r.fulfill({
          headers,
          json: {
            user,
            access_token: "aaa.bbb.ccc",
            refresh_token: "fixture",
            token_type: "bearer",
            expires_in: 3600,
          },
        });
      if (path.endsWith("/user")) return r.fulfill({ headers, json: user });
      return r.fulfill({
        headers,
        json: req.method() === "GET" ? [] : { revision: 1 },
      });
    });
    const sent = [];
    let daily = false;
    await page.route("**/api/tutor", async (r) => {
      const body = r.request().postDataJSON();
      sent.push({ body, auth: r.request().headers().authorization });
      if (daily) return r.fulfill({ status: 429, json: { error: "daily" } });
      if (body.mode === "check")
        return r.fulfill({
          headers: { "x-remaining": "38" },
          json: {
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: '{"ok":false,"answer":"B","note":"Açı 50° olmalı."}',
                    },
                  ],
                },
              },
            ],
          },
        });
      const event = (parts) =>
        "data: " +
        JSON.stringify({ candidates: [{ content: { parts } }] }) +
        "\r\n\r\n";
      return r.fulfill({
        headers: { "content-type": "text/event-stream", "x-remaining": "39" },
        body:
          event([{ text: "gizli düşünce", thought: true }]) +
          event([{ text: "Şekilde ABC üçgeni var. $x^2$ " }]) +
          event([{ text: "Cevap: C" }]),
      });
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.click(".profile");
    await page.fill("[name=email]", user.email);
    await page.fill("[name=password]", "fixture-only");
    await page.click("[role=dialog] form .primary");
    await page.locator(".profile").getByText("Çıkış yap").waitFor();
    await page.getByText("Yapay Zekâ").first().click();
    assert.equal(await page.locator("select").first().inputValue(), "cloud");

    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    await page.setInputFiles("input[type=file]", {
      name: "soru.png",
      mimeType: "image/png",
      buffer: png,
    });
    await page.locator(".photo img").waitFor();
    await page.getByRole("button", { name: "Adım adım çöz" }).click();
    await page.getByText("Cevap: C").first().waitFor();
    await page.getByText("İkinci kontrol farklı bir sonuç buldu: B").waitFor();
    await page.getByText("Bugün kalan bulut hakkı: 38").waitFor();
    assert.equal(await page.getByText("gizli düşünce").count(), 0);
    assert.equal(sent.length, 2);
    assert.equal(sent[0].auth, "Bearer aaa.bbb.ccc");
    assert.equal(sent[0].body.mode, "solve");
    assert.equal(sent[0].body.lang, "tr");
    assert.equal(sent[0].body.image.mime, "image/jpeg");
    assert.ok(sent[0].body.image.data.length > 10);
    assert.equal(sent[1].body.mode, "check");
    assert.match(sent[1].body.solution, /Cevap: C/);
    await page.locator("summary", { hasText: "[Fotoğraf]" }).waitFor(); // saved to history
    await page.locator(".katex").first().waitFor();
    assert.equal(await page.locator("details .katex").count(), 0);
    await page.locator("summary").first().click();
    await page.locator("details .katex").waitFor();
    await page.locator("summary").first().click();
    await page.locator("details .katex").waitFor({ state: "detached" });

    // Daily limit: falls back to the on-device model (stopped before download).
    daily = true;
    await page.getByRole("button", { name: "Fotoğrafı kaldır" }).click();
    await page.fill("textarea", "2+2 kaçtır?");
    await page.getByRole("button", { name: "Adım adım çöz" }).click();
    await page
      .getByText("Bugünkü bulut hakkın bitti", { exact: false })
      .waitFor();
    await page
      .getByText("Cihazdaki modele geçildi", { exact: false })
      .waitFor();
    await page.getByRole("button", { name: "Durdur" }).click();
    console.log("AI tutor cloud mock passed");
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
