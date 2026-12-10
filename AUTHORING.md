# Authoring guide (read this before adding an entry)

This repo is a static site served by GitHub Pages. All content is JSON under `data/`.
The site loads photos live from Wikimedia Commons, so entries never contain image files.

## Files

- `data/libraries.json`: the libraries. Only those with `"status": "active"` show content.
- `data/<library>/index.json`: list of entry summaries, **oldest first, newest last**.
  The last item is what the site shows as "Today".
- `data/<library>/<id>.json`: one full entry.

## Adding the daily entry (automotive)

1. Read `data/automotive/index.json`. Never repeat an `id` or a car already listed.
2. Pick a new car (concept or production) that has earned a place in automotive history.
   Scope is worldwide and all eras: Italian coachbuilders (Giugiaro/Italdesign, Zagato, Bertone,
   Ghia, Pininfarina, Touring, Vignale, Frua, Michelotti), German, British, French, American,
   Japanese, Swedish and others, from pre-war streamliners to modern hypercars
   (e.g. Pagani, Koenigsegg). Race cars and landmark concepts count too.
   Vary it: avoid the same country, maker/studio or decade as the previous entry, and mix
   concept and production cars. Choose cars that are visually striking or design-significant.
3. Research it with web search (several searches, several sources). Specs must come from sources,
   not memory. Use "≈" for approximate figures. Leave out a spec you cannot confirm rather than guess.
4. Write `data/automotive/<id>.json` (schema below) and append the summary to `index.json`.
   Commit both in ONE commit to `main` with message `Add <title>`.
5. Text must be your own words. No copied sentences from sources.

## Length (about a 7-minute read)

- `story`: 3 paragraphs of 2–4 sentences (origin and brief; people and process; reception and fate).
- `design`: 4–5 design moves, each 2 sentences: proportions, surfaces, details, interior or
  engineering choices that shaped the form. Write for a professional vehicle designer.
- `specs`: 6–9 rows. `why`: 2–3 sentences, including what it influenced.
- If a car has genuinely little documented, keep it shorter rather than pad it.

`studio` is the design house or the maker whose design team drew the car
(e.g. "Bertone", "Pagani", "Porsche"). `designer` is the lead designer when known.

## Adding the daily entry (weapons)

Same schema, files under `data/weapons/`. Rules:

1. Read `data/weapons/index.json`. Never repeat a weapon already listed.
2. Scope: anything that shoots something and has a rich history: rifles, pistols, submachine
   guns, shotguns, machine guns, rocket and novelty guns, from any country and era.
   **Lean experimental 50–75% of the time**: prototypes, trials rifles, limited runs and odd
   ideas that never reached full production (Soviet bullpups and multi-barrel rifles, caseless
   rifles, rocket guns, unusual actions). The rest are significant production designs.
   Vary country, type and era versus the previous few entries.
3. Forgotten Weapons (forgottenweapons.com) is a great source of unusual guns: browse it now and
   then for picks and cite its article when you use it. Never copy its text or photos.
4. Focus on history, the people, the design idea and how it looks and works at the level of a
   museum or encyclopedia description. No manufacturing, modification or repair instructions.
5. `type`: "Prototype" | "Limited production" | "Production". `studio`: maker or design bureau.
   `tags`: [weapon category, country, decade].
6. Specs (6–9 rows) from: Designer, Maker/Bureau, Type, Cartridge, Action, Length, Barrel,
   Weight, Rate of fire, Magazine, Built. Use "≈" and "sources vary" where sources disagree.
7. Length: same as automotive (3 story paragraphs, 4–5 design moves, 2–3 sentence why).
   `design` moves should be about form, layout, materials and mechanism as they shape the look.
8. Commit `data/weapons/<id>.json` and the appended `index.json` in ONE commit: `Add <title>`.

## Adding the daily entry (military vehicles)

Same schema, files under `data/military/`. Rules:

1. Read `data/military/index.json`. Never repeat a vehicle already listed.
2. Scope: military aircraft (fighters, bombers, attack and reconnaissance aircraft, helicopters,
   drones, transports) and ground vehicles (tanks, IFVs, APCs, armoured cars, light armoured and
   tactical vehicles, artillery, air defence), from any country and era. Mix production icons,
   prototypes and concepts. Alternate Air and Ground, and vary country and decade.
3. Every entry and its index item carry `"domain"` (`"Air"` or `"Ground"`) and `"role"`, which
   drive the filter chips. Use only these roles so the chips stay tidy:
   Air: Fighter, Bomber, Attack, Reconnaissance, Helicopter, Drone, Transport.
   Ground: Tank, IFV, APC, Armoured car, Light armoured, Artillery, Air defence.
   `tags`: [role, country, decade]. `type`: "Production" | "Prototype" | "Concept".
4. `design` moves are for a vehicle designer: proportions and stance, stealth shaping or armour
   faceting, crew layout, modularity, details that drive the look. Encyclopedia level only: no
   tactical, targeting or vulnerability detail.
5. Specs (6–9 rows) from: Designer, Maker, Crew, Length, Width/Wingspan, Weight, Engine, Top speed,
   Armament (main weapon names only), First flight/Introduced, Built.
6. Official military photos (US DoD and others) are often public domain on Commons: use them.
7. Commit `data/military/<id>.json` and the appended `index.json` in ONE commit: `Add <title>`.

## Entry schema

```json
{
  "id": "kebab-case-unique-id",
  "library": "automotive",
  "date": "YYYY-MM-DD",
  "title": "Make Model",
  "subtitle": "Designer for Studio · Show/City, Year",
  "type": "Concept" | "Production"  (weapons: "Prototype" | "Limited production" | "Production"),
  "studio": "Bertone",
  "designer": "Marcello Gandini",
  "year": 1970,
  "tags": ["Bertone", "Italy", "1970s"],
  "readMinutes": 7,
  "story": ["paragraph 1", "paragraph 2", "paragraph 3"],
  "design": [
    {"title": "Short heading", "text": "Two sentences on a key design move."},
    {"title": "...", "text": "..."},
    {"title": "...", "text": "..."},
    {"title": "...", "text": "..."}
  ],
  "specs": [["Designer", "..."], ["Engine", "..."], ["Power", "≈..."], ["Weight", "..."], ["Height", "..."], ["Built", "..."]],
  "why": "Two or three sentences on why it matters and what it influenced.",
  "sources": [{"title": "Wikipedia", "url": "https://..."}, {"title": "...", "url": "https://..."}],
  "photos": {"category": "Exact Wikimedia Commons category name, without 'Category:'", "search": "search words", "files": ["File name.jpg", "..."]},
  "videos": [{"id": "YouTubeID", "title": "...", "channel": "..."}],
  "gallery": [{"title": "Site: what it shows", "url": "https://..."}]
}
```

Index summary item: `{"id","title","studio","designer","year","type","date"}` (military adds `"domain","role"`).

## Photos, video and galleries (very important: the reader is a concept designer)

Visual reference matters more than text. Every entry needs all three:

1. **Free photos shown on the site.** The site loads, in order: `photos.files` (exact Wikimedia
   Commons file names), `photos.category`, a Commons search for `photos.search`, then Openverse
   (Flickr and other Creative Commons sources). Open the Commons category
   (`https://commons.wikimedia.org/wiki/Category:<name>`) and list in `photos.files` the best
   6–12 real PHOTOGRAPHS, hero first: a clean three-quarter or side photo. Prefer close-ups,
   details, interiors, cutaways and disassembled/internal views. Never put drawings, vector
   graphics, renders or diagrams first. If no category exists, leave it out and give precise
   `search` words. Use `photos.exclude` (file names) to drop wrong or weak files that a
   category or search would pull in. **Never leave an entry without photos**: if fewer than
   3 free photos of the object itself exist, add `photos.related: {"label": "Related: …",
   "files": [...]}` with Commons photos of the closest relative (predecessor, rival,
   ammunition, the same museum display). The label is shown on every related photo.
   **The hero (first file) must show the whole car or weapon**, three-quarter or side view:
   never a crop, a detail, a tyre, an engine or a different car from the same category. The
   later files then add details and, for race cars, the other liveries the car raced in.
   Commons categories often mix in other models (road versions, successors, people with the
   same name), so only list files whose name or page clearly shows this exact object.
   `data/<library>/photos.json` (`{"entry-id": ["File.jpg", ...]}`) holds hand-checked picks
   and wins over `photos.files`; leave existing lines there alone.
2. **`videos`**: 1–2 YouTube videos that show the object for real: for weapons prefer
   Forgotten Weapons, The Armourer's Bench, InRange or museum channels with disassembly or
   internals; for cars prefer walkarounds, museum or auction films. Only use an ID you have
   seen in a real YouTube URL in search results. Format: `[{"id": "QGKcvM2Hh4g", "title": "...", "channel": "..."}]`.
3. **`gallery`**: 2–4 links to pages with strong photo sets (museum, auction, Modern Firearms,
   Forgotten Weapons, The Firearm Blog, Car Design News, conceptcarz...), especially pages with
   internals, cutaways or interiors. Format: `[{"title": "Site: what it shows", "url": "https://..."}]`.
   These are links only: never copy their photos into the repo.

The site adds Google Images, Yandex Images and YouTube search links automatically.
When free photos are thin (obscure prototypes), the `videos` and `gallery` fields are what
make the entry useful, so put real effort into them.
