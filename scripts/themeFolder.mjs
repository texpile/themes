// what a theme folder holds and how its files are read
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const THEMES_DIR = new URL('../themes/', import.meta.url).pathname;

export const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const NAME_MAX = 40;
export const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
export const ASSET_EXTENSIONS = ['.woff2', '.woff', '.ttf', '.otf', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
export const MAX_THEME_BYTES = 2 * 1024 * 1024;
export const MAX_SCREENSHOT_BYTES = 1024 * 1024;

export function themeNames() {
	return readdirSync(THEMES_DIR, { withFileTypes: true })
		.filter((e) => e.isDirectory())
		.map((e) => e.name)
		.sort();
}

function walk(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const p = join(dir, e.name);
		return e.isDirectory() ? walk(p) : [p];
	});
}

/** every file of a theme folder, as paths relative to it */
export function folderFiles(name) {
	const dir = join(THEMES_DIR, name);
	return walk(dir)
		.map((p) => relative(dir, p).replace(/\\/g, '/'))
		.sort();
}

/** the files Texpile installs: the stylesheet and its own folder */
export function installedFiles(name) {
	return folderFiles(name).filter((f) => f === `${name}.css` || f.startsWith(`${name}/`));
}

export function themePath(name, file) {
	return join(THEMES_DIR, name, file);
}

export function readText(name, file) {
	return readFileSync(themePath(name, file), 'utf8');
}

export function fileSize(name, file) {
	return statSync(themePath(name, file)).size;
}
