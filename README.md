# Sun Solutions V6 · Premium site refresh

## Upload to GitHub Pages

Extract the ZIP first. Upload the files inside it to the same folder as your existing index.html, replacing matching files. Keep the filenames and folder structure unchanged. Do not upload the ZIP as the website. Wait for GitHub Pages to publish, then refresh the site.


## V6 updates

The shared header includes a searchable page and feature index, a moving sun logo, and responsive navigation. Search runs locally. Press / to focus it, use arrow keys to select a result, and press Enter to open it.

Temporary saving continues in browser session storage. The top session controls are gone. The footer contains Clear saved data on every page.

## Before public launch

The Terms & Conditions, Acceptable Use Policy and Privacy Policy are editable drafts in legal.html. Replace every bracketed publisher detail with your legal identity, address and monitored contact email. Confirm the legal basis, hosting and API arrangements, retention and any international transfers. Arrange appropriate UK legal review. These drafts cannot guarantee enforceability.

The app asks visitors to agree to the terms and acceptable use policy before using the tools. The acknowledgement is stored only in the current tab. There is no server-side record of acceptance. When materially changing terms, update the agreement key in site.js and the matching key in index.html and update the policy text. A production service may need a more robust acceptance record and additional privacy arrangements.

Files added in V6 include site.js, premium.css, legal.html and sun-mark.svg. Upload all files in the ZIP together.
## Home Studio

Open Home Studio from the dashboard navigation. Select a space tile to add it, or drag a tile onto the floor plan. Drag an existing space to move it. Select a space to edit its size, thermostat and heating hours. Ground and Upper switch floors. Keyboard users can focus a space and move it with arrow keys. Undo reverses layout changes.

Try a boiler, service, solar, air-source heat pump or EV charger. Each card includes a fact, guidance link and editable assumptions. The scene shows selected equipment. The scenario panel combines changes and displays annual net savings, upfront cost, simple payback and net savings over 5, 10 and 20 years.

Optionally enable Estimate heating from this layout to replace the baseline space-heating share with an annual room estimate using illustrative monthly temperatures. Other usage remains unchanged. This option is exploratory and is off by default.

Expand Adjust energy baseline to edit usage, rates and existing heating. If you have completed a dashboard forecast, the studio can annualise that bill. A single bill may be unrepresentative of a full year. Enter actual annual figures where possible.

The studio starts with a sample layout. Saving replaces any earlier room plan in the current tab. Save home layout to store the room plan and existing solar self-use in the current browser tab. The optional room heating model applies to the dashboard only when the heating systems match and the bill has enough heating degree days for scaling. Upgrade experiments remain separate from the forecast. Clear saved data in the footer removes the saved session and studio scenario.

## Calculation notes

All starting costs, performance values, generation and charging assumptions are editable examples. They are not live quotes or guaranteed savings.

The baseline uses annual grid electricity and gas multiplied by unit rates. Standing charges are assumed unchanged and excluded from comparisons. Existing space-heating input is the selected share of the relevant fuel. Useful heat equals that input multiplied by the existing boiler efficiency or heat pump seasonal factor. A new boiler or service changes gas input for the same useful heat. An air-source heat pump divides useful heat by its seasonal factor. Boiler, service and heat pump options are mutually exclusive. Service efficiency uplift defaults to zero and its cost is annual.

Solar self-use is annual generation times the entered self-use share, capped at electricity demand. Export income is excluded. EV charging adds electricity at home and separately counts avoided public charging costs. The net saving includes these avoided costs and subtracts annual service costs. Simple payback is upfront cost divided by positive annual net savings. Multi-year figures use constant rates and usage and subtract upfront costs once. Grants, finance, degradation and other maintenance are excluded.

The room model estimates useful heat from floor area, an illustrative EPC-based heat-loss factor, positive indoor-to-outdoor temperature difference and heating hours. It excludes stairs, detailed wall geometry, ventilation and heat gains. Room positions are visual only. Weather comes from the saved dashboard forecast where available, with illustrative monthly temperatures for gaps. This is not an EPC assessment or installation design.

## Files

- index.html — forecast dashboard and existing weather/grid data integrations
- energy-engine.js — shared room and energy calculations
- home-builder.html — Home Studio page
- home-builder.js — interactive scene and controls
- studio.css — studio styling
- upgrade-engine.js — upgrade comparison calculations

The website runs as static files. Weather, geocoding and GB grid data require internet access to their respective public APIs. The studio calculations run in the browser. Session storage is limited to the current tab and may be unavailable in private or restricted browser settings.


