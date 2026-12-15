// Browser contract test. All Supabase requests are intercepted locally.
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
    page.setDefaultTimeout(6500);
    let row;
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
      if (path.endsWith("/logout")) return r.fulfill({ headers, status: 204 });
      if (path.endsWith("/user")) return json(user);
      if (path.endsWith("/dashboard_stats")) return json(null);
      assert.equal(path, "/rest/v1/study");
      if (req.method() === "GET") return json(row ? [row] : []);
      if (
        req.method() === "PATCH" &&
        new URL(req.url()).searchParams.get("revision") !== "eq." + row.revision
      ) {
        return r.fulfill({
          headers,
          status: 406,
          json: { message: "revision mismatch" },
        });
      }
      row = {
        ...row,
        ...req.postDataJSON(),
        revision: (row?.revision || 0) + 1,
      };
      return json({ revision: row.revision });
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.locator(".topicName").first().click();
    await page.click('[name=stage][value="50"]');
    await page.fill("textarea", "Guest only");
    await page.click("form .primary");
    await page.waitForSelector(".partial");
    await page.click(".profile");
    await page.fill("[name=email]", user.email);
    await page.fill("[name=password]", "fixture-only");
    await page.click("form .primary");
    await page.locator(".profile").getByText("Çıkış yap").waitFor();
    assert.equal(await page.locator(".adminTag").count(), 0);
    assert.equal(await page.locator(".partial").count(), 0);
    for (const level of [25, 75]) {
      await page.locator(".topicName").first().click();
      await page.click('[name=stage][value="' + level + '"]');
      await page.fill("textarea", "Bulut " + level);
      await page.click("form .primary");
      await page.waitForSelector(".profile:enabled");
      assert.ok(!JSON.stringify(row.data).includes("Guest only"));
      assert.equal(Object.values(row.data.partial)[0], level);
      await page.reload();
      await page.waitForSelector(".partial");
      assert.equal(Object.values(row.data.notes)[0], "Bulut " + level);
    }
    await page.locator("nav button").nth(10).click();
    await page.fill("[name=task]", "Test task");
    await page.click(".daily form button");
    await page.waitForSelector(".profile:enabled");
    const revision = row.revision;
    await page.locator(".taskLine input").evaluate((el) => {
      for (let i = 0; i < 5; i++) el.click();
    });
    await page.waitForSelector(".profile:enabled");
    assert.equal(Object.values(row.data.tasks)[0][0].done, true);
    assert.ok(row.revision > revision && row.revision < revision + 5);
    page.once("dialog", (dialog) => dialog.accept());
    await page.click(".profile");
    await page.getByText("Misafir", { exact: false }).first().waitFor();
    await page.waitForSelector(".partial");
    await page.locator(".topicName").first().click();
    assert.equal(await page.inputValue("textarea"), "Guest only");
    await page.keyboard.press("Escape");
    await page.click(".profile");
    await page.fill("[name=email]", user.email);
    await page.fill("[name=password]", "fixture-only");
    await page.click("form .primary");
    await page.locator(".profile").getByText("Çıkış yap").waitFor();
    await page.locator(".topicName").first().click();
    row.revision++;
    await page.fill("textarea", "Outdated");
    await page.click("form .primary");
    await page
      .getByText(/Kaydedilemedi/)
      .first()
      .waitFor();
    assert.equal(Object.values(row.data.notes)[0], "Bulut 75");
    assert.ok(await page.locator(".profile").isDisabled());
    console.log("Account separation, progress and conflict mock passed");
  } finally {
    await browser.close();
    await server.close();
  }
})();
