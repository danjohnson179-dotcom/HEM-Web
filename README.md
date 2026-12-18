# Home Energy — updated version

A static HTML, CSS and JavaScript site for Great Britain. No build step or API key is needed for the public endpoints used here.

## Run

Open a terminal in this folder and run `python -m http.server 8000`. Visit http://localhost:8000. An internet connection is needed for live data.

## Publish

Copy index.html, style.css and app.js into your GitHub repository. In GitHub Pages settings, select deployment from your chosen branch and root folder. This package has not been published to GitHub.

## Customer journey

1. The first screen asks for a location, tariffs, property, heating settings and usage from a completed bill. No example bill or forecast is displayed.
2. The calculate button opens a holding screen while weather and grid requests run.
3. The results screen shows next calendar month's usage and costs, the customer's calculation steps, weather coverage and the latest available GB generation mix. Edit home profile returns to the form with its entries intact.

## Calculation

The bill's inclusive dates determine the number of bill days. Electricity and gas usage are divided by those days to get daily averages.

For each day the model calculates heating degree days as max(0, base temperature minus daily mean outdoor temperature). The base is the lower of 18°C and thermostat minus 2°C. The model sums these values for the bill and forecast periods.

For a heating system, the assumed heating share is 0.65 × (heating hours / 8) × insulation factor × size factor × system factor, bounded to 0–0.8. Insulation factors are 0.8, 1 and 1.25 for good, average and poor. Size factor is (area / 90)^0.25 bounded to 0.75–1.25. The heat pump system factor is 0.85 and other systems use 1. These are illustrative assumptions.

If the bill has at least 0.5 degree days per day, the heating portion is multiplied by the ratio of forecast to bill average degree days. The non-heating portion remains at the bill daily average. Other fuel usage follows its daily average. With too little bill-period heating demand or no space heating, the model uses daily averages. Costs equal usage × unit rate plus days × standing charge, converted from pence to pounds. Gas charges apply only when gas is connected.

Weather predictions and historical temperatures are used where available. Missing dates use illustrative UK monthly means. Grid generation is contextual and does not alter fixed tariff prices. This is an approximate model, not a meter-level or validated billing prediction. It does not model time-of-use tariffs, export payments or tariff changes.

## Grid handling

The current /generation endpoint returns a data object. The code also accepts an array for the historical fallback. If the current endpoint fails, it requests the preceding 24 hours and selects the latest valid record. If both fail, the results show a retry button without inventing grid data. Grid data is national for Great Britain.

## Sources

- https://open-meteo.com/en/docs
- https://open-meteo.com/en/docs/geocoding-api
- https://open-meteo.com/en/docs/historical-weather-api
- https://api.carbonintensity.org.uk/

Check provider terms before commercial use.
