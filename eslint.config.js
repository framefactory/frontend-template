/**
 * ESLint configuration (flat config)
 * see https://eslint.org/docs/latest/use/configure/
 */

import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
    {
        ignores: [
            "public/**",
            "**/build/**",
            "webpack.config.js",
            "tailwind.config.js",
        ],
    },

    js.configs.recommended,
    tseslint.configs.recommended,
    prettier,

    {
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: {
                ...globals.browser,
                ...globals.node,
            },
            parserOptions: {
                ecmaFeatures: {
                    jsx: true,
                },
            },
        },

        rules: {
            "@typescript-eslint/explicit-module-boundary-types": "off",
            "@typescript-eslint/no-explicit-any": "off",
            // replacements of the former "@typescript-eslint/ban-types"
            "@typescript-eslint/no-empty-object-type": "off",
            "@typescript-eslint/no-unsafe-function-type": "off",
            "@typescript-eslint/no-wrapper-object-types": "off",
            "@typescript-eslint/ban-ts-comment": "warn",
            "@typescript-eslint/no-this-alias": "off",
            "@typescript-eslint/no-unused-vars": [ "warn", {
                "argsIgnorePattern": "^_",
                "caughtErrorsIgnorePattern": "^_",
            }],
        },
    },
);
