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

/** Paquets du PDF : importés par `export` seul, et à la demande par `import()` (AD-12). */
const PDF_PACKAGES = ['jspdf', 'jspdf/*', 'jspdf-autotable', 'jspdf-autotable/*'];

/** Hors de `export`, aucun import de jsPDF ni de jspdf-autotable, même de type (AD-12). */
const pdfImportsOutsideExport = {
  group: PDF_PACKAGES,
  message: 'Seul le module src/app/export importe jsPDF et jspdf-autotable (AD-12).',
};

/**
 * Dans `export`, jsPDF et jspdf-autotable sont chargés par `import()` au premier export : un
 * import en valeur les mettrait dans le bundle initial (AD-12). `import type` reste admis.
 */
const pdfValueImportsInExport = {
  group: PDF_PACKAGES,
  allowTypeImports: true,
  message:
    'jsPDF et jspdf-autotable se chargent à la demande par import() ; seul import type est admis (AD-12).',
};

/**
 * Tableau des modules de l'architecture (« Peut dépendre de ») : chaque dossier de `src/app`
 * n'importe que les modules listés. Le moteur a sa propre règle, plus stricte, plus bas.
 */
const MODULE_DEPENDENCIES = {
  engine: [],
  model: [],
  'backlog-import': ['model'],
  forecast: ['engine', 'model', 'backlog-import'],
  charts: ['model'],
  export: ['model'],
  ui: ['model', 'backlog-import', 'forecast', 'charts', 'export'],
};

/** Imports relatifs interdits à `module` : tout module absent de sa colonne « Peut dépendre de ». */
function moduleBoundaryPatterns(module) {
  const allowed = MODULE_DEPENDENCIES[module];
  return Object.keys(MODULE_DEPENDENCIES)
    .filter((other) => other !== module && !allowed.includes(other))
    .map((other) => ({
      group: ['../', '../../', '../../../'].flatMap((up) => [`${up}${other}`, `${up}${other}/**`]),
      message: `Le module ${module} ne dépend pas de ${other} (tableau des modules de l’architecture).`,
    }));
}

/** Une règle d'imports par dossier de module ; Chart.js reste réservé à `charts` (AD-3). */
const moduleBoundaries = Object.keys(MODULE_DEPENDENCIES)
  .filter((module) => module !== 'engine')
  .map((module) => ({
    files: [`src/app/${module}/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...(module === 'charts' ? [] : [chartJsImports]),
            ...moduleBoundaryPatterns(module),
          ],
        },
      ],
    },
  }));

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
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [pdfImportsOutsideExport] },
      ],
    },
  },
  {
    files: ['src/app/export/**/*.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        { patterns: [pdfValueImportsInExport] },
      ],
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
  ...moduleBoundaries,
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
    // Calcul pur du module forecast (AD-11) : ni Angular ni DOM, comme le moteur ; le tableau des
    // modules et la réserve de Chart.js restent appliqués.
    files: ['src/app/forecast/forecast-calculation.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            chartJsImports,
            ...moduleBoundaryPatterns('forecast'),
            {
              group: ['@angular/*', 'rxjs', 'rxjs/*'],
              message: 'Le calcul de forecast n’importe pas Angular (AD-11).',
            },
            {
              group: ['./forecast-store', './forecast.service', './draft-storage'],
              message:
                'Le calcul de forecast n’importe ni le store, ni le service, ni le brouillon : ils importent Angular (AD-11).',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'Le calcul de forecast ne connaît pas le DOM.' },
        { name: 'document', message: 'Le calcul de forecast ne connaît pas le DOM.' },
        { name: 'navigator', message: 'Le calcul de forecast ne connaît pas le navigateur.' },
        { name: 'localStorage', message: 'Le calcul de forecast ne connaît pas le navigateur.' },
        { name: 'globalThis', message: 'Le calcul de forecast ne connaît pas son environnement.' },
      ],
      'no-restricted-properties': [
        'error',
        noMathRandom,
        {
          object: 'Math',
          property: 'exp',
          message:
            'Math.exp est interdit dans le calcul de forecast : précalculez les seuils (AD-1).',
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
