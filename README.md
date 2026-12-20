# Texpile themes

Color themes for [Texpile](https://texpile.com) made by its users. Browse them at [texpile.com/themes](https://texpile.com/themes) or in Texpile under Preferences › Appearance › Browse Themes. Texpile installs a theme in one click.

## Add your theme

A theme is a folder in `themes/`, named after the theme in lowercase words joined by `-`. Open a pull request that adds the folder. A check runs on every pull request and lists anything to fix.

```
themes/
  night-owl/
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

## What the check asks for

- The CSS parses and has no `@import`.
- Every `url()` points to a file in the theme's own folder or is a `data:` URL. Texpile loads nothing from the web.
- The theme and its folder are at most 2 MB.
- Text is at least 4.5:1 against the background, in light and in dark mode.
- Every source editor color (`--syntax-*`) is at least 3:1 against the background, in both modes.

To run the check on your computer, clone [texpile/texpile](https://github.com/texpile/texpile) beside this repository, then:

```sh
npm install
npx playwright install chromium
TEXPILE_DIR=../texpile npm run check
```

## License

Every theme here is under the MIT License, in [LICENSE](LICENSE). Opening a pull request agrees to that for your theme.
