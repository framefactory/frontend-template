# Frontend Template
Front-end development with Typescript, Web Components, SASS.

Development runs inside a Docker container (image `framefactory/node`), the host only needs
Docker and pnpm (pnpm is used as a launcher for the docker compose commands).

## Getting Started
- Create a folder for your project
- Make a local copy of the template: `npx degit framefactory/frontend-template`
- Copy and edit environment settings (project name, port, etc.): `cp .env.template .env`
- Install dependencies inside the container: `pnpm docker:install`
- Start the container with the development server: `pnpm up`
- Open `http://localhost:8080` (or the port set in `DEV_SERVER_PORT`)

## Commands
Run on the host:

| Command                 | Description                                                    |
|-------------------------|----------------------------------------------------------------|
| `pnpm up`               | Start the container with the dev server, follow the logs      |
| `pnpm down`             | Stop and remove the container                                  |
| `pnpm restart`          | Restart the container                                          |
| `pnpm logs`             | Follow the container logs                                      |
| `pnpm bash`             | Open a shell in the running container                          |
| `pnpm docker:install`   | Install dependencies inside the container                      |
| `pnpm docker:build`     | Production build of all components (output in `public/built`) |
| `pnpm docker:build:dev` | Development build of all components                            |

Run inside the container (`pnpm bash`):

| Command           | Description                                                  |
|-------------------|--------------------------------------------------------------|
| `pnpm dev`        | Dev server for the component set in `DEV_COMPONENT`          |
| `pnpm build`      | Production build of all components                           |
| `pnpm build:dev`  | Development build of all components                          |
| `pnpm clean`      | Remove built files                                           |

Dependencies are installed by the container only. Don't run `pnpm install` on the host,
it would replace `node_modules` using the host's pnpm store.

## Configuration
Settings in `.env`:

| Variable                   | Description                                                         |
|----------------------------|---------------------------------------------------------------------|
| `COMPOSE_PROJECT_NAME`     | Docker compose project and container name, unique per project      |
| `DEV_SERVER_PORT`          | Port of the dev server, on the host and inside the container        |
| `DEV_COMPONENT`            | Component served by the dev server, see `webpack.config.js`         |
| `DEV_SERVER_WEBSOCKET_URL` | Optional, live reload web socket URL when running behind a proxy    |

Components (entry points, HTML templates, output folders) are configured in `webpack.config.js`.
HTML templates use the [html-webpack-plugin](https://github.com/jantimon/html-webpack-plugin)
template syntax, e.g. `<%= htmlWebpackPlugin.options.title %>`.

Files in `assets/` are copied to `public/static` and served at the root URL.
