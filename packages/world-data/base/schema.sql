-- The world data's tables. Each one is filled from the seed file with its name, in this order.
-- Why they're split up so much: docs/decisions/0014.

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

-- A landscape, or a kind of sea
CREATE TABLE landscape_weather (
  land TEXT PRIMARY KEY,
  biome TEXT GENERATED ALWAYS AS (nullif(nullif(land, 'inshore'), 'offshore')) REFERENCES biomes,
  -- How often it rains, from 0 to 1
  wet REAL NOT NULL CHECK (wet BETWEEN 0 AND 1),
  -- How many degrees colder it is for being high up
  cooler REAL CHECK (cooler > 0),
  fog TEXT NOT NULL CHECK (fog IN ('yes', 'no'))
) STRICT;

-- Every landscape and the sea. One that isn't in an open place only has its ground, `g1` to `g3`, for
-- looking down on. What's `everywhere` is in all of them, unless one has its own
CREATE TABLE landscape_colours (
  land TEXT NOT NULL,
  biome TEXT GENERATED ALWAYS AS (
    nullif(nullif(nullif(land, 'inshore'), 'offshore'), 'everywhere')
  ) REFERENCES biomes,
  season TEXT NOT NULL CHECK (
    season IN ('all', 'dry', 'rains', 'spring', 'summer', 'autumn', 'winter', 'snow')
  ),
  -- The ground from light to dark is `g1` to `g4`. `S` is the shaded side and `L` the light one.
  -- `plank` is a bridge, `pave` is a street, and `paveW` is a street under snow. The writing on a
  -- sign is `ivory`. Deep water is part of the way from `water` to `deepest`, without its own `deep`
  part TEXT NOT NULL CHECK (
    part IN (
      'g1', 'g2', 'g3', 'g4', 'leaf', 'leafS', 'leafL', 'bark', 'water', 'waterL', 'deep',
      'flower', 'path', 'rock', 'rockS', 'cliff', 'cliffS', 'cliffL', 'crop1', 'rows1', 'crop2',
      'rows2', 'crop3', 'rows3', 'crop4', 'rows4', 'crop5', 'rows5', 'barkS', 'sign', 'ivory',
      'plank', 'plankS', 'pave', 'paveL', 'paveS', 'paveW', 'deepest'
    )
  ),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) = 7),
  PRIMARY KEY (land, season, part)
) STRICT;

-- Only landscapes that are in open places. Numbers are out of 255 unless they say otherwise
CREATE TABLE biome_growth (
  biome TEXT NOT NULL REFERENCES biomes,
  -- Maps grow the newest one. `maps_before` says which an old map grew
  edition INTEGER NOT NULL CHECK (edition > 0),
  -- Tiles between trees
  spacing INTEGER NOT NULL CHECK (spacing > 0),
  -- How much of the land has trees on it, and how much is lakes and ponds
  cover INTEGER NOT NULL CHECK (cover BETWEEN 0 AND 255),
  lakes INTEGER NOT NULL CHECK (lakes BETWEEN 0 AND 255),
  -- How wide rivers are. 0 is none
  river INTEGER NOT NULL CHECK (river >= 0),
  -- Out of 1,000
  rocks INTEGER NOT NULL CHECK (rocks BETWEEN 0 AND 1000),
  bushes INTEGER CHECK (bushes BETWEEN 0 AND 1000),
  -- How often there's a tree out in the open, where one could stand. Out of 100
  lone INTEGER CHECK (lone BETWEEN 0 AND 100),
  -- What's thick round the edge. Woods, if it doesn't say
  edge TEXT CHECK (edge IN ('bushes', 'rocks')),
  -- How much of the land is bare rock and boulders
  crags INTEGER CHECK (crags BETWEEN 1 AND 255),
  -- What the land falls into the sea over, between its coves
  cliffs TEXT CHECK (cliffs IN ('chalk', 'rock')),
  -- Tiles across each field. Hedges go round them, with a gap for a gate
  fields INTEGER CHECK (fields > 9),
  -- Whether paths cross the water to anywhere big that it cuts off
  bridges TEXT CHECK (bridges = 'yes'),
  PRIMARY KEY (biome, edition)
) STRICT;

-- The words for each group of animals
CREATE TABLE animal_groups (
  id TEXT PRIMARY KEY,
  -- What to call several of them, unless an animal has its own word
  together TEXT NOT NULL,
  -- For a hint that gives nothing away
  feels TEXT NOT NULL
) STRICT;

-- How rare an animal can be, with the commonest first
CREATE TABLE rarities (
  id TEXT PRIMARY KEY,
  -- How often an animal is this rare, out of 10,000. They add up to 10,000
  odds INTEGER NOT NULL CHECK (odds > 0),
  -- For fish: how many out of 100 bites are hooked, the soonest that one bites in seconds, and how
  -- many more it might take
  hooked INTEGER NOT NULL CHECK (hooked BETWEEN 1 AND 100),
  soonest_bite INTEGER NOT NULL CHECK (soonest_bite > 0),
  longer_bite INTEGER NOT NULL CHECK (longer_bite > 0),
  -- How much likelier it is to be one that an area is known for
  known_for REAL NOT NULL CHECK (known_for >= 0),
  -- Coins on top for a quest to find one
  quest_bonus INTEGER NOT NULL CHECK (quest_bonus >= 0),
  -- The picture desk's list always has one of these, which anybody could go out and find
  everyday TEXT CHECK (everyday = 'yes'),
  -- People tell stories about seeing one
  rumoured TEXT CHECK (rumoured = 'yes'),
  -- Quests can ask for one
  in_quests TEXT CHECK (in_quests = 'yes'),
  -- Nobody's told about it until they've found one
  secret TEXT CHECK (secret = 'yes')
) STRICT;

CREATE TABLE animals (
  id TEXT PRIMARY KEY CHECK (id GLOB '[a-z]*' AND id NOT GLOB '*[^a-z0-9-]*'),
  name TEXT NOT NULL,
  -- Legendary animals have none
  scientific_name TEXT,
  "group" TEXT NOT NULL REFERENCES animal_groups,
  kind TEXT NOT NULL CHECK (kind IN ('Wild', 'Farm or pet', 'Extinct', 'Legendary')),
  rarity TEXT NOT NULL
    REFERENCES rarities,
  points INTEGER NOT NULL,
  shore TEXT CHECK (shore = 'yes'),
  lives_in TEXT
) STRICT;

-- The words for an animal, if they aren't its group's or its name's
CREATE TABLE animal_words (
  animal TEXT PRIMARY KEY REFERENCES animals,
  -- What to call several of them, such as a pride
  together TEXT,
  -- What to call one of them, if its name only works for several
  one TEXT CHECK (coalesce(together, one) IS NOT NULL)
) STRICT;

-- Names of animals that don't end in s when there are several. It can be the end of a longer name
CREATE TABLE plurals (
  word TEXT PRIMARY KEY CHECK (word = lower(word)),
  plural TEXT NOT NULL
) STRICT;

-- Where in a place to look for animals, and how to say it after `Look`. The game has to know how to
-- find animals in each, so a new one needs new code
CREATE TABLE homes (
  id TEXT PRIMARY KEY CHECK (
    id IN (
      'grass', 'water', 'tree', 'open', 'song', 'shore', 'flowers', 'town', 'surf', 'inshore',
      'pen', 'pet', 'river', 'offshore'
    )
  ),
  words TEXT NOT NULL
) STRICT;

-- When animals are about. Dusk is dawn as well, and there's nothing to say about one that's always about
CREATE TABLE active_times (
  id TEXT PRIMARY KEY CHECK (id IN ('any', 'day', 'night', 'dusk')),
  words TEXT CHECK ((words IS NULL) = (id = 'any'))
) STRICT;

-- What people live in, and what to call several. A heading lists them in this order
CREATE TABLE town_kinds (
  id TEXT PRIMARY KEY,
  several TEXT NOT NULL
) STRICT;

-- Habitats that aren't landscapes
CREATE TABLE other_habitats (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
) STRICT;

-- First words of animals' names that are names themselves, so they keep their capital
CREATE TABLE proper_words (
  word TEXT PRIMARY KEY
) STRICT;

-- Names of countries, maps and seas that have `the` before them in a sentence, if it isn't in the name
CREATE TABLE the_names (
  name TEXT PRIMARY KEY CHECK (name NOT LIKE 'the %')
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
  home TEXT NOT NULL REFERENCES homes,
  PRIMARY KEY (animal, place, home),
  FOREIGN KEY (animal, place) REFERENCES wild
) STRICT;

CREATE TABLE wild_active (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  time TEXT NOT NULL REFERENCES active_times,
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
  name TEXT NOT NULL
) STRICT;

-- The pieces of Natural Earth's outlines that a region is made of
CREATE TABLE region_parts (
  region TEXT NOT NULL REFERENCES regions,
  field TEXT NOT NULL CHECK (field IN ('iso_3166_2', 'region', 'area')),
  value TEXT NOT NULL,
  PRIMARY KEY (region, field, value)
) STRICT;

-- Names and disputed places, with what we decided and why
CREATE TABLE decisions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('area', 'label', 'name')),
  shown_in TEXT REFERENCES places,
  label TEXT,
  decision TEXT NOT NULL,
  reason TEXT NOT NULL,
  un_position TEXT NOT NULL
) STRICT;

-- What Natural Earth calls each piece of a disputed place
CREATE TABLE decision_shapes (
  decision TEXT NOT NULL REFERENCES decisions,
  shape TEXT NOT NULL,
  PRIMARY KEY (decision, shape)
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
  draft TEXT NOT NULL CHECK (draft IN ('yes', 'no'))
) STRICT;

-- The sides of a map that are sea
CREATE TABLE map_sea (
  map TEXT NOT NULL REFERENCES maps,
  side TEXT NOT NULL CHECK (side IN ('N', 'E', 'S', 'W')),
  PRIMARY KEY (map, side)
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
  draft TEXT NOT NULL CHECK (draft IN ('yes', 'no')),
  -- Which edition of its landscape's growth it had
  growth INTEGER NOT NULL,
  PRIMARY KEY (edition, id),
  FOREIGN KEY (biome, growth) REFERENCES biome_growth (biome, edition)
) STRICT;

CREATE TABLE map_sea_before (
  edition INTEGER NOT NULL,
  map TEXT NOT NULL,
  side TEXT NOT NULL CHECK (side IN ('N', 'E', 'S', 'W')),
  PRIMARY KEY (edition, map, side),
  FOREIGN KEY (edition, map) REFERENCES maps_before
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

-- What stands on any map besides plants, such as a rock
CREATE TABLE scenery (
  id TEXT PRIMARY KEY,
  -- How far the drawing goes from its foot
  left_reach INTEGER NOT NULL CHECK (left_reach > 0),
  up_reach INTEGER NOT NULL CHECK (up_reach > 0),
  right_reach INTEGER NOT NULL CHECK (right_reach > 0),
  down_reach INTEGER NOT NULL CHECK (down_reach >= 0),
  -- The part that hides an animal: half its width and height, and how high up its middle is
  cover_across INTEGER CHECK (cover_across > 0),
  cover_down INTEGER CHECK (cover_down > 0 AND (cover_down IS NULL) = (cover_across IS NULL)),
  cover_up INTEGER CHECK ((cover_up IS NULL) = (cover_across IS NULL)),
  -- There's more of it past the edge of the map
  spreads TEXT CHECK (spreads = 'yes'),
  -- Its second look is its first, pointing the other way
  turns TEXT CHECK (turns = 'yes')
) STRICT;

-- The shapes of each look, from the back to the front, in the names of colours that landscapes
-- have. Each is filled or it's a line, and one with a shade has its shadow along one side
CREATE TABLE scenery_marks (
  thing TEXT NOT NULL REFERENCES scenery,
  look INTEGER NOT NULL CHECK (look >= 0),
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  shade TEXT CHECK (shade IS NULL OR fill IS NOT NULL),
  dx REAL CHECK ((dx IS NULL) = (shade IS NULL)),
  dy REAL CHECK ((dy IS NULL) = (shade IS NULL)),
  PRIMARY KEY (thing, look, n)
) STRICT;

-- Where everything goes in a town. All of it's counted in tiles, from the top left
CREATE TABLE plans (
  id TEXT PRIMARY KEY,
  size INTEGER NOT NULL CHECK (size > 0),
  -- The side the sea's on, and the first tile of it. It's only wet if boats leave from there
  sea_side TEXT CHECK (sea_side IN ('N', 'E', 'S')),
  sea_at INTEGER CHECK ((sea_at IS NULL) = (sea_side IS NULL)),
  -- A small lake: its middle, and how far it reaches across and down
  loch_x REAL,
  loch_y REAL CHECK ((loch_y IS NULL) = (loch_x IS NULL)),
  loch_across REAL CHECK ((loch_across IS NULL) = (loch_x IS NULL)),
  loch_down REAL CHECK ((loch_down IS NULL) = (loch_x IS NULL)),
  -- Somewhere with too much wind for many trees
  bare TEXT CHECK (bare = 'yes'),
  -- Trees can grow in front of what's in its street
  overgrown TEXT CHECK (overgrown = 'yes'),
  -- The row of the road out, which is always to the west
  out INTEGER NOT NULL,
  start_x INTEGER NOT NULL,
  start_y INTEGER NOT NULL
) STRICT;

-- Paved from one corner to another
CREATE TABLE plan_streets (
  plan TEXT NOT NULL REFERENCES plans,
  x0 INTEGER NOT NULL,
  y0 INTEGER NOT NULL,
  x1 INTEGER NOT NULL CHECK (x1 >= x0),
  y1 INTEGER NOT NULL CHECK (y1 >= y0),
  PRIMARY KEY (plan, x0, y0, x1, y1)
) STRICT;

-- One famous building for each town, standing on 0 and drawn from its left edge
CREATE TABLE landmarks (
  id TEXT PRIMARY KEY,
  wide INTEGER NOT NULL CHECK (wide > 0),
  high INTEGER NOT NULL CHECK (high > 0),
  -- People walk under it, and only its feet stand in the way
  arch TEXT CHECK (arch = 'yes')
) STRICT;

-- The shapes a landmark is made of, from the back to the front. Each is filled or it's a line, and
-- one with a shade has its shadow along one side, `dx` and `dy` away
CREATE TABLE landmark_marks (
  landmark TEXT NOT NULL REFERENCES landmarks,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  alpha REAL CHECK (alpha BETWEEN 0 AND 1),
  shade TEXT CHECK (shade IS NULL OR fill IS NOT NULL),
  dx REAL CHECK ((dx IS NULL) = (shade IS NULL)),
  dy REAL CHECK ((dy IS NULL) = (shade IS NULL)),
  PRIMARY KEY (landmark, n)
) STRICT;

-- What a wall looks like close up
CREATE TABLE walls (
  id TEXT PRIMARY KEY,
  -- Lines of mortar, blocks of stone in two shades, or patches where the plaster's thin
  kind TEXT NOT NULL CHECK (kind IN ('courses', 'blocks', 'patches')),
  -- The size of each brick or block
  high INTEGER CHECK ((high IS NULL) = (kind = 'patches')),
  wide INTEGER CHECK ((wide IS NULL) = (kind = 'patches')),
  light TEXT CHECK ((light IS NOT NULL) = (kind = 'blocks')),
  dark TEXT NOT NULL,
  alpha REAL CHECK (alpha BETWEEN 0 AND 1 AND (alpha IS NULL) = (kind = 'blocks'))
) STRICT;

CREATE TABLE flags (
  id TEXT PRIMARY KEY
) STRICT;

-- The shapes a flag is made of, from the back to the front, on a cloth 60 across and 38 down
CREATE TABLE flag_marks (
  flag TEXT NOT NULL REFERENCES flags,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  alpha REAL CHECK (alpha BETWEEN 0 AND 1),
  PRIMARY KEY (flag, n)
) STRICT;

-- What's round a field. Its gate is always wood, with grass showing through
CREATE TABLE fences (
  id TEXT PRIMARY KEY,
  -- Flat rails, bent poles, or a wall of stones with no mortar
  kind TEXT NOT NULL CHECK (kind IN ('rails', 'poles', 'stones')),
  wood TEXT NOT NULL CHECK (wood GLOB '#*' AND length(wood) = 7),
  gate_grass TEXT NOT NULL CHECK (gate_grass GLOB '#*' AND length(gate_grass) = 7),
  -- What grows along the bottom, and what's between the stones
  grass TEXT CHECK (grass GLOB '#*' AND (grass IS NULL) = (kind = 'stones')),
  gap TEXT CHECK (gap GLOB '#*' AND (gap IS NULL) = (kind <> 'stones'))
) STRICT;

-- How high up each rail or pole is, from the top: on a length that goes across, and on one that goes
-- away from us
CREATE TABLE fence_rails (
  fence TEXT NOT NULL REFERENCES fences,
  n INTEGER NOT NULL CHECK (n > 0),
  across INTEGER NOT NULL CHECK (across > 0),
  away INTEGER NOT NULL CHECK (away > 0),
  PRIMARY KEY (fence, n)
) STRICT;

-- The colours its stones come in
CREATE TABLE fence_stones (
  fence TEXT NOT NULL REFERENCES fences,
  n INTEGER NOT NULL CHECK (n > 0),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) = 7),
  PRIMARY KEY (fence, n)
) STRICT;

-- The water tanks on roofs, for when the water's off
CREATE TABLE tanks (
  id TEXT PRIMARY KEY
) STRICT;

-- What's round the fields on a map with farmland, along its paths and between one field and the next
CREATE TABLE map_edges (
  map TEXT NOT NULL REFERENCES maps,
  -- A hedge only has the gate from this
  fence TEXT NOT NULL REFERENCES fences,
  hedge TEXT NOT NULL CHECK (hedge IN ('yes', 'no')),
  -- How many fields have it, out of all of these for the map
  many INTEGER NOT NULL CHECK (many > 0),
  PRIMARY KEY (map, fence, hedge)
) STRICT;

-- The shapes a tank is made of, from the back to the front. The roof's top right corner is at 0, 0
CREATE TABLE tank_marks (
  tank TEXT NOT NULL REFERENCES tanks,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT NOT NULL,
  PRIMARY KEY (tank, n)
) STRICT;

-- What makes the town with each plan look different from another
CREATE TABLE town_looks (
  plan TEXT PRIMARY KEY REFERENCES plans,
  -- The walls of the player's own home, lit and in shadow
  home TEXT NOT NULL,
  home_shade TEXT NOT NULL,
  roof TEXT NOT NULL,
  roof_shade TEXT NOT NULL,
  -- What's round its fields
  fence TEXT NOT NULL REFERENCES fences,
  wall TEXT REFERENCES walls,
  -- The colour of its chimneys, how many pots are on each, and the pots' colour
  chimney TEXT,
  pots INTEGER CHECK (pots > 0 AND (pots IS NULL) = (chimney IS NULL)),
  pot TEXT CHECK ((pot IS NULL) = (chimney IS NULL)),
  -- What's on the roofs of big buildings
  tank TEXT REFERENCES tanks,
  flag TEXT NOT NULL REFERENCES flags
) STRICT;

-- The houses nobody can go into, and how far back their roofs go
CREATE TABLE houses (
  plan TEXT PRIMARY KEY REFERENCES town_looks,
  wide INTEGER NOT NULL CHECK (wide > 0),
  high INTEGER NOT NULL CHECK (high > 0),
  roof INTEGER NOT NULL CHECK (roof > 0),
  flat TEXT CHECK (flat = 'yes')
) STRICT;

-- Houses in one town come in a few looks, counted from 0. Here's what shows on the walls of each
CREATE TABLE house_walls (
  plan TEXT NOT NULL REFERENCES houses,
  look INTEGER NOT NULL CHECK (look >= 0),
  wall TEXT NOT NULL REFERENCES walls,
  PRIMARY KEY (plan, look)
) STRICT;

-- The colour each look paints each part. All of them have a `wall` and a `shade`
CREATE TABLE house_colours (
  plan TEXT NOT NULL REFERENCES houses,
  look INTEGER NOT NULL CHECK (look >= 0),
  part TEXT NOT NULL CHECK (part NOT GLOB '#*'),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) IN (4, 7)),
  PRIMARY KEY (plan, look, part)
) STRICT;

-- The shapes on the front of a house, from the back to the front. A fill or a stroke is a colour, or
-- the name of a part in `house_colours`
CREATE TABLE house_marks (
  plan TEXT NOT NULL REFERENCES houses,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  alpha REAL CHECK (alpha BETWEEN 0 AND 1),
  PRIMARY KEY (plan, n)
) STRICT;

-- The buildings that every town can have. Each stands on 0, and it's drawn from its left edge
CREATE TABLE buildings (
  id TEXT PRIMARY KEY,
  wide INTEGER NOT NULL CHECK (wide > 0),
  -- How high its walls are, and how far back its roof goes
  high INTEGER NOT NULL CHECK (high > 0),
  roof INTEGER NOT NULL CHECK (roof > 0),
  flat TEXT CHECK (flat = 'yes'),
  -- How far along its door is. Without one, nobody can go in
  door INTEGER CHECK (door BETWEEN 0 AND wide),
  -- How far up the drawing goes
  reach INTEGER NOT NULL CHECK (reach >= high),
  -- The player's own, which has the town's colours for a home
  home TEXT CHECK (home = 'yes'),
  -- It has its own walls and roof, whatever the town's are like
  plain TEXT CHECK (plain = 'yes'),
  -- The words on its front, how wide their board is and how far up, and its colours
  sign TEXT,
  sign_wide INTEGER CHECK ((sign_wide IS NULL) = (sign IS NULL)),
  sign_up INTEGER CHECK ((sign_up IS NULL) = (sign IS NULL)),
  sign_back TEXT CHECK ((sign_back IS NULL) = (sign IS NULL)),
  sign_ink TEXT CHECK ((sign_ink IS NULL) = (sign IS NULL))
) STRICT;

-- The colour each look paints each part, counted from 0. All of them have a `wall`, a `shade` and a
-- `roof`
CREATE TABLE building_colours (
  building TEXT NOT NULL REFERENCES buildings,
  look INTEGER NOT NULL CHECK (look >= 0),
  part TEXT NOT NULL CHECK (part NOT GLOB '#*'),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) IN (4, 7)),
  PRIMARY KEY (building, look, part)
) STRICT;

-- The shapes on its front, from the back to the front. A fill or a stroke is a colour, or the name of
-- a part in `building_colours`
CREATE TABLE building_marks (
  building TEXT NOT NULL REFERENCES buildings,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  alpha REAL CHECK (alpha BETWEEN 0 AND 1),
  PRIMARY KEY (building, n)
) STRICT;

-- What can stand in a street. Its foot is at 0, 0
CREATE TABLE street_things (
  id TEXT PRIMARY KEY,
  -- How far the drawing goes from its foot
  left_reach INTEGER NOT NULL CHECK (left_reach > 0),
  up_reach INTEGER NOT NULL CHECK (up_reach > 0),
  right_reach INTEGER NOT NULL CHECK (right_reach > 0),
  down_reach INTEGER NOT NULL CHECK (down_reach >= 0),
  -- How many tiles each side of its middle it stands on
  beside INTEGER NOT NULL CHECK (beside >= 0),
  -- Nobody minds if a tree hides it
  small TEXT CHECK (small = 'yes'),
  -- It hides an animal behind it
  hides TEXT CHECK (hides = 'yes'),
  -- Where the town's flag flies from
  flag_x INTEGER,
  flag_y INTEGER CHECK ((flag_y IS NULL) = (flag_x IS NULL)),
  -- Words on it, centred on a point, and how big they are
  words TEXT,
  words_x REAL CHECK ((words_x IS NULL) = (words IS NULL)),
  words_y REAL CHECK ((words_y IS NULL) = (words IS NULL)),
  words_size REAL CHECK ((words_size IS NULL) = (words IS NULL)),
  words_colour TEXT CHECK ((words_colour IS NULL) = (words IS NULL))
) STRICT;

-- Some come in a few looks, counted from 0. This is the colour each one paints each part
CREATE TABLE street_colours (
  thing TEXT NOT NULL REFERENCES street_things,
  look INTEGER NOT NULL CHECK (look >= 0),
  part TEXT NOT NULL CHECK (part NOT GLOB '#*'),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) IN (4, 7)),
  PRIMARY KEY (thing, look, part)
) STRICT;

CREATE TABLE street_marks (
  thing TEXT NOT NULL REFERENCES street_things,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  alpha REAL CHECK (alpha BETWEEN 0 AND 1),
  PRIMARY KEY (thing, n)
) STRICT;

-- Each building's left side, and the row it stands on. Its door opens on the row below
CREATE TABLE plan_buildings (
  plan TEXT NOT NULL REFERENCES plans,
  building TEXT NOT NULL,
  x INTEGER NOT NULL,
  "row" INTEGER NOT NULL,
  PRIMARY KEY (plan, x, "row")
) STRICT;

-- What's in the street. Some things come in a few kinds
CREATE TABLE plan_things (
  plan TEXT NOT NULL REFERENCES plans,
  thing TEXT NOT NULL REFERENCES street_things,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  -- How big it's drawn, out of 100
  scale INTEGER CHECK (scale > 0),
  look INTEGER CHECK (look >= 0),
  PRIMARY KEY (plan, x, y)
) STRICT;

-- Fields, by the grass inside their fences, and the side their gate's on
CREATE TABLE plan_pens (
  plan TEXT NOT NULL REFERENCES plans,
  x0 INTEGER NOT NULL,
  y0 INTEGER NOT NULL,
  x1 INTEGER NOT NULL CHECK (x1 > x0),
  y1 INTEGER NOT NULL CHECK (y1 > y0),
  gate TEXT NOT NULL CHECK (gate IN ('N', 'S')),
  PRIMARY KEY (plan, x0, y0)
) STRICT;

CREATE TABLE towns (
  id TEXT PRIMARY KEY,
  map TEXT NOT NULL REFERENCES maps,
  name TEXT NOT NULL,
  lon REAL NOT NULL,
  lat REAL NOT NULL,
  -- Nobody lives in a camp
  kind TEXT NOT NULL REFERENCES town_kinds,
  airport TEXT CHECK (length(airport) = 3),
  draft TEXT NOT NULL CHECK (draft IN ('yes', 'no')),
  -- Its own landscape, if it isn't its map's
  grows TEXT REFERENCES biomes,
  plan TEXT REFERENCES plans,
  landmark TEXT
) STRICT;

-- Where a new game can begin, which is one town for each country, in the order they're offered. The
-- nations of the United Kingdom are each a country here
CREATE TABLE start_towns (
  town TEXT PRIMARY KEY REFERENCES towns
) STRICT;

-- The animals shown with each of those, in order. They all have to live in the town
CREATE TABLE start_animals (
  town TEXT NOT NULL REFERENCES start_towns,
  animal TEXT NOT NULL REFERENCES animals,
  PRIMARY KEY (town, animal)
) STRICT;

-- The plans towns had before they were laid out again. Photos say which edition they were taken in
CREATE TABLE towns_before (
  edition INTEGER NOT NULL CHECK (edition > 0),
  town TEXT NOT NULL REFERENCES towns,
  plan TEXT NOT NULL REFERENCES plans,
  PRIMARY KEY (edition, town)
) STRICT;

-- The sides of a town that are sea, if they aren't its map's
CREATE TABLE town_sea (
  town TEXT NOT NULL REFERENCES towns,
  side TEXT NOT NULL CHECK (side IN ('N', 'E', 'S', 'W')),
  PRIMARY KEY (town, side)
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

-- Pictures of things to own, each in a square 64 across
CREATE TABLE pictures (
  id TEXT PRIMARY KEY
) STRICT;

-- What each way of travelling looks like on the map of a journey
CREATE TABLE vehicles (
  way TEXT PRIMARY KEY CHECK (way IN ('flight', 'train', 'road', 'ferry')),
  picture TEXT NOT NULL REFERENCES pictures,
  -- One seen from above turns to where it's going, and one seen from the side only turns round
  faces TEXT NOT NULL CHECK (faces IN ('up', 'right'))
) STRICT;

CREATE TABLE routes (
  id TEXT PRIMARY KEY,
  "from" TEXT NOT NULL REFERENCES towns,
  "to" TEXT NOT NULL REFERENCES towns,
  kind TEXT NOT NULL CHECK (kind IN ('flight', 'train', 'ferry')),
  source TEXT
) STRICT;

-- Where a route goes on the way, in order. Each is a town that it stops in, or a place where it
-- turns, such as round a headland. Going back, it's the other way round
CREATE TABLE route_stops (
  route TEXT NOT NULL REFERENCES routes,
  n INTEGER NOT NULL CHECK (n > 0),
  town TEXT REFERENCES towns,
  lon REAL CHECK ((lon IS NULL) <> (town IS NULL)),
  lat REAL CHECK ((lat IS NULL) = (lon IS NULL)),
  -- How they go on from there, if it isn't the way they came
  onward TEXT REFERENCES vehicles CHECK (onward IS NULL OR town IS NOT NULL),
  PRIMARY KEY (route, n),
  UNIQUE (route, town)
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

-- The maps, towns and seas where people meet each animal. It really lives in more of them, which the
-- other wild tables say. A country without any lines has its animals wherever they live. Each line
-- names one of the three
CREATE TABLE wild_met (
  animal TEXT NOT NULL,
  place TEXT NOT NULL,
  map TEXT REFERENCES maps,
  town TEXT REFERENCES towns,
  sea TEXT REFERENCES sea,
  FOREIGN KEY (animal, place) REFERENCES wild,
  CHECK ((map IS NOT NULL) + (town IS NOT NULL) + (sea IS NOT NULL) = 1)
) STRICT;
CREATE UNIQUE INDEX wild_met_once ON wild_met (animal, place, coalesce(map, town, sea));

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

-- The shapes in a picture, from the back to the front. A colour is written out, or it's the name of
-- one in `dyes`, or it's `patch-1` and so on for the patches of whatever's in the picture. Each is
-- filled or it's a line, and one with a shade has its shadow along one side, `dx` and `dy` away
CREATE TABLE picture_marks (
  picture TEXT NOT NULL REFERENCES pictures,
  n INTEGER NOT NULL CHECK (n > 0),
  d TEXT NOT NULL,
  fill TEXT,
  stroke TEXT CHECK ((stroke IS NULL) <> (fill IS NULL)),
  width REAL CHECK ((width IS NULL) = (stroke IS NULL)),
  alpha REAL CHECK (alpha BETWEEN 0 AND 1),
  shade TEXT CHECK (shade IS NULL OR fill IS NOT NULL),
  dx REAL CHECK ((dx IS NULL) = (shade IS NULL)),
  dy REAL CHECK ((dy IS NULL) = (shade IS NULL)),
  -- It doesn't go over the edge of the last shape that has a shade
  inside TEXT CHECK (inside = 'yes') CHECK (inside IS NULL OR shade IS NULL),
  PRIMARY KEY (picture, n)
) STRICT;

-- How much darker than its cloth each part of a piece of clothing is, from 0 to 1
CREATE TABLE dyes (
  id TEXT PRIMARY KEY,
  darker REAL NOT NULL CHECK (darker BETWEEN 0 AND 1)
) STRICT;

-- The colours that cloth is dyed
CREATE TABLE cloths (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) = 7)
) STRICT;

-- What people can choose about how someone looks. Clothes go on in this order
CREATE TABLE look_parts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('body', 'head', 'clothes')),
  -- Any number of its options go together
  many TEXT CHECK (many = 'yes'),
  -- The part that says what colour this one is. A top's only choice is its colour
  dye TEXT REFERENCES look_parts DEFERRABLE INITIALLY DEFERRED
) STRICT;

-- The first of each part is what someone has if nobody says
CREATE TABLE look_options (
  part TEXT NOT NULL REFERENCES look_parts,
  id TEXT NOT NULL,
  -- A cloth has its own name and colour
  name TEXT CHECK ((name IS NULL) = (cloth IS NOT NULL)),
  -- For skin and hair
  colour TEXT CHECK (colour GLOB '#*' AND length(colour) = 7),
  cloth TEXT REFERENCES cloths CHECK (cloth = id),
  -- The only colour it comes in, if it can't be dyed
  own_colour TEXT CHECK (own_colour GLOB '#*' AND length(own_colour) = 7),
  -- How big its patches are, next to the usual
  patch_size REAL CHECK (patch_size > 0),
  -- What it looks like by itself, in a shop
  picture TEXT REFERENCES pictures,
  -- How tall a height is, where 1 is middling, or how far a chest comes out
  size REAL CHECK (size >= 0) CHECK ((size IS NOT NULL) = (part IN ('height', 'chest'))),
  -- Hair that goes over someone's ears, and hair with a scarf or beads in it
  covers_ears TEXT CHECK (covers_ears = 'yes') CHECK (covers_ears IS NULL OR part = 'hair'),
  scarf TEXT CHECK (scarf = 'yes') CHECK (scarf IS NULL OR part = 'hair'),
  -- Dyed hair, which few people who are made by chance have
  treat TEXT CHECK (treat = 'yes') CHECK (treat IS NULL OR part = 'hairColour'),
  -- Where it goes among the choices, if that isn't where it is in this list
  place INTEGER CHECK (place > 0),
  PRIMARY KEY (part, id),
  CHECK (cloth IS NULL OR colour IS NULL)
) STRICT;

-- How wide each build is from the front, and how deep it is from the side
CREATE TABLE builds (
  part TEXT NOT NULL CHECK (part = 'shape'),
  option TEXT NOT NULL,
  shoulders REAL NOT NULL CHECK (shoulders > 0),
  chest REAL NOT NULL CHECK (chest > 0),
  waist REAL NOT NULL CHECK (waist > 0),
  hips REAL NOT NULL CHECK (hips > 0),
  chest_deep REAL NOT NULL CHECK (chest_deep > 0),
  waist_deep REAL NOT NULL CHECK (waist_deep > 0),
  hips_deep REAL NOT NULL CHECK (hips_deep > 0),
  PRIMARY KEY (part, option),
  FOREIGN KEY (part, option) REFERENCES look_options
) STRICT;

-- The colours of the patches on a coat, which take turns
CREATE TABLE look_patches (
  part TEXT NOT NULL CHECK (part = 'coat'),
  option TEXT NOT NULL,
  n INTEGER NOT NULL CHECK (n > 0),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) = 7),
  PRIMARY KEY (part, option, n),
  FOREIGN KEY (part, option) REFERENCES look_options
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
  strength INTEGER,
  -- Clothes have one for each piece, in `look_options`
  picture TEXT REFERENCES pictures CHECK ((picture IS NULL) = (kind = 'wear'))
) STRICT;

-- What someone looks like in it. An outfit has several parts
CREATE TABLE kit_wear (
  kit TEXT NOT NULL REFERENCES kit,
  part TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (kit, part),
  FOREIGN KEY (part, value) REFERENCES look_options
) STRICT;

-- What everybody has when they begin. They carry the camera
CREATE TABLE start_kit (
  kit TEXT PRIMARY KEY REFERENCES kit
) STRICT;

-- The shelves in the outdoor shop, from the top. Anything without one goes on a shelf at the bottom
CREATE TABLE shelves (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
) STRICT;

CREATE TABLE shelf_kit (
  kit TEXT PRIMARY KEY REFERENCES kit,
  shelf TEXT NOT NULL REFERENCES shelves
) STRICT;

-- The lines a camera shows over the photo before it's taken, in the order they're drawn
CREATE TABLE viewfinder_marks (
  camera TEXT NOT NULL REFERENCES kit,
  n INTEGER NOT NULL CHECK (n > 0),
  kind TEXT NOT NULL CHECK (kind IN (
    'frame', 'corners', 'thirds', 'box', 'cross', 'ring', 'split'
  )),
  -- How far a box is from the middle, from -1 to 1. The rest are in the middle, or round the edge
  x REAL CHECK (x BETWEEN -1 AND 1 AND (x IS NULL) = (kind <> 'box')),
  y REAL CHECK (y BETWEEN -1 AND 1 AND (y IS NULL) = (kind <> 'box')),
  -- From its middle to its edge, or how long each side of a corner is
  size REAL CHECK (size > 0 AND (size IS NULL) = (kind IN ('frame', 'thirds'))),
  colour TEXT NOT NULL CHECK (colour GLOB '#*' AND length(colour) = 7),
  alpha REAL NOT NULL CHECK (alpha BETWEEN 0 AND 1),
  width REAL NOT NULL CHECK (width > 0),
  PRIMARY KEY (camera, n)
) STRICT;

-- The pictures of one deer in the camera shop, to show what a zoom does
CREATE TABLE zoom_pictures (
  kit TEXT PRIMARY KEY REFERENCES kit,
  -- Its shortest zoom, or its longest
  zoom TEXT NOT NULL CHECK (zoom IN ('from', 'to')),
  words TEXT NOT NULL
) STRICT;

-- What owning a thing does. The game decides how much it helps
CREATE TABLE kit_effects (
  kit TEXT NOT NULL REFERENCES kit,
  effect TEXT NOT NULL CHECK (effect IN (
    -- Photos are on film, which has to be developed. They're better from further off, or up close
    'film', 'far-off', 'close-up',
    -- Small birds can be found, and fish bite sooner
    'small-birds', 'bites',
    -- These three go on and off. Nothing sees them, they can see at night, and they go faster
    'hides', 'lights', 'cycles',
    -- They can fly to another country
    'abroad'
  )),
  PRIMARY KEY (kit, effect)
) STRICT;

-- What clothes do while someone has them on, whichever outfit they came in
CREATE TABLE wear_effects (
  part TEXT NOT NULL,
  value TEXT NOT NULL,
  effect TEXT NOT NULL CHECK (effect IN (
    -- Animals don't hear them coming, or don't see them
    'quiet', 'blends-in',
    -- They keep the rain off, or the water out while someone wades
    'rain', 'water'
  )),
  PRIMARY KEY (part, value, effect),
  FOREIGN KEY (part, value) REFERENCES look_options
) STRICT;

-- What quests say. The game fills in words in brackets, such as {animal}, and `quests.ts` has the
-- ones there are for each. {Country} is {country} at the start of a sentence
CREATE TABLE quest_stories (
  id TEXT PRIMARY KEY,
  -- Coins on top of what every quest pays
  bonus INTEGER NOT NULL CHECK (bonus >= 0),
  story TEXT NOT NULL
) STRICT;

-- Each quest gets one of these, by chance
CREATE TABLE quest_titles (
  story TEXT NOT NULL REFERENCES quest_stories,
  n INTEGER NOT NULL CHECK (n > 0),
  title TEXT NOT NULL,
  PRIMARY KEY (story, n)
) STRICT;

-- What to do, in order. How many there are, and what finishes each, is in `quests.ts`
CREATE TABLE quest_steps (
  story TEXT NOT NULL REFERENCES quest_stories,
  n INTEGER NOT NULL CHECK (n > 0),
  words TEXT NOT NULL,
  PRIMARY KEY (story, n)
) STRICT;

CREATE TABLE prices (
  id TEXT PRIMARY KEY,
  coins INTEGER NOT NULL CHECK (coins >= 0),
  about TEXT NOT NULL
) STRICT;

-- What people earn. `about` says whether each is coins, a share, or how many times as much
CREATE TABLE rewards (
  id TEXT PRIMARY KEY CHECK (
    id IN (
      'start', 'new-species', 'tenth-species', 'again', 'wanted-species', 'wanted-group',
      'first-quest', 'quest', 'quest-step', 'quest-leg'
    )
  ),
  amount REAL NOT NULL CHECK (amount >= 0),
  about TEXT NOT NULL
) STRICT;

CREATE TABLE jobs (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  -- What counts towards it, and how many it takes. `counts` and `progressOf` in the game read it
  what TEXT NOT NULL,
  times INTEGER CHECK (times > 0),
  pay INTEGER NOT NULL CHECK (pay > 0)
) STRICT;

-- What has to be true of each one that counts
CREATE TABLE job_needs (
  job TEXT NOT NULL REFERENCES jobs,
  need TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (job, need, value)
) STRICT;

CREATE TABLE achievements (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  about TEXT NOT NULL,
  -- What counts towards it, and how many it takes. `counts` and `progressOf` in the game read it
  what TEXT NOT NULL,
  times INTEGER CHECK (times > 0),
  -- Something to wear that comes with it
  gift TEXT REFERENCES kit
) STRICT;

-- As for a job. Two lines with the same need mean that either will do
CREATE TABLE achievement_needs (
  achievement TEXT NOT NULL REFERENCES achievements,
  need TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (achievement, need, value)
) STRICT;

-- The animals it takes, where it's each of a few
CREATE TABLE achievement_animals (
  achievement TEXT NOT NULL REFERENCES achievements,
  animal TEXT NOT NULL REFERENCES animals,
  PRIMARY KEY (achievement, animal)
) STRICT;

-- A picture of a town's countryside or of a sea, so its id is a town's or a sea's. The rest are
-- the one on the title, the one behind someone making their character, which has nobody else in
-- it, and the one that the camera shop zooms in on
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

-- What each animal sounds like. See tools/sounds/README.md
CREATE TABLE sounds (
  id TEXT PRIMARY KEY REFERENCES animals,
  call TEXT NOT NULL,
  -- The space between its harmonics in hertz, or 0 if it's only a noise
  base INTEGER NOT NULL CHECK (base >= 0),
  times INTEGER NOT NULL CHECK (times > 0),
  rest INTEGER NOT NULL,
  pure REAL NOT NULL CHECK (pure BETWEEN 0 AND 1),
  rough REAL NOT NULL CHECK (rough BETWEEN 0 AND 1),
  varies TEXT CHECK (varies = 'yes'),
  far INTEGER CHECK (far > 0),
  pitch TEXT NOT NULL CHECK (pitch IN ('described', 'check', 'measured'))
) STRICT;

CREATE TABLE sound_notes (
  animal TEXT NOT NULL REFERENCES sounds,
  n INTEGER NOT NULL CHECK (n > 0),
  -- The path its pitch takes, in hertz: `300-340-320`
  pitches TEXT NOT NULL CHECK (pitches NOT GLOB '*[^0-9-]*'),
  ms INTEGER NOT NULL CHECK (ms > 0),
  gap INTEGER NOT NULL,
  times INTEGER CHECK (times > 1),
  loud REAL CHECK (loud BETWEEN 0 AND 1),
  flutter INTEGER CHECK (flutter > 0),
  PRIMARY KEY (animal, n)
) STRICT;

-- Animals heard calling from far off that people know a place by, or that only call at some times
CREATE TABLE call_habits (
  animal TEXT PRIMARY KEY REFERENCES sounds,
  -- How often it's picked, next to the others
  often INTEGER NOT NULL CHECK (often > 0),
  -- Seconds before the same one calls again
  rest INTEGER CHECK (rest > 0),
  -- Heard from a boat near the shore as well
  boat TEXT CHECK (boat = 'yes')
) STRICT;

-- The only times and seasons that it calls. With none here, it's whenever it's about
CREATE TABLE call_times (
  animal TEXT NOT NULL REFERENCES call_habits,
  -- Dusk is dawn as well
  time TEXT NOT NULL CHECK (time IN ('day', 'night', 'dusk')),
  PRIMARY KEY (animal, time)
) STRICT;
CREATE TABLE call_seasons (
  animal TEXT NOT NULL REFERENCES call_habits,
  season TEXT NOT NULL CHECK (
    season IN ('dry', 'rains', 'spring', 'summer', 'autumn', 'winter', 'snow')
  ),
  PRIMARY KEY (animal, season)
) STRICT;

-- What a tuned call is played on
CREATE TABLE instruments (
  id TEXT PRIMARY KEY,
  -- Air you can hear around the note, and how narrow it is
  breath REAL NOT NULL CHECK (breath BETWEEN 0 AND 1),
  around REAL NOT NULL CHECK (around > 0),
  -- How rough it is, and how many times a second it shakes
  rough REAL CHECK (rough BETWEEN 0 AND 1),
  rough_hz REAL CHECK (rough_hz > 0),
  -- Pushes it until it distorts, as lungs do
  push REAL CHECK (push > 0),
  -- Seconds to start and to stop
  start REAL NOT NULL CHECK (start > 0),
  stop REAL NOT NULL CHECK (stop > 0),
  CHECK ((rough IS NULL) = (rough_hz IS NULL))
) STRICT;

-- How loud each harmonic is, from the lowest
CREATE TABLE instrument_tones (
  instrument TEXT NOT NULL REFERENCES instruments,
  n INTEGER NOT NULL CHECK (n > 0),
  loud REAL NOT NULL CHECK (loud BETWEEN 0 AND 1),
  PRIMARY KEY (instrument, n)
) STRICT;

-- Animals tuned by ear against recordings of real ones. These win over `sounds`
CREATE TABLE calls (
  animal TEXT PRIMARY KEY REFERENCES animals,
  instrument TEXT NOT NULL REFERENCES instruments,
  -- Beats in a minute
  tempo INTEGER NOT NULL CHECK (tempo > 0),
  times INTEGER CHECK (times > 1),
  -- Beats between each time
  gap REAL CHECK (gap >= 0)
) STRICT;

CREATE TABLE call_notes (
  animal TEXT NOT NULL REFERENCES calls,
  n INTEGER NOT NULL CHECK (n > 0),
  -- What it slides through, such as `D4 F#4`
  pitches TEXT NOT NULL CHECK (pitches GLOB '[A-G]*[0-9]' AND pitches NOT GLOB '*[^A-G#b0-9 ]*'),
  beats REAL NOT NULL CHECK (beats > 0),
  rest REAL CHECK (rest >= 0),
  loud REAL CHECK (loud BETWEEN 0 AND 1),
  shape TEXT CHECK (shape IN ('swell', 'hold', 'punch', 'fade', 'rise')),
  -- How many times a second it flutters and wavers, and how much
  flutter REAL CHECK (flutter > 0),
  flutter_depth REAL CHECK (flutter_depth BETWEEN 0 AND 1),
  vibrato REAL CHECK (vibrato > 0),
  vibrato_semitones REAL CHECK (vibrato_semitones > 0),
  PRIMARY KEY (animal, n),
  CHECK ((flutter IS NULL) = (flutter_depth IS NULL)),
  CHECK ((vibrato IS NULL) = (vibrato_semitones IS NULL))
) STRICT;

-- For a voice too rough for an instrument. What each column does is in callnote/FORMAT.md
CREATE TABLE throats (
  animal TEXT PRIMARY KEY REFERENCES calls,
  -- From the vocal folds to the lips, in centimetres
  long REAL NOT NULL CHECK (long > 0),
  breath REAL NOT NULL CHECK (breath >= 0),
  rough REAL NOT NULL CHECK (rough BETWEEN 0 AND 1),
  double REAL NOT NULL CHECK (double BETWEEN 0 AND 1),
  dull REAL NOT NULL CHECK (dull BETWEEN 0 AND 1),
  push REAL NOT NULL CHECK (push > 0)
) STRICT;

-- How much of the roughness there is, from the start of each syllable to its end
CREATE TABLE throat_tears (
  animal TEXT NOT NULL REFERENCES throats,
  n INTEGER NOT NULL CHECK (n > 0),
  much REAL NOT NULL CHECK (much BETWEEN 0 AND 1),
  PRIMARY KEY (animal, n)
) STRICT;

-- How far the mouth opens through each syllable. The last syllable is for all the rest
CREATE TABLE throat_mouths (
  animal TEXT NOT NULL REFERENCES throats,
  syllable INTEGER NOT NULL CHECK (syllable > 0),
  n INTEGER NOT NULL CHECK (n > 0),
  open REAL NOT NULL CHECK (open BETWEEN 0 AND 1),
  PRIMARY KEY (animal, syllable, n)
) STRICT;

-- Seven notes that a tune can be in, in semitones above home
CREATE TABLE scales (id TEXT PRIMARY KEY) STRICT;
CREATE TABLE scale_notes (
  scale TEXT NOT NULL REFERENCES scales,
  n INTEGER NOT NULL CHECK (n BETWEEN 1 AND 7),
  semitones INTEGER NOT NULL CHECK (semitones BETWEEN 0 AND 11),
  PRIMARY KEY (scale, n)
) STRICT;

-- Ways to fill a bar with notes of different lengths. The last way is one long note
CREATE TABLE rhythms (id TEXT PRIMARY KEY) STRICT;
CREATE TABLE rhythm_notes (
  rhythm TEXT NOT NULL REFERENCES rhythms,
  way INTEGER NOT NULL CHECK (way > 0),
  n INTEGER NOT NULL CHECK (n > 0),
  steps REAL NOT NULL CHECK (steps > 0),
  PRIMARY KEY (rhythm, way, n)
) STRICT;

-- How music goes somewhere. They're ingredients rather than tunes: the game writes something new
-- from them every time. What each column does is in `Tradition` in types.ts
CREATE TABLE traditions (
  id TEXT PRIMARY KEY,
  -- A slow melody over chords, or a pattern that goes round and round
  kind TEXT NOT NULL CHECK (kind IN ('air', 'round')),
  lead TEXT NOT NULL CHECK (
    lead IN ('flute', 'reed', 'pipes', 'voices', 'harp', 'lyre', 'oud', 'bars')
  ),
  under TEXT CHECK (under IN ('flute', 'reed', 'pipes', 'voices', 'harp')),
  answers TEXT CHECK (answers IN ('flute', 'reed', 'pipes', 'voices')),
  drone TEXT CHECK (drone = 'yes'),
  falls TEXT CHECK (falls = 'yes'),
  -- The note everything comes home to, as a MIDI number
  root INTEGER NOT NULL CHECK (root BETWEEN 24 AND 84),
  -- Seconds for the shortest step, and how much to turn it all up
  step REAL NOT NULL CHECK (step > 0),
  level REAL NOT NULL CHECK (level > 0),
  -- Steps in a bar
  bar INTEGER CHECK (bar > 0),
  rhythm TEXT REFERENCES rhythms,
  graces REAL CHECK (graces BETWEEN 0 AND 1),
  about TEXT NOT NULL,
  CHECK (
    CASE kind
      WHEN 'air' THEN bar IS NOT NULL AND rhythm IS NOT NULL AND graces IS NOT NULL
      ELSE coalesce(under, answers, drone, falls, bar, rhythm, graces) IS NULL
        AND lead IN ('harp', 'lyre', 'oud', 'bars')
    END
  )
) STRICT;

-- Where each is played. The smallest area wins: a map or a town, then a nation, then the country
CREATE TABLE tradition_homes (
  tradition TEXT NOT NULL REFERENCES traditions,
  place TEXT UNIQUE REFERENCES places,
  nation TEXT UNIQUE REFERENCES nations,
  map TEXT UNIQUE REFERENCES maps,
  town TEXT UNIQUE REFERENCES towns,
  CHECK (
    (place IS NOT NULL) + (nation IS NOT NULL) + (map IS NOT NULL) + (town IS NOT NULL) = 1
  )
) STRICT;

CREATE TABLE tradition_scales (
  tradition TEXT NOT NULL REFERENCES traditions,
  n INTEGER NOT NULL CHECK (n > 0),
  scale TEXT NOT NULL REFERENCES scales,
  PRIMARY KEY (tradition, n),
  UNIQUE (tradition, scale)
) STRICT;

-- Which of the seven notes its tunes use, from 0
CREATE TABLE tradition_pool (
  tradition TEXT NOT NULL REFERENCES traditions,
  note INTEGER NOT NULL CHECK (note BETWEEN 0 AND 6),
  PRIMARY KEY (tradition, note)
) STRICT;

-- The chord for each bar of a phrase, as notes of the scale from 0
CREATE TABLE tradition_chords (
  tradition TEXT NOT NULL REFERENCES traditions,
  phrase INTEGER NOT NULL CHECK (phrase > 0),
  bar INTEGER NOT NULL CHECK (bar BETWEEN 1 AND 4),
  chord INTEGER NOT NULL CHECK (chord BETWEEN 0 AND 6),
  PRIMARY KEY (tradition, phrase, bar)
) STRICT;

-- For a round: the strings each hand plays, in semitones above home
CREATE TABLE tradition_strings (
  tradition TEXT NOT NULL REFERENCES traditions,
  hand TEXT NOT NULL CHECK (hand IN ('low', 'high')),
  n INTEGER NOT NULL CHECK (n > 0),
  semitones INTEGER NOT NULL,
  PRIMARY KEY (tradition, hand, n)
) STRICT;

-- And which of the 12 steps it can play on, in each of a few patterns
CREATE TABLE tradition_patterns (
  tradition TEXT NOT NULL REFERENCES traditions,
  hand TEXT NOT NULL CHECK (hand IN ('low', 'high')),
  pattern INTEGER NOT NULL CHECK (pattern > 0),
  step INTEGER NOT NULL CHECK (step BETWEEN 0 AND 11),
  PRIMARY KEY (tradition, hand, pattern, step)
) STRICT;

CREATE TABLE tradition_beats (
  tradition TEXT NOT NULL REFERENCES traditions,
  part TEXT NOT NULL CHECK (part IN ('drum', 'shaker', 'bell')),
  step INTEGER NOT NULL CHECK (step >= 0),
  PRIMARY KEY (tradition, part, step)
) STRICT;

-- How each landscape changes the music, and towns and the sea. What each does is in `Mood`
CREATE TABLE moods (
  land TEXT PRIMARY KEY,
  biome TEXT GENERATED ALWAYS AS (
    nullif(nullif(nullif(land, 'inshore'), 'offshore'), 'town')
  ) REFERENCES biomes,
  "full" REAL NOT NULL CHECK ("full" BETWEEN 0 AND 1),
  pace REAL NOT NULL CHECK (pace > 0),
  shift INTEGER NOT NULL,
  echo REAL NOT NULL CHECK (echo BETWEEN 0 AND 1),
  drone TEXT CHECK (drone = 'yes'),
  drums TEXT CHECK (drums = 'yes')
) STRICT;
