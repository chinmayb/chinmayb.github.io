#!/usr/bin/env python3
"""Turn a Goodreads library export (CSV) into _data/books.json.

Usage: python3 scripts/import_goodreads.py "path/to/goodreads_library_export.csv"

Keeps the read, currently-reading and to-read shelves. Covers come from Open Library (by ISBN, else by
title + author); books with no cover get a drawn book icon on the page.
"""
import csv, json, re, sys, urllib.parse, urllib.request

def get(url):
    try:
        with urllib.request.urlopen(url, timeout=15) as r:
            return r.read()
    except Exception:
        return None

def cover(isbn, title, author):
    if isbn and get(f"https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg?default=false"):
        return f"https://covers.openlibrary.org/b/isbn/{isbn}-M.jpg?default=false"
    q = urllib.parse.urlencode({"title": title, "author": author, "limit": 1, "fields": "cover_i"})
    raw = get("https://openlibrary.org/search.json?" + q)
    docs = json.loads(raw).get("docs", []) if raw else []
    if docs and docs[0].get("cover_i"):
        return f"https://covers.openlibrary.org/b/id/{docs[0]['cover_i']}-M.jpg"
    return ""

SHELVES = {"read": "read", "currently-reading": "reading", "to-read": "want"}
out = {"read": [], "reading": [], "want": []}
for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")):
    key = SHELVES.get(r["Exclusive Shelf"])
    if not key:
        continue
    isbn = (r["ISBN13"] or r["ISBN"]).strip('="')
    out[key].append({
        "title": re.sub(r"\s*\(.*\)$", "", r["Title"]).split(":")[0].strip(),  # no subtitle / series suffix
        "author": r["Author"],
        "year": r["Date Read"][:4] if key == "read" else "",   # empty when Goodreads has no read date
        "url": f"https://www.goodreads.com/book/show/{r['Book Id']}",
        # Covers only for the grids (read, reading); the want list is text
        "cover": cover(isbn, r["Title"], r["Author"]) if key != "want" else "",
        "_d": r["Date Read"] or r["Date Added"],
    })
for key, books in out.items():
    books.sort(key=lambda b: b["_d"], reverse=True)
    for b in books:
        del b["_d"]
json.dump(out, open("_data/books.json", "w"), indent=1, ensure_ascii=False)
print({k: len(v) for k, v in out.items()}, "covers:", sum(1 for k in ("read", "reading") for b in out[k] if b["cover"]))
