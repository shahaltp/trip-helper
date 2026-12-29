# India Trip Helper

**[Try it live](https://shahaltp.github.io/trip-helper/)**

Type any town, district or state in India and see what to visit nearby, with photos, a short description and the distance. Free, no sign-up, no API key.

- **State:** type `Kerala` and get Wayanad, Munnar, Alappuzha and more.
- **Town or district:** type `Malappuram` and get waterfalls, forts, beaches, museums and places of worship around it.
- **Filter** by type and distance, from 25 to 200 km.
- **My trip:** add up to 9 stops, get them in a sensible order, open the route in Google Maps or send it on WhatsApp.
- **Share a place:** the address changes with the search, so you can copy it.

## Limits

- Distances are straight lines. Roads are longer, above all in the hills.
- A spot shows up only if it has an English Wikipedia article and a position in Wikidata, so small local spots can be missing. Adding them there adds them here.
- Opening days, permits and entry fees are not included. Check before you travel.

## How it works

`build.mjs` collects the spots from Wikidata once a week and publishes them with the page. Photos and text load from Wikipedia as you browse. Places closed to visitors by law are left out in `SKIP`.

```
npm test
npm run update
npm start
```

To run your own copy, fork it and set **Settings > Pages > Source** to **GitHub Actions**. To improve the list of areas in a state, edit `site/states.js` and open a pull request.

## Licence and credits

Code: MIT. Place data: [Wikidata](https://www.wikidata.org), CC0. Text and photos: [Wikipedia](https://en.wikipedia.org) and its contributors, CC BY-SA or as stated on each photo's page.
