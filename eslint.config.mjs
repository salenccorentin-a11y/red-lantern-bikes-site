import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Turns off lint rules that clash with Prettier formatting.
  prettier,
  // Plain Node scripts (CommonJS) use require().
  {
    files: ["**/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The booking prototype is a reference sketch, not part of the app.
    "prototype/**",
    // The customer Workshop is generated (src/seo/workshop.ts).
    "public/workshop/**",
    // The 3D relief map is made in the content studio (relief_vietnam.py).
    "public/relief/**",
    // Prisma client generated in step 3.
    "src/generated/**",
    // Separate copies of the project made by other Claude sessions.
    ".claude/**",
  ]),
]);

export default eslintConfig;
