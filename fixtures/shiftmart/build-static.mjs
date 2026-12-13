// Builds ShiftMart as static files for a static host: the clean app at the root, and one copy per
// planted bug at /m1/ ... /m8/. Usage: node fixtures/shiftmart/build-static.mjs <output-dir>
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PUBLIC = join(HERE, 'public');
const target = process.argv[2];
if (!target) {
  console.error('Usage: node fixtures/shiftmart/build-static.mjs <output-dir>');
  process.exit(1);
}
const out = resolve(target);

// The output directory is deleted first, so refuse anything that contains the app itself.
const contains = (parent, child) => !relative(parent, child).startsWith('..');
if (contains(out, HERE) || contains(PUBLIC, out)) {
  console.error(`Refusing to build into ${out}: it overlaps the ShiftMart sources.`);
  process.exit(1);
}

const spec = JSON.parse(await readFile(join(HERE, 'planted-bugs.json'), 'utf8'));
const variants = [{ dir: out, bugs: [] }, ...spec.bugs.map((b) => ({ dir: join(out, b.id.toLowerCase()), bugs: [b.id] }))];

await rm(out, { recursive: true, force: true });
for (const variant of variants) {
  await mkdir(variant.dir, { recursive: true });
  await cp(PUBLIC, variant.dir, { recursive: true });
  await writeFile(join(variant.dir, 'bugs.js'), `window.__SHIFTMART_BUGS__ = ${JSON.stringify(variant.bugs)};\n`);
  await writeFile(join(variant.dir, 'health.json'), `${JSON.stringify({ ok: true, bugs: variant.bugs })}\n`);
}
console.log(`Built ${variants.length} ShiftMart variants in ${out}: / (clean) and ${spec.bugs.map((b) => `/${b.id.toLowerCase()}/`).join(' ')}`);
