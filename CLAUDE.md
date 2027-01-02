# chinmayb.github.io

Jekyll site (GitHub Pages, deployed by `.github/workflows/pages.yml`).

## Verify changes locally

System Ruby is too old for Jekyll 4, so build in Docker before committing:

    make verify

It runs `jekyll build` in a `ruby:3.2` container and checks that the photos
section rendered into `_site/photos/index.html` and that the home page links to every section. Run it after any change to
`index.html`, `_layouts/`, `_includes/`, `_data/`, `assets/` or the Gemfile.

To view the site, run `make docker-serve` and open <http://localhost:4000>
(`make serve` needs a local Ruby 3+, which this machine lacks).

## Browser tests

    make test-ui

Runs `_tests/site.spec.js` with Playwright in Chrome and Firefox, at desktop and phone
sizes. GitHub runs the same tests on every PR (`.github/workflows/test.yml`). The tests
click one spot on each object (`SPOTS`, in the room's own drawing coordinates), so update
those if an object moves, and add a line there for a new object.

## Markdown lint

Run `make lint-md` after adding or editing any `.md` file (posts in `_posts/`,
`CLAUDE.md`, `README.md`) and fix everything it reports before committing. It runs
markdownlint in Docker with the rules in `.markdownlint-cli2.jsonc` (line length
and inline HTML are allowed). Fenced code blocks need a language and images need
alt text.

## Pages and URLs

The home page (`index.html`) is a standalone pen-and-ink drawing of a room: one inline SVG,
drawn in a fixed coordinate space that a camera (`#cam`) moves and scales. With a mouse, wheel,
drag and the +, - and 0 keys zoom and pan it (two quick clicks on empty space reset the view).
A touch screen is still: nothing pans or zooms, every label is always shown and one tap opens.
On a portrait screen (`tall` in the script) the same objects are moved into rows (the `PORTRAIT`
offsets) so the whole room fits; the desktop drawing is untouched. There are no on-screen buttons.
Every object is an `<a class="o">` link (or a `<g class="o">` button for the lamp, window, pianist
and ball) with a label that shows on hover. The desk is the only link to writing (there is no
repos link on the room; `repos/` still exists). Colours come from
the CSS variables `--paper`, `--ink` and `--s1`..`--s4`, and night mode swaps them. There are no
pictures to keep in sync. The bicycle is drawn only once `strava_url` is set in `_config.yml`.
The pianist starts a Web Audio loop, the ball rolls when clicked (its label links to the quiz), and
the lamp and window switch day and night (saved as `theme` in localStorage).

The section pages live in `_includes/home.html`. `writing/`, `reading/`, `listening/`,
`repos/` and `photos/` each include it with a `tab=` value, and only that section is
rendered. There is no menu: the site name at the top goes back to the room. A new page
needs a section, a folder and a link in the room.

## Photos page

- `scripts/fetch_instagram.py` writes `_data/photos.json` (gitignored) from the
  Instagram API using `IG_ACCESS_TOKEN`. Locally it is not run; the file stays `[]`.
- When that list is empty the page falls back to `_data/photos_sample.json`.
- Music (`assets/audio/`) starts on the first touch or key on the Photos page, because browsers block autoplay.
- Icon toggle above the photos switches Grid / Slider. Slider is vertical (wheel, arrows, swipe, buttons) over a blurred backdrop and reuses the grid's figures.
