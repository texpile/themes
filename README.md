# Texpile themes

Color themes for [Texpile](https://texpile.com) made by its users.

Browse them at [texpile.com/themes](https://texpile.com/themes) or in Texpile under Preferences › Appearance › Browse Themes.

## How to list your theme

1. Make the theme. You can follow our docs here: [Writing a theme](https://texpile.com/docs/themes).
2. Put your theme in a public GitHub repo. It must be under an [OSI-approved license](https://opensource.org/licenses). We recommend MIT.
3. Open a pull request on this repository that adds your theme to `theme-list.json`.

Your repo must contain `theme.json`, `screenshot.png` and exactly one `.css` file of any name. Fonts and images go in a folder named after the CSS file. Up to two more screenshots go in `screenshot-2.png` and `screenshot-3.png`. Your repo looks like this:

```
yourtheme.css
yourtheme/
  paper.jpg
theme.json
screenshot.png
screenshot-2.png
LICENSE
```

`theme.json` is what the gallery shows:

```json
{
	"label": "Your Theme",
	"author": "your-github-name",
	"description": "Deep blue night with soft pastel highlights."
}
```

The line you add to `theme-list.json` in this repository:

```json
{ "repo": "your-github-name/texpile-yourtheme" }
```

When the theme sits in a folder of your repo, add that folder as `"path"`.

The gallery reads your repo every hour, so a change you push shows up within the hour.

## License

The themes in `themes/` and the scripts here are under the MIT License. A listed theme keeps the license of its own repository.
