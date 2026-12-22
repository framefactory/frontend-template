/**
 * Webpack configuration utilities
 * Version 5.0
 *
 * Copyright 2026 Ralph Wiedemeier, Frame Factory GmbH
 * License: MIT
 */

"use strict";

import fs from "node:fs";
import path from "node:path";
import childProcess from "node:child_process";
import webpack from "webpack";

import MiniCssExtractPlugin from "mini-css-extract-plugin";
import CssMinimizerPlugin from "css-minimizer-webpack-plugin";
import HTMLWebpackPlugin from "html-webpack-plugin";
import ForkTsCheckerWebpackPlugin from "fork-ts-checker-webpack-plugin";
import CopyWebpackPlugin from "copy-webpack-plugin";


/**
 * Loads environment variables from the given .env file, if it exists.
 * Variables already set in the environment (e.g. by docker compose) take precedence.
 */
export function loadEnvFile(filePath)
{
    if (fs.existsSync(filePath)) {
        process.loadEnvFile(filePath);
    }
}

/**
 * Returns the output of `git describe --tags`, or an empty string.
 */
export function getGitDescription()
{
    let projectVersion = "";
    try {
        projectVersion = childProcess.execSync("git describe --tags", { stdio: "pipe" }).toString().trim();
    }
    catch {
        // do nothing
    }

    return projectVersion;
}

/**
 * Returns the version field of the given package.json file, or an empty string.
 */
export function getPackageJsonVersion(filePath)
{
    let projectVersion = "";
    try {
        const content = fs.readFileSync(filePath, "utf8");
        const data = JSON.parse(content);
        projectVersion = data.version;
    }
    catch (e) {
        console.warn(`[webpack.utils.js] can't read package.json: ${e.message}`);
    }

    return projectVersion;
}

export function createWebpackConfig(settings)
{
    return (env, argv) => {
        const isDevMode = argv.mode !== undefined ? argv.mode !== "production" : process.env["NODE_ENV"] !== "production";
        const componentKey = env.component !== undefined ? env.component : "all";

        console.log(`
WEBPACK - PROJECT BUILD CONFIGURATION
      build mode: ${isDevMode ? "development" : "production"}
   component key: ${componentKey}
   source folder: ${settings.folders.source}
   output folder: ${settings.folders.output}
  modules folder: ${settings.folders.modules}
       `);

        const components = settings.components;
        let configurations = null;

        if (componentKey === "all") {
            configurations = Object.keys(components).map(key => createBuildConfiguration(key, settings, isDevMode));
        }
        else {
            configurations = [ createBuildConfiguration(componentKey, settings, isDevMode) ];
        }

        if (configurations) {
            // type checking in a separate process, ts-loader only transpiles.
            // the checker covers the whole project, a single instance is sufficient
            configurations[0].plugins.push(new ForkTsCheckerWebpackPlugin({
                typescript: {
                    configFile: settings.tsConfig,
                },
            }));

            if (settings.folders.assets) {
                const copyAssetsPlugin = new CopyWebpackPlugin({
                    patterns: settings.folders.assets
                });
                configurations[0].plugins.push(copyAssetsPlugin);

                // asset targets usually lie outside output.path, allow writing there explicitly
                const output = configurations[0].output;
                output.allowOutside = settings.folders.assets.map(asset => path.resolve(output.path, asset.to));
            }

            if (settings.useDevServer) {
                const devServerPort = Number(process.env["DEV_SERVER_PORT"] || "8080");
                // if not set, the client derives the URL from the page location
                const devServerWebsocketUrl = process.env["DEV_SERVER_WEBSOCKET_URL"] || "auto://0.0.0.0:0/ws";
                console.log(`
WEBPACK - DEV SERVER
            port: ${devServerPort}
  web socket URL: ${devServerWebsocketUrl}
                `);
                configurations[0].devServer = {
                    static: [
                        settings.folders.output,
                        settings.folders.static,
                        // copied assets only exist in memory during development, serve their sources directly
                        ...(settings.folders.assets ?? []).map(asset => asset.from),
                    ],

                    // listen on all interfaces, required when running inside a container
                    host: "0.0.0.0",
                    port: devServerPort,

                    allowedHosts: "all",

                    client: {
                        logging: "info",
                        overlay: true,
                        webSocketURL: devServerWebsocketUrl
                    },
                };
            }

            configurations.forEach(configuration => {
                if (configuration.target === "electron-main") {
                    configuration.externals = {
                        "electron-reload": "commonjs2 electron-reload",
                    };
                }
            });
        }

        return configurations;
    };
}

function createBuildConfiguration(key, settings, isDevMode)
{
    const buildMode = isDevMode ? "development" : "production";
    const component = settings.components[key];

    if (component === undefined) {
        console.warn(`\n[webpack.utils.js] can't build, component not defined: '${key}'`);
        process.exit(1);
    }

    const componentVersion = component.version || settings.projectVersion;
    const target = component.target || settings.defaultTarget;

    const displayTitle = component.title + (isDevMode ? ` DEV ${componentVersion}` : "");

    const outputDir = component.subdir ? path.resolve(settings.folders.output, component.subdir) : settings.folders.output;

    // content hashes in production builds for cache busting
    const hash = isDevMode ? "" : ".[contenthash:8]";
    const jsOutputFileName = path.join(settings.folders.jsFolder ?? "", `[name]${hash}.js`);
    const cssOutputFileName = path.join(settings.folders.cssFolder ?? "", `[name]${hash}.css`);
    const htmlOutputFileName = `${component.bundle}.html`;
    const htmlElement = component.element;
    const publicPath = component.publicPath;

    console.log(`
WEBPACK - COMPONENT BUILD CONFIGURATION
            key: ${key}
         bundle: ${component.bundle}
         target: ${target}
          title: ${displayTitle}
        version: ${componentVersion}
  output folder: ${outputDir}
        js file: ${jsOutputFileName}
       css file: ${cssOutputFileName}
      html file: ${component.template ? htmlOutputFileName : "n/a"}
   html element: ${component.element ? htmlElement : "n/a"}
    `);

    const config = {
        name: key,
        mode: buildMode,
        devtool: isDevMode ? "source-map" : false,
        target,

        entry: {
            [component.bundle]: path.resolve(settings.folders.source, component.entry),
        },

        output: {
            path: outputDir,
            filename: jsOutputFileName,
            // remove stale (hashed) files from previous builds
            clean: true,
        },

        watchOptions: {
            aggregateTimeout: 200,
            ignored: [ "**/node_modules" ],
        },

        resolve: {
            modules: settings.folders.modules,
            alias: settings.aliases,
            extensions: [".ts", ".tsx", ".js", ".jsx", ".json", ".wasm" ],
            extensionAlias: {
                ".js": [".js", ".ts"],
                ".mjs": [".mjs", ".mts"],
                ".jsx": [".jsx", ".tsx"],
                ".mjsx": [".mjsx", ".mtsx"],
            },
        },

        optimization: {
            minimize: !isDevMode,

            minimizer: [
                // "..." keeps webpack's default minimizers (terser for JS)
                "...",
                new CssMinimizerPlugin(),
            ],
        },

        plugins: [
            new webpack.DefinePlugin({
                ENV_PRODUCTION: JSON.stringify(!isDevMode),
                ENV_DEVELOPMENT: JSON.stringify(isDevMode),
                ENV_VERSION: JSON.stringify(componentVersion),
            }),
            new MiniCssExtractPlugin({
                filename: cssOutputFileName,
            }),
        ],

        module: {
            rules: [
                {
                    // Typescript
                    test: /\.tsx?$/,
                    loader: "ts-loader",
                    options: {
                        configFile: settings.tsConfig,
                        transpileOnly: true,
                        compilerOptions: { noEmit: false },
                    },
                },
                {
                    // WebAssembly
                    test: /\.wasm$/,
                    type: "asset/resource",
                    generator: {
                        filename: "[path][name][ext]",
                    },
                },
                {
                    // Raw text and shader files
                    test: /\.(txt|glsl|hlsl|frag|vert|fs|vs)$/,
                    type: "asset/source",
                },
                {
                    // SCSS
                    test: /\.s[ac]ss$/i,
                    use: [
                        MiniCssExtractPlugin.loader,
                        {
                            loader: "css-loader",
                            options: { url: false },
                        },
                        {
                            loader: "sass-loader",
                            options: {
                                sourceMap: isDevMode,
                                // see https://sass-lang.com/documentation/js-api/interfaces/options
                                sassOptions: {
                                    quietDeps: true,
                                },
                            },
                        },
                    ],
                },
                {
                    // CSS
                    test: /\.css$/,
                    use: [
                        MiniCssExtractPlugin.loader,
                        {
                            loader: "css-loader",
                            options: { url: false },
                        },
                    ],
                },
            ],
        },
    };

    if (isDevMode) {
        // use source maps of pre-built javascript files
        config.module.rules.unshift({
            enforce: "pre",
            test: /\.js$/,
            exclude: /node_modules/,
            loader: "source-map-loader",
        });
    }

    if (component.template) {
        // templates use html-webpack-plugin's built-in lodash syntax: <%= htmlWebpackPlugin.options.title %>
        config.plugins.push(new HTMLWebpackPlugin({
            filename: htmlOutputFileName,
            publicPath,
            template: path.resolve(settings.folders.source, component.template),
            title: displayTitle,
            version: componentVersion,
            isDevelopment: isDevMode,
            element: htmlElement,
            chunks: [ component.bundle ],
        }));
    }

    return config;
}
