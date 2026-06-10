import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // RTL guard: physical direction utilities break right-to-left layouts.
      // Use logical properties instead - they flip automatically with `dir`.
      "no-restricted-syntax": [
        "error",
        {
          selector:
            'JSXAttribute[name.name="className"] Literal[value=/(^|\\s)(ml-|mr-|pl-|pr-|left-|right-|text-left|text-right|rounded-l-|rounded-r-|border-l-|border-r-|scroll-ml-|scroll-mr-)/]',
          message:
            "Physical direction class breaks RTL. Use logical utilities: ms-/me-, ps-/pe-, start-/end-, text-start/text-end, rounded-s-/rounded-e-, border-s-/border-e-.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Third-party agent skills ship their own scripts - not our lint problem.
    ".claude/skills/**",
    ".agents/**",
  ]),
]);

export default eslintConfig;
