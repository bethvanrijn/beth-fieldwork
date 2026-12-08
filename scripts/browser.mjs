import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const root = new URL(
  process.argv[2] ?? process.env.BASE_URL ?? "http://localhost:3000",
);
const output = path.resolve(process.env.SCREENSHOT_DIR ?? "artifacts");
const routes = [
  "/",
  "/work",
  "/writing",
  "/about",
  "/workshop",
  "/lab",
  "/ventures",
  "/notes",
  "/logbook",
  "/now",
  "/contact",
];
const labPath = "/lab/interference-atlas";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true,
});
const errors = new Set();
await mkdir(output, { recursive: true });

async function visit(page, route) {
  const response = await page.goto(new URL(route, root).href, {
    // Turnstile keeps a challenge connection open on the guestbook.
    waitUntil: route === "/guestbook" ? "domcontentloaded" : "networkidle",
  });
  assert.ok(response?.ok(), `${route} returned ${response?.status()}`);
  if (route === "/guestbook") {
    await page.getByRole("button", { name: "Post public entry" }).waitFor();
    if (root.origin === "https://bethbot.dev") {
      await page.waitForFunction(() => Boolean(window.turnstile));
    }
  }
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page.locator("main h1").count(),
    1,
    `Expected one main heading on ${route}`,
  );
  const width = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    screen: document.documentElement.clientWidth,
  }));
  assert.ok(
    width.document <= width.screen + 1,
    `Horizontal overflow on ${route}: ${JSON.stringify(width)}`,
  );
}

async function screenshot(page, name) {
  await page.screenshot({
    path: path.join(output, name + ".png"),
    fullPage: true,
    animations: "disabled",
  });
}

function watch(page) {
  page.on("pageerror", (error) => errors.add(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.add(message.text());
  });
}

async function instrumentChecks(page) {
  const plot = page.locator("figure.atlas-lab");
  const seed = plot.locator(".atlas-seed");
  const label = await seed.innerText();
  const geometry = () =>
    plot
      .locator(".atlas-plot > g:last-child > g:nth-child(34) path")
      .first()
      .getAttribute("d");
  const initial = await geometry();
  const reseed = plot.getByRole("button", { name: "Reseed" });
  await reseed.focus();
  await page.keyboard.press("Enter");
  assert.notEqual(await seed.innerText(), label);
  const reseeded = await geometry();
  assert.notEqual(
    reseeded,
    initial,
    "Reseeding should change the rendered relief",
  );
  let previous = reseeded;
  for (const slider of await plot.getByRole("slider").all()) {
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    const next = await geometry();
    assert.notEqual(
      next,
      previous,
      "Keyboard operation should update the plotted wave field",
    );
    previous = next;
  }
  await plot.getByRole("button", { name: "Reset plate" }).click();
  assert.equal(await seed.innerText(), label);
  assert.equal(
    await geometry(),
    initial,
    "Reset should restore the deterministic first plate",
  );
}

try {
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  watch(desktop);
  await visit(desktop, "/");
  await screenshot(desktop, "home-desktop");
  await desktop.keyboard.press("Tab");
  assert.equal(await desktop.locator(":focus").getAttribute("href"), "#main");
  await desktop.keyboard.press("Enter");
  assert.equal(new URL(desktop.url()).hash, "#main");
  await desktop.getByRole("link", { name: "Explore my work" }).click();
  assert.equal(new URL(desktop.url()).pathname.replace(/\/$/, ""), "/work");

  // Follow actual listing links so new essays and project details enter the check automatically.
  const pages = new Set(routes);
  for (const route of pages) {
    await visit(desktop, route);
    const destinations = await desktop
      .locator("a[href]")
      .evaluateAll((anchors) =>
        anchors
          .map((a) => new URL(a.href))
          .filter(
            (u) =>
              u.origin === location.origin && !/\.[a-z\d]+$/i.test(u.pathname),
          )
          .map((u) => u.pathname.replace(/\/$/, "") || "/"),
      );
    for (const destination of destinations) pages.add(destination);
  }
  for (const required of [
    labPath,
    "/workshop/matchday-picks",
    "/notes/near-miss",
  ]) {
    assert.ok(pages.has(required), `Missing internal link to ${required}`);
  }
  await visit(desktop, labPath);
  await instrumentChecks(desktop);
  await screenshot(desktop, "lab-desktop");

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  watch(mobile);
  await visit(mobile, "/");
  await screenshot(mobile, "home-mobile");
  const menu = mobile.locator("header summary");
  await menu.focus();
  await mobile.keyboard.press("Enter");
  const about = mobile
    .getByRole("navigation", { name: "Primary" })
    .getByRole("link", { name: "About" });
  assert.ok(
    await about.isVisible(),
    "The mobile menu must open from the keyboard",
  );
  await about.click();
  assert.equal(new URL(mobile.url()).pathname.replace(/\/$/, ""), "/about");
  for (const route of pages) await visit(mobile, route);
  await visit(mobile, labPath);
  await screenshot(mobile, "lab-mobile");
  assert.deepEqual([...errors], [], "Browser errors");
  console.log(
    `Checked ${pages.size} pages on desktop and mobile. Keyboard navigation and instrument checks passed. Screenshots: ${output}`,
  );
} finally {
  await browser.close();
}
