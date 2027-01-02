#!/usr/bin/env python3
"""Turn a Goodreads library export (CSV) into _data/books_read.json.

Usage: python3 scripts/import_goodreads.py "path/to/goodreads_library_export.csv"

Keeps only the 'read' shelf. Covers come from Open Library (by ISBN, else by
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

rows = [r for r in csv.DictReader(open(sys.argv[1], encoding="utf-8")) if r["Exclusive Shelf"] == "read"]
books = []
for r in rows:
    isbn = (r["ISBN13"] or r["ISBN"]).strip('="')
    title = re.sub(r"\s*\(.*\)$", "", r["Title"]).split(":")[0].strip()  # no subtitle / series suffix
    books.append({
        "title": title,
        "author": r["Author"],
        "year": r["Date Read"][:4],          # empty when Goodreads has no read date
        "url": f"https://www.goodreads.com/book/show/{r['Book Id']}",
        "cover": cover(isbn, r["Title"], r["Author"]),
        "_d": r["Date Read"],
    })
books.sort(key=lambda b: b.pop("_d"), reverse=True)
json.dump(books, open("_data/books_read.json", "w"), indent=1, ensure_ascii=False)
print(len(books), "books,", sum(1 for b in books if b["cover"]), "with a cover")
