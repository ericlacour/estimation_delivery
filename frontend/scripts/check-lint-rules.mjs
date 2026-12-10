// Vérifie que la règle de lint d'AD-11 est bien active : un import d'Angular est refusé dans
// forecast-calculation.ts et accepté dans forecast-store.ts. Un fichier renommé ou un bloc
// ultérieur qui écraserait `no-restricted-imports` la désactiverait sans bruit.
import { ESLint } from 'eslint';

const CODE = "import { signal } from '@angular/core';\nexport const probe = signal(0);\n";

const eslint = new ESLint();

/** Vrai si le lint refuse l'import d'Angular dans `filePath`. */
async function rejectsAngular(filePath) {
  const [result] = await eslint.lintText(CODE, { filePath });
  return result.messages.some(
    (message) => message.ruleId === 'no-restricted-imports' && message.severity === 2,
  );
}

const checks = [
  { filePath: 'src/app/forecast/forecast-calculation.ts', expected: true },
  { filePath: 'src/app/forecast/forecast-store.ts', expected: false },
];

let failed = false;
for (const { filePath, expected } of checks) {
  const actual = await rejectsAngular(filePath);
  if (actual !== expected) {
    failed = true;
    console.error(
      `AD-11 : l'import de @angular/core devrait être ${expected ? 'refusé' : 'accepté'} dans ${filePath}.`,
    );
  }
}

if (failed) {
  process.exit(1);
}
console.log('Règles de lint d’AD-11 vérifiées.');
