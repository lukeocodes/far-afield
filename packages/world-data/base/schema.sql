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
