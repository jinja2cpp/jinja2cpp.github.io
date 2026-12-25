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
