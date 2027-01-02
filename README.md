# anikabhutani.github.io

My portfolio. This is a static site with no build step and no dependencies.

- `index.html` holds all the content.
- `site/` holds the styles, scripts, fonts, images and data.
- `scripts/fetch-activity.mjs` collects my public GitHub activity. The "Refresh GitHub activity" workflow runs it daily and saves the result to the `activity-data` branch. If that fails, the site keeps showing the last accurate copy. This is displayed under the Activity section of my portfolio.
- `archived-files/` holds earlier versions of the site. The earliest was from 2020!