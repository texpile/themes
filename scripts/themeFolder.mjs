// the gallery list and what a listed theme's folder holds
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LIST_FILE = fileURLToPath(new URL('../theme-list.json', import.meta.url));
export const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

export const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const NAME_MAX = 40;
export const REPO = /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/;
export const GITHUB_LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
export const ASSET_EXTENSIONS = ['.woff2', '.woff', '.ttf', '.otf', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
export const MAX_THEME_BYTES = 2 * 1024 * 1024;
export const MAX_SCREENSHOT_BYTES = 1024 * 1024;
/** the first is required */
export const SCREENSHOTS = ['screenshot.png', 'screenshot-2.png', 'screenshot-3.png'];

/** theme-list.json: [{ repo, path? }] */
export function readList() {
	return JSON.parse(readFileSync(LIST_FILE, 'utf8'));
}

const LICENSE = /^(licen[cs]e|copying)(\.(md|txt))?$/i;

/** the .css files at the top of a theme folder; a theme has exactly one, and its name is the theme's */
export function cssFiles(dir) {
	return readdirSync(dir, { withFileTypes: true })
		.filter((e) => e.isFile() && e.name.endsWith('.css'))
		.map((e) => e.name);
}

export function hasLicense(root) {
	return readdirSync(root, { withFileTypes: true }).some((e) => e.isFile() && LICENSE.test(e.name));
}

function walk(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		if (e.name === '.git') return [];
		const p = join(dir, e.name);
		return e.isDirectory() ? walk(p) : [p];
	});
}

/** a theme folder on disk, read the way the gallery reads it */
export function themeFolder(dir, name) {
	return {
		name,
		files: () =>
			walk(dir)
				.map((p) => relative(dir, p).replace(/\\/g, '/'))
				.sort(),
		installed() {
			return this.files().filter((f) => f === `${name}.css` || f.startsWith(`${name}/`));
		},
		path: (file) => join(dir, file),
		text: (file) => readFileSync(join(dir, file), 'utf8'),
		size: (file) => statSync(join(dir, file)).size
	};
}
