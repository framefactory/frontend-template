# Frontend Template
Front-end development with Typescript, Web Components (Lit), React and SASS, built with webpack.

Development runs inside a Docker container (image `framefactory/node`), the host only needs
Docker and pnpm (pnpm is used as a launcher for the docker compose commands).

### Project Structure
| Folder / File        | Description                                                              |
|----------------------|--------------------------------------------------------------------------|
| `src/lit-app`        | Example component `default`: Lit web components                          |
| `src/react-app`      | Example component `react`: React                                         |
| `src/global.d.ts`    | Global declarations: constants defined by webpack, style modules         |
| `assets`             | Static files (images, fonts, etc.), served at the root URL               |
| `libs`               | Framefactory libraries (git submodules): core, browser, lit, ui          |
| `public`             | Build output (`public/built`) and copied assets (`public/static`), not tracked |
| `webpack.config.js`  | Project configuration: components, folders, aliases                      |
| `webpack.utils.js`   | Shared webpack setup, usually not edited                                 |

## Getting Started
### Prerequisites
- Docker with the compose plugin (`docker compose`)
- pnpm 10 or later on the host. It is only used to launch the docker commands and switches
  itself to the version in `package.json` (`packageManager`).
- Git with SSH access to the framefactory repositories on GitHub. The libraries in `libs` are
  git submodules with SSH URLs.
- The host user should have the user id 1000, the id of the container user `main`. Otherwise,
  files created in the container (build output, `node_modules`) belong to another user.
- A free port for the dev server, 8080 by default

### 1. Create the project
Clone the template with its submodules and start a new history:

```bash
git clone --recurse-submodules git@github.com:framefactory/frontend-template.git my-project
cd my-project
git checkout --orphan main          # new branch without the template's history
git commit -m "initial commit"
git branch -D master
git remote remove origin            # add your own remote: git remote add origin <url>
```

Don't copy the template with `degit` or as a zip file: these don't include the submodules.

### 2. Name the project
Replace the template's name in these places (search for `frontend-template` and
`Frontend Template`):

| File                   | What                                                                   |
|------------------------|------------------------------------------------------------------------|
| `package.json`         | `name`, `version`, `description`, repository URLs                      |
| `.env.template`        | `COMPOSE_PROJECT_NAME`                                                 |
| `webpack.config.js`    | components: names, `title`, `subdir`, entry and template paths         |
| source file headers    | `Frontend Template` in the copyright comment                           |

Keep the example component you need (`src/lit-app` or `src/react-app`) and delete the other,
together with its entry in `webpack.config.js`. If you remove React, also remove `react`,
`react-dom` and their `@types` packages from `package.json` (see [Dependencies](#dependencies)).

### 3. Configure
```bash
cp .env.template .env
```

Edit `.env`: `COMPOSE_PROJECT_NAME` must be unique among the projects on your machine, and
`DEV_SERVER_PORT` must be free. See [Configuration](#configuration).

### 4. Install and start
```bash
pnpm docker:install    # install dependencies inside the container
pnpm up                # start the dev server, follow the logs (ctrl+c stops following)
```

Open `http://localhost:8080` (or the port set in `DEV_SERVER_PORT`). The page reloads when
source files change.

## Commands
Run on the host:

| Command                 | Description                                                    |
|-------------------------|----------------------------------------------------------------|
| `pnpm up`               | Start the container with the dev server, follow the logs       |
| `pnpm down`             | Stop and remove the container                                  |
| `pnpm restart`          | Restart the container                                          |
| `pnpm logs`             | Follow the container logs                                      |
| `pnpm bash`             | Open a shell in the running container                          |
| `pnpm docker:install`   | Install dependencies inside the container                      |
| `pnpm docker:build`     | Production build of all components (output in `public/built`)  |
| `pnpm docker:build:dev` | Development build of all components                            |

Run inside the container (`pnpm bash`):

| Command             | Description                                                  |
|---------------------|--------------------------------------------------------------|
| `pnpm dev`          | Dev server for the component set in `DEV_COMPONENT`          |
| `pnpm build`        | Production build of all components                           |
| `pnpm build:dev`    | Development build of all components                          |
| `pnpm clean`        | Remove built files                                           |
| `pnpm typecheck`    | Type check the sources                                       |
| `pnpm lint`         | Check the sources with ESLint                                |
| `pnpm format`       | Format the sources with Prettier                             |

Dependencies are installed by the container only. Don't run `pnpm install` on the host,
it would replace `node_modules` using the host's pnpm store.

## Configuration
Settings in `.env`:

| Variable                   | Description                                                         |
|----------------------------|---------------------------------------------------------------------|
| `COMPOSE_PROJECT_NAME`     | Docker compose project and container name, unique per project       |
| `DEV_SERVER_PORT`          | Port of the dev server, on the host and inside the container        |
| `DEV_COMPONENT`            | Component served by the dev server, see `webpack.config.js`         |
| `DEV_SERVER_WEBSOCKET_URL` | Optional, live reload web socket URL when running behind a proxy    |

After changing `.env`, run `pnpm restart`.

## Components
A component is an application or page with its own entry point, HTML template and output
folder. Components are configured in `webpack.config.js`:

| Setting     | Description                                                                 |
|-------------|-----------------------------------------------------------------------------|
| `bundle`    | Name of the output files (`<bundle>.<hash>.js`, `.css`)                     |
| `subdir`    | Output folder in `public/built`                                             |
| `entry`     | Entry point, relative to `src`                                              |
| `template`  | HTML template, relative to `src`                                            |
| `title`     | Page title, available in the template                                       |
| `element`   | Optional root element, inserted by the template (Lit applications)          |
| `target`    | Webpack target, usually `web`                                               |
| `version`   | Component version, defaults to the version in `package.json`               |
| `publicPath`| Path prefix for files referenced in the HTML template                       |

To add a component, create a folder in `src` with an entry point, a template and styles (copy
`src/lit-app`), and add an entry to `components`. The dev server serves one component at a
time, set it with `DEV_COMPONENT` in `.env`. Builds include all components.

HTML templates use the [html-webpack-plugin](https://github.com/jantimon/html-webpack-plugin)
template syntax, e.g. `<%= htmlWebpackPlugin.options.title %>`.

The code can use the constants `ENV_VERSION`, `ENV_PRODUCTION` and `ENV_DEVELOPMENT`, defined
at build time.

## Dependencies
Add packages inside the container: `pnpm bash`, then `pnpm add <package>` (or
`pnpm add -D <package>` for build tools), or remove them with `pnpm remove <package>`.

pnpm only installs versions that are at least a day old (`minimumReleaseAge`). Packages with
install scripts must be listed in `allowBuilds` in `pnpm-workspace.yaml`.

## Libraries
The libraries in `libs` are git submodules of the framefactory libraries, bundled from their
sources (aliases in `webpack.config.js`, paths in `tsconfig.json`):

| Library  | Import            | Contents                                         |
|----------|-------------------|--------------------------------------------------|
| `core`   | `@ffweb/core/*`   | Base classes and utilities (math, events, etc.)  |
| `browser`| `@ffweb/browser/*`| Browser utilities, fetch API helpers             |
| `lit`    | `@ffweb/lit/*`    | Lit base classes, e.g. `CustomElement`           |
| `ui`     | `@ffweb/ui/*`     | UI components (older, not updated with the others) |

To change a library, edit, commit and push in its folder (`libs/<name>`), then commit the new
submodule version in the project. Pull library updates with `git submodule foreach git pull`.

## Deployment
`pnpm docker:build` builds all components in production mode. Each component ends up in
`public/built/<subdir>` (`index.html`, JS and CSS with content hashes), the assets in
`public/static`. To publish a component, copy its folder from `public/built` and the contents of
`public/static` to the root folder of a web server.

## Troubleshooting
| Problem                                       | Solution                                                    |
|-----------------------------------------------|-------------------------------------------------------------|
| Changes in `.env` have no effect              | `pnpm restart` (recreates the container)                    |
| Changes in `webpack.config.js` have no effect | `pnpm restart`, the dev server doesn't reload its configuration |
| The port is already in use                    | Set another `DEV_SERVER_PORT` in `.env`, then `pnpm restart` |
| `node_modules` is broken after `pnpm install` on the host | `pnpm docker:install`                           |
| Permission errors on built files              | The host user id isn't 1000, see [Prerequisites](#prerequisites) |
| The libraries in `libs` are empty             | `git submodule update --init`                               |
