-- The world data's tables. Each one is filled from the seed file with its name, in this order.
-- A file that isn't here yet is still read as it is (docs/decisions/0014).

CREATE TABLE places (
  id TEXT PRIMARY KEY CHECK (length(id) = 2),
  name TEXT NOT NULL,
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  released TEXT NOT NULL CHECK (released IN ('yes', 'no'))
) STRICT;

CREATE TABLE biomes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  colour TEXT NOT NULL
) STRICT;

CREATE TABLE animals (
  id TEXT PRIMARY KEY CHECK (id GLOB '[a-z]*' AND id NOT GLOB '*[^a-z0-9-]*'),
  name TEXT NOT NULL,
  -- Legendary animals have none
  scientific_name TEXT,
  "group" TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('Wild', 'Farm or pet', 'Extinct', 'Legendary')),
  rarity TEXT NOT NULL
    CHECK (rarity IN ('Common', 'Uncommon', 'Rare', 'Very rare', 'Once in a lifetime')),
  points INTEGER NOT NULL,
  shore TEXT CHECK (shore = 'yes'),
  lives_in TEXT
) STRICT;

-- Kinds of the same animal that could count separately
CREATE TABLE animal_varieties (
  animal TEXT NOT NULL REFERENCES animals,
  variety TEXT NOT NULL,
  PRIMARY KEY (animal, variety)
) STRICT;

CREATE TABLE animal_biomes (
  animal TEXT NOT NULL REFERENCES animals,
  biome TEXT NOT NULL REFERENCES biomes,
  PRIMARY KEY (animal, biome)
) STRICT;

CREATE TABLE animal_places (
  animal TEXT NOT NULL REFERENCES animals,
  place TEXT NOT NULL REFERENCES places,
  PRIMARY KEY (animal, place)
) STRICT;

CREATE TABLE animal_national_of (
  animal TEXT NOT NULL REFERENCES animals,
  place TEXT NOT NULL REFERENCES places,
  PRIMARY KEY (animal, place)
) STRICT;

CREATE TABLE animal_best_known_in (
  animal TEXT NOT NULL REFERENCES animals,
  place TEXT NOT NULL REFERENCES places,
  PRIMARY KEY (animal, place)
) STRICT;

-- An animal in an open place
CREATE TABLE wild (
  id TEXT NOT NULL REFERENCES animals,
  place TEXT NOT NULL REFERENCES places,
  seen TEXT NOT NULL CHECK (seen IN ('walk', 'binoculars', 'rod', 'boat')),
  -- Without one it's there all year
  season TEXT CHECK (season IN ('summer', 'winter')),
  herd INTEGER CHECK (herd > 0),
  fight INTEGER,
  shy REAL,
  cm REAL NOT NULL CHECK (cm > 0),
  -- What it's drawn from, such as `fox`. `packages/drawing` has them all
  shape TEXT NOT NULL,
  PRIMARY KEY (id, place)
) STRICT;

-- What's different about its shape. Some features have a value, and others are only there
CREATE TABLE wild_looks (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  feature TEXT NOT NULL,
  value TEXT,
  PRIMARY KEY (animal, place, feature),
  FOREIGN KEY (animal, place) REFERENCES wild
) STRICT;

-- In its shape's own order
CREATE TABLE wild_colours (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  n INTEGER NOT NULL CHECK (n > 0),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) IN (4, 7)),
  PRIMARY KEY (animal, place, n),
  FOREIGN KEY (animal, place) REFERENCES wild
) STRICT;

-- A landscape, or the coast of any, or a town in any
CREATE TABLE wild_land (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  land TEXT NOT NULL,
  biome TEXT GENERATED ALWAYS AS (nullif(nullif(land, 'coast'), 'town')) REFERENCES biomes,
  PRIMARY KEY (animal, place, land),
  FOREIGN KEY (animal, place) REFERENCES wild
) STRICT;

CREATE TABLE wild_homes (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  home TEXT NOT NULL CHECK (
    home IN (
      'grass', 'water', 'tree', 'open', 'song', 'shore', 'flowers', 'town', 'surf', 'inshore',
      'pen', 'pet', 'river', 'offshore'
    )
  ),
  PRIMARY KEY (animal, place, home),
  FOREIGN KEY (animal, place) REFERENCES wild
) STRICT;

CREATE TABLE wild_active (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  -- Dusk is dawn as well
  time TEXT NOT NULL CHECK (time IN ('any', 'day', 'night', 'dusk')),
  PRIMARY KEY (animal, place, time),
  FOREIGN KEY (animal, place) REFERENCES wild
) STRICT;

-- The parts of a country that have maps of their own are nations or regions
CREATE TABLE nations (
  id TEXT PRIMARY KEY,
  place TEXT NOT NULL REFERENCES places,
  name TEXT NOT NULL
) STRICT;

CREATE TABLE regions (
  id TEXT PRIMARY KEY,
  place TEXT NOT NULL REFERENCES places,
  name TEXT NOT NULL,
  made_of TEXT NOT NULL
) STRICT;

CREATE TABLE maps (
  id TEXT PRIMARY KEY CHECK (id GLOB place || '-*'),
  place TEXT NOT NULL REFERENCES places,
  part TEXT CHECK (part GLOB place || '-*'),
  name TEXT NOT NULL,
  biome TEXT NOT NULL REFERENCES biomes,
  size TEXT NOT NULL CHECK (size IN ('small', 'medium', 'large')),
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  sea TEXT CHECK (sea NOT GLOB '*[^NESW]*'),
  draft TEXT NOT NULL CHECK (draft IN ('yes', 'no'))
) STRICT;

-- Where you can walk from a map, and how far along that side the way out is, out of 100
CREATE TABLE map_ways (
  map TEXT NOT NULL REFERENCES maps,
  "to" TEXT NOT NULL REFERENCES maps,
  side TEXT NOT NULL CHECK (side IN ('N', 'E', 'S', 'W')),
  along INTEGER NOT NULL CHECK (along BETWEEN 10 AND 90),
  PRIMARY KEY (map, "to"),
  CHECK (map <> "to")
) STRICT;

-- Maps as they were before they were redrawn. Photos say which edition they were taken on
CREATE TABLE maps_before (
  edition INTEGER NOT NULL CHECK (edition > 0),
  id TEXT NOT NULL REFERENCES maps,
  place TEXT NOT NULL REFERENCES places,
  part TEXT CHECK (part GLOB place || '-*'),
  name TEXT NOT NULL,
  biome TEXT NOT NULL REFERENCES biomes,
  size TEXT NOT NULL CHECK (size IN ('small', 'medium', 'large')),
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  sea TEXT CHECK (sea NOT GLOB '*[^NESW]*'),
  draft TEXT NOT NULL CHECK (draft IN ('yes', 'no')),
  PRIMARY KEY (edition, id)
) STRICT;

CREATE TABLE map_ways_before (
  edition INTEGER NOT NULL,
  map TEXT NOT NULL,
  "to" TEXT NOT NULL REFERENCES maps,
  side TEXT NOT NULL CHECK (side IN ('N', 'E', 'S', 'W')),
  along INTEGER NOT NULL,
  PRIMARY KEY (edition, map, "to"),
  FOREIGN KEY (edition, map) REFERENCES maps_before
) STRICT;

CREATE TABLE towns (
  id TEXT PRIMARY KEY,
  map TEXT NOT NULL REFERENCES maps,
  name TEXT NOT NULL,
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  -- Nobody lives in a camp
  kind TEXT NOT NULL CHECK (kind IN ('city', 'town', 'village', 'camp')),
  airport TEXT CHECK (length(airport) = 3),
  draft TEXT NOT NULL CHECK (draft IN ('yes', 'no')),
  -- Its own sea and landscape, if they aren't its map's
  sea TEXT CHECK (sea NOT GLOB '*[^NESW]*'),
  grows TEXT REFERENCES biomes,
  plan TEXT,
  landmark TEXT
) STRICT;

-- The only maps, nations and towns it's in, or the ones it isn't. Without any, it's wherever
-- suits it. Each line names one of the three
CREATE TABLE wild_maps (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  map TEXT REFERENCES maps,
  nation TEXT REFERENCES nations,
  town TEXT REFERENCES towns,
  lives TEXT NOT NULL CHECK (lives IN ('yes', 'no')),
  FOREIGN KEY (animal, place) REFERENCES wild,
  CHECK ((map IS NOT NULL) + (nation IS NOT NULL) + (town IS NOT NULL) = 1)
) STRICT;
CREATE UNIQUE INDEX wild_maps_once ON wild_maps (animal, place, coalesce(map, nation, town));

CREATE TABLE routes (
  id TEXT PRIMARY KEY,
  "from" TEXT NOT NULL REFERENCES towns,
  "to" TEXT NOT NULL REFERENCES towns,
  kind TEXT NOT NULL CHECK (kind IN ('flight', 'train')),
  source TEXT,
  checked TEXT NOT NULL CHECK (checked IN ('yes', 'no'))
) STRICT;

CREATE TABLE sea (
  id TEXT PRIMARY KEY,
  town TEXT NOT NULL REFERENCES towns,
  name TEXT NOT NULL,
  reach TEXT NOT NULL CHECK (reach IN ('inshore', 'offshore')),
  sea TEXT NOT NULL,
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  boat INTEGER NOT NULL CHECK (boat > 0)
) STRICT;

CREATE TABLE plants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  scientific TEXT NOT NULL,
  -- Its id at GBIF, which has records of where it grows
  gbif INTEGER NOT NULL,
  -- What it's drawn from
  shape TEXT NOT NULL CHECK (shape IN ('tree', 'bush', 'grass', 'flower')),
  -- How many there are, next to the others
  many INTEGER NOT NULL CHECK (many > 0)
) STRICT;

-- What's different about its shape
CREATE TABLE plant_looks (
  plant TEXT NOT NULL REFERENCES plants,
  feature TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (plant, feature)
) STRICT;

-- For its bark, leaves, blossom, fruit and autumn
CREATE TABLE plant_colours (
  plant TEXT NOT NULL REFERENCES plants,
  n INTEGER NOT NULL CHECK (n BETWEEN 1 AND 5),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) IN (4, 7)),
  PRIMARY KEY (plant, n)
) STRICT;

CREATE TABLE plant_places (
  plant TEXT NOT NULL REFERENCES plants,
  place TEXT NOT NULL REFERENCES places,
  PRIMARY KEY (plant, place)
) STRICT;

CREATE TABLE plant_biomes (
  plant TEXT NOT NULL REFERENCES plants,
  biome TEXT NOT NULL REFERENCES biomes,
  PRIMARY KEY (plant, biome)
) STRICT;

-- The only maps it grows on, or the ones it doesn't. Without any, it's on all that suit it
CREATE TABLE plant_maps (
  plant TEXT NOT NULL REFERENCES plants,
  map TEXT NOT NULL REFERENCES maps,
  grows TEXT NOT NULL CHECK (grows IN ('yes', 'no')),
  PRIMARY KEY (plant, map)
) STRICT;

CREATE TABLE plant_spots (
  plant TEXT NOT NULL REFERENCES plants,
  spot TEXT NOT NULL CHECK (spot IN ('wild', 'town', 'water', 'clump', 'shore', 'floating')),
  PRIMARY KEY (plant, spot)
) STRICT;

CREATE TABLE kit (
  id TEXT PRIMARY KEY,
  -- Without one it can't be bought
  shop TEXT,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  about TEXT NOT NULL,
  -- A camera's or a lens's shortest and longest zoom
  from_mm INTEGER,
  to_mm INTEGER CHECK (to_mm >= from_mm),
  -- A rod's or a boat's strength, or the photos on a roll
  strength INTEGER
) STRICT;

-- What someone looks like in it. An outfit has several parts
CREATE TABLE kit_wear (
  kit TEXT NOT NULL REFERENCES kit,
  part TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (kit, part)
) STRICT;

CREATE TABLE prices (
  id TEXT PRIMARY KEY,
  coins INTEGER NOT NULL CHECK (coins >= 0),
  about TEXT NOT NULL
) STRICT;

CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  rule TEXT NOT NULL,
  pay INTEGER NOT NULL CHECK (pay > 0)
) STRICT;

CREATE TABLE achievements (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  about TEXT NOT NULL,
  rule TEXT NOT NULL,
  -- Something to wear that comes with it
  gift TEXT REFERENCES kit
) STRICT;

-- A picture of a town's countryside or of a sea, so its id is a town's or a sea's
CREATE TABLE views (
  id TEXT PRIMARY KEY,
  map TEXT NOT NULL,
  day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 366),
  hour REAL NOT NULL CHECK (hour BETWEEN 0 AND 24),
  -- The least it has to show
  wide INTEGER NOT NULL,
  tall INTEGER NOT NULL,
  about TEXT
) STRICT;

-- What's in a view, and how far from its middle
CREATE TABLE view_animals (
  view TEXT NOT NULL REFERENCES views,
  animal TEXT NOT NULL REFERENCES animals,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  -- They face right unless they're turned round
  facing TEXT CHECK (facing = 'W'),
  PRIMARY KEY (view, x, y)
) STRICT;

-- The Wikipedia article about something
CREATE TABLE articles (
  kind TEXT NOT NULL CHECK (kind IN ('habitat', 'animal', 'landmark', 'area')),
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  PRIMARY KEY (kind, id)
) STRICT;
