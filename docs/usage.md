---
layout: default
title: Jinja2C++ Usage
nav_order: 3
has_children: true
permalink: /docs/usage
---
{% raw %}
# Jinja2C++ usage

How to write templates for Jinja2C++ 2.x and run them from C++. Every C++ example on these pages
is a whole program, compiled and run by this site's CI; the output under it is what it prints.

- [Basic features](usage/basic.html): templates, parameters, rendering and settings.
- [Main statements](usage/main_statements.html): `if`, `for`, `set`, `with`, `filter`, `raw`, `do`
  and whitespace control.
- ['extends' statement](usage/extends_statement.html): template inheritance with blocks.
- [Macros](usage/macros.html): `macro`, `call` and the `applymacro` filter.
- ['include' and 'import'](usage/include_import.html): composing templates, and where templates
  come from.
- [Reflection](usage/reflection.html): passing your structs, containers and JSON documents.
- [User-defined callables](usage/ud_callables.html): C++ functions, filters and tests for templates.
- [Error reporting](usage/error_reporting.html): what a failed load or render tells you.

The template language itself is Python Jinja2's, and its
[template designer documentation](https://jinja.palletsprojects.com/en/3.1.x/templates/) applies;
[Jinja2 compatibility](j2_compatibility.html) says where Jinja2C++ differs.
{% endraw %}
