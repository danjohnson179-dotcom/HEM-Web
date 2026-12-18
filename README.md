# Sun Solutions

A responsive home energy forecasting website for Great Britain. The complete site is in index.html, including its styles, graphics and JavaScript. No build step, API key or separate asset paths are required.

## Publish on GitHub Pages

1. Extract the ZIP on your computer.
2. Upload index.html to the root of the branch used by GitHub Pages. Replace the old index.html. You may also upload this README.
3. Commit the changes and allow the Pages deployment to finish. Old app.js and style.css files are no longer used by this page and can be removed if nothing else uses them.
4. Open the published Pages address and complete a forecast.

For a local preview, run python -m http.server 8000 from this folder and open http://localhost:8000.

## Features

- Two-step home and bill entry with validation
- Animated calculation graphic and personalised results
- Live Open-Meteo forecast, historical weather and town search
- Live NESO GB generation mix with a retry and historical fallback
- Calculation details, weather coverage, source links, print and CSV export
- Responsive layout and reduced-motion support

## Data and limitations

The estimate covers the next calendar month. Heating demand is scaled using heating degree days and an illustrative heating share based on home settings. The full formula is available in the site's calculation method section. Rates are assumed to be fixed throughout the month. Grid mix is shown for context and does not change the bill estimate.

Open-Meteo forecasts cover up to 16 days. Missing days use illustrative UK monthly temperatures, clearly identified in the results. If the grid API is unavailable, the site displays a retry message. Town search includes a built-in list of common towns as a fallback.

The model is for planning and has not been validated against measured household forecasts. It does not model time-of-use tariffs, exports or tariff changes. No account, database or server-side storage is included. Inputs remain in the page; coordinates and bill dates are sent to Open-Meteo for weather retrieval.

Check provider terms and attribution requirements before commercial deployment. Source links are provided on the site.
