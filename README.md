# Sun Solutions V3

## Publish

Extract the ZIP and replace index.html in the root of the branch used by GitHub Pages. Commit the change. The README is optional. The website is self-contained.

## Dashboard

- Switch between cost and usage charts and select a fuel to inspect its breakdown.
- View insights based on the forecast, EPC rating, standing charges and weather coverage.
- Explore an illustrative thermostat scenario without changing the original forecast.
- Expand the calculation details, refresh GB grid data, print or download the forecast.

## Model

The existing forecast uses bill usage, home settings, illustrative EPC factors and heating degree days. The scenario shifts the heating base by the selected thermostat change and scales the forecast heating portion. It holds other usage and rates fixed. The scenario is a sensitivity estimate, not a guarantee of savings.

Weather beyond the forecast horizon uses illustrative UK monthly temperatures. Grid mix is informational for fixed tariffs. The model has not been calibrated against individual homes. Time-of-use tariffs, solar exports and tariff changes are not modelled.

No profiles are stored. Coordinates and bill dates are sent to Open-Meteo for weather retrieval. Source links are on the page.

For local preview, run python -m http.server 8000 in this folder and open http://localhost:8000.
