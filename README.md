# Jinja2C++ website

Sources of <https://jinja2cpp.github.io>, built with Jekyll and the
[just-the-docs](https://just-the-docs.com) theme.

## Build and preview

Ruby as in `.ruby-version` (3.3 or newer works locally; CI uses the pinned one):

```sh
bundle install
bundle exec jekyll serve      # http://127.0.0.1:4000
bundle exec jekyll build      # output in _site/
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
