# Sources

Every outside source the game uses, and good ones to try next. Add to this list when you use a new one.

## Ours

| Source                                                                                                          | What we use it for                                                          | Licence                                  | How                                                             |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------- |
| [Natural Earth](https://www.naturalearthdata.com)                                                               | Outlines, disputed areas, towns, positions, populations, capitals, airports | Public domain                            | Copied and changed                                              |
| [Ecoregions2017](https://ecoregions.appspot.com)                                                                | Which landscape is where, draft area names                                  | CC BY 4.0                                | Copied and changed                                              |
| [Unicode CLDR](https://cldr.unicode.org)                                                                        | English names of countries and regions                                      | Unicode-3.0                              | Copied                                                          |
| ISO 3166                                                                                                        | Which places count, and their codes                                         | Codes only                               | Copied                                                          |
| [GBIF](https://www.gbif.org)                                                                                    | Names of species, where they're recorded, plant ids                         | CC0 and CC BY 4.0 records only           | Results copied                                                  |
| [IUCN Red List](https://www.iucnredlist.org), through GBIF                                                      | How threatened an animal is                                                 | Limits on commercial use. Not settled    | Loaded in the player's browser. Never copied                    |
| [Wikipedia](https://en.wikipedia.org)                                                                           | What people read. Its lists of national animals gave us most official ones  | CC BY-SA 4.0                             | Loaded in the browser. Titles and single facts only in the repo |
| [Wikimedia Commons](https://commons.wikimedia.org)                                                              | Real photos, and looking at things before drawing them                      | Differs by photo                         | Loaded in the browser. Never copied                             |
| [iNaturalist](https://www.inaturalist.org)                                                                      | Recordings, to measure the pitch of calls                                   | Set by each person, often non-commercial | Measured and thrown away                                        |
| United Nations maps and resolutions                                                                             | Its position on borders                                                     | Maps can't be copied                     | Read only                                                       |
| [World Bank boundaries](https://datacatalog.worldbank.org/search/dataset/0038272)                               | Compared with our outlines, and not used                                    | Not checked                              | Read only                                                       |
| [FlightsFrom](https://www.flightsfrom.com), [FlightConnections](https://www.flightconnections.com)              | Whether a flight exists                                                     | Terms not checked                        | Read only. Replace with the airline's page                      |
| [Loganair](https://www.loganair.co.uk), [Kenya Railways](https://krc.co.ke/madaraka-express-passenger-service/) | Whether a route runs                                                        | Facts only                               | Read only                                                       |

Prices, jobs, kit and achievements are made up for the game, and need no source.

## Good ones to try

| For                                | Look for                                                                                                                                |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Areas and landscapes               | The country's own landscape or ecological zones, its national parks service                                                             |
| Which animals and plants are there | The national checklist, a park's own list, a published atlas or flora                                                                   |
| Length, habits, seasons, flowering | A museum, a university, the national wildlife service, a society for that group, such as a bird or mammal society                       |
| Official animals                   | The law, or the government's own page                                                                                                   |
| City, town or village              | The government's list, or the law that gives the title                                                                                  |
| Town names                         | The council's or government's own English page                                                                                          |
| Landmarks                          | The national or city tourist board                                                                                                      |
| Whether a building can be drawn    | The country's copyright law, and Commons' page on [freedom of panorama](https://commons.wikimedia.org/wiki/Commons:Freedom_of_panorama) |
| Streets, houses and fences         | Photos of ordinary streets, and the national heritage body                                                                              |
| Music                              | A national sound archive, a university, a museum of instruments                                                                         |
| Routes                             | The airline's, railway's or ferry's own page                                                                                            |

Wikipedia is a good way to find a source. Open what it cites, and cite that.

## What's allowed

- **Copying data in**, such as shapes, lists or tables: public domain, CC0, CC BY, or another licence that lets people sell it. Add the source to [the list that makes `CREDITS.md`](../../../apps/web/src/credits/sources.ts), and run `pnpm credits`.
- **Reading a page and writing one fact your own way**: any page you can open.
- **Never copied in**: non-commercial data, share-alike data such as OpenStreetMap's, and anybody's sentences.

## Asking GBIF

It needs no account. This counts species in a box, from open records only:

```sh
curl -sG https://api.gbif.org/v1/occurrence/search \
  --data-urlencode 'geometry=POLYGON((34.8 -1.6,35.4 -1.6,35.4 -1.1,34.8 -1.1,34.8 -1.6))' \
  -d license=CC0_1_0 -d license=CC_BY_4_0 \
  -d basisOfRecord=HUMAN_OBSERVATION -d basisOfRecord=PRESERVED_SPECIMEN \
  -d year=1990,2030 -d limit=0 -d facet=speciesKey -d facetLimit=300
```

- Points go anticlockwise, longitude then latitude. `country=KE` does a whole country, and `taxonKey` narrows it to a species or group. `https://api.gbif.org/v1/species/<key>` gives the name.
- To see which datasets answered, ask again with the species' `taxonKey` and `facet=datasetKey`. `https://api.gbif.org/v1/dataset/<key>` has the `doi` and `license`. Add the biggest ones to the list below.
- One or two records can be a lost bird, a zoo or a mistake. Look for several, in different years, and a checklist that agrees.
- No records doesn't mean it isn't there, and counts favour birds and big animals. Don't turn them straight into rarity.

### GBIF datasets we've used

Nobody wrote these down before this list was made. Add each one's name, DOI and licence.
