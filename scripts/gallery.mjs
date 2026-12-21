// Writes gallery.json: every theme in theme-list.json as its author's repo holds it at that repo's newest commit, which
// texpile.com/themes and the app read in one request. A theme that cannot be read is left out; the list failing fails.
//   GITHUB_TOKEN=... node scripts/gallery.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { ASSET_EXTENSIONS, MAX_THEME_BYTES, NAME, NAME_MAX, REPO, SCREENSHOTS, readList } from './themeFolder.mjs';

const OUT = new URL('../gallery.json', import.meta.url);
const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]*$/;
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'texpile-themes' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

function text(value, max) {
	return typeof value === 'string' && value.trim() && value.length <= max ? value.trim() : null;
}

function listEntry(e) {
	if (!e || typeof e.repo !== 'string' || !REPO.test(e.repo)) return null;
	if (e.path !== undefined && (typeof e.path !== 'string' || e.path.startsWith('/') || e.path.split('/').includes('..'))) return null;
	return { repo: e.repo, path: e.path?.replace(/\/+$/, '') };
}

async function json(url) {
	const res = await fetch(url, { headers });
	if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
	return res.json();
}

const raw = (repo, commit, path) =>
	`https://raw.githubusercontent.com/${repo}/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`;

/** the newest commit that touched the theme's folder, and every file at it; the folder's, so the commit of
 *  gallery.json in this repo moves no theme kept here */
async function readRepo(repo, path) {
	const commits = await json(`https://api.github.com/repos/${repo}/commits?per_page=1${path ? `&path=${encodeURIComponent(path)}` : ''}`);
	if (!commits.length) throw new Error(`${path ?? 'the repo'} has no commits`);
	const { sha } = commits[0];
	const { tree } = await json(`https://api.github.com/repos/${repo}/git/trees/${sha}?recursive=1`);
	return { commit: sha, tree };
}

async function readTheme(entry, repo) {
	const dir = entry.path ? `${entry.path}/` : '';
	const inDir = repo.tree.filter((t) => t.type === 'blob' && t.path.startsWith(dir)).map((t) => ({ ...t, rel: t.path.slice(dir.length) }));
	// the one .css at the top of the folder names the theme
	const css = inDir.filter((t) => !t.rel.includes('/') && t.rel.endsWith('.css'));
	const name = css.length === 1 ? css[0].rel.slice(0, -'.css'.length) : '';
	if (!NAME.test(name) || name.length > NAME_MAX)
		throw new Error(`needs exactly one .css with a lowercase name, has ${css.map((t) => t.rel).join(', ') || 'none'}`);
	if (!inDir.some((t) => t.rel === 'theme.json')) throw new Error('theme.json is missing');
	const shots = SCREENSHOTS.findIndex((shot) => !inDir.some((t) => t.rel === shot));
	if (shots === 0) throw new Error('screenshot.png is missing');
	const files = inDir
		.filter(
			(t) =>
				t.rel === `${name}.css` ||
				(t.rel.startsWith(`${name}/`) &&
					t.rel
						.split('/')
						.slice(1)
						.every((s) => SEGMENT.test(s)) &&
					ASSET_EXTENSIONS.includes(posix.extname(t.rel).toLowerCase()))
		)
		.map((t) => ({ path: t.rel, size: t.size ?? 0, sha: t.sha }));
	if (files.reduce((sum, f) => sum + f.size, 0) > MAX_THEME_BYTES) throw new Error('more than 2 MB');
	const meta = await json(raw(entry.repo, repo.commit, `${dir}theme.json`));
	const label = text(meta.label, 40);
	const author = text(meta.author, 39);
	const description = text(meta.description, 140);
	if (!label || !author || !description) throw new Error('theme.json needs label, author and description');
	const theme = { name, label, author, description, repo: entry.repo, shots: shots === -1 ? SCREENSHOTS.length : shots, files };
	if (entry.path) theme.path = entry.path;
	return theme;
}

const entries = readList().map(listEntry).filter(Boolean);
const gallery = { v: 1, themes: [], sources: {} };
for (const e of entries) {
	try {
		const repo = await readRepo(e.repo, e.path);
		const theme = await readTheme(e, repo);
		if (gallery.sources[theme.name]) throw new Error(`${theme.name} is listed twice`);
		gallery.themes.push(theme);
		gallery.sources[theme.name] = { repo: e.repo, commit: repo.commit, dir: e.path ? `${e.path}/` : '' };
	} catch (err) {
		console.warn(`left out ${e.repo}${e.path ? `/${e.path}` : ''}: ${err.message}`);
	}
}
gallery.themes.sort((a, b) => a.label.localeCompare(b.label));
const next = `${JSON.stringify(gallery, null, '\t')}\n`;
let before = '';
try {
	before = readFileSync(OUT, 'utf8');
} catch {}
if (next !== before) writeFileSync(OUT, next);
console.log(`${gallery.themes.length} themes${next === before ? ', unchanged' : ', gallery.json written'}`);
