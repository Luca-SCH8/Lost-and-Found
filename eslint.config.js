const reactHooks = require('eslint-plugin-react-hooks');
const tsParser = require('@typescript-eslint/parser');
const spfxProfile = require('@microsoft/eslint-config-spfx/lib/flat-profiles/react');

module.exports = [
  { ignores: ['ki-bauen/**', '**/ki/teil*.js', '**/ki/plan.js'] },
  ...spfxProfile,
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: __dirname,
        project: './tsconfig.json'
      }
    }
  },
  {
    files: ['src/**/*.js', 'src/**/*.jsx'],
    languageOptions: { parser: tsParser, ecmaVersion: 2022, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true }, tsconfigRootDir: __dirname, project: './tsconfig.json' },
      globals: Object.fromEntries(['window', 'document', 'URL', 'Event', 'FontFace', 'atob', 'WebAssembly', 'createImageBitmap', 'setTimeout'].map((g) => [g, 'readonly'])) },
    plugins: { 'react-hooks': reactHooks },
    rules: { 'no-undef': 'error', 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'warn' }
  }
];
