# Frontend

Static HTML + ES modules + CSS, served as-is by nginx (`docker-compose.yaml` bind-mounts this folder).
No build step, no dependencies: edit a file, refresh the browser.

## Layout

```
*.html              one stub per page: loads css/main.css and js/pages/<name>.js
css/
  tokens.css        colors, fonts, sizes (light + dark). Change the look here.
  base.css          reset and typography
  layout.css        sidebar + content shell, mobile nav
  components.css    buttons, fields, tables, badges, notices, dashboard
js/
  core/             config (page list), session, api client, dom helper h(), theme
  ui/               shell, crud controller, form, table, alert (reusable pieces)
  models/           per-resource definitions: columns, fields, payload mapping (no DOM access)
  pages/            one entry module per HTML page
tests/              node scripts, no dependencies
```

## Add a CRUD page

1. `js/models/foo.js`: export a model (see `users.js`; the `CrudModel` typedef in `ui/crud.js` lists every option).
2. `js/pages/foo.js`: `mountShell({...})` then `mountCrud(page, fooModel)` (copy `users.js`).
3. `foo.html`: copy any page stub, change the title and module name.
4. Add `{ href: "foo.html", label: "Foo" }` to `PAGES` in `js/core/config.js`.

Rendering rule: build DOM with `h()` (`js/core/dom.js`). Never use `innerHTML`; `tests/structure.test.mjs` fails if it appears.

## Fonts and theme

Fonts are referenced by installed name with fallbacks (`--font-ui`, `--font-mono` in `tokens.css`); nothing is downloaded.
Installing *Atkinson Hyperlegible* and *JetBrains Mono* on the admin's machine gives the intended look.
Theme follows the OS; the sidebar button cycles auto / light / dark and remembers the choice.

## Tests and type-check

```sh
node tests/extensions.test.mjs && node tests/pbx.test.mjs && node tests/api.test.mjs && node tests/structure.test.mjs
npx -p typescript tsc -p jsconfig.json      # optional: checks the JSDoc types, emits nothing
```

The API base is same-origin (`/api`, proxied by nginx). To point elsewhere, add
`<meta name="api-base" content="http://host:5000">` to the page head.
