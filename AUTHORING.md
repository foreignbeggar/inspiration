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

## Entry schema

```json
{
  "id": "kebab-case-unique-id",
  "library": "automotive",
  "date": "YYYY-MM-DD",
  "title": "Make Model",
  "subtitle": "Designer for Studio · Show/City, Year",
  "type": "Concept" | "Production",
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
  "photos": {"category": "Exact Wikimedia Commons category name, without 'Category:'", "search": "search words", "files": []}
}
```

Index summary item: `{"id","title","studio","designer","year","type","date"}`.

## Photos

The site tries, in order: `photos.files` (exact Commons file names), then `photos.category`,
then a Commons search for `photos.search`. Set `category` to the car's Commons category when
one exists (check `https://commons.wikimedia.org/wiki/Category:<name>`); otherwise leave it out
and give good `search` words. Credits and licences are shown automatically.
