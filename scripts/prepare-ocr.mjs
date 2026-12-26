import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const project = fileURLToPath(new URL('../', import.meta.url));
const destination = join(project, 'public', 'ocr');
const library = dirname(require.resolve('tesseract.js/package.json'));
const core = dirname(require.resolve('tesseract.js-core/package.json'));
const language = dirname(require.resolve('@tesseract.js-data/eng/package.json'));

await mkdir(destination, { recursive: true });
await copyFile(join(library, 'dist', 'worker.min.js'), join(destination, 'worker.min.js'));
for (const file of await readdir(core)) {
  if (file.endsWith('.wasm.js')) await copyFile(join(core, file), join(destination, file));
}
await copyFile(join(language, '4.0.0_best_int', 'eng.traineddata.gz'), join(destination, 'eng.traineddata.gz'));
await copyFile(join(library, 'LICENSE.md'), join(destination, 'TESSERACT-LICENSE.txt'));
await copyFile(join(core, 'LICENSE'), join(destination, 'CORE-LICENSE.txt'));
console.log('Local browser OCR assets ready.');
