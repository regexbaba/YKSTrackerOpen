// Profile settings + CSP contract test. Supabase is mocked locally.
// Build first with the test env from docs/gelistirme.md (outDir test-results/auth).
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const csp = fs
    .readFileSync("netlify.toml", "utf8")
    .match(/Content-Security-Policy = "([^"]+)"/)[1]
    .replace("; upgrade-insecure-requests", "");
  const { preview } = await import("vite");
  const server = await preview({
    build: { outDir: "test-results/auth" },
    preview: {
      host: "127.0.0.1",
      port: 0,
      headers: { "Content-Security-Policy": csp },
    },
  });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(6500);
    const violations = [];
    page.on("console", (m) => {
      if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
    });
    const user = {
      id: "11111111-1111-4111-8111-111111111111",
      email: "demo@example.com",
      role: "authenticated",
      aud: "authenticated",
      app_metadata: { provider: "email" },
      user_metadata: {},
    };
    let uploaded = 0;
    await page.route("https://study-test.supabase.co/**", async (r) => {
      const req = r.request(),
        path = new URL(req.url()).pathname;
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      };
      const json = (body) => r.fulfill({ headers, json: body });
      if (req.method() === "OPTIONS")
        return r.fulfill({ headers, status: 200 });
      if (path.endsWith("/token"))
        return json({
          user,
          access_token: "test-session",
          refresh_token: "fixture",
          token_type: "bearer",
          expires_in: 3600,
        });
      if (path.endsWith("/dashboard_stats"))
        return json({ accounts: 12, students: 8, calls: 14 });
      if (path.endsWith("/logout")) return r.fulfill({ headers, status: 204 });
      if (path.endsWith("/user")) {
        if (req.method() === "PUT")
          Object.assign(user.user_metadata, req.postDataJSON().data);
        for (const k in user.user_metadata)
          if (user.user_metadata[k] === null) delete user.user_metadata[k];
        return json(user);
      }
      if (path.startsWith("/storage/v1/object/public/avatars/"))
        return r.fulfill({
          headers: { ...headers, "Content-Type": "image/png" },
          body: Buffer.from(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
            "base64",
          ),
        });
      if (path.startsWith("/storage/v1/object/avatars")) {
        uploaded++;
        return json({ Key: "avatars/" + user.id + "/avatar" });
      }
      if (path === "/rest/v1/study")
        return json(req.method() === "GET" ? [] : { revision: 1 });
      return r.fulfill({ headers, status: 404 });
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.getByText("Ayarlar").click();
    await page.getByText("Fotoğraf ve kullanıcı adı için giriş yap").click();
    await page.fill("[name=email]", user.email);
    await page.fill("[name=password]", "fixture-only");
    await page.click("[role=dialog] form .primary");
    await page.locator(".profile").getByText("Çıkış yap").waitFor();
    await page.getByText("Ayarlar").click();
    await page.fill("[name=username]", "<b>x</b>");
    await page.getByRole("button", { name: "Kaydet" }).first().click();
    await page.getByText("3–24 karakter", { exact: false }).waitFor();
    await page.fill("[name=username]", "Çalışkan Öğrenci");
    await page.getByRole("button", { name: "Kaydet" }).first().click();
    await page.locator(".profile").getByText("Çalışkan Öğrenci").waitFor();
    assert.equal(user.user_metadata.username, "Çalışkan Öğrenci");
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    );
    await page.setInputFiles("input[type=file]", {
      name: "me.png",
      mimeType: "image/png",
      buffer: png,
    });
    await page.locator(".profile img").waitFor();
    assert.equal(uploaded, 1);
    assert.match(user.user_metadata.avatar, /^https:\/\/.+avatars\/.+\?v=\d+$/);
    await page.getByText("Fotoğrafı kaldır").click();
    await page.locator(".profile img").waitFor({ state: "detached" });
    assert.equal(user.user_metadata.avatar, undefined);
    await page.getByText(user.email, { exact: false }).first().waitFor();
    await page.getByText("Yönetici paneli").waitFor();
    await page.locator(".adminTag").waitFor();
    let prompts = 0;
    page.on("dialog", (dialog) =>
      ++prompts === 1 ? dialog.dismiss() : dialog.accept(),
    );
    await page.locator(".profile").click();
    await page.locator(".adminTag").waitFor();
    await page.locator(".profile").click();
    await page.locator(".profile").getByText("Giriş yap").waitFor();
    assert.equal(prompts, 2);
    assert.deepEqual(violations, []);
    console.log("Profile settings and CSP mock passed");
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
