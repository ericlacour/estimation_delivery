// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/** `Math.random` est interdit partout : le moteur tire avec son générateur à graine (AD-1). */
const noMathRandom = {
  object: 'Math',
  property: 'random',
  message: 'Math.random est interdit : utilisez le générateur avec graine du moteur (AD-1).',
};

/** Seuls les composants de `charts` importent Chart.js (AD-3). */
const chartJsImports = {
  group: ['chart.js', 'chart.js/*'],
  message: 'Seuls les composants de src/app/charts importent Chart.js (AD-3).',
};

module.exports = defineConfig([
  {
    ignores: ['dist/', '.angular/', 'node_modules/', 'playwright-report/', 'test-results/'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      // Aucun style de composant : Angular les injecterait en <style>, refusé par la CSP.
      '@angular-eslint/no-restricted-component-properties': 'off',
      'no-restricted-properties': ['error', noMathRandom],
      'no-restricted-imports': ['error', { patterns: [chartJsImports] }],
    },
  },
  {
    files: ['src/app/**/*.ts'],
    ignores: ['src/app/**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "Decorator[expression.callee.name='Component'] Property[key.name=/^(styles|styleUrl|styleUrls)$/]",
          message:
            'Pas de style de composant : la CSP refuse les <style> en ligne. Écrivez-le dans src/styles.css.',
        },
      ],
    },
  },
  {
    files: ['src/app/charts/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    // Moteur pur (AD-4) : ni Angular, ni DOM, ni Chart.js, ni autre module ; jamais Math.exp (AD-1).
    files: ['src/app/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            chartJsImports,
            {
              group: ['@angular/*', 'rxjs', 'rxjs/*'],
              message: 'Le moteur n’importe pas Angular.',
            },
            { group: ['../*', '../**'], message: 'Le moteur ne dépend d’aucun autre module.' },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'Le moteur ne connaît pas le DOM.' },
        { name: 'document', message: 'Le moteur ne connaît pas le DOM.' },
        { name: 'navigator', message: 'Le moteur ne connaît pas le navigateur.' },
        { name: 'localStorage', message: 'Le moteur ne connaît pas le navigateur.' },
        { name: 'globalThis', message: 'Le moteur ne connaît pas son environnement.' },
      ],
      'no-restricted-properties': [
        'error',
        noMathRandom,
        {
          object: 'Math',
          property: 'exp',
          message: 'Math.exp est interdit dans le moteur : précalculez les seuils (AD-1).',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {},
  },
  {
    files: ['scripts/**/*.mjs', 'eslint.config.js', 'playwright.config.ts'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        URL: 'readonly',
        require: 'readonly',
        module: 'writable',
      },
    },
  },
]);
