"""Read and write the maps. Their ways to each other and the sides that are sea are in files of their
own. Here each map has them as `next_to`, such as `KE-05@E38 KE-06@S50`, and `sea`, such as `NE`."""

import csv, os
from collections import defaultdict

SEEDS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../base")
HEADER = ["id", "place", "part", "name", "biome", "size", "lon", "lat", "draft"]
SEA = ["map", "side"]
WAY = ["map", "to", "side", "along"]


def load(before=False, folder=SEEDS):
    """Every map, or with `before`, the ones that were put away when they were redrawn."""
    key = (lambda r, id_: (r["edition"], r[id_])) if before else (lambda r, id_: r[id_])
    ways = defaultdict(list)
    for w in _read(folder, "map-ways", before):
        ways[key(w, "map")].append(f"{w['to']}@{w['side']}{w['along']}")
    sea = defaultdict(str)
    for s in _read(folder, "map-sea", before):
        sea[key(s, "map")] += s["side"]
    return [{**r, "sea": sea[key(r, "id")], "next_to": " ".join(ways[key(r, "id")])} for r in _read(folder, "maps", before)]


def save(maps, before=False, folder=SEEDS):
    edition = ["edition"] if before else []
    _write(folder, "maps", before, edition + HEADER, maps)
    _write(folder, "map-sea", before, edition + SEA, [
        {**{e: m[e] for e in edition}, "map": m["id"], "side": side} for m in maps for side in m["sea"]])
    _write(folder, "map-ways", before, edition + WAY, [
        {**{e: m[e] for e in edition}, "map": m["id"], "to": to, "side": where[0], "along": where[1:]}
        for m in maps for to, where in (way.split("@") for way in m["next_to"].split())])


def put_away(before, made, folder=SEEDS):
    """Keep the old rows of maps that have changed, each as an edition that photos can ask for."""
    kept = load(before=True, folder=folder)
    now = {m["id"]: {k: str(v) for k, v in m.items()} for m in made}
    for r in before:
        if r["id"] in now and now[r["id"]] != r:
            edition = 1 + max((int(k["edition"]) for k in kept if k["id"] == r["id"]), default=0)
            kept.append({"edition": edition, **r})
    save(kept, before=True, folder=folder)


def _path(folder, name, before):
    return os.path.join(folder, name + ("-before" if before else "") + ".csv")


def _read(folder, name, before):
    with open(_path(folder, name, before), encoding="utf-8") as file:
        return list(csv.DictReader(file))


def _write(folder, name, before, header, lines):
    with open(_path(folder, name, before), "w", encoding="utf-8", newline="") as file:
        out = csv.DictWriter(file, header, extrasaction="ignore", lineterminator="\n")
        out.writeheader()
        out.writerows(lines)
