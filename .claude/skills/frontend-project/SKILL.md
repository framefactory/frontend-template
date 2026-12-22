---
name: frontend-project
description: Guide to projects based on the framefactory frontend template (TypeScript, Lit web components or React, SCSS, webpack dev server, ffweb libraries as submodules, everything in Docker). Use when setting up a new project from the template, adding components, views or styles, changing the webpack configuration, managing dependencies or libraries, running, debugging or building the project.
---

# Frontend Template Project

`README.md` is the user-facing documentation: read it first. This skill adds what you need
to work on the code without breaking it.

## Ground Rules
- **Everything runs in Docker.** The host has only Docker and pnpm as a launcher. Never run
  `pnpm install`, `pnpm add` or builds on the host. Host and container use different pnpm
  stores, and a host install replaces `node_modules`.
  - In the running container: `docker compose exec -T app <command>`
  - Without a running container: `docker compose run --rm -T app <command>`. This doesn't
    publish the port, so it doesn't conflict with a running dev server.
- **Don't commit** unless the user asks. Don't change library code (`libs/*`) without asking:
  the libraries are shared with other projects.
- **Stop what you start:** if you start the container for testing and the user didn't have it
  running, run `docker compose down` when you're done.

## Setting Up a New Project
When the user starts a project from the template, go through README "Getting Started" with them.
Ask for:
- the project name (kebab case, for `package.json` and `COMPOSE_PROJECT_NAME`) and the page title
- Lit or React (or both). The template has one example component for each.
- the dev server port, if 8080 is taken
- what the first component (application or page) should be called

Then:
1. Replace the name: `grep -rIn -i "frontend.template" --exclude-dir={node_modules,libs,public} --exclude=pnpm-lock.yaml .`
   Update `package.json` (`name`, `version`, `description`, URLs), `.env.template` and the
   source file headers. Set `version` to `0.1.0` or ask.
2. Shape the components in `webpack.config.js`: rename or remove `default` and `react`, and
   adjust `title`, `subdir`, `entry`, `template`. Delete the unused example folder in `src`. If
   React is dropped, remove `react`, `react-dom`, `@types/react` and `@types/react-dom` in the
   container (`pnpm remove ...`). `jsx: "react-jsx"` in `tsconfig.json` can stay.
3. Create `.env` from `.env.template` and set `DEV_COMPONENT` to the main component.
4. `pnpm docker:install`, then `docker compose up -d`. Check `docker compose logs app` for
   `compiled successfully` and `No typescript errors found`, and fetch
   `http://localhost:<port>/` with curl. The logs contain color codes: strip them before
   grepping (`sed 's/\x1b\[[0-9;]*m//g'`).

## Project Map
| Path | Contents |
|------|----------|
| `webpack.config.js` | The project configuration: folders, aliases, components. Edit this. |
| `webpack.utils.js` | Shared webpack setup (loaders, plugins, dev server), versioned and shared with other templates. Change it only for real needs and say so. |
| `tsconfig.json` | Single config, `noEmit`: type checking only. ts-loader transpiles, fork-ts-checker checks. |
| `src/<component>/index.ts(x)` | Entry point: imports styles and the root component |
| `src/<component>/index.html` | HTML template (html-webpack-plugin syntax `<%= ... %>`) |
| `src/<component>/styles.scss` | Global styles of the component |
| `src/global.d.ts` | `ENV_*` constants, style module declarations |
| `assets/` | Static files, copied to `public/static`, served at the root URL |
| `public/` | Build output, not tracked |
| `libs/` | Submodules: `core` (math, events, utilities), `browser` (fetch API helpers `api.ts`, local storage, DOM utilities), `lit` (`CustomElement` and Lit components), `ui` (older UI components) |

Before writing something new, look in the libraries for an existing solution, e.g.
`ls libs/lit/src libs/core/src libs/browser/src`.

## How the Build Works
- Each entry in `components` produces one bundle: `public/built/<subdir>/index.html` plus
  `<bundle>.<hash>.js/.css`. `pnpm build` builds all components, the dev server (`pnpm dev`)
  only `DEV_COMPONENT`.
- The dev server serves the bundle, `public/static` and `assets/` at the root URL, with live
  reload. It listens on `0.0.0.0:$DEV_SERVER_PORT` inside the container.
- `ENV_VERSION`, `ENV_PRODUCTION` and `ENV_DEVELOPMENT` are replaced at build time.
- Library imports resolve to the library sources. A new library needs an alias in
  `webpack.config.js`, a `paths` entry in `tsconfig.json`, a package in `pnpm-workspace.yaml`
  and a dependency `"@ffweb/<name>": "workspace:*"`.
- Changes to `webpack.config.js`, `webpack.utils.js` or `.env` need `pnpm restart`.

## Recipes
- **New component (page/app):** copy `src/lit-app` to `src/<name>`, then add an entry to
  `components` with a unique `subdir`. For Lit, set `element` to the root tag. To develop it,
  set `DEV_COMPONENT=<key>` in `.env` and run `pnpm restart`.
- **Lit element:** prefer `CustomElement` from `@ffweb/lit/CustomElement.js` over plain
  `LitElement`. It re-exports `html`, `css`, `property`, `state`, `query` and has its own
  `customElement` decorator.
  - It renders into the light DOM, so global SCSS applies. Set `static shady = true` for
    shadow DOM.
  - Lifecycle hooks: `firstConnected()`, `connected()`, `disconnected()` instead of
    overriding `connectedCallback`.
  - Tag names: `fx-` prefix for project elements, `ff-` is used by the libraries (the
    template's example uses `ff-application`: rename it in a real project).
- **React:** React 19 with `createRoot` and the JSX transform `react-jsx` (no `import React`
  needed for JSX). The example uses a class component; prefer function components with hooks
  for new code. Relative imports of `.tsx` files end in `.jsx`.
- **Styles:** SCSS with the modern Sass API (`sass-embedded` 2.x). Use `@use`/`@forward`, not
  `@import`, and `sass:color`/`sass:math` modules instead of global color functions: Sass 2
  removed those. Import the component stylesheet in the entry point.
- **Data from a server:** `apiGet/apiPost/apiPut/apiDelete/apiCall` in
  `@ffweb/browser/api.js`. They return `{ ok: true, data }` or `{ ok: false, error }`.
- **Static files:** put them in `assets/` and reference them with root-relative or relative
  URLs (`favicon.svg`).
- **Dependencies:** `docker compose exec -T app pnpm add <pkg>` (`-D` for build tools).
  pnpm enforces a minimum release age of about one day, so pick the newest version older than
  that. Packages with install scripts must be listed in `allowBuilds` in
  `pnpm-workspace.yaml` (true or false).

## Conventions
- **Modules:** ESM with NodeNext resolution. Relative imports end in `.js` (`.jsx` for `.tsx`),
  library imports use the file path: `@ffweb/core/Vector3.js`.
- **TypeScript 6, non-strict** (`strict: false`), `experimentalDecorators` with
  `useDefineForClassFields: false`: Lit's legacy decorators rely on both. Don't change these
  settings. Prefer config fixes over type gymnastics.
- **Formatting:** Prettier with 4 spaces and double quotes (`pnpm run format`).
- **File header:** each source file starts with a comment block: project name, copyright line,
  `License: MIT`.

## Pitfalls
- **`libs/ui` is old** (TypeScript 4.9, not maintained with the other libraries). Check that
  what you import from it still compiles. Prefer `libs/lit`.
- **TypeScript 7 is held back:** ts-loader, fork-ts-checker and typescript-eslint don't support
  it yet. Don't upgrade without checking.
- **One type checker:** fork-ts-checker runs only for the first webpack configuration, so errors
  are reported once. Don't add one per component.
- **Port conflicts:** the port comes from `.env` (`DEV_SERVER_PORT`) and is used on the host and
  in the container. Set another one if it's taken.
- **Library files** may have CRLF line endings: preserve them when editing (Python:
  `open(p, newline='')`).

## Before Finishing a Change
1. `pnpm run typecheck` and `pnpm run lint` in the container: both must pass.
2. `pnpm run format`.
3. Check the dev server logs (`docker compose logs --since 1m app`) for webpack and type errors.
   Check the page in the browser if one is available, otherwise fetch it with curl.
4. For changes to the webpack configuration, also run `pnpm run build` (production) in the
   container.
5. Update `README.md` if commands, env variables, components or setup steps changed.
