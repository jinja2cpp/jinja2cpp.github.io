---
layout: default
title: Jinja2 Compatibility
nav_order: 7
description: "How closely Jinja2Cpp 2.x follows Python Jinja2, and where to find each difference"
---
{% raw %}
# Jinja2 compatibility
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## The rule

Jinja2Cpp 2.x renders what Python Jinja2 renders and rejects what Jinja2 rejects. One version of
Python Jinja2 is the reference (3.1.6 on Python 3.12 for 2.0; the library's
`jinja2cpp/version.h` names it as `JINJA2CPP_ORACLE_JINJA2`). A difference from it is a bug,
unless it is listed as deliberate.

This is checked, not hoped for: a corpus of over 4,000 templates is rendered by both engines on
every pull request to the library, and every template whose output or error differs must be on a
list of known differences, each with the task that closes it. The library keeps that list and an
area-by-area summary in
[docs/parity.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/parity.md), which is the
place to look for any one feature. This page does not repeat its table, so that the two cannot
disagree.

## What is covered

- **Syntax**: expressions with Python's operators and precedence, literals (lists, tuples, dicts,
  strings with all of Python's escapes), slices, chained comparisons, `is` tests, filters, inline
  `if`, comments, whitespace control, `raw`, line statements and configurable delimiters.
- **Statements**: `if`, `for` (with `else`, filtering, `loop`, recursion, `break` and `continue`),
  `set` (including block `set` and `namespace`), `with`, `filter`, `macro`, `call`, `do`,
  `extends` and `block` (with `super()`, `self`, `scoped` and `required`), `include`, `import`
  and `from`, and the `i18n` extension's `trans`.
- **Values**: values print as Python prints them; strings, lists and dicts have their Python
  methods (`s.split()`, `d.items()`, `l.append()`); integers have no size limit when a big-integer
  backend is set (the library's own uses Boost.Multiprecision, `-DJINJA2CPP_WITH_BIGINT=boost`;
  without one, arithmetic past `int64_t` is an error); `None` and undefined are different, with Jinja2's four undefined policies.
- **Filters, tests and globals**: Jinja2's built-in ones, with their arguments and errors, and
  `range`, `dict`, `lipsum`, `cycler`, `joiner` and `namespace`.
- **Environment**: the options of `jinja2.Environment` as `jinja2::Settings` fields, autoescape
  (on, off or chosen by template name), `finalize`, custom filters, tests and globals, template
  loaders as filesystem handlers, and the template cache.
- **Templates of LLM chat models**: Hugging Face chat templates render as the `transformers`
  library renders them.

## Where Jinja2Cpp differs on purpose {#where-jinja2c-differs-on-purpose}

- **C++-only filters.** `applymacro`, `camelize`, `underscorize`, `escapecpp`, `toyaml` and the
  prompt filters (`neutralize`, `fence`, `count_tokens`, `truncate_tokens`, `pack`) exist only in
  Jinja2Cpp; see
  [docs/cpp-only-filters.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/cpp-only-filters.md).
- **Errors arrive as results.** Where Jinja2 raises an exception, Jinja2Cpp returns an error with
  a code, the place and Jinja2's message ([Error reporting](usage/error_reporting.html)).
  Exceptions thrown by your callables are kept in the error rather than propagated.
- **No shared mutable objects.** The data you pass is read-only to the template: a list method
  such as `append` changes a copy that belongs to the render. Renders are independent of each
  other and can run in parallel.
- **No `{% debug %}` and no async rendering.** `jinja2.ext.debug` prints
  Python's own tables, which a C++ engine cannot reproduce; asynchronous rendering has no
  counterpart in the C++ API.
- **The sandbox is a policy, not Python's.** Templates reach only what you pass them;
  `Settings::limits` bounds what they may ask for, and an optional sandbox policy refuses
  attributes and operations you choose. The library's
  [docs/security.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/security.md) states
  what is promised.

## Coming from 1.x

1.x differed from Jinja2 in ways that 2.0 corrects, and the corrections change output: lists and
dicts printed as nothing, `None` and undefined were the same, whitespace and macro scoping
differed, and some syntax that Jinja2 rejects was accepted. The library's
[migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md) lists each
change. The [1.x version of this page](/1.x/docs/j2_compatibility.html)
describes 1.3.2.

## Compared with other engines

The [comparison page](comparison/) is generated from the library's benchmark and parity runs: speed
against Python Jinja2, inja, minja, MiniJinja and Tera, how many cases of the parity corpus each engine
renders as Python does, robustness, footprint and license. The old comparison table on the 1.x page is not
maintained.
{% endraw %}
