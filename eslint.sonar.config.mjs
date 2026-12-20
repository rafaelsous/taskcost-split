import sonarjs from "eslint-plugin-sonarjs";
import tsParser from "@typescript-eslint/parser";

// Regras do SonarLint (perfil recomendado) para rodar fora da IDE:
// npm run lint:sonar
export default [
  sonarjs.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module" },
    },
  },
  { ignores: ["node_modules/**", ".expo/**", "dist/**"] },
];
