---
layout: default
title: Examples
nav_order: 4
has_children: true
permalink: /docs/examples
---
# Examples

What Jinja2Cpp is good at, shown on small programs you can copy. Each one is run by this site's CI
against the library, and the output under it is what it printed.

- [Prompts for language models](examples/llm_prompts.html): render a model's chat template in
  C++, keep a user's text from forging a special token, fit documents into a token budget, and get
  the training mask.
- [From Python](examples/python.html): the same `Environment` and templates as Jinja2, rendered by
  the C++ engine, with its sandbox and chat templates.
- [From Go and C](examples/go_and_c.html): a Go filter in a template, and a C89 program over the
  C API that other languages can bind to.
- [Templates your users write](examples/untrusted_templates.html): what happens to an endless
  loop, a huge string or a stolen file name.
- [On the command line](examples/command_line.html): render configuration files from YAML, and
  check templates in CI.

To generate C++ code from your own structs, see
[Reflection](usage/reflection.html). To try a template without installing anything, open the
[playground](../playground/).
