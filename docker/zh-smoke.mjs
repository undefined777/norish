import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

const output = process.env.SCREENSHOTS;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--no-sandbox"] });
const page = await browser.newPage({ baseURL: "http://localhost:3000", locale: "zh-CN" });
const failures = [];
page.on("pageerror", (e) => failures.push(e.name + ": " + e.message.slice(0, 140)));

async function visit(route) {
  const response = await page.goto(route, { waitUntil: "domcontentloaded" });
  assert(response?.ok(), route + " HTTP " + response?.status());
  await page.locator('html[lang="zh-CN"]').waitFor();
}

async function switchLanguage(label, choice, code) {
  await page.getByRole("button", { name: label, exact: true }).click();
  await page.getByRole("menuitem").filter({ hasText: choice }).click();
  await page.locator('html[lang="' + code + '"]').waitFor();
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("lang"), code);
  assert(
    (await page.context().cookies()).some((c) => c.name === "NEXT_LOCALE" && c.value === code)
  );
}

async function setAccountLanguage(current, choice, code) {
  await page.locator('[data-slot="select-trigger"]').filter({ hasText: current }).click();
  await page.getByRole("option", { name: choice, exact: true }).click();
  await page.locator('html[lang="' + code + '"]').waitFor();
  // Keep the authenticated session, but discard any language chosen on the login page.
  await page.context().clearCookies({ name: "NEXT_LOCALE" });
  await page.reload({ waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("html").getAttribute("lang"), code);
}

try {
  await visit("/login");
  await switchLanguage("语言", "English", "en");
  await switchLanguage("Language", "简体中文", "zh-CN");
  await visit("/signup");
  const password = randomUUID();
  await page.locator('input[name="name"]').fill("试菜员");
  await page.locator('input[name="email"]').fill("test@example.com");
  await page.locator('input[name="password"]').fill(password);
  await page.locator('input[name="confirmPassword"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !["/login", "/signup"].includes(url.pathname));
  await visit("/settings/account");
  await setAccountLanguage("简体中文", "English", "en");
  await setAccountLanguage("English", "简体中文", "zh-CN");
  const sizes = [
    [375, 812],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1440, 900],
    [1920, 1080],
  ];
  for (const [name, route] of Object.entries({
    library: "/",
    calendar: "/calendar",
    groceries: "/groceries",
    settings: "/settings/account",
  })) {
    await visit(route);
    assert(!new URL(page.url()).pathname.startsWith("/login"), "Missing session");
    await page
      .getByText(/[\u4e00-\u9fff]/)
      .filter({ visible: true })
      .first()
      .waitFor();
    if (name === "settings") await page.getByText("个人资料", { exact: true }).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(350);
      if (name === "calendar" && width === 1440) {
        await page
          .getByText(/\d+月\d+日/)
          .filter({ visible: true })
          .first()
          .waitFor();
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 1) failures.push(name + " " + width + "px: overflow " + overflow);
      await page.screenshot({
        path: output + "/" + name + "-" + width + ".png",
        animations: "disabled",
      });
    }
  }
  assert.deepEqual(failures, []);
} catch (error) {
  await page.screenshot({ path: output + "/failure.png", animations: "disabled" });
  throw error;
} finally {
  await browser.close();
}
