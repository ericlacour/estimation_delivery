// Vérifie que les règles de lint d'AD-11 et d'AD-12 sont bien actives. AD-11 : un import
// d'Angular est refusé dans forecast-calculation.ts et accepté dans forecast-store.ts. AD-12 :
// jsPDF est refusé hors d'export, refusé en valeur dans export, admis en `import type` dans
// export. Un fichier renommé ou un bloc ultérieur qui écraserait une règle la désactiverait sans
// bruit.
import { ESLint } from 'eslint';

const ANGULAR = "import { signal } from '@angular/core';\nexport const probe = signal(0);\n";
const JSPDF_VALUE = "import { jsPDF } from 'jspdf';\nexport const probe = new jsPDF();\n";
const AUTOTABLE_VALUE =
  "import { autoTable } from 'jspdf-autotable';\nexport const probe = autoTable;\n";
const AUTOTABLE_TYPE =
  "import type { UserOptions } from 'jspdf-autotable';\nexport type Probe = UserOptions;\n";
const JSPDF_TYPE = "import type { jsPDF } from 'jspdf';\nexport type Probe = jsPDF;\n";

const eslint = new ESLint();

/** Vrai si le lint refuse un import de `code` dans `filePath` par la règle `ruleId`. */
async function rejects(code, filePath, ruleId) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.some((message) => message.ruleId === ruleId && message.severity === 2);
}

const AD11 = 'no-restricted-imports';
const AD12 = '@typescript-eslint/no-restricted-imports';

const checks = [
  {
    rule: 'AD-11',
    what: "l'import de @angular/core",
    code: ANGULAR,
    ruleId: AD11,
    filePath: 'src/app/forecast/forecast-calculation.ts',
    expected: true,
  },
  {
    rule: 'AD-11',
    what: "l'import de @angular/core",
    code: ANGULAR,
    ruleId: AD11,
    filePath: 'src/app/forecast/forecast-store.ts',
    expected: false,
  },
  {
    rule: 'AD-12',
    what: "l'import en valeur de jspdf",
    code: JSPDF_VALUE,
    ruleId: AD12,
    filePath: 'src/app/ui/export-pdf/pdf-export.service.ts',
    expected: true,
  },
  {
    rule: 'AD-12',
    what: "l'import de type de jspdf",
    code: JSPDF_TYPE,
    ruleId: AD12,
    filePath: 'src/app/ui/export-pdf/pdf-export.service.ts',
    expected: true,
  },
  {
    rule: 'AD-12',
    what: "l'import de type de jspdf-autotable",
    code: AUTOTABLE_TYPE,
    ruleId: AD12,
    filePath: 'src/app/ui/export-pdf/pdf-export.service.ts',
    expected: true,
  },
  {
    rule: 'AD-12',
    what: "l'import en valeur de jspdf",
    code: JSPDF_VALUE,
    ruleId: AD12,
    filePath: 'src/app/export/forecast-pdf.ts',
    expected: true,
  },
  {
    rule: 'AD-12',
    what: "l'import en valeur de jspdf-autotable",
    code: AUTOTABLE_VALUE,
    ruleId: AD12,
    filePath: 'src/app/export/forecast-pdf.ts',
    expected: true,
  },
  {
    rule: 'AD-12',
    what: "l'import de type de jspdf",
    code: JSPDF_TYPE,
    ruleId: AD12,
    filePath: 'src/app/export/forecast-pdf.ts',
    expected: false,
  },
];

let failed = false;
for (const { rule, what, code, ruleId, filePath, expected } of checks) {
  const actual = await rejects(code, filePath, ruleId);
  if (actual !== expected) {
    failed = true;
    console.error(
      `${rule} : ${what} devrait être ${expected ? 'refusé' : 'accepté'} dans ${filePath}.`,
    );
  }
}

if (failed) {
  process.exit(1);
}
console.log('Règles de lint d’AD-11 et d’AD-12 vérifiées.');
