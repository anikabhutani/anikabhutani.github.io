# anikabhutani.github.io

My portfolio. It's a static site with no build step and no dependencies: GitHub Pages serves these files as they are.

- `index.html` holds all the content.
- `site/` holds the styles, scripts, fonts, images and data.
- `scripts/fetch-activity.mjs` collects my public GitHub activity. The "Refresh GitHub activity" workflow runs it daily and saves the result to the `activity-data` branch. If that fails, the site keeps showing the last good copy.
- `archived-files/` holds earlier versions of the site. Nothing live uses it.

To run it locally, serve the folder (opening the file directly won't load the scripts):

```bash
python3 -m http.server
```
