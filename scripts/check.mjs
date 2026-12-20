// Checks every theme the way a pull request is reviewed: its files, its theme.json, its CSS and its contrast.
// TEXPILE_DIR is a checkout of texpile/texpile; the contrast check reads the default theme and the shade fill from it.
//   TEXPILE_DIR=../texpile node scripts/check.mjs [name...]
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';
import { chromium } from 'playwright';
import {
	ASSET_EXTENSIONS,
	GITHUB_LOGIN,
	MAX_SCREENSHOT_BYTES,
	MAX_THEME_BYTES,
	NAME,
	NAME_MAX,
	fileSize,
	folderFiles,
	installedFiles,
	readText,
	themeNames,
	themePath
} from './themeFolder.mjs';

const TEXT_CONTRAST = 4.5;
const SYNTAX_CONTRAST = 3;
const SYNTAX = [
	'comment',
	'keyword',
	'import',
	'command',
	'math-ident',
	'math-text',
	'literal',
	'string',
	'url',
	'monospace',
	'operator',
	'inserted',
	'deleted'
];

function checkFiles(name, problems) {
	if (!NAME.test(name) || name.length > NAME_MAX)
		problems.push(`the folder name must be lowercase words joined by -, at most ${NAME_MAX} letters`);
	const files = folderFiles(name);
	for (const required of [`${name}.css`, 'theme.json', 'screenshot.png'])
		if (!files.includes(required)) problems.push(`${required} is missing`);
	for (const f of files) {
		if ([`${name}.css`, 'theme.json', 'screenshot.png'].includes(f)) continue;
		if (!f.startsWith(`${name}/`)) problems.push(`${f}: fonts and images go in the ${name}/ folder`);
		else if (!ASSET_EXTENSIONS.includes(posix.extname(f).toLowerCase()))
			problems.push(`${f}: only ${ASSET_EXTENSIONS.join(' ')} files go in the ${name}/ folder`);
	}
	const total = installedFiles(name).reduce((sum, f) => sum + fileSize(name, f), 0);
	if (total > MAX_THEME_BYTES) problems.push(`the theme is ${(total / 1048576).toFixed(1)} MB, more than 2 MB`);
}

function checkMeta(name, problems) {
	let meta;
	try {
		meta = JSON.parse(readText(name, 'theme.json'));
	} catch (e) {
		return problems.push(`theme.json: ${e.message}`);
	}
	const keys = Object.keys(meta ?? {})
		.sort()
		.join();
	if (keys !== 'author,description,label') problems.push('theme.json holds exactly label, author and description');
	if (typeof meta.label !== 'string' || !meta.label.trim() || meta.label.length > 40) problems.push('label: 1 to 40 characters');
	if (typeof meta.author !== 'string' || !GITHUB_LOGIN.test(meta.author)) problems.push('author: your GitHub user name');
	if (typeof meta.description !== 'string' || !meta.description.trim() || meta.description.length > 140)
		problems.push('description: 1 to 140 characters');
}

function pngSize(bytes) {
	const signature = '89504e470d0a1a0a';
	if (bytes.subarray(0, 8).toString('hex') !== signature) return null;
	return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function checkScreenshot(name, problems) {
	const bytes = readFileSync(themePath(name, 'screenshot.png'));
	const size = pngSize(bytes);
	if (!size) return problems.push('screenshot.png is not a PNG');
	if (bytes.length > MAX_SCREENSHOT_BYTES) problems.push('screenshot.png is more than 1 MB');
	const ratio = size.width / size.height;
	if (size.width < 1200 || ratio < 1.5 || ratio > 1.7)
		problems.push(`screenshot.png is ${size.width}x${size.height}; take it 16:10 and at least 1200 wide`);
}

function urlRefs(value) {
	return [...value.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)].map((m) => m[2]);
}

function checkCss(name, problems) {
	let root;
	try {
		root = postcss.parse(readText(name, `${name}.css`), { from: `${name}.css` });
	} catch (e) {
		return problems.push(`${name}.css: ${e.reason ?? e.message} (line ${e.line})`);
	}
	const files = folderFiles(name);
	root.walkAtRules('import', (rule) => problems.push(`${name}.css line ${rule.source.start.line}: no @import; Texpile loads one file`));
	function checkRef(ref, line) {
		if (/^data:/i.test(ref)) return;
		const at = `${name}.css line ${line}`;
		if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(ref))
			return problems.push(`${at}: ${ref} is not in the theme; Texpile loads files from the theme folder only`);
		const path = posix.normalize(ref.split(/[?#]/)[0]);
		if (!path.startsWith(`${name}/`)) problems.push(`${at}: ${ref} must be in the ${name}/ folder`);
		else if (!files.includes(path)) problems.push(`${at}: ${ref} does not exist`);
	}
	root.walkDecls((decl) => urlRefs(decl.value).forEach((ref) => checkRef(ref, decl.source.start.line)));
	root.walkAtRules((rule) => urlRefs(rule.params).forEach((ref) => checkRef(ref, rule.source.start.line)));
}

function luminance([r, g, b]) {
	const channel = (v) => {
		const s = v / 255;
		return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

// what Texpile puts under a custom theme, the body the way app.css paints it, and the theme on top as the app adds it
function pageHtml(texpile, css) {
	const body = `
		html { color-scheme: light } html[data-mode='dark'] { color-scheme: dark }
		body { background-color: light-dark(var(--color-surface-50), var(--color-surface-950)); color: light-dark(var(--color-surface-950), var(--color-surface-50)); }`;
	const style = (text) => `<style>${text.replace(/<\/style/gi, '<\\/style')}</style>`;
	return `<!doctype html><html data-theme="theme"><head>${style(texpile.tokens)}${style(texpile.defaultTheme)}${style(body)}${style(
		css + texpile.filledShadesCss(css)
	)}</head><body><span id="probe">Aa</span></body></html>`;
}

function measure(syntax) {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 1;
	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	const body = getComputedStyle(document.body);
	const probe = document.getElementById('probe');
	function pixel(layers) {
		ctx.globalAlpha = 1;
		ctx.fillStyle = '#fff';
		ctx.fillRect(0, 0, 1, 1);
		for (const [color, alpha] of layers) {
			ctx.globalAlpha = alpha;
			ctx.fillStyle = '#fff';
			ctx.fillStyle = color;
			ctx.fillRect(0, 0, 1, 1);
		}
		return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
	}
	function colorOf(expression) {
		probe.style.color = expression;
		return getComputedStyle(probe).color;
	}
	const ground = [body.backgroundColor, 1];
	return {
		ground: pixel([ground]),
		text: pixel([ground, [body.color, 1]]),
		syntax: Object.fromEntries(syntax.map((s) => [s, pixel([ground, [colorOf(`var(--syntax-${s})`), 1]])]))
	};
}

async function checkContrast(page, texpile, name, problems) {
	const css = readText(name, `${name}.css`).replace(/url\([^)]*\)/g, 'none');
	await page.setContent(pageHtml(texpile, css));
	for (const mode of ['light', 'dark']) {
		await page.evaluate((m) => {
			document.documentElement.dataset.mode = m;
			document.documentElement.classList.toggle('dark', m === 'dark');
		}, mode);
		const got = await page.evaluate(measure, SYNTAX);
		const ratio = (color) => contrast(color, got.ground);
		const say = (what, value, least) =>
			problems.push(`${mode} mode: ${what} is ${value.toFixed(2)}:1 against the background, and needs at least ${least}:1`);
		if (ratio(got.text) < TEXT_CONTRAST) say('the text color', ratio(got.text), TEXT_CONTRAST);
		for (const [s, color] of Object.entries(got.syntax))
			if (ratio(color) < SYNTAX_CONTRAST) say(`--syntax-${s}`, ratio(color), SYNTAX_CONTRAST);
	}
}

async function loadTexpile() {
	const dir = process.env.TEXPILE_DIR;
	if (!dir || !existsSync(join(dir, 'apps/texpile-editor'))) throw new Error('Set TEXPILE_DIR to a checkout of texpile/texpile.');
	const app = join(dir, 'apps/texpile-editor');
	const { filledShadesCss } = await import(pathToFileURL(join(app, 'src/lib/customThemes/shadeFill.ts')).href);
	return {
		tokens: readFileSync(join(app, 'src/texpile-tokens.css'), 'utf8'),
		defaultTheme: readFileSync(join(app, 'texpile-default-theme.css'), 'utf8'),
		filledShadesCss
	};
}

const texpile = await loadTexpile();
const names = process.argv.slice(2).length ? process.argv.slice(2) : themeNames();
const browser = await chromium.launch();
const page = await browser.newPage();
let failed = 0;
for (const name of names) {
	const problems = [];
	checkFiles(name, problems);
	const files = folderFiles(name);
	if (files.includes('theme.json')) checkMeta(name, problems);
	if (files.includes('screenshot.png')) checkScreenshot(name, problems);
	if (files.includes(`${name}.css`)) {
		checkCss(name, problems);
		await checkContrast(page, texpile, name, problems);
	}
	if (problems.length) failed++;
	console.log(problems.length ? `✗ ${name}\n${problems.map((p) => `  - ${p}`).join('\n')}` : `✓ ${name}`);
}
await browser.close();
process.exit(failed ? 1 : 0);
