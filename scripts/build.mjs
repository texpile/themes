// Writes what texpile.com/themes serves: index.json, each theme's files and its screenshot.
//   node scripts/build.mjs <out dir>
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { installedFiles, readText, themeNames, themePath } from './themeFolder.mjs';

const out = process.argv[2];
if (!out) throw new Error('usage: node scripts/build.mjs <out dir>');
rmSync(out, { recursive: true, force: true });

function copy(from, to) {
	mkdirSync(dirname(to), { recursive: true });
	copyFileSync(from, to);
}

const themes = themeNames().map((name) => {
	const meta = JSON.parse(readText(name, 'theme.json'));
	const files = installedFiles(name).map((path) => {
		const bytes = readFileSync(themePath(name, path));
		copy(themePath(name, path), join(out, 'files', name, path));
		return { path, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
	});
	copy(themePath(name, 'screenshot.png'), join(out, 'shots', `${name}.png`));
	return { name, label: meta.label, author: meta.author, description: meta.description, files };
});
themes.sort((a, b) => a.label.localeCompare(b.label));
writeFileSync(join(out, 'index.json'), JSON.stringify({ v: 1, themes }, null, '\t') + '\n');
console.log(`${themes.length} themes in ${out}`);
