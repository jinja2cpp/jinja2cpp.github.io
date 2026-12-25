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

## What changes in 2.0

2.0 renders what Python Jinja2 3.1 renders, and rejects what it rejects; the
[parity summary](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/parity.md) lists the
remaining differences. It requires C++17 and CMake 3.23 or newer, no longer depends on Boost,
and changes some behaviour and API on purpose. The [changelog]({{ "/docs/download.html" | relative_url }})
names the changes, and the [migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md)
says how to move a 1.x project. The [roadmap]({{ "/docs/roadmap/" | relative_url }}) says what is left before 2.0 is tagged.
