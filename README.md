# Home Energy

A static household energy dashboard for Great Britain. Built with HTML, CSS and JavaScript. No build step or API keys are required for the public endpoints used here.

## Run locally

From this folder, start a local web server, for example with `python -m http.server 8000`, then open http://localhost:8000. Internet access is required for live data.

## Publish with GitHub Pages

1. Put the contents of this folder in a GitHub repository.
2. Open Settings > Pages and choose Deploy from a branch.
3. Select the branch and root folder, then save.

## Use

Open Home settings, find and select your town, enter your tariff rates in pence, property details, heating settings and the kWh and dates from your last completed bill. Save to update the forecast. Initial values are illustrative examples. Settings are stored in your browser only.

## Model

The forecast covers the next calendar month. Daily usage comes from the last bill. For the heating fuel, the model assumes up to 65% of usage is heating at eight hours per day, scaled with the heating schedule and capped at 80%. Heating is scaled by the ratio of forecast to bill-period heating degree days, plus an illustrative property factor. The base temperature is the lower of 18°C and thermostat minus 2°C. The remaining usage is held constant. Heat pump electricity is already reflected in the bill baseline. Standing charges apply for every day to the entered fuels.

Open-Meteo supplies up to 16 days of weather forecasts and historical daily temperatures when available. Missing dates use illustrative UK monthly means. The NESO generation mix is shown as context. It does not alter costs under the fixed unit rates supported here. No time-of-use pricing, export payments, tariff changes or smart meter integration are modelled. The model is a rough estimate, not a billing calculation.

## Data sources

- https://open-meteo.com/en/docs
- https://open-meteo.com/en/docs/geocoding-api
- https://open-meteo.com/en/docs/historical-weather-api
- https://api.carbonintensity.org.uk/

Check provider terms before commercial use. The GB grid endpoint is specific to Great Britain.
