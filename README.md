# Sun Solutions V3.2

## Publish

Extract the ZIP and replace index.html in your GitHub Pages publishing folder. Commit the change. The README is optional. All website code is in index.html.

## Weather outlook

The dashboard shows the next 16 days of available Open-Meteo forecast temperatures, the estimated average for the next calendar month and a local seasonal baseline. The baseline averages matching calendar days from up to five previous years of Open-Meteo historical data. The chart distinguishes forecast days, estimated days and the historical baseline.

The monthly estimate uses forecast temperatures first, then the local historical average for each missing day. If history is unavailable, it uses the illustrative UK monthly average. The heating calculation and thermostat scenario use the same temperatures. Seasonal averages are historical context, not a long-range weather prediction.

## Session

Home and bill entries, progress and the most recent completed forecast are stored in browser sessionStorage for the tab. Refreshing restores them. The forecast keeps its calculation timestamp. Use Refresh forecast to fetch updated data or Clear session to remove the saved details. A saved result from a previous forecast month returns to the form for recalculation. Browser settings may prevent storage, and browser session restoration may retain tab data after closing.

## Data sources and limits

Open-Meteo supplies forecasts, historical temperatures and town search. NESO supplies the GB generation mix. The site sends coordinates and relevant dates to Open-Meteo. Grid data is informational for fixed tariffs. EPC weighting and heating shares are illustrative. Forecasts are planning estimates.

For a local preview, run python -m http.server 8000 in this folder and open http://localhost:8000.
