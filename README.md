# chinmayb.github.io

Personal site — Bits & Peace. Built with Jekyll, hosted on GitHub Pages.

## Local development

Requires Ruby 3.3.0 via chruby:

```bash
source /opt/homebrew/opt/chruby/share/chruby/chruby.sh
chruby ruby-3.3.0
bundle install
```

```bash
make serve        # start dev server at http://localhost:4000
```

## Editing content

All content lives in plain markdown files with YAML front matter.

```bash
make reads        # _longreads/longreads.md   — long articles
make podcasts     # _podcasts/podcasts.md     — podcasts
make repos        # _repos/repos.md           — repos
make post         # create a new dated post interactively
```

### Updating books

Books come from a Goodreads export (My Books → Import and export → Export Library).
Keep the CSV outside the repo (it has private notes), then run:

```bash
python3 -I scripts/import_goodreads.py "path/to/goodreads_library_export.csv"
```

It rewrites `_data/books.json` (read, currently reading, want to read). Takes a couple of minutes for the cover lookups.

### Adding a long article

Edit `_longreads/longreads.md`:

```yaml
articles:
  - title: Article Title
    url: https://...
```

### Adding a podcast

Edit `_podcasts/podcasts.md`:

```yaml
podcasts:
  - name: Podcast Name
    source: spotify
    url: https://...
```

### Adding a repo

Edit `_repos/repos.md`:

```yaml
repos:
  - name: repo-name
    desc: Short description
    lang: Go
    url: https://github.com/chinmayb/repo-name
```

## Writing a post

```bash
make post
```

Or manually create `_posts/YYYY-MM-DD-title.md`:

```yaml
---
layout: post
title: "Post Title"
date: 2025-01-01
tags: [tag1, tag2]
---

Post content here.
```

## Stack

- Jekyll 4.3 — static site generator
- GitHub Pages — hosting
- Claude warm dark theme — custom CSS, no frameworks
