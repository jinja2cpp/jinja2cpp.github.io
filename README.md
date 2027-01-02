# Jinja2Cpp website

Sources of <https://jinja2cpp.github.io>, built with Jekyll and the
[just-the-docs](https://just-the-docs.com) theme.

## Build and preview

Ruby as in `.ruby-version` (3.3 or newer works locally; CI uses the pinned one):

```sh
bundle install
bundle exec jekyll serve      # http://127.0.0.1:4000
bundle exec jekyll build      # output in _site/
bin/build-reference           # API references into _site/ (Linux x86_64; git, cmake, zstd)
bin/build-playground          # the playground's engines into _site/ (git, cmake, ninja, node)
bin/check-links               # internal links of _site/
bin/check-links --external    # plus links to other sites
```

## Look

just-the-docs provides the search, the copy buttons and the base text styles. The frame around
them is ours:

- `_layouts/default.html` (header, page list, text, headings of the page, footer) and
  `_layouts/home.html`, with their parts in `_includes/`.
- `_data/nav.yml`: the page list on the left. Add a new page there.
- `_sass/color_schemes/`: the dark theme (the default) and the light one. `_sass/custom/`: fonts
  and the site's styles. Red is only for the project itself: the gate, the logo and our bar in the
  speed chart. What can be clicked is blue.
- `_includes/gate.svg` is the gate of the home page, `_includes/mark.svg` the logo in the header.
  `assets/images/logo.svg` is the same logo as a file; `favicon.ico`, `apple-touch-icon.png` and
  `preview.png` (the picture in link previews) are drawn from it.
  `logo-1.x.png` is the old logo, kept for the home page of the 1.x documentation.
- `assets/fonts/`: Zen Kaku Gothic New and JetBrains Mono, Latin subset, from the `@fontsource`
  npm packages, under the SIL Open Font License next to them.
- The API reference is Doxygen's output with the same header and colours. `bin/build-reference`
  copies the header from the page Jekyll renders at `docs/reference/` into `doxygen/header.html`;
  the styles are `_sass/site/_reference.scss` over Doxygen's own. `_sass/site/` holds what both
  kinds of pages share.

The project's name is written Jinja2Cpp. The frozen 1.x pages keep the name they were written with.

## Versions

The site serves two versions of the documentation side by side:

- **2.x** (in development) at the root: `index.md` and `docs/`.
- **1.x**, frozen at release 1.3.2, under `/1.x/`: the Jekyll collection in `_v1/`, with the
  same file names as the 2.x tree. Edit it only to fix something that misleads a 1.x reader;
  check such a fix against the library's tag 1.3.2, not master.

`_includes/version_info.html` finds the same page in the other version; the selector in
`_includes/site_header.html` and the note in `_includes/version_note.html` link to it, or to that version's home page when there is no such page.

Every 1.x page has a 2.x page of the same name. A 2.x page that is not written yet would be a
stub with `redirect_to` its 1.x page, so that the old URL still opens something; the selector
does not count such a stub as a 2.x page. The API reference under `docs/reference/` is generated
in CI (task 0241).

## The 2.x pages are checked against the library

`_data/library.yml` pins the Jinja2Cpp commit the 2.x pages describe (2.0 is not tagged yet).
The `2.x snippets` workflow builds the library at that commit and runs:

- `bin/check-snippets`: every ```` ```cpp ```` block on a 2.x page is a whole program; it is
  compiled with `-Wall -Wextra -Werror` and run, and the first ```` ```text ```` block after it
  must be its output. C++ marked any other way (```` ```c++ ````) is refused, so no example
  escapes the check. The ```` ```python ````, ```` ```go ```` and ```` ```c ```` blocks are programs
  too, and a ```` ```sh ```` block runs when a ```` ```text ```` block follows it. A page whose code shows template tags is wrapped in one `{% raw %}` block;
  the script's header has the rules.
- `bin/sync-library-docs --check`: pages copied from the library (the roadmap and the comparison)
  match it, and so do the numbers of the home page, `_data/comparison.yml`.

Locally, build and install the library at the pinned commit, then:

```sh
bin/check-snippets --prefix <install folder> --nlohmann-include <nlohmann/json>/include --only cpp
bin/sync-library-docs --source <Jinja2Cpp checkout>      # after moving the pin
```

The other languages need the C API, the command-line tool and the Python module; the workflow shows
how to build them and which options to pass.

To move the pin, edit `_data/library.yml`, run `bin/sync-library-docs` and fix what
`bin/check-snippets` reports. Pages name the pinned commit in their footer.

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

## Playground

`/playground/` renders a template in the browser with Jinja2Cpp and, on request, with Python
Jinja2 beside it. `playground/` holds the page; `bin/build-playground` puts the engines next to
it in `_site/`, and nothing of them is committed: Jinja2Cpp's `tools/playground` built with
Emscripten at the commit `_data/library.yml` pins, and Pyodide with Jinja2. To try a local
library checkout, set `JINJA2CPP_SOURCE` and preview `_site/` with any static file server
(`jekyll serve` rebuilds `_site/` without the engines).
