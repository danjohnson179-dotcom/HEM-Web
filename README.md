# Sun Solutions

The complete responsive website is in index.html. It includes the styles, graphics and JavaScript.

## Publish

Extract this ZIP, replace index.html in the root of the branch used by GitHub Pages, and commit. The README is optional. No build step is required.

## Updates

- Select the home's current EPC rating A–G or Don’t know.
- The forecast uses an illustrative EPC factor. Unknown ratings use the neutral factor of 1.
- A ten-second animated calculation display shows a random sourced energy fact. Weather and grid requests run in parallel with the animation. Results appear when both the animation and data requests finish.
- Choose direct unit-rate entry or calculate rates from each fuel's bill charges, usage and daily standing charge. The helper previews the derived rates.

## Tariff helper

Enter charges for the selected bill period, excluding credits and adjustments. The helper subtracts the standing charges and divides the remainder by billed kWh. Zero-usage bills require direct unit-rate entry. Rates are calculated at full precision and displayed rounded.

## Data and limitations

Open-Meteo provides weather and town search. NESO provides the GB generation mix. Grid mix is informational for fixed tariffs. If weather is unavailable, illustrative UK monthly means fill gaps. The heating model and EPC factors are illustrative and have not been calibrated against individual buildings. EPC ratings include more than building fabric and are not direct heat-loss measurements.

The site does not store profiles. Coordinates and bill dates are sent to Open-Meteo for weather retrieval. Source links and calculation assumptions are available on the page. Check provider terms before commercial use.

For local preview, run python -m http.server 8000 in this folder and open http://localhost:8000.
