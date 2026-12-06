// Static checks that keep the modular layout consistent. No browser needed.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const listJs = (dir) => fs.readdirSync(path.join(root, dir), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => path.join(dir, f));

// Every navigation entry has an HTML file, and every HTML file loads an existing page module.
const config = read("js/core/config.js");
const hrefs = [...config.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
assert.ok(hrefs.length >= 9);
for (const html of [...hrefs, "index.html"]) {
  const source = read(html);
  const module = source.match(/<script type="module" src="([^"]+)"/)?.[1];
  assert.ok(module, `${html} loads a page module`);
  assert.ok(fs.existsSync(path.join(root, module)), `${html} -> ${module} exists`);
  assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>/.test(source), `${html} has no inline scripts`);
  assert.ok(!/\sstyle=|\sonclick=/.test(source), `${html} has no inline styles/handlers`);
  assert.match(source, /css\/main\.css/);
}
for (const html of hrefs) assert.match(read(html), new RegExp(`js/pages/${html.replace(".html", "")}\\.js`), `${html} uses its own module`);

// Each page module passes its own file name to the shell, so the active nav item is correct.
for (const html of hrefs) {
  const name = html.replace(".html", "");
  assert.ok(read(`js/pages/${name}.js`).includes(`current: "${html}"`), `${name}.js sets current: "${html}"`);
}

// All relative imports resolve.
for (const file of listJs("js")) {
  for (const [, spec] of read(file).matchAll(/from "(\.[^"]+)"/g)) {
    assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), spec)), `${file} imports ${spec}`);
  }
}

// Database text must never be parsed as HTML or code.
for (const file of listJs("js")) {
  const source = read(file);
  for (const banned of [/\.innerHTML\b/, /\.outerHTML\b/, /insertAdjacentHTML/, /document\.write/, /\beval\(/, /new Function\(/, /\bon(click|change|submit)=/]) {
    assert.ok(!banned.test(source), `${file} must not use ${banned}`);
  }
}

// Page CSS only uses tokens that exist.
const tokens = read("css/tokens.css");
const used = new Set(["layout", "base", "components"].flatMap((n) => [...read(`css/${n}.css`).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])));
for (const name of used) assert.ok(tokens.includes(`${name}:`), `CSS uses undefined token ${name}`);

console.log("PASS: pages, modules, imports, no inline code, no HTML injection, CSS tokens defined");
