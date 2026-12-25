---
layout: default
title: Changelog
nav_order: 5
---

# Changelog
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Version 2.0 (in development)

2.0 is not released yet. The full list of changes is in the library's
[CHANGELOG.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/CHANGELOG.md), and the
[migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md) says how
to update a 1.x project. 2.0 is the first release since 1.3.2.

### What's new
- **Python Jinja2 parity.** Templates render what Python Jinja2 3.1 renders and fail where it
  fails, with its messages. Over 4,000 templates are rendered by both engines on every pull
  request ([compatibility](j2_compatibility.html)). New in the language: Python's methods on
  strings, lists and dicts, `break`/`continue`, `namespace`, the `i18n` extension, autoescape,
  `required` and `scoped` blocks, `*args`/`**kwargs`, slices, chained comparisons, and the
  missing filters, tests and globals.
- **Templates from untrusted users.** Limits on render steps, time, output, memory and value
  sizes; a file loader confined to its root; an optional sandbox policy.
- **LLM chat templates.** Hugging Face chat templates render as `transformers` renders them,
  with prompt filters against special-token injection.
- **One error contract.** Every load and render returns a result with a stable error code, the
  place in the template and the original exception ([error reporting](usage/error_reporting.html)).
- **Embedding API.** Output to any container or sink, modules from C++, custom filters and tests,
  ownership-aware reflection, and a C API for other languages (opt-in build option).
- **Integers of any size, opt-in.** Templates print and compare integers of any size; arithmetic
  past `int64_t` needs a big-integer backend. The library's backend uses Boost.Multiprecision
  (`-DJINJA2CPP_WITH_BIGINT=boost`); without one, such arithmetic is an error.
- **Speed.** Faster than Python Jinja2 on the library's benchmarks, with a performance check on
  every pull request.
- **Leaner build.** C++17 floor, no Boost in the core library (only the opt-in big-integer
  backend and Boost.JSON binding use it), JSON bindings as optional components, an SBOM in the
  package, hardening flags on by default.
- **Python module.** A drop-in for Jinja2's API subset that falls back to Jinja2 for the rest.
  It needs CPython 3.12 or later and is built from source: wheels are not published yet.

### Breaking changes
- C++17 is required; 1.x was the last version to support C++14. CMake 3.23 or newer.
- Boost is no longer a dependency of the core library.
- Values print as Python Jinja2 prints them: `True`/`False`, shortest round-trip floats, and
  lists, tuples and dicts as `[1, 'a']`, `(1, 2)`, `{'a': 1}` instead of nothing.
- `None` and undefined are told apart, and using an attribute, item or call of an undefined
  value is an error, as in Jinja2. `Settings::undefinedPolicy` selects the behaviour.
- A single trailing newline is removed, as Jinja2 does by default.
- Macro and `call` bodies resolve names where they are defined, not where they are called.
- `jinja2::ValuesMap` keeps insertion order, like a Python dict.
- `Settings` fields use `camelBack` names.
- Template syntax that Jinja2 rejects fails to load: `{'a' = 1}`, `{% raw %}{% macro m %}{% endraw %}` without
  parentheses, positional arguments after keyword ones.
- Unknown filters and tests fail at load; a callable passed as a parameter no longer acts as a
  filter (register it with `AddFilter`).
- `map`, `select` and the other lazy filters return generators, as in Python: `|last`, `|length`
  or a subscript of their result is an error; add `|list`.
- `format` is printf-style only, as in Python.
- `Load` and `Render` results are `[[nodiscard]]`; out of memory is `std::bad_alloc`.
- ABI: everything is in the inline namespace `jinja2::v2`, the SOVERSION is 2, and the install
  layout changed (`lib/cmake/jinja2cpp`, `lib`, `lib/pkgconfig`).
- 1.x API names (`isString()`, `asString()`, `EmptyValue`) compile, deprecated, until 3.0;
  `scripts/jinja2cpp_migrate.py` renames them. The RapidJSON binding and the `toxml` filter are gone.

### Changes and improvements
- Tag delimiters and line statement/comment prefixes are configurable.
- `TemplateEnv::FromString`, and custom tests with `AddTest`/`RemoveTest`/`FindTest`.
- `jinja2::Reflect` accepts `nlohmann::ordered_json`.

## Version 1.3.2
- Fix empty dict literal parsing
- Add missing lifetime protection for the `reverse` filter and others
- Installation rules can be disabled
- CMake finds only the downloaded RapidJSON
- Boost dependencies updated

## Version 1.3.1
### Changes and improvements
- bump deps versions
- new JSON binding: Boost.JSON
- faster template loading: regex parsing moved from `std::regex` to `boost::regex`

### Fixed bugs
- small fixes across code base

### Breaking changes
- internal deps are now fetched with CMake FetchContent instead of git submodules
- the default JSON serializer is now Boost.JSON

## Version 1.2.1

### Changes and improvements
- bump deps versions
- support modern compilers(up to Clang 12) and standards(C++20)
- tiny code style cleanup

### Fixed bugs
- small fixes across code base

### Breaking changes
- internal deps point to make based boost build

## Version 1.1.0
### Changes and improvements
- `batch` filter added
- `slice` filter added
- `format` filter added
- `tojson` filter added
- `striptags` filter added
- `center` filter added
- `xmlattr` filter added
- `raw`/`endraw` tags added
- repeat string operator added (e. g. `'a' * 5` will produce `'aaaaa'`)
- support for templates metadata (`meta`/`endmeta` tags) added
- `-fPIC` flag added to Linux build configuration
- support both static and shared versions of library build

### Fixed bugs
- Fix behavior of lstripblock/trimblocks global settings. Now it fully corresponds to the origina jinja2
- Fix bug with rendering parent `block` content if child doesn't override this block
- Fix compilation issues with user-defined callables with number of arguments more than 2
- Fix access to global Jinja2 functions from included/extended templates
- Fix point of evaluation of macro params
- Fix looping over the strings
- Cleanup warnings

### Breaking changes
- From now with C++17 standard enabled Jinja2C++ uses standard versions of types `variant`, `string_view` and `optional`

## Version 1.0.0
### Changes and improvements
- `default` attribute added to the `map` filter
- escape sequences support added to the string literals
- arbitrary ranges, generated sequences, input iterators, etc. now can be used with `GenericList` type
- nonstd::string_view is now one of the possible types for the `Value`
- `filter` tag support added to the template parser
- `escape` filter support added to the template parser
- `capitalize` filter support added to the template parser
- the multiline version of `set` tag added to the parser
- added built-in reflection for nlohmann JSON and RapidJSON libraries
- `loop.depth` and `loop.depth0` variables support added
- {fmt} is now used as a formatting library instead of iostreams
- robin hood hash map is now used for internal value storage
- rendering performance improvements
- template cache implemented in `TemplateEnv`
- user-defined callables now can accept global context via `*context` special param
- MinGW, clang >= 7.0, XCode >= 9, gcc >= 7.0 are now officially supported as a target compilers

### Fixed bugs
- Fixed pipe (`|`) operator precedence
- Fixed bug in internal char <-> wchar_t converter on Windows
- Fixed crash in parsing `endblock` tag
- Fixed scope control for `include` and `for` tags
- Fixed bug with macros call within expression context

### Breaking changes
- MSVC runtime type is now defined by `JINJA2CPP_MSVC_RUNTIME_TYPE` CMake variable

## Version 0.9.2
### Major changes
- User-defined callables implemented. Now you can define your own callable objects, pass them as input parameters and use them inside templates as regular (global) functions, filters or testers. See details here: [https://jinja2cpp.github.io/docs/usage/ud_callables.html](https://jinja2cpp.github.io/docs/usage/ud_callables.html)
- Now you can define global (template environment-wide) parameters which are accessible for all templates bound to this environment.
- `include`, `import` and `from` statements implemented. Now it's possible to include other templates and use macros from other templates.
- `with` statement implemented
- `do` statement implemented
- Sample build projects for various Jinja2C++ usage variants created: [https://github.com/jinja2cpp/examples-build](https://github.com/jinja2cpp/examples-build)
- Documentation site created for Jinja2C++: [https://jinja2cpp.github.io/](https://jinja2cpp.github.io/)

### Minor changes
- Render-time error handling added
- Dependency management mode added to the build script
- Fix bugs with error reporting during the parse time
- Upgraded versions of external dependencies

### Breaking changes
- `RenderAsString` method now returns `nonstd::expected` instead of regular `std::string`
- Templates with `import`, `extends` and `include` generate errors if parsed without `TemplateEnv` set
- Release bundles (archives) are configured with `external` dependency management mode by default

## Version 0.9.1
* `applymacro` filter added which allows to apply arbitrary macro as a filter
* dependencies to boost removed from the public interface
* CMake scripts improved
* Various bugs fixed
* Improve reflection
* Warnings cleanup

## Version 0.9
* Support of 'extents'/'block' statements
* Support of 'macro'/'call' statements
* Rich error reporting
* Support for recursive loops
* Support for space control before and after control blocks
* Improve reflection

## Version 0.6
* A lot of filters has been implemented. Full set of supported filters listed here: [https://github.com/flexferrum/Jinja2Cpp/issues/7](https://github.com/flexferrum/Jinja2Cpp/issues/7)
* A lot of testers has been implemented. Full set of supported testers listed here: [https://github.com/flexferrum/Jinja2Cpp/issues/8](https://github.com/flexferrum/Jinja2Cpp/issues/8)
* 'Contatenate as string' operator ('~') has been implemented
* For-loop with 'if' condition has been implemented
* Fixed some bugs in parser
