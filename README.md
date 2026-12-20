# Texpile themes

Color themes for [Texpile](https://texpile.com) made by its users. Browse them at [texpile.com/themes](https://texpile.com/themes) or in Texpile under Preferences › Appearance › Browse Themes. Texpile installs a theme in one click.

## Add your theme

Keep your theme in a GitHub repository of your own, in a folder that holds these files:

```
night-owl.css
night-owl/
  paper.jpg
theme.json
screenshot.png
```

| File             | What it is                                                                                                                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `<name>.css`     | The theme, exactly as it sits in your themes folder. [Writing a theme](https://texpile.com/docs/themes) explains it.           |
| `<name>/`        | Optional. The theme's fonts and images: `.woff2`, `.woff`, `.ttf`, `.otf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif` or `.svg`. |
| `theme.json`     | The gallery entry, see below.                                                                                                  |
| `screenshot.png` | Texpile with the theme on. PNG, 16:10, at least 1200 pixels wide and at most 1 MB.                                             |

`theme.json` holds three fields:

| Field         | Type   | Description                                                   |
| ------------- | ------ | ------------------------------------------------------------- |
| `label`       | string | The theme's name as the gallery shows it. 1 to 40 characters. |
| `author`      | string | Your GitHub user name.                                        |
| `description` | string | One sentence about the theme. At most 140 characters.         |

```json
{
	"label": "Night Owl",
	"author": "your-github-name",
	"description": "Deep blue night with soft pastel highlights."
}
```

Then open a pull request that adds your theme to `themes.json` in this repository:

```json
{ "name": "night-owl", "repo": "your-github-name/texpile-night-owl" }
```

| Field  | Type   | Default             | Description                                                             |
| ------ | ------ | ------------------- | ----------------------------------------------------------------------- |
| `name` | string |                     | The theme's file name without `.css`, in lowercase words joined by `-`. |
| `repo` | string |                     | Your repository, as `owner/name`. It must be public.                    |
| `path` | string | the repository root | The folder that holds the theme, for a repository with several themes.  |

A check runs on the pull request and lists anything to fix. Once your theme is listed, the gallery reads it from your repository's default branch. A change you push there reaches the gallery within about 10 minutes.

`themes/` in this repository holds the starter themes.

## What the check asks for

- The CSS parses and has no `@import`.
- Every `url()` points to a file in the theme's own folder or is a `data:` URL. Texpile loads nothing from the web.
- The theme and its folder are at most 2 MB.
- Text is at least 4.5:1 against the background, in light and in dark mode.
- Every source editor color (`--syntax-*`) is at least 3:1 against the background, in both modes.

To run the check on your computer, clone [texpile/texpile](https://github.com/texpile/texpile) beside this repository, then run it. It clones every listed repository.

```sh
npm install
npx playwright install chromium
TEXPILE_DIR=../texpile npm run check
```

## License

The starter themes and the scripts here are under the MIT License, in [LICENSE](LICENSE). A listed theme keeps the license of its own repository.
