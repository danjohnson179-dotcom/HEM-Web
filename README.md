# Sun Solutions V3.1

## Publish

Extract the ZIP, replace index.html in the GitHub Pages publishing folder, and commit. The README is optional. All website code is contained in index.html.

## Monthly temperature card

The dashboard now shows the average daily temperature for the next calendar month in °C, with a small daily trend. It uses the same daily temperatures as the heating model. The card identifies how many days come from Open-Meteo and how many use illustrative UK monthly averages. The CSV export includes the monthly mean.

Open-Meteo's forecast horizon does not cover the full month in every case. The displayed average may therefore combine forecast and illustrative values. It is not an observed monthly temperature.

The existing forecast, EPC selector, tariff helper, insights, charts, scenario slider and grid data remain available.

## Local preview

Run python -m http.server 8000 in this folder and open http://localhost:8000.
