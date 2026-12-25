# Jinja2C++ website

Sources of <https://jinja2cpp.github.io>, built with Jekyll and the
[just-the-docs](https://just-the-docs.com) theme.

## Build and preview

Ruby as in `.ruby-version` (3.3 or newer works locally; CI uses the pinned one):

```sh
bundle install
bundle exec jekyll serve      # http://127.0.0.1:4000
bundle exec jekyll build      # output in _site/
bin/build-reference           # API references into _site/ (Linux x86_64; git, cmake, zstd)
bin/check-links               # internal links of _site/
bin/check-links --external    # plus links to other sites
```

## Versions

The site serves two versions of the documentation side by side:

- **2.x** (in development) at the root: `index.md` and `docs/`.
- **1.x**, frozen at release 1.3.2, under `/1.x/`: the Jekyll collection in `_v1/`, with the
  same file names as the 2.x tree. Edit it only to fix something that misleads a 1.x reader;
  check such a fix against the library's tag 1.3.2, not master.

`_includes/version_info.html` finds the same page in the other version; the selector in
`_includes/header_custom.html` and the banner in `_includes/components/breadcrumbs.html` link
to it, or to that version's home page when there is no such page.

A 2.x page that is not written yet is a stub with `redirect_to` its 1.x page, so the old URL
(README links, search engines) still opens something. To write the 2.x page, replace the stub's
front matter and body with the page; the selector picks it up by its URL. The API reference
under `docs/reference/` is generated in CI (task 0241).

## Deploy

`.github/workflows/pages.yml` builds and checks every pull request, and deploys
`master`. The repository setting **Settings → Pages → Build and deployment →
Source** must be **GitHub Actions**.

## Updating versions

Change the version in `Gemfile` (or `.ruby-version`), run `bundle update <gem>`
and commit `Gemfile.lock`. Actions in the workflow are pinned by commit.

## API reference

`/docs/reference/` (2.x) and `/1.x/docs/reference/` (1.x) are Doxygen output, generated in CI
by `bin/build-reference` and never committed. It runs Jinja2Cpp's own `cmake/doxygen.cmake`
with the Doxygen pinned in its `scripts/install_doxygen.sh`, on the Jinja2Cpp commit and tag
named at the top of the script. 2.x follows a pinned master commit until 2.0 is tagged: to
refresh it, change `JINJA2CPP_2X_REF` there. The 1.x front page is `doxygen/1.x/mainpage.md`.
