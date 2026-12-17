import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

// Computed geometry for layoutkit.css: sizes and positions in a real layout,
// not declared values. Each fixture is served from a route, so it runs on the
// same stylesheet the site ships.
const FIXTURE = "/__geometry-fixture";

const doc = (body: string, dir = "ltr") =>
  `<!doctype html><html dir="${dir}"><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
  `<link rel="stylesheet" href="/layoutkit.css"><style>body { margin: 0; } section { margin-block-end: 1rem; }</style>` +
  `<body>${body}</body></html>`;

const load = async (page: Page, html: string) => {
  await page.route(`**${FIXTURE}`, (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto(FIXTURE);
};

type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number };
const rect = (page: Page, selector: string): Promise<Box> =>
  page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  });
const childTops = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => [...el.children].map((c) => Math.round(c.getBoundingClientRect().top)));

const NESTED = {
  grid: '<lk-grid cols="3" gap="sm"><div>One</div><div>Two</div><div>Three</div></lk-grid>',
  switcher: "<lk-switcher><div>One</div><div>Two</div></lk-switcher>",
  sidebar: "<lk-sidebar><nav>Nav</nav><p>Content</p></lk-sidebar>",
};
const PARENTS: Record<string, (inner: string, id: string) => string> = {
  "lk-row": (inner) => `<lk-row><button type="button">Go</button>${inner}</lk-row>`,
  "lk-row wrap": (inner) => `<lk-row wrap><button type="button">Go</button>${inner}</lk-row>`,
  "lk-stack align=center": (inner) => `<lk-stack align="center">${inner}</lk-stack>`,
  "lk-center": (inner) => `<div style="position: relative; block-size: 20rem;"><lk-center>${inner}</lk-center></div>`,
  "inline-block": (inner) => `<div style="display: inline-block;">${inner}</div>`,
  "lk-popover": (inner, id) => `<lk-popover popover="manual" id="pop-${id}">${inner}</lk-popover>`,
};

test.describe("layoutkit.css geometry", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(!["desktop-light", "narrow-light"].includes(info.project.name), "geometry runs at one wide and one narrow width");
  });

  test("containers nested in shrink-to-fit parents keep a usable width", async ({ page }) => {
    let body = "";
    const cases: [string, string][] = [];
    for (const [parent, wrap] of Object.entries(PARENTS)) {
      for (const [kind, markup] of Object.entries(NESTED)) {
        const id = `n${cases.length}`;
        cases.push([id, `${kind} in ${parent}`]);
        body += `<section>${wrap(markup.replace(/^<(lk-[a-z]+)/, `<$1 id="${id}"`), id)}</section>`;
      }
    }
    await load(page, doc(body));
    await page.evaluate(() => document.querySelectorAll<HTMLElement>("lk-popover[popover]").forEach((el) => el.showPopover()));
    const viewport = page.viewportSize()!.width;
    for (const [id, label] of cases) {
      const box = await rect(page, `#${id}`);
      expect(box.width, `${label} width`).toBeGreaterThan(150);
      expect(box.right, `${label} stays in the viewport`).toBeLessThanOrEqual(viewport + 1);
    }
  });

  test("containers in block parents still fill them", async ({ page }) => {
    await load(page, doc(`<section><lk-grid id="g" cols="3"><div>a</div><div>b</div><div>c</div></lk-grid></section>
      <lk-stack><lk-switcher id="s"><div>a</div><div>b</div></lk-switcher></lk-stack>`));
    const viewport = page.viewportSize()!.width;
    expect(Math.round((await rect(page, "#g")).width)).toBe(viewport);
    expect(Math.round((await rect(page, "#s")).width)).toBe(viewport);
  });

  test('container="off" with at="flex" stacks below --lk-switch-at', async ({ page }) => {
    await load(page, doc(`
      <div style="inline-size: 18rem"><lk-switcher id="narrow" container="off" at="flex"><div>a</div><div>b</div></lk-switcher></div>
      <div style="inline-size: 40rem; max-inline-size: none"><lk-switcher id="wide" container="off" at="flex"><div>a</div><div>b</div></lk-switcher></div>
      <div style="inline-size: 18rem"><lk-switcher id="contained" at="flex"><div>a</div><div>b</div></lk-switcher></div>
      <div style="inline-size: 40rem"><lk-switcher id="many" container="off" at="flex"><div>1</div><div>2</div><div>3</div><div>4</div><div>5</div></lk-switcher></div>`));
    const [a, b] = await childTops(page, "#narrow");
    expect(b, "narrow switcher stacks").toBeGreaterThan(a);
    const [c, d] = await childTops(page, "#contained");
    expect(d, "the container version still stacks").toBeGreaterThan(c);
    const many = await childTops(page, "#many");
    expect(new Set(many).size, "past the limit every child stacks").toBe(5);
    if (page.viewportSize()!.width >= 640) {
      const [e, f] = await childTops(page, "#wide");
      expect(f, "wide switcher stays a row").toBe(e);
    }
  });

  test("enumerated at thresholds still stack from the switcher's own width", async ({ page }) => {
    const cases: [string, string, boolean][] = [
      ["xs", "18rem", true], ["xs", "22rem", false],
      ["sm", "22rem", true], ["sm", "26rem", false],
      ["md", "28rem", true], ["md", "32rem", false],
      ["lg", "34rem", true], ["lg", "42rem", false],
      ["xl", "44rem", true], ["xl", "50rem", false],
      ["2xl", "60rem", true], ["2xl", "66rem", false],
    ];
    await load(page, doc(cases.map(([at, width], i) =>
      `<div style="inline-size: ${width}"><lk-switcher id="at${i}" at="${at}"><div>a</div><div>b</div></lk-switcher></div>`).join("")));
    for (const [i, [at, width, stacks]] of cases.entries()) {
      const [a, b] = await childTops(page, `#at${i}`);
      expect(b > a, `at="${at}" in ${width} ${stacks ? "stacks" : "stays a row"}`).toBe(stacks);
    }
  });

  test("containers inside a switcher share its row without sibling-count()", async ({ page }) => {
    // Browsers without sibling-count() keep flex-basis: auto on switcher
    // children, so a container child must still report no content width.
    const css = readFileSync(join(process.cwd(), "layoutkit.css"), "utf8")
      .replace(/@supports \(flex-basis: calc\(sibling-count\(\) \* 1%\)\) \{[\s\S]*?\n {2}\}\n/, "");
    expect(css).not.toContain("sibling-count()");
    const html = doc(`<div style="inline-size: 40rem"><lk-switcher id="outer">
      <lk-grid cols="2"><div>a</div><div>b</div></lk-grid>
      <lk-sidebar><nav>n</nav><p>c</p></lk-sidebar>
      <lk-switcher><div>x</div><div>y</div></lk-switcher>
    </lk-switcher></div>`).replace('<link rel="stylesheet" href="/layoutkit.css">', `<style>${css}</style>`);
    await load(page, html);
    const tops = await childTops(page, "#outer");
    expect(new Set(tops).size, "all three on one row").toBe(1);
  });

  test("snap scroll buttons point the right way in RTL", async ({ page }) => {
    await load(page, doc(`<lk-row id="ltr" snap><div>a</div><div>b</div></lk-row><lk-row id="rtl" dir="rtl" snap><div>a</div><div>b</div></lk-row>`));
    const content = (id: string, edge: string) =>
      page.locator(`#${id}`).evaluate((el, e) => getComputedStyle(el, `::scroll-button(${e})`).content, edge);
    const supported = await page.evaluate(() => CSS.supports("selector(::scroll-button(inline-start))"));
    test.skip(!supported, "::scroll-button() is not supported here");
    expect(await content("ltr", "inline-start")).toContain("‹");
    expect(await content("ltr", "inline-end")).toContain("›");
    expect(await content("rtl", "inline-start")).toContain("›");
    expect(await content("rtl", "inline-end")).toContain("‹");
  });

  test('adapt="off" keeps justify, place, and center', async ({ page }) => {
    await load(page, doc(`
      <lk-row id="justify" adapt="off" justify="center"><span>a</span><span>b</span></lk-row>
      <lk-row id="place" adapt="off" place="end"><span>a</span></lk-row>
      <lk-row id="center" adapt="off" center><span>a</span><span>b</span></lk-row>
      <lk-stack id="stack" adapt="off" justify="end" style="block-size: 10rem"><span>a</span></lk-stack>
      <lk-row id="solo" adapt="off"><span>a</span></lk-row>`));
    const viewport = page.viewportSize()!.width;
    for (const id of ["justify", "center"]) {
      const first = await rect(page, `#${id} > :first-child`);
      const last = await rect(page, `#${id} > :last-child`);
      expect(Math.abs((first.left + last.right) / 2 - viewport / 2), `${id} is centered`).toBeLessThan(2);
    }
    expect((await rect(page, "#place > span")).right).toBeGreaterThan(viewport - 2);
    const stack = await rect(page, "#stack");
    expect((await rect(page, "#stack > span")).bottom).toBeGreaterThan(stack.bottom - 2);
    expect((await rect(page, "#solo > span")).left, "solo opt-out still starts at the start").toBeLessThan(2);
  });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`progress bar grows from the inline start (${dir})`, async ({ page }) => {
      await load(page, doc(`<style>#bar { animation: none; transform: scaleX(0.5); }</style><lk-progress id="bar"></lk-progress>`, dir));
      const viewport = page.viewportSize()!.width;
      const bar = await rect(page, "#bar");
      expect(Math.round(bar.width)).toBe(Math.round(viewport / 2));
      if (dir === "ltr") expect(Math.round(bar.left)).toBe(0);
      else expect(Math.round(bar.right)).toBe(viewport);
    });

    test(`grid pattern draws in ${dir}`, async ({ page }) => {
      await load(page, doc(`<lk-box id="p" pattern="grid">x</lk-box>`, dir));
      const image = await page.locator("#p").evaluate((el) => getComputedStyle(el).backgroundImage);
      expect(image).toContain("repeating-linear-gradient");
      expect(image).toContain(dir === "ltr" ? "to right" : "to left");
    });
  }

  test('the README empty state with overlay="off" stays in flow', async ({ page }) => {
    await load(page, doc(`
      <h1 id="title">Results</h1>
      <section aria-labelledby="empty-heading" id="empty">
        <lk-center overlay="off" style="min-block-size: 20rem;">
          <lk-stack gap="sm" align="center">
            <h2 id="empty-heading">No results</h2>
            <p>Try changing the filters.</p>
            <button type="button">Reset filters</button>
          </lk-stack>
        </lk-center>
      </section>
      <p id="after">Footer text</p>`));
    const title = await rect(page, "#title");
    const center = await rect(page, "#empty > lk-center");
    const after = await rect(page, "#after");
    expect(center.top, "starts below the heading").toBeGreaterThanOrEqual(title.bottom);
    expect(after.top, "pushes later content down").toBeGreaterThanOrEqual(center.bottom);
    expect(Math.round(center.height)).toBeGreaterThanOrEqual(320);
    const hit = await page.evaluate(() => {
      const r = document.getElementById("title")!.getBoundingClientRect();
      return document.elementFromPoint(r.left + 4, r.top + r.height / 2)?.id;
    });
    expect(hit, "the heading is not covered").toBe("title");
  });
});
