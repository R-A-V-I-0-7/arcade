// Optional Playwright smoke test against a locally served arcade.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL(process.env.ARCADE_URL || "http://127.0.0.1:8000/");
const routes = [
  // Relative page, steps to start, pause control, menu, optional frozen metric.
  ["echo/", ["#start"], "#pause", "#overlay"],
  ["powder/", ["#launch"], "#pause", "#panel"],
  ["selene/", ["#launch"], "#pause", "#panel"],
  ["peak-hour/", ["#start"], "#start", "dialog", "#time"],
  ["peak-hour/classic.html", ["#go"], "#go", "dialog", "progress"],
  ["bankshot/", ["#fake"], "#pause", "dialog", "#clock"],
  [
    "going-under/",
    ["#practice", "dialog .primary"],
    "#menu",
    "dialog",
    "#clock",
  ],
  ["purradox/", ["#start", "#wait"], "#pause", "dialog", "#turn"],
  ["skyrend/", ["#launch"], "#pause", "dialog"],
  ["afterglow/", ["#start"], "#pause", "dialog", "#time"],
];
async function noExit(page) {
  assert.equal(await page.locator(".exit-link").count(), 0);
  assert.equal(await page.getByText("Close game", { exact: true }).count(), 0);
}
async function checkDisplay(page) {
  const toggle = page.locator("#landscape");
  if (!(await page.evaluate(() => navigator.maxTouchPoints))) {
    assert.equal(await toggle.count(), 0);
    return;
  }
  await toggle.tap();
  await page.waitForFunction(
    () => document.fullscreenElement === document.documentElement,
  );
  await page.waitForSelector('#landscape[aria-pressed="true"]');
  await toggle.tap();
  await page.waitForFunction(() => !document.fullscreenElement);
  await page.waitForSelector('#landscape[aria-pressed="false"]');
}
async function checkMenus(page) {
  for (const [route, steps, pause, selector, metric] of routes) {
    await page.goto(new URL("games/" + route, base).href);
    const under = route === "going-under/";
    await checkDisplay(page);
    if (under) {
      for (const id of ["rules", "create", "join", "practice"]) {
        await page.click("#" + id);
        await noExit(page);
        await page
          .getByRole("button", {
            name: id === "rules" ? "Got it" : "Back",
            exact: true,
          })
          .click();
      }
    }
    for (const step of steps) await page.click(step);
    // A visible close icon can still be covered by a canvas in landscape.
    await page.locator("a.arcade-close").click({ trial: true });
    if (await page.locator("#landscape").count())
      await page.locator("#landscape").tap({ trial: true });
    await page.click(pause);
    const menu = page.locator(selector);
    const choose = (name) =>
      menu.getByRole("button", { name, exact: true }).click();
    const read = () =>
      page
        .locator(metric)
        .first()
        .evaluate((el) => el.value ?? el.textContent);
    const paused = metric && (await read());
    await noExit(page);
    await choose("How to play");
    await noExit(page);
    if (metric) {
      await page.waitForTimeout(1100);
      assert.equal(await read(), paused, route + " advanced during the guide");
    }
    if (route === "going-under/") await choose("Got it");
    await choose("Resume");
    if (under) {
      await page.click(pause);
      await choose("End practice");
      await page.waitForSelector("#home");
    }
    if (route === "purradox/") {
      // Record the first double, open the gate, then finish the vault.
      await page.click("#undo");
      for (const key of "wwaaarwwwwwwddwwaa") await page.keyboard.press(key);
      await menu.getByRole("button", { name: "Next vault" }).waitFor();
      await noExit(page);
      await choose("Main menu");
      await page.waitForSelector("#home");
    }
    await page.click("a.arcade-close");
    await page.waitForURL(base.href, { waitUntil: "commit" });
  }
}
async function checkDefaultDisplay(page) {
  const touch = await page.evaluate(() => !!navigator.maxTouchPoints);
  const fullscreen = () => page.evaluate(() => !!document.fullscreenElement);
  if (!touch) return assert.equal(await fullscreen(), false);

  // Chromium can enter fullscreen in CI, but the host has no rotating screen.
  await page.waitForFunction(() => !!document.fullscreenElement);
  await page.getByRole("button", { name: "Switch to portrait" }).tap();
  await page.getByRole("button", { name: "Switch to landscape" }).waitFor();
  assert(await fullscreen());
  await page.getByRole("button", { name: "Exit fullscreen" }).tap();
  await page.waitForFunction(() => !document.fullscreenElement);
  assert.deepEqual(await page.evaluate(() => window.rotations), [
    "landscape",
    "portrait",
    "unlock",
  ]);
}
async function checkInfinite(page) {
  for (const [game, start, resume, modes, metric] of [
    ["powder", "#launch", "#launch", "#modes", "#panel p"],
    ["afterglow", "#start", "#resume", "#back", "#time"],
  ]) {
    await page.goto(new URL("games/" + game + "/", base).href);
    if (game === "afterglow") {
      await page.evaluate(() => {
        window.rotations = [];
        screen.orientation.lock = async (mode) => window.rotations.push(mode);
        screen.orientation.unlock = () => window.rotations.push("unlock");
      });
    }
    await page.click("#infinite");
    assert.equal(
      await page.evaluate(() => !!document.fullscreenElement),
      false,
    );
    assert.equal(await page.getAttribute("#infinite", "aria-pressed"), "true");
    await page.click(start);
    if (game === "afterglow") await checkDefaultDisplay(page);
    const distance = game === "afterglow" ? "#time" : "#hud";
    await page.waitForFunction(
      (selector) =>
        /[1-9]\d* m/i.test(document.querySelector(selector).textContent),
      distance,
    );
    await page.click("#pause");
    const paused = await page.textContent(metric);
    assert.match(paused, /\d+ m/i);
    await page.click("#rules");
    const guide = page.locator(
      game === "afterglow" ? "dialog .message" : "#panel p",
    );
    assert.match(
      await guide.textContent(),
      game === "afterglow" ? /Infinite/ : /12 seconds/,
    );
    await page.click(resume);
    await page.click("#pause");
    await page.click(modes);
    assert.match(
      await page.textContent(game === "afterglow" ? "#record" : "small"),
      /Best [1-9]\d* m/i,
    );
    await page.click("#standard");
    assert.equal(await page.getAttribute("#standard", "aria-pressed"), "true");
    await page.click(start);
    await page.waitForSelector("#pause");
    assert.equal(
      await page.evaluate(() => !!document.fullscreenElement),
      false,
    );
    await page.waitForFunction(
      (selector) =>
        /(s$|GATE)/.test(document.querySelector(selector).textContent),
      distance,
    );
  }
}
async function checkShelf(page) {
  await page.goto(base.href);
  await page.waitForSelector("article button");
  const total = () => page.locator("article:visible").count();
  const count = await total();
  assert.equal(count, routes.length - 1);
  assert.equal(await page.locator(".games #private").count(), 0);
  await page.click('[data-kind="multi"]');
  assert.equal(await total(), 1);
  await page.click("#under button");
  await page.reload();
  await page.waitForSelector("article button");
  await page.click('[data-kind="saved"]');
  assert.equal(await total(), 1);
  await page.click("#under button");
  assert.equal(await total(), 0);
  await page.click("#empty button");
  assert.equal(await total(), count);
  await page.click("#private");
  await page.waitForSelector("#options .helper");
  assert(await page.isHidden("#hud"));
  await checkDisplay(page);
  await page.click("a.arcade-close");
  await page.waitForURL(base.href, { waitUntil: "commit" });
}
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    for (const [width, height] of [
      [412, 915],
      [810, 360],
      [1240, 780],
    ]) {
      const page = await browser.newPage({
        viewport: { width, height },
        hasTouch: width < 1000,
        isMobile: width < 1000,
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await checkShelf(page);
      await checkMenus(page);
      await checkInfinite(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log("Passed at", width, height);
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
