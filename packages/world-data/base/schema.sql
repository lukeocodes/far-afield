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

-- An animal in an open place. Its looks and maps still hold lists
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
  look TEXT NOT NULL,
  colours TEXT,
  maps TEXT,
  PRIMARY KEY (id, place)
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
