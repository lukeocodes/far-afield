/**
 * Everyone whose work is in the game. This one list makes the game's Credits page and CREDITS.md,
 * so add a new source here and run `pnpm credits`.
 */
export type Source = {
  name: string
  url: string
  licence: string
  licenceUrl?: string
  /** What it gives the game, for players */
  use: string
  /** More about it, for CREDITS.md only */
  more: string[]
}

export const SOURCES: Source[] = [
  {
    name: 'Natural Earth',
    url: 'https://www.naturalearthdata.com',
    licence: 'Public domain',
    use: 'Outlines, towns, airports and railways. We changed them to make our maps.',
    more: ['Disputed areas start from it too, and we changed them to follow the United Nations.'],
  },
  {
    name: 'Ecoregions2017 by RESOLVE',
    url: 'https://ecoregions.appspot.com',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    use: 'Landscapes. We changed them to make our maps.',
    more: [
      'It gave some maps their first names as well.',
      'Dinerstein, E. and others (2017). An Ecoregion-Based Approach to Protecting Half the Terrestrial Realm. BioScience 67(6), 534–545. <https://doi.org/10.1093/biosci/bix014>',
    ],
  },
  {
    name: 'Unicode CLDR',
    url: 'https://cldr.unicode.org',
    licence: 'Unicode License V3',
    licenceUrl: 'https://www.unicode.org/license.txt',
    use: 'English names of countries and regions.',
    more: ['We changed some of them. Its notice is at the end of this page.'],
  },
  {
    name: 'GBIF',
    url: 'https://www.gbif.org',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    use: 'We used it to check animals’ and plants’ names, and which countries they live in.',
    more: [
      'It also gave us some animals to add. From its records of sightings, we only used ones under CC0 or CC BY.',
      'GBIF Secretariat (2023). GBIF Backbone Taxonomy. Checklist dataset. <https://doi.org/10.48580/d477p>',
    ],
  },
  {
    name: 'IUCN Red List',
    url: 'https://www.iucnredlist.org',
    licence: 'CC BY 4.0, as GBIF lists it',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
    use: 'How threatened each animal is, looked up through GBIF when you open its page.',
    more: [
      'None of it is in this repository.',
      'International Union for Conservation of Nature (2026). The IUCN Red List of Threatened Species, version 2026-07-28. <https://doi.org/10.48580/d4775>',
    ],
  },
  {
    name: 'Wikipedia',
    url: 'https://en.wikipedia.org',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    use: 'What you read about animals and places, shortened. Its lists of national animals gave us most of the official ones.',
    more: [
      'The words are looked up while you play, and each page that shows them links to the article. This repository only has the titles.',
    ],
  },
  {
    name: 'Wikimedia Commons',
    url: 'https://commons.wikimedia.org',
    licence: 'Each photo has its own',
    use: 'Real photos, cropped. Each one says who took it and its licence.',
    more: ['They’re looked up while you play, and none of them is in this repository.'],
  },
  {
    name: 'iNaturalist',
    url: 'https://www.inaturalist.org',
    licence: 'Nothing copied',
    use: 'Thank you to everyone who recorded an animal. We measured recordings to tune our animals’ calls.',
    more: ['We only kept the measurements. No recordings are in the game or this repository.'],
  },
  {
    name: 'National Park',
    url: 'https://nationalparktypeface.com',
    licence: 'SIL Open Font License 1.1',
    licenceUrl: 'https://openfontlicense.org',
    use: 'The font for headings.',
    more: [
      'Copyright 2025 The National Park Project Authors. [Its licence](apps/web/public/national-park-license.txt) goes out with the game.',
    ],
  },
]

/** The promise, and how it was made, in the same words everywhere */
export const PROMISE =
  'Far Afield is free, and it always will be. There’s nothing to buy, no adverts and no tracking.'
export const MADE_WITH_AI =
  'Much of the game is made with AI, by Luke Oliff’s software factory. Luke decides what gets built, and approves every change.'
