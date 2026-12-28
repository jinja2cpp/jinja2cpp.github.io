---
layout: default
title: Home
nav_order: 1
description: "Jinja2C++: the Jinja2 template engine for C++"
permalink: /
---

<div align="center"><img width="200" alt="Jinja2C++ logo" src="https://avatars0.githubusercontent.com/u/49841676?s=200&v=4"></div>

# Jinja2C++ 2.x
{: .fs-9 }

A C++17 implementation of the [Jinja2](https://jinja.palletsprojects.com/) template engine,
for generated code, reports, web pages and LLM chat templates.
{: .fs-6 .fw-300 }

[Jinja2C++ on GitHub](https://github.com/jinja2cpp/Jinja2Cpp){: .btn .btn-primary .fs-5 .mb-4 .mb-md-0 .mr-2 }
[1.x documentation]({{ "/1.x/" | relative_url }}){: .btn .fs-5 .mb-4 .mb-md-0 }

---

## Which version to read

| Version | State | Documentation |
|:--------|:------|:--------------|
| **2.x** | In development; 2.0 is not released yet | This part of the site: [getting started]({{ "/docs/getting_started.html" | relative_url }}), [usage]({{ "/docs/usage" | relative_url }}), [compatibility]({{ "/docs/j2_compatibility.html" | relative_url }}) and the [roadmap]({{ "/docs/roadmap/" | relative_url }}), checked against the library's master branch |
| **1.x** | Latest release [1.3.2](https://github.com/jinja2cpp/Jinja2Cpp/releases/tag/1.3.2) | [1.x documentation]({{ "/1.x/" | relative_url }}), kept as it was for 1.3.2 |

The version selector at the top of every page switches to the same page in the other
version.

Try it without installing anything: the [playground]({{ "/playground/" | relative_url }}) renders
templates in your browser with Jinja2C++ and Python Jinja2 side by side.

## What 2.0 brings

- **The templates Python Jinja2 renders, rendered the same way.** Over 4,000 templates are
  rendered by both engines on every pull request; the
  [compatibility page]({{ "/docs/j2_compatibility.html" | relative_url }}) says what differs.
- **Ready for templates your users write.** Limits on time, memory and output (turn them on with
  `UntrustedSettings()`), a file loader that stays in its folder, and an optional sandbox policy.
- **LLM chat templates.** Hugging Face chat templates render as `transformers` renders them,
  with filters against prompt injection through special tokens.
- **Errors you can act on.** Every load and render returns a result with a stable code, the
  file, line and column, and Jinja2's message.
- **Easy to embed.** C++17, no Boost in the core, output to any container, your structs and JSON
  documents as template data, and, as options, a C API, integers of any size (with
  Boost.Multiprecision) and a Python module.
- **Fast.** Faster than Python Jinja2 on the library's benchmarks, checked on every pull request.

## What changes for 1.x users

2.0 changes some behaviour and API on purpose: values print as Python prints them, `None`
and undefined differ, and it requires C++17 and CMake 3.23 or newer. The [changelog]({{ "/docs/download.html" | relative_url }})
names the changes, and the [migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md)
says how to move a 1.x project. The [roadmap]({{ "/docs/roadmap/" | relative_url }}) says what is left before 2.0 is tagged.
