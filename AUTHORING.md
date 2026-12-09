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
2. Pick a new car (concept or production). Default studios: Giugiaro / Italdesign Giugiaro,
   Zagato, Bertone, Ghia, Pininfarina. Rotate so the same studio does not appear two days in a row.
   Over time it is fine to add other great design houses and designers (e.g. Touring, Vignale,
   Frua, Michelotti, Tom Tjaarda, Leonardo Fioravanti).
3. Research it with web search. Specs must come from sources, not memory. Use "≈" for
   approximate figures. Leave out a spec you cannot confirm rather than guess.
4. Write `data/automotive/<id>.json` (schema below) and append the summary to `index.json`.
   Commit both in ONE commit to `main` with message `Add <title>`.
5. Text must be your own words. No copied sentences from sources.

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
  "tags": ["Bertone", "1970s"],
  "readMinutes": 5,
  "story": ["paragraph 1 (2–3 sentences)", "paragraph 2 (1–2 sentences)"],
  "design": [
    {"title": "Short heading", "text": "One or two sentences on a key design move."},
    {"title": "...", "text": "..."},
    {"title": "...", "text": "..."}
  ],
  "specs": [["Designer", "..."], ["Engine", "..."], ["Power", "≈..."], ["Weight", "..."], ["Height", "..."], ["Built", "..."]],
  "why": "One or two sentences on why it matters.",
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
