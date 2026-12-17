import globals from "globals";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";
import nextPlugin from "@next/eslint-plugin-next";

export const frontend = {
  files: ["apps/**/*.{ts,tsx}", "shared/components/**/*.{ts,tsx}"],
  plugins: {
    "react": reactPlugin,
    "react-hooks": reactHooksPlugin,
    "@next/next": nextPlugin,
  },
  languageOptions: {
    globals: {
      ...globals.browser,
      ...globals.node, // Next.js is SSR, needs Node globals too
      React: "readonly", // Modern React/Next.js
    },
  },
  rules: {
    ...reactPlugin.configs.recommended.rules,
    ...reactHooksPlugin.configs.recommended.rules,
    "react/react-in-jsx-scope": "off",
    "react/no-unescaped-entities": "error",
    "react/prop-types": "off",
    "react-hooks/rules-of-hooks": "error",
    "react-hooks/exhaustive-deps": "warn",
    "react-hooks/set-state-in-effect": "warn",
    "react-hooks/incompatible-library": "off",
    "@next/next/no-img-element": "off",
    "no-restricted-imports": [
      "error",
      {
        "patterns": [
          {
            "group": ["@esparex/core*", "@esparex/core/**"],
            "message": "Frontend applications must not import from @esparex/core. Consume contracts, shared utilities, or API client endpoints."
          }
        ]
      }
    ],
  },
  settings: {
    react: {
      version: "detect",
    },
  },
};
