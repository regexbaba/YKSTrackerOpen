const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
(async () => {
  const server = await (
    await import("vite")
  ).preview({ preview: { host: "127.0.0.1", port: 0, strictPort: true } });
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1400, height: 930 },
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e);
      console.log(e);
    });
    await page.goto(server.resolvedUrls.local[0]);
    const click = (sel) => page.locator(sel).first().click();
    await page.waitForSelector(".hero");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "desktop.tmp.png" });
    assert.match(
      await page.locator("h1").evaluate((e) => getComputedStyle(e).fontFamily),
      /DM Sans/,
    );
    assert.match(
      await page
        .locator(".badge")
        .first()
        .evaluate((e) => getComputedStyle(e).fontFamily),
      /Sora/,
    );
    assert.equal(
      await page.locator("link[rel=preload][href*=dm-sans]").count(),
      6,
    );
    assert.equal(
      await page.locator("link[rel=preload][href*=sora]").count(),
      0,
    );
    await click(".topicName");
    for (const stage of [25, 50, 75]) {
      await click('[name=stage][value="' + stage + '"]');
      await page.fill("textarea", "Not " + stage);
      await click("form button");
      await page.reload();
      await page.waitForSelector(".partial");
      assert.match(
        await page.locator(".partial").first().textContent(),
        new RegExp(stage + "%"),
      );
      await click(".topicName");
      assert.equal(await page.inputValue("textarea"), "Not " + stage);
      assert.equal(
        await page.inputValue("[name=stage]:checked"),
        String(stage),
      );
    }
    await page.keyboard.press("Escape");
    await click(".box");
    await page.reload();
    await click("nav>div:nth-child(3) button");
    assert.equal(await page.locator(".topic").count(), 1);
    await click(".box");
    await click("nav>div:nth-child(2) button");
    await click(".resume");
    assert.equal(await page.locator(".topic").count(), 1);
    await click(".resume");
    await click(".topicName");
    await page.fill("textarea", "test");
    await click("form button");
    await click(".topicName");
    assert.equal(await page.inputValue("textarea"), "test");
    assert.equal(await page.locator(".bars a").count(), 9);
    await page.keyboard.press("Escape");
    await click(".tabs button:last-child");
    const track = async (v) =>
      page.selectOption(".planTools select", String(v));
    const subjects = () =>
      page
        .locator(".filters select")
        .first()
        .locator("option")
        .evaluateAll((nodes) =>
          nodes
            .map((x) => x.value)
            .filter(Boolean)
            .sort(),
        );
    await track(2);
    assert.deepEqual(
      await subjects(),
      ["Matematik", "Geometri", "Edebiyat", "Tarih", "Coğrafya"].sort(),
    );
    await click(".tabs button");
    assert.equal((await subjects()).length, 10);
    assert.ok(
      (await subjects()).includes("Biyoloji") &&
        (await subjects()).includes("Fizik"),
    );
    await click(".tabs button:last-child");
    await track(1);
    assert.deepEqual(
      await subjects(),
      ["Matematik", "Geometri", "Biyoloji", "Kimya", "Fizik"].sort(),
    );
    await track(3);
    assert.deepEqual(
      await subjects(),
      ["Tarih", "Coğrafya", "Din Kültürü", "Felsefe Grubu", "Edebiyat"].sort(),
    );
    await track(4);
    assert.equal(await page.locator(".tabs button").count(), 1);
    await track(0);
    await click(".tabs button:last-child");
    await page.fill(".filters input", "Trigonometri");
    assert.equal(await page.locator(".topic").count(), 1);
    await click(".box");
    await click(".toast button");
    assert.equal(await page.locator(".topic").count(), 1);
    await click("nav>div:nth-child(6) button");
    await page.fill("textarea", "Test question \\(x=6\\)");
    await click("form button");
    await page.locator(".katex").first().waitFor();
    await click("nav>div:nth-child(9) button");
    await click(".primary");
    await page.waitForFunction(() =>
      document.querySelector("header").textContent.includes("24:"),
    );
    await click(".primary");
    await click("nav>div:nth-child(5) button");
    await page.fill("[name=right]", "81");
    await page.fill("[name=wrong]", "4");
    await click("form button");
    await page.getByText("80 net").waitFor();
    await click("nav>div:nth-child(10) button");
    await page.selectOption("[name=track]", "1");
    await click("form button");
    await click(".soft");
    await page.fill("[name=q]", "25");
    await click("form button");
    await page.reload();
    await page.locator(".goal").getByText("25", { exact: true }).waitFor();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector(".hero");
    await page.context().setOffline(false);
    await click("nav>div:nth-child(10) button");
    await page.selectOption("[name=track]", "0");
    await click("form button");
    await click("nav>div:nth-child(1) button");
    // Dark is the default; toggling switches to light and back, and persists.
    assert.equal(await page.locator("html").getAttribute("class"), "dark");
    await click(".theme");
    assert.equal(await page.locator("html").getAttribute("class"), "");
    await click(".theme");
    await click(".language");
    await page.reload();
    await page.getByRole("heading", { name: "Overview" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("class"), "dark");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByText("Paragraph comprehension").waitFor();
    await page.screenshot({ path: "mobile.tmp.png" });
    await click(".topicName");
    await page.screenshot({ path: "stage.tmp.png" });
    assert.ok(
      await page
        .locator("[role=dialog]")
        .evaluate((e) => e.scrollWidth <= e.clientWidth),
    );
    await page.keyboard.press("Escape");
    assert.equal(
      await page.locator("[rel=apple-touch-icon]").getAttribute("href"),
      "/logo192.png",
    );
    for (const width of [320, 768, 1024, 1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (let i = 1; i <= 11; i++) {
        if (width <= 980) await click("header .mobile");
        await click("nav>div:nth-child(" + i + ") button");
        const w = await page.evaluate(
          () => document.documentElement.scrollWidth,
        );
        assert.ok(w <= width, "page " + i + " at " + width + " overflows " + w);
      }
    }
    await page.fill("[name=task]", "20 soru");
    await click(".daily form button");
    await click(".taskLine input");
    await click('[aria-label="Next day"]');
    assert.equal(await page.locator(".taskLine").count(), 0);
    await click('[aria-label="Previous day"]');
    assert.ok(await page.isChecked(".taskLine input"));
    await click("header .mobile");
    await click("nav>div:first-child button");
    await click(".topicName");
    await click(".lessonBox summary");
    await click(".lesson [aria-pressed=false]");
    await click(".lesson details summary");
    const fakePlayer = () => {
      window.YT = {
        Player: class {
          constructor(el, options) {
            el.textContent = "Start " + options.playerVars.start;
            queueMicrotask(() => {
              options.events.onReady({});
              options.events.onStateChange({ data: 2 });
            });
          }
          getCurrentTime() {
            return 96;
          }
          destroy() {}
        },
      };
    };
    await page.evaluate(fakePlayer);
    await page.addInitScript(fakePlayer);
    await click(".videoItem > button");
    await page.locator(".videoItem").getByText(/1:36/).first().waitFor();
    const preset = await page.locator(".videoItem").count();
    assert.ok(preset > 0);
    await page.fill("[name=url]", "https://youtu.be/JsCNYpWIk5s");
    await click(".lesson form button");
    await page.waitForSelector(".videoItem .row button");
    await page.reload();
    await click(".topicName");
    await click(".lessonBox summary");
    await page.waitForSelector(".videoItem .row button");
    await click(".videoItem > button");
    await page.getByText("Start 96").waitFor();
    await click(".videoItem .row button");
    assert.equal(await page.locator(".videoItem").count(), preset);
    await page.keyboard.press("Escape");
    assert.deepEqual(errors, []);
    const focus = await browser.newPage({ serviceWorkers: "block" });
    await focus.clock.install();
    await focus.goto(server.resolvedUrls.local[0]);
    await focus.locator("nav button").nth(8).click();
    await focus.locator(".primary").first().click();
    await focus.locator("nav button").nth(1).click();
    await focus.clock.fastForward(1501000);
    await focus
      .locator("[role=dialog]")
      .getByText("Mola", { exact: true })
      .waitFor({ timeout: 5000 });
    await focus.clock.fastForward(5000);
    assert.equal(
      await focus.evaluate(() =>
        Object.values(JSON.parse(localStorage.guest).activity).reduce(
          (n, a) => n + a[2],
          0,
        ),
      ),
      25,
    );
    await focus.close();
    console.log("UI passed");
    if (process.argv.includes("--cpu")) {
      page.on("response", (r) =>
        console.log(r.status(), new URL(r.url()).pathname.slice(-50)),
      );
      page.on("requestfailed", (r) => console.log(r.failure()?.errorText));
      page.on("console", (m) => console.log(m.text().slice(0, 150)));
      await click("header .mobile");
      await click("nav>div:nth-child(8) button");
      await page.selectOption("select", "cpu");
      await page.fill("textarea", "2x + 6 = 18. Find x in at most 20 words.");
      await click(".primary");
      const monitor = setInterval(
        async () =>
          console.log(await page.locator("article p").allTextContents()),
        15000,
      );
      try {
        await page
          .locator("details, [role=status]:not(:empty)")
          .first()
          .waitFor({ timeout: 300000 });
      } finally {
        clearInterval(monitor);
      }
      console.log(
        await page.locator("details, [role=status]").allTextContents(),
      );
      assert.equal(await page.locator("details").count(), 1);
    }
  } finally {
    await browser.close();
    await server.close();
  }
})();
