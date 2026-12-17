/* LayoutKit Playground - vanilla JS, no dependencies.
   Left: LayoutKit markup. Right: the rendered output (styled by the real
   stylesheet). Below: equivalent layout CSS by hand. Nothing is compiled; the
   live preview is just the attribute-selector rules layoutkit.css already
   applies. */
(() => {
  const SPACE = {
    none: "0", px: "1px", "0.5": "0.125rem", "1": "0.25rem", "1.5": "0.375rem",
    "2": "0.5rem", "2.5": "0.625rem", "3": "0.75rem", "3.5": "0.875rem", "4": "1rem",
    "5": "1.25rem", "6": "1.5rem", "7": "1.75rem", "8": "2rem", "9": "2.25rem",
    "10": "2.5rem", "11": "2.75rem", "12": "3rem", "14": "3.5rem", "16": "4rem",
    xs: "0.25rem", sm: "0.5rem", md: "1rem", lg: "1.5rem", xl: "2rem", "2xl": "3rem", "3xl": "4rem",
  };
  const ALIGN = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline" };
  const JUSTIFY = { start: "flex-start", center: "center", end: "flex-end", between: "space-between", around: "space-around", evenly: "space-evenly" };
  const WIDTH = { xs: "20rem", sm: "30rem", md: "40rem", lg: "50rem", xl: "56rem", "2xl": "64rem", "3xl": "80rem", prose: "var(--lk-measure, 65ch)", full: "100%" };
  const MINW = { "2xs": "8rem", xs: "10rem", sm: "12rem", md: "16rem", lg: "20rem", xl: "24rem" };
  const MAXH = { sm: "16rem", md: "24rem", lg: "32rem", screen: "100svh" };
  const PLACE = {
    center: ["center", "center"], top: ["center", "start"], bottom: ["center", "end"],
    start: ["start", "center"], end: ["end", "center"],
    "top-start": ["start", "start"], "top-end": ["end", "start"],
    "bottom-start": ["start", "end"], "bottom-end": ["end", "end"],
  };
  const FLEX = { start: "flex-start", center: "center", end: "flex-end" };
  const has = (p, k) => Boolean(p[k]);
  const str = (p, k, f) => (typeof p[k] === "string" ? p[k] : f);
  const sp = (v) => SPACE[v] ?? "0";
  const widthDecls = (p) => {
    if (!WIDTH[p.width]) return [];
    const decls = [["max-inline-size", WIDTH[p.width]]];
    if (p.width !== "full") decls.push(["margin-inline", "auto"]);
    return decls;
  };
  const placeDecls = (p, mainIsBlock) => {
    const value = str(p, "place", "");
    if (PLACE[value]) {
      const [inl, blk] = PLACE[value];
      const [jc, ai] = mainIsBlock ? [FLEX[blk], FLEX[inl]] : [FLEX[inl], FLEX[blk]];
      return [["justify-content", jc], ["align-items", ai]];
    }
    if (value === "between" || value === "around" || value === "evenly") return [["justify-content", JUSTIFY[value]]];
    return [];
  };

  const BUILDERS = {
    "lk-stack"(p) {
      const placed = placeDecls(p, true);
      const d = [["display", "flex"], ["flex-direction", "column"], ["gap", sp(str(p, "gap", "md"))],
        ["align-items", has(p, "center") ? "center" : ALIGN[str(p, "align", "stretch")]],
        ["justify-content", has(p, "center") ? "center" : JUSTIFY[str(p, "justify", "start")]]];
      if (p.padding) d.push(["padding", sp(p.padding)]);
      if (has(p, "fill")) d.push(["flex", "1 1 0%"]);
      if (has(p, "full-height")) d.push(["min-block-size", "100vh"]);
      if (has(p, "wrap")) d.push(["flex-wrap", "wrap"]);
      d.push(...widthDecls(p), ...placed);
      return d;
    },
    "lk-row"(p) {
      const d = [["display", "flex"], ["flex-direction", has(p, "reverse") ? "row-reverse" : "row"], ["gap", sp(str(p, "gap", "md"))],
        ["align-items", has(p, "center") ? "center" : ALIGN[str(p, "align", "center")]],
        ["justify-content", has(p, "center") ? "center" : JUSTIFY[str(p, "justify", "start")]]];
      if (p.padding) d.push(["padding", sp(p.padding)]);
      if (has(p, "fill")) d.push(["flex", "1 1 0%"]);
      if (has(p, "full-height")) d.push(["min-block-size", "100vh"]);
      if (has(p, "wrap")) d.push(["flex-wrap", "wrap"]);
      if (has(p, "snap")) d.push(["flex-wrap", "nowrap"], ["overflow-x", "auto"], ["overflow-y", "hidden"], ["scroll-snap-type", "x mandatory"]);
      if (has(p, "reverse") || p.reading === "visual") d.push(["reading-flow", "flex-visual"]);
      if (p.reading === "source") d.push(["reading-flow", "source-order"]);
      if (has(p, "sticky") && has(p, "stuck")) d.push(["container-type", "scroll-state"]);
      d.push(...widthDecls(p), ...placeDecls(p, false));
      return d;
    },
    "lk-center"(p) {
      const both = !has(p, "horizontal") && !has(p, "vertical");
      const d = [["display", has(p, "inline") ? "inline-flex" : "flex"], ["flex-direction", "column"],
        ["align-items", both || has(p, "horizontal") ? "safe center" : "stretch"],
        ["justify-content", both || has(p, "vertical") ? "safe center" : "flex-start"]];
      if (has(p, "fill")) d.push(["flex", "1 1 0%"]);
      if (p["full-height"] === "container") d.push(["min-block-size", "100cqb"]);
      else if (has(p, "full-height")) d.push(["min-block-size", "100vh"]);
      if (p.overlay !== "off") d.push(["position", "absolute"], ["inset", "var(--lk-overlay-inset, 0)"]);
      d.push(...widthDecls(p), ...placeDecls(p, true));
      return d;
    },
    "lk-box"(p) {
      const d = [["display", "block"]];
      if (p.padding) d.push(["padding", sp(p.padding)]);
      if (has(p, "fill")) d.push(["flex", "1 1 0%"]);
      if (p.pattern === "checker") d.push(["background-image", "repeating-conic-gradient(#d4d4d8 0% 25%, transparent 0% 50%)"], ["background-size", "1rem 1rem"]);
      else if (p.pattern === "dots") d.push(["background-image", "radial-gradient(circle, #71717a 1px, transparent 1.5px)"], ["background-size", "1rem 1rem"]);
      else if (p.pattern === "grid") d.push(["background-image", "repeating-linear-gradient(to right, #71717a 0 1px, transparent 1px 1.5rem), repeating-linear-gradient(to bottom, #71717a 0 1px, transparent 1px 1.5rem)"]);
      if (p.blend === "color" || p.blend === "saturation" || p.blend === "multiply") d.push(["background-blend-mode", p.blend]);
      d.push(...widthDecls(p));
      return d;
    },
    "lk-card"(p) {
      const radius = p.radius === "none" ? "0" : p.radius === "full" ? "9999px" : p.radius ? `var(--lk-radius-${p.radius})` : "var(--lk-radius-md)";
      const d = [["display", "block"], ["padding", sp(str(p, "padding", "lg"))], ["border-radius", radius],
        ["border", p.border === "none" ? "0" : "1px solid var(--lk-card-border, color-mix(in srgb, currentColor 12%, transparent))"]];
      if (has(p, "surface")) d.push(["background", "var(--lk-surface, color-mix(in srgb, currentColor 6%, transparent))"]);
      if (p.adapt === "figure") d.push(["padding", "0"], ["overflow", "clip"]);
      d.push(...widthDecls(p));
      return d;
    },
    "lk-spread"(p) {
      const d = [["display", "flex"], ["flex-direction", "row"], ["justify-content", "space-between"], ["align-items", ALIGN[str(p, "align", "center")]]];
      if (p.padding) d.push(["padding", sp(p.padding)]);
      d.push(...placeDecls(p, false));
      return d;
    },
    "lk-grid"(p) {
      const d = [["display", "grid"]];
      if (MINW[p.min]) d.push(["grid-template-columns", `repeat(auto-fit, minmax(min(${MINW[p.min]}, 100%), 1fr))`]);
      else if (has(p, "responsive")) d.push(["grid-template-columns", "repeat(auto-fit, minmax(min(var(--lk-min-child-width, 250px), 100%), 1fr))"]);
      else d.push(["grid-template-columns", `repeat(${str(p, "cols", "1")}, minmax(0, 1fr))`]);
      if (p.rows) d.push(["grid-template-rows", `repeat(${str(p, "rows", "1")}, minmax(0, 1fr))`]);
      if (!p["col-gap"] && !p["row-gap"]) d.push(["gap", sp(str(p, "gap", "md"))]);
      if (p["col-gap"]) d.push(["column-gap", sp(p["col-gap"])]);
      if (p["row-gap"]) d.push(["row-gap", sp(p["row-gap"])]);
      if (p.flow === "col") d.push(["grid-auto-flow", "column"]);
      else if (p.flow === "dense") d.push(["grid-auto-flow", "dense"]);
      else if (p.flow === "row") d.push(["grid-auto-flow", "row"]);
      if (p["place-items"]) d.push(["place-items", str(p, "place-items", "stretch")]);
      const place = str(p, "place", "");
      if (PLACE[place]) d.push(["justify-items", PLACE[place][0]], ["align-items", PLACE[place][1]]);
      else if (place === "between" || place === "around" || place === "evenly") d.push(["justify-content", JUSTIFY[place]], ["align-content", JUSTIFY[place]]);
      if (has(p, "subgrid") && p.subgrid !== "rows") d.push(["grid-template-columns", "subgrid"], ["grid-column", "1 / -1"]);
      if (p.subgrid === "rows" || p.subgrid === "both") d.push(["grid-template-rows", "subgrid"], ["grid-row", "1 / -1"]);
      if (p.container !== "off") d.push(["container-type", "inline-size"], ["container-name", "lk-grid"], ["contain-intrinsic-inline-size", "20rem"]);
      return d;
    },
    "lk-cluster"(p) {
      return [["display", "flex"], ["flex-wrap", "wrap"], ["gap", sp(str(p, "gap", "sm"))], ["align-items", "center"], ...placeDecls(p, false)];
    },
    "lk-switcher"(p) {
      const d = [["display", "flex"], ["flex-wrap", "wrap"], ["gap", sp(str(p, "gap", "md"))]];
      if (p.container !== "off") d.push(["container-type", "inline-size"], ["container-name", "lk-switcher"], ["contain-intrinsic-inline-size", "20rem"]);
      return d;
    },
    "lk-columns"(p) {
      const count = ["2", "3", "4"].includes(p.cols) ? p.cols : "2";
      const d = [["display", "block"], ["column-count", count], ["column-gap", p.gap ? sp(p.gap) : "var(--lk-space-md)"]];
      return d;
    },
    "lk-sidebar"(p) {
      const d = [["display", "flex"], ["flex-wrap", "wrap"], ["gap", sp(str(p, "gap", "md"))]];
      if (p.container !== "off") d.push(["container-type", "inline-size"], ["container-name", "lk-sidebar"], ["contain-intrinsic-inline-size", "20rem"]);
      return d;
    },
    "lk-cover"(p) {
      return [["display", "flex"], ["flex-direction", "column"], ["min-block-size", "var(--lk-cover-min, 100vh)"], ["gap", sp(str(p, "gap", "md"))], ["padding", sp("md")]];
    },
    "lk-spacer"(p) {
      const size = str(p, "size", "auto");
      if (size === "auto" || !(size in SPACE)) return [["display", "block"], ["flex", "1 1 0%"]];
      const v = sp(size);
      return [["display", "block"], ["flex", `0 0 ${v}`], ["block-size", v]];
    },
    "lk-divider"(p) {
      const w = p.thickness === "thick" ? "4px" : p.thickness === "medium" ? "2px" : "1px";
      return p.orientation === "vertical"
        ? [["display", "block"], ["height", "100%"], ["align-self", "stretch"], ["border-left", w + " solid var(--lk-divider-color, #e5e7eb)"]]
        : [["display", "block"], ["width", "100%"], ["border-top", w + " solid var(--lk-divider-color, #e5e7eb)"]];
    },
    "lk-aspect-ratio"(p) {
      const ratio = typeof p.ratio === "string" ? p.ratio : "var(--lk-ratio, 1)";
      return [["display", "block"], ["aspect-ratio", ratio]];
    },
    "lk-scroll-area"(p) {
      const d = [["display", "block"]];
      if (p.direction === "horizontal") d.push(["overflow-x", "auto"], ["overflow-y", "hidden"]);
      else if (p.direction === "both") d.push(["overflow", "auto"]);
      else { d.push(["overflow-y", "auto"]); if (p.direction === "vertical") d.push(["overflow-x", "hidden"]); }
      d.push(["max-block-size", MAXH[p["max-h"]] || "var(--lk-max-height, none)"], ["max-inline-size", "var(--lk-max-width, none)"], ["min-inline-size", "0"]);
      if (p.gap) d.push(["gap", sp(p.gap)]);
      if ((has(p, "snap") && p.snap !== "off") || (p.direction === "horizontal" && p.snap !== "off")) {
        const vertical = p.direction === "vertical";
        d.push(
          ["display", "flex"],
          ["flex-flow", vertical ? "column nowrap" : "row nowrap"],
          ["overflow-x", vertical ? "hidden" : "auto"],
          ["overflow-y", vertical ? "auto" : "hidden"],
          ["scroll-snap-type", vertical ? "y mandatory" : p.snap === "proximity" ? "x proximity" : "x mandatory"],
        );
      }
      return d;
    },
    "lk-progress"(p) {
      return [["display", "block"], ["block-size", "0.25rem"], ["inline-size", "100%"], ["animation-timeline", p.scope === "nearest" ? "scroll(nearest)" : "scroll(root)"]];
    },
    "lk-popover"() {
      return [["padding", sp("md")], ["inline-size", "max-content"], ["max-inline-size", "min(20rem, calc(100vw - 2rem))"], ["background", "var(--lk-popover-bg, canvas)"]];
    },
    "lk-disclosure"(p) {
      return [["display", "block"], ["position", p.panel === "overlay" ? "relative" : "static"]];
    },
    "lk-menu"(p) {
      const d = [["display", "inline-block"], ["position", "relative"], ["max-inline-size", "100%"]];
      if (has(p, "anchor")) d.push(["anchor-scope", "--lk-menu"]);
      return d;
    },
    "lk-frame"(p) {
      const size = p.width === "full" ? "100%" : (WIDTH[p.width] || "var(--lk-measure, 65ch)");
      const gutter = p.padding ? sp(p.padding) : "clamp(var(--lk-space-sm), 4vw, var(--lk-space-xl))";
      return [
        ["--lk-frame-size", size],
        ["--lk-frame-gutter", gutter],
        ["display", "grid"],
        ["grid-template-columns", "[full-start] minmax(var(--lk-frame-gutter), 1fr) [content-start] min(100% - var(--lk-frame-gutter) * 2, var(--lk-frame-size)) [content-end] minmax(var(--lk-frame-gutter), 1fr) [full-end]"],
      ];
    },
    "lk-bleed"(p) {
      const d = [["display", "block"], ["grid-column", "full"]];
      if (p.padding) d.push(["padding-block", sp(p.padding)]);
      return d;
    },
    "lk-dock"(p) {
      return [["display", "flex"], ["align-items", "end"], ["justify-content", "center"], ["gap", sp(str(p, "gap", "sm"))]];
    },
    "lk-select"(p) {
      const d = [["display", "block"], ["max-inline-size", "100%"]];
      if (p.width === "full") d.push(["inline-size", "100%"]);
      else if (WIDTH[p.width]) d.push(["inline-size", WIDTH[p.width]]);
      return d;
    },
  };

  function childRules(tag, attrs) {
    const rules = [];
    if ((tag === "lk-box" || tag === "lk-card") && has(attrs, "flow")) {
      const key = typeof attrs.flow === "string" && attrs.flow in SPACE ? attrs.flow : "md";
      rules.push([" > * + *", [["margin-block-start", sp(key)]]]);
    }
    if (tag === "lk-switcher") {
      const basis = attrs.at === "flex"
        ? (attrs.container === "off" ? "calc((var(--lk-switch-at, 30rem) - 100%) * 999)" : "calc((var(--lk-switch-at, 30rem) - 100cqi) * 999)")
        : "auto";
      rules.push([" > *", [["flex-grow", "1"], ["flex-basis", basis], ["min-inline-size", "0"]]]);
      const limit = attrs.limit === "off" ? 0 : (Number(attrs.limit) || 4);
      if (limit >= 2 && limit <= 6) {
        const from = limit + 1;
        rules.push([` > :nth-last-child(n + ${from})`, [["flex-basis", "100%"]]]);
        rules.push([` > :nth-last-child(n + ${from}) ~ *`, [["flex-basis", "100%"]]]);
      }
    }
    if (tag === "lk-columns") {
      rules.push([" > *", [["break-inside", "avoid"]]]);
    }
    if (tag === "lk-sidebar") {
      const end = attrs.side === "end";
      const contentMin = attrs.container === "off" ? "var(--lk-sidebar-content-min, 50%)" : "var(--lk-sidebar-content-min, 50cqi)";
      rules.push(
        [" > :first-child", end
          ? [["flex-grow", "999"], ["flex-basis", "0"], ["min-inline-size", contentMin]]
          : [["flex-grow", "1"], ["flex-basis", "var(--lk-sidebar-width, 18rem)"]]],
        [" > :last-child", end
          ? [["flex-grow", "1"], ["flex-basis", "var(--lk-sidebar-width, 18rem)"], ["min-inline-size", "0"]]
          : [["flex-grow", "999"], ["flex-basis", "0"], ["min-inline-size", contentMin]]],
      );
      if (has(attrs, "sticky")) {
        const stickySel = end ? " > :last-child" : " > :first-child";
        rules.push([stickySel, [["position", "sticky"], ["inset-block-start", "var(--lk-sticky-top, 0px)"], ["align-self", "start"], ["max-block-size", "100dvh"]]]);
      }
    }
    if (tag === "lk-cover") {
      rules.push([" > :is([center], :only-child)", [["margin-block", "auto"]]]);
    }
    if ((tag === "lk-row" || tag === "lk-stack") && attrs.adapt !== "off" && attrs.adapt !== "scroll" && attrs.adapt !== "figure" && !attrs.justify && !attrs.place) {
      rules.push([":has(> :only-child)", [["justify-content", "center"]]]);
    }
    if ((tag === "lk-row" && has(attrs, "snap") && attrs.snap !== "off") || (tag === "lk-scroll-area" && attrs.snap !== "off" && (has(attrs, "snap") || attrs.direction === "horizontal"))) {
      const slide = attrs.slide === "full" ? "100%"
        : attrs.slide === "half" ? "calc((100% - var(--lk-snap-gap, var(--lk-space-md))) / 2)"
        : attrs.slide === "third" ? "calc((100% - 2 * var(--lk-snap-gap, var(--lk-space-md))) / 3)"
        : attrs.slide === "peek" ? "80%"
        : "auto";
      rules.push([" > *", [["scroll-snap-align", attrs.snap === "center" ? "center" : "start"], ["flex", `0 0 ${slide}`]]]);
    }
    if (tag === "lk-frame") {
      rules.push([" > *", [["grid-column", "content"], ["min-inline-size", "0"]]]);
      rules.push([" > lk-bleed", [["grid-column", "full"]]]);
    }
    if (tag === "lk-dock") {
      rules.push([" > *", [["inline-size", "3rem"], ["block-size", "3rem"], ["transition", "inline-size 200ms ease, block-size 200ms ease"]]]);
      rules.push([" > :hover", [["inline-size", "4.5rem"], ["block-size", "4.5rem"]]]);
      rules.push([" > :hover + *", [["inline-size", "3.75rem"], ["block-size", "3.75rem"]]]);
      rules.push([" > :has(+ :hover)", [["inline-size", "3.75rem"], ["block-size", "3.75rem"]]]);
    }
    if (tag === "lk-menu" && has(attrs, "anchor")) {
      rules.push([" > button:first-child", [["anchor-name", "--lk-menu"]]]);
      const area = attrs.side === "end" ? "block-end span-inline-start" : "block-end span-inline-end";
      const panel = [["position-anchor", "--lk-menu"], ["position-area", area], ["justify-self", attrs.side === "end" ? "end" : "start"]];
      if (attrs.match === "width") panel.push(["min-inline-size", "anchor-size(width)"]);
      rules.push([" > lk-popover", panel]);
    }
    if (tag === "lk-aspect-ratio") {
      rules.push([" > :is(img, video, iframe, canvas, svg)", [
        ["display", "block"],
        ["width", "100%"],
        ["height", "100%"],
        ["inline-size", "100%"],
        ["block-size", "100%"],
        ["object-fit", "cover"],
      ]]);
    }
    return rules;
  }

  const VIEWPORT_SUPPORTS = [
    { condition: "(min-block-size: 100svh)", value: "100svh" },
    { condition: "(min-block-size: 100dvh)", value: "100dvh" },
  ];
  function supportBlocks(tag, attrs) {
    if ((tag === "lk-stack" || tag === "lk-row" || tag === "lk-center") && has(attrs, "full-height")) {
      return VIEWPORT_SUPPORTS.map((step) => ({ condition: step.condition, decls: [["min-block-size", step.value]] }));
    }
    if (tag === "lk-cover") {
      return VIEWPORT_SUPPORTS.map((step) => ({ condition: step.condition, decls: [["min-block-size", "var(--lk-cover-min, " + step.value + ")"]] }));
    }
    if (tag === "lk-divider") {
      const mix = "var(--lk-divider-color, color-mix(in srgb, currentColor 20%, transparent))";
      return [{
        condition: "(color: color-mix(in srgb, currentColor 20%, transparent))",
        decls: [["border-top-color", mix], ["border-left-color", mix]],
      }];
    }
    return [];
  }

  function parse(input) {
    const results = [];
    for (const m of input.matchAll(/<([a-z][\w-]*)((?:[^>"]|"[^"]*")*?)\/?>/g)) {
      const tag = m[1];
      if (!BUILDERS[tag]) continue;
      const attrs = {};
      for (const a of m[2].matchAll(/(?:^|\s)([a-z][\w-]*)(?!\s*=)\b/g)) attrs[a[1]] = true;
      for (const a of m[2].matchAll(/([a-z][\w-]*)="([^"]*)"/g)) attrs[a[1]] = a[2];
      const decls = BUILDERS[tag](attrs).filter(([, v]) => v != null && v !== "");
      results.push({ tag, raw: m[0].replace(/\s+/g, " ").trim(), decls, children: childRules(tag, attrs), supports: supportBlocks(tag, attrs) });
    }
    return results;
  }

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Allowlist sanitizer for the live preview's innerHTML. Parses into an
  // inert <template> (its content is an inactive DocumentFragment: no scripts
  // run and no resources load while we walk it), then keeps only the tags and
  // attributes named below. Everything else is removed: an element that is not
  // on the list goes with its contents (script, style, svg, math, iframe,
  // template, ...), and an attribute that is not on the list is dropped (every
  // on* handler, style, srcdoc, xlink:href, ...). URL attributes keep relative
  // URLs and http, https, mailto, and tel only.
  //
  // This is defense in depth, not the primary defense: the page's CSP
  // (script-src 'self', style-src 'self') is what stops an inline handler or
  // inline style from applying if one slipped through. Keep both.
  const SANITIZE_TAGS = new Set([
    "a", "abbr", "address", "article", "aside", "b", "bdi", "bdo", "blockquote", "br", "button", "caption",
    "cite", "code", "col", "colgroup", "data", "dd", "del", "details", "dfn", "div", "dl", "dt", "em",
    "fieldset", "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header",
    "hgroup", "hr", "i", "img", "input", "ins", "kbd", "label", "legend", "li", "main", "mark", "menu",
    "meter", "nav", "ol", "optgroup", "option", "output", "p", "pre", "progress", "q", "s", "samp",
    "search", "section", "select", "small", "span", "strong", "sub", "summary", "sup", "table", "tbody",
    "td", "textarea", "tfoot", "th", "thead", "time", "tr", "u", "ul", "var", "wbr",
    ...Object.keys(BUILDERS),
  ]);
  const SANITIZE_GLOBAL_ATTRS = new Set([
    "class", "id", "role", "title", "lang", "dir", "hidden", "tabindex", "translate", "inert",
    "popover", "lk-text", "lk-weight", "spot",
  ]);
  // Every attribute layoutkit.css reads. check-package keeps this in step.
  const SANITIZE_LK_ATTRS = new Set([
    "adapt", "align", "anchor", "animate", "at", "bands", "blend", "border", "center", "col-gap", "cols",
    "container", "cue", "direction", "fill", "flow", "full-height", "gap", "horizontal", "inline", "justify",
    "layout", "limit", "look", "mark", "match", "max-h", "min", "orientation", "overlay", "padding", "panel",
    "pattern", "place", "place-items", "radius", "ratio", "reading", "responsive", "reveal", "reverse",
    "row-gap", "rows", "scope", "side", "size", "slide", "snap", "square", "sticky", "stuck", "subgrid",
    "surface", "thickness", "vertical", "width", "wrap",
  ]);
  const SANITIZE_TAG_ATTRS = {
    a: ["href", "rel", "hreflang", "type"],
    img: ["src", "alt", "width", "height", "loading", "decoding"],
    form: ["action", "method"],
    button: ["type", "name", "value", "disabled", "popovertarget", "popovertargetaction", "interestfor", "commandfor", "command"],
    input: ["type", "name", "value", "placeholder", "autocomplete", "required", "disabled", "checked", "readonly", "min", "max", "step", "size", "maxlength", "minlength", "list"],
    textarea: ["name", "placeholder", "autocomplete", "required", "disabled", "readonly", "rows", "cols", "maxlength", "minlength"],
    select: ["name", "autocomplete", "required", "disabled", "multiple", "size"],
    option: ["value", "selected", "disabled", "label"],
    optgroup: ["label", "disabled"],
    label: ["for"],
    output: ["for", "name"],
    fieldset: ["name", "disabled"],
    details: ["open", "name"],
    ol: ["start", "reversed", "type"],
    li: ["value"],
    td: ["colspan", "rowspan", "headers"],
    th: ["colspan", "rowspan", "headers", "scope", "abbr"],
    col: ["span"],
    colgroup: ["span"],
    time: ["datetime"],
    data: ["value"],
    del: ["cite", "datetime"],
    ins: ["cite", "datetime"],
    blockquote: ["cite"],
    q: ["cite"],
    meter: ["value", "min", "max", "low", "high", "optimum"],
    progress: ["value", "max"],
  };
  const SANITIZE_URL_ATTRS = new Set(["href", "src", "action", "cite"]);
  const safeUrl = (value) => {
    const url = value.replace(/[\u0000-\u0020\u007f-\u009f]/g, "");
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
    return !scheme || ["http", "https", "mailto", "tel"].includes(scheme[1].toLowerCase());
  };
  const allowedAttr = (tag, name) =>
    SANITIZE_GLOBAL_ATTRS.has(name) ||
    name.startsWith("aria-") ||
    (/^data-[a-z0-9-]+$/.test(name)) ||
    (tag.startsWith("lk-") && SANITIZE_LK_ATTRS.has(name)) ||
    (SANITIZE_TAG_ATTRS[tag] || []).includes(name);
  // The output is a fresh tree built from the allowlist, not the parsed tree
  // with parts removed, so nothing the parser attached survives (an element's
  // `is` value, for one, is serialized even after its attribute is removed).
  function sanitize(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const doc = template.content.ownerDocument;
    const clean = doc.createDocumentFragment();
    const copy = (from, to) => {
      for (const node of Array.from(from.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE) {
          to.appendChild(doc.createTextNode(node.data));
          continue;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        // HTML elements only: an SVG or MathML <a> or <title> has a namespace.
        const tag = node.localName;
        if (node.namespaceURI !== "http://www.w3.org/1999/xhtml" || !SANITIZE_TAGS.has(tag)) continue;
        const el = doc.createElement(tag);
        for (const attr of Array.from(node.attributes)) {
          const name = attr.name.toLowerCase();
          if (!allowedAttr(tag, name)) continue;
          if (SANITIZE_URL_ATTRS.has(name) && !safeUrl(attr.value)) continue;
          el.setAttribute(name, attr.value);
        }
        copy(node, el);
        to.appendChild(el);
      }
    };
    copy(template.content, clean);
    const out = document.createElement("template");
    out.content.appendChild(clean);
    return out.innerHTML;
  }

  // Assign each element a class name. Same tag + same declarations share a
  // class; the same tag with different attributes gets a numbered suffix.
  function assignClasses(results) {
    const byKey = new Map();
    const count = new Map();
    for (const r of results) {
      const base = r.tag.replace(/^lk-/, "");
      const childKey = (r.children || []).map(([sel, decls]) => sel + decls.map(([k, v]) => k + ":" + v).join(";")).join("|");
      const supportKey = (r.supports || []).map((block) => block.condition + block.decls.map(([k, v]) => k + ":" + v).join(";")).join("|");
      const key = base + "|" + r.decls.map(([k, v]) => k + ":" + v).join(";") + "|" + childKey + "|" + supportKey;
      if (byKey.has(key)) { r.cls = byKey.get(key); continue; }
      const n = (count.get(base) || 0) + 1;
      count.set(base, n);
      r.cls = n === 1 ? base : base + "-" + n;
      byKey.set(key, r.cls);
    }
  }

  // Rewrite the LayoutKit markup as plain HTML: each <lk-tag …> becomes a
  // <div class="…"> with the class it was assigned; other tags are untouched.
  function vanillaText(input, results) {
    let i = 0;
    return input.replace(/<(\/?)([a-z][\w-]*)((?:[^>"]|"[^"]*")*?)(\/?)>/g, (m, slash, tag, _a, sc) => {
      if (!BUILDERS[tag]) return m;
      if (slash) return "</div>";
      const cls = (results[i++] || {}).cls || tag.replace(/^lk-/, "");
      return sc ? '<div class="' + cls + '"></div>' : '<div class="' + cls + '">';
    });
  }

  // Lightweight HTML syntax highlight over an escaped string.
  function hlHTML(raw) {
    return esc(raw).replace(/&lt;(\/?)([a-zA-Z][\w-]*)([^]*?)&gt;/g, (m, slash, tag, attrs) => {
      const a = attrs.replace(/([a-zA-Z-]+)=(&quot;[^]*?&quot;)/g,
        '<span class="tok-attr">$1</span>=<span class="tok-str">$2</span>');
      return '<span class="tok-tag">&lt;' + slash + tag + "</span>" + a + '<span class="tok-tag">&gt;</span>';
    });
  }

  // The CSS rules: one per distinct class, in document order.
  function cssRules(results) {
    const seen = new Set();
    const blocks = [];
    for (const r of results) {
      if (seen.has(r.cls)) continue;
      seen.add(r.cls);
      const body = r.decls
        .map(([k, v]) => '  <span class="tok-attr">' + esc(k) + '</span>: <span class="tok-str">' + esc(v) + "</span>;")
        .join("\n");
      const declBlock = (decls) => decls
        .map(([k, v]) => '  <span class="tok-attr">' + esc(k) + '</span>: <span class="tok-str">' + esc(v) + "</span>;")
        .join("\n");
      blocks.push('<span class="tok-com">/* ' + esc(r.raw) + ' */</span>\n<span class="tok-tag">.' + esc(r.cls) + " {</span>\n" + body + '\n<span class="tok-tag">}</span>');
      for (const block of r.supports || []) {
        blocks.push('<span class="tok-tag">@supports ' + esc(block.condition) + " {</span>\n<span class=\"tok-tag\">  ." + esc(r.cls) + " {</span>\n" + declBlock(block.decls) + '\n<span class="tok-tag">  }</span>\n<span class="tok-tag">}</span>');
      }
      for (const [sel, decls] of r.children || []) {
        blocks.push('<span class="tok-tag">.' + esc(r.cls) + esc(sel) + " {</span>\n" + declBlock(decls) + '\n<span class="tok-tag">}</span>');
      }
    }
    return blocks.join("\n\n");
  }

  // The hand-written layout equivalent: semantic HTML stays semantic while
  // LayoutKit wrappers are shown as plain divs with generated layout classes.
  function toByHand(input, results) {
    if (!results.length) return '<span class="tok-com">/* Type a &lt;lk-…&gt; tag to see the HTML + CSS it replaces */</span>';
    assignClasses(results);
    return '<span class="tok-com">&lt;!-- HTML --&gt;</span>\n' + hlHTML(vanillaText(input, results)) +
      '\n\n<span class="tok-com">/* CSS */</span>\n' + cssRules(results);
  }

  const PRESETS = [
    { label: "Switcher", code: '<lk-switcher gap="md">\n  <article>\n    <h2>Switcher</h2>\n    <p>Row above 30rem.</p>\n  </article>\n  <article>\n    <h2>Container</h2>\n    <p>Stacked below 30rem.</p>\n  </article>\n</lk-switcher>' },
    { label: "Sidebar", code: '<lk-sidebar gap="md">\n  <nav aria-label="Sections">\n    <lk-stack gap="xs">\n      <a href="/docs">Docs</a>\n      <a href="/install">Install</a>\n    </lk-stack>\n  </nav>\n  <article>\n    <h2>Sidebar</h2>\n    <p>The side wraps when the content needs the width.</p>\n  </article>\n</lk-sidebar>' },
    { label: "Empty state", code: '<section aria-labelledby="empty-heading">\n  <lk-center full-height overlay="off">\n    <lk-stack gap="sm" align="center">\n      <h2 id="empty-heading">No results</h2>\n      <p>Try changing the filters.</p>\n      <button type="button">Reset filters</button>\n    </lk-stack>\n  </lk-center>\n</section>' },
    { label: "Form", code: '<form action="#pg-preview">\n  <lk-stack gap="md">\n    <label>\n      Display name\n      <input name="name" autocomplete="name">\n    </label>\n    <lk-row gap="sm" wrap>\n      <button type="button">Save</button>\n      <a href="#pg-preview">Cancel</a>\n    </lk-row>\n  </lk-stack>\n</form>' },
    { label: "Page", code: '<lk-stack class="pg-page">\n  <div role="region" aria-label="Demo header">\n    <lk-spread padding="md" align="center">\n      <a href="/">Acme</a>\n      <nav aria-label="Demo primary"><lk-row gap="sm"><a href="/docs">Docs</a><a href="#pg-preview">Pricing</a></lk-row></nav>\n    </lk-spread>\n  </div>\n  <lk-box fill padding="lg">\n    <div role="region" aria-label="Demo content"><lk-center overlay="off"><h1>Dashboard</h1></lk-center></div>\n  </lk-box>\n</lk-stack>' },
    { label: "Grid", code: '<section aria-labelledby="projects-heading">\n  <lk-stack gap="md">\n    <h2 id="projects-heading">Projects</h2>\n    <lk-grid cols="3" gap="lg" responsive>\n      <article><h3>Website</h3><p>Updated today</p></article>\n      <article><h3>Docs</h3><p>Ready for review</p></article>\n      <article><h3>API</h3><p>Stable</p></article>\n    </lk-grid>\n  </lk-stack>\n</section>' },
    { label: "Snap", code: '<section aria-labelledby="slides-heading">\n  <lk-stack gap="sm">\n    <h2 id="slides-heading">Highlights</h2>\n    <lk-row snap slide="peek" tabindex="0" aria-label="Highlights">\n      <article><h3>One</h3><p>First slide</p></article>\n      <article><h3>Two</h3><p>Second slide</p></article>\n      <article><h3>Three</h3><p>Third slide</p></article>\n    </lk-row>\n  </lk-stack>\n</section>' },
    { label: "Menu", code: '<lk-menu anchor>\n  <button type="button" popovertarget="demo-menu">Menu</button>\n  <lk-popover id="demo-menu" popover>\n    <nav aria-label="Demo">\n      <lk-stack gap="xs">\n        <a href="/docs">Docs</a>\n        <a href="/install">Install</a>\n      </lk-stack>\n    </nav>\n  </lk-popover>\n</lk-menu>' },
    { label: "Container", code: '<lk-grid container cols="3" gap="sm">\n  <article><h3>North</h3></article>\n  <article><h3>South</h3></article>\n  <article><h3>West</h3></article>\n</lk-grid>' },
    { label: "Columns", code: '<lk-columns cols="3" gap="lg">\n  <p>First point stays together.</p>\n  <p>Second point follows the flow.</p>\n  <p>Third point fills the row.</p>\n</lk-columns>' },
    { label: "Frame", code: '<lk-frame width="md">\n  <h2>Column</h2>\n  <p>The measure stays put. Gutters grow.</p>\n  <lk-bleed>\n    <p>This band is the full width of the frame.</p>\n  </lk-bleed>\n</lk-frame>' },
    { label: "Disclosure", code: '<lk-disclosure look="panel">\n  <details name="faq">\n    <summary>Shipping</summary>\n    <p>Orders leave on weekday mornings.</p>\n  </details>\n  <details name="faq">\n    <summary>Returns</summary>\n    <p>Open one and the other closes.</p>\n  </details>\n</lk-disclosure>' },
    { label: "Stuck", code: '<lk-scroll-area max-h="sm" tabindex="0" aria-label="Scroll the section">\n  <lk-box sticky stuck>\n    <strong>Section</strong>\n  </lk-box>\n  <p>First note under the title.</p>\n  <p>Second note, so the region can scroll.</p>\n  <p>Third note. The hairline needs scroll-state queries.</p>\n  <p>Fourth note is the end.</p>\n</lk-scroll-area>' },
    { label: "Reading", code: '<lk-row gap="sm" wrap reading="visual">\n  <button type="button">Not now</button>\n  <button type="button" spot="first">Save</button>\n</lk-row>' },
    { label: "Hint", code: '<lk-menu anchor match="width">\n  <button type="button" popovertarget="save-hint" interestfor="save-hint">Save draft</button>\n  <lk-popover id="save-hint" popover="hint">Writes the draft on this device.</lk-popover>\n</lk-menu>' },
  ];

  const input = document.getElementById("pg-input");
  const preview = document.getElementById("pg-preview");
  const cssOut = document.getElementById("pg-css");
  const presetBar = document.getElementById("pg-presets");
  if (!input) return;

  function render() {
    preview.innerHTML = sanitize(input.value);
    cssOut.innerHTML = toByHand(input.value, parse(input.value));
  }

  preview.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  const buttons = [];
  const setActive = (idx) => buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
  PRESETS.forEach((p, i) => {
    const b = document.createElement("button");
    b.className = "preset"; b.type = "button"; b.textContent = p.label; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { input.value = p.code; setActive(i); render(); });
    presetBar.appendChild(b);
    buttons.push(b);
  });

  input.addEventListener("input", () => { setActive(-1); render(); });
  input.value = PRESETS[0].code;
  setActive(0);
  render();
})();
