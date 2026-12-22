/**
 * Frontend Template
 * Copyright 2026 Ralph Wiedemeier, Frame Factory GmbH
 *
 * License: MIT
 */

// constants defined by webpack (DefinePlugin, see webpack.utils.js)
declare const ENV_VERSION: string;
declare const ENV_PRODUCTION: boolean;
declare const ENV_DEVELOPMENT: boolean;

// stylesheets, imported for their side effects and bundled by webpack
declare module "*.css";
declare module "*.scss";
declare module "*.sass";
