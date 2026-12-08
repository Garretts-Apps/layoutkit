import { expect, test, type Page } from "@playwright/test";

// Adaptation rules in layoutkit.css: print, forced colors, and higher contrast.
// One project is enough: these are computed-style checks, not layout walks.
const FIXTURE = "/__css-fixture";
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/layoutkit.css">
<lk-progress id="progress"></lk-progress>
<lk-box id="sticky" sticky>sticky</lk-box>
<lk-sidebar id="side" sticky><nav id="side-first">nav</nav><p>body</p></lk-sidebar>
<lk-scroll-area id="area" snap direction="vertical" max-h="sm"><div>a</div><div>b</div></lk-scroll-area>
<lk-row id="snaprow" snap><div>a</div><div>b</div></lk-row>
<lk-card id="card">card</lk-card>
<lk-divider id="divider"></lk-divider>
<lk-divider id="vdivider" orientation="vertical"></lk-divider>
<span id="canvastext" style="color: CanvasText"></span>`;

const style = (page: Page, selector: string, prop: string) =>
  page.locator(selector).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe("layoutkit.css adaptation", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-light", "computed-style checks run once");
    await page.route(`**${FIXTURE}`, (route) => route.fulfill({ contentType: "text/html", body: html }));
    await page.goto(FIXTURE);
  });

  test("screen styles are unchanged", async ({ page }) => {
    expect(await style(page, "#sticky", "position")).toBe("sticky");
    expect(await style(page, "#card", "break-inside")).toBe("auto");
    expect(await style(page, "#area", "overflow-y")).not.toBe("visible");
  });

  test("print drops sticky, fixed, and clipped scrolling", async ({ page }) => {
    await page.emulateMedia({ media: "print" });
    for (const id of ["#progress", "#sticky", "#side-first"]) {
      expect(await style(page, id, "position"), id).toBe("static");
    }
    expect(await style(page, "#area", "overflow-y")).toBe("visible");
    expect(await style(page, "#area", "max-block-size")).toBe("none");
    expect(await style(page, "#snaprow", "overflow-x")).toBe("visible");
    expect(await style(page, "#snaprow", "flex-wrap")).toBe("wrap");
    expect(await style(page, "#card", "break-inside")).toBe("avoid");
  });

  test("forced colors map borders to system colors", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const canvasText = await style(page, "#canvastext", "color");
    expect(await style(page, "#card", "border-top-color")).toBe(canvasText);
    const grayText = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "GrayText";
      document.body.append(probe);
      return getComputedStyle(probe).color;
    });
    expect(await style(page, "#divider", "border-top-color")).toBe(grayText);
    expect(await style(page, "#vdivider", "border-left-color")).toBe(grayText);
  });

  test("more contrast uses the full text color for borders", async ({ page }) => {
    await page.emulateMedia({ contrast: "more" });
    const color = await style(page, "#card", "color");
    expect(await style(page, "#card", "border-top-color")).toBe(color);
    expect(await style(page, "#divider", "border-top-color")).toBe(await style(page, "#divider", "color"));
    expect(await style(page, "#vdivider", "border-left-color")).toBe(await style(page, "#vdivider", "color"));
  });
});
