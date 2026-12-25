# Jinja2C++ 1.x API reference {#mainpage}

This reference is generated from the public headers of Jinja2C++ **1.3.2**, the last 1.x
release. For 2.x, see the [current API reference](https://jinja2cpp.github.io/docs/reference/)
and the migration notes in `MIGRATION.md` of the repository.

Where to start:

- `jinja2::Template` (and `jinja2::TemplateW` for wide strings) loads and renders one template.
- `jinja2::TemplateEnv` holds settings, global values and the filesystem handlers that
  `{% include %}`, `{% import %}` and `{% extends %}` load templates from.
- `jinja2::Value`, `jinja2::ValuesMap` and `jinja2::ValuesList` carry the data a template sees;
  `jinja2::Reflect` turns your own C++ types into values.
- `jinja2::UserCallable` and `jinja2::MakeCallable` expose C++ functions to templates.
- `jinja2::ErrorInfo` describes why loading or rendering failed.

The usage guide for 1.x is at [jinja2cpp.github.io/1.x/docs/usage](https://jinja2cpp.github.io/1.x/docs/usage).
