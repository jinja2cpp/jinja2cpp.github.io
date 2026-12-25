---
layout: prev_next_page
title: Basic Features
parent: Jinja2C++ Usage
nav_order: 1
---
{% raw %}
# Basic features
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## The simplest case

Say you have an enum and want a function that turns its values into strings:

```cpp
#include <cstdio>

enum Animals
{
    Dog,
    Cat,
    Monkey,
    Elephant
};

inline const char* AnimalsToString(Animals e)
{
    switch (e)
    {
    case Dog:
        return "Dog";
    case Cat:
        return "Cat";
    case Monkey:
        return "Monkey";
    case Elephant:
        return "Elephant";
    }
    return "Unknown Item";
}

int main()
{
    std::puts(AnimalsToString(Monkey));
}
```

Written by hand, such a function falls out of date as soon as someone adds an item. A template
writes it from the list of items instead:

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/template_env.h>

#include <iostream>

int main()
{
    const char* enum2StringConvertor = R"(inline const char* {{ enumName }}ToString({{ enumName }} e)
{
    switch (e)
    {
{% for item in items %}
    case {{ item }}:
        return "{{ item }}";
{% endfor %}
    }
    return "Unknown Item";
})";

    jinja2::TemplateEnv env;
    env.GetSettings().trimBlocks = true; // drop the newline after a {% ... %} tag

    jinja2::Template tpl(&env);
    if (auto loaded = tpl.Load(enum2StringConvertor); !loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    jinja2::ValuesMap params{
        {"enumName", "Animals"},
        {"items", jinja2::ValuesList{"Dog", "Cat", "Monkey", "Elephant"}},
    };
    std::cout << tpl.RenderAsString(params).value() << '\n';
}
```

prints

```text
inline const char* AnimalsToString(Animals e)
{
    switch (e)
    {
    case Dog:
        return "Dog";
    case Cat:
        return "Cat";
    case Monkey:
        return "Monkey";
    case Elephant:
        return "Elephant";
    }
    return "Unknown Item";
}
```

A template is text with two kinds of tags in it:

- `{{ ... }}` is an **expression**. Its value is written in its place:
  `{{ enumName }}` writes the parameter `enumName`.
- `{% ... %}` is a **statement**, which controls what is written.
  `{% for item in items %}...{% endfor %}` writes its body once for each
  item of `items`, with the current item in `item`.

`{# ... #}` is a comment and writes nothing. The
[statements page](main_statements.html) describes `if`, `for`, `set`, `with` and the rest;
[macros](macros.html), [inheritance](extends_statement.html) and
[include and import](include_import.html) have pages of their own.

## Parameters

`jinja2::ValuesMap` maps names to `jinja2::Value`s. A value holds one of:

| C++ | In the template |
|:----|:----------------|
| `Value()`, `nullptr` | `none` |
| `bool` | `true`, `false` |
| any integer type | an integer; one past `int64_t` is kept exactly and prints in full |
| `double`, `float` | a float |
| `std::string`, `const char*`, `std::wstring`, `std::string_view` | a string |
| `jinja2::ValuesList` | a list |
| `jinja2::ValuesMap` | a dict; it keeps insertion order, as a Python dict does |
| `jinja2::UserCallable` | a function the template can call ([user-defined callables](ud_callables.html)) |
| `jinja2::Reflect(x)` | your own type, a standard container or a JSON document ([reflection](reflection.html)) |

Values print as Python prints them: `True`, `None`, `2.0`, `[1, 'a']`, `{'k': 1}`.

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    if (!tpl.Load("{{ user.name }} ({{ user.age }}), admin: {{ user.admin }}, tags: {{ tags }}, missing: {{ user.email }}!"))
        return 1;

    jinja2::ValuesMap params{
        {"user", jinja2::ValuesMap{{"name", "Ann"}, {"age", 42}, {"admin", false}}},
        {"tags", jinja2::ValuesList{"a", 2, 3.5, nullptr}},
    };
    std::cout << tpl.RenderAsString(params).value() << '\n';
}
```

prints

```text
Ann (42), admin: False, tags: ['a', 2, 3.5, None], missing: !
```

A name or attribute that does not exist is undefined, and an undefined value prints as nothing.
Using it further (`user.email.domain`, `missing()`) is an error, as in Jinja2;
`Settings::undefinedPolicy` makes undefined values stricter (`Strict`: any use is an error) or
more lenient.

## Rendering

A loaded template renders as often as you like, with different parameters, and from several
threads at once: a render reads the template and the parameters and changes neither. The result
goes where you need it:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>
#include <string>
#include <vector>

int main()
{
    jinja2::Template tpl;
    if (!tpl.Load("{% for i in range(n) %}{{ i }} {% endfor %}"))
        return 1;

    // A new string
    std::string text = tpl.RenderAsString({{"n", 3}}).value();

    // Appended to a string you already have; on an error it is cut back to its old size
    std::string out = "numbers: ";
    if (!tpl.RenderTo(out, {{"n", 4}}))
        return 1;

    // Into any container with append() or insert(), written as the render goes
    std::vector<char> bytes;
    jinja2::ContainerSink sink(bytes);
    if (!tpl.RenderTo(sink, {{"n", 2}}))
        return 1;

    // To a stream; written only if the render succeeds
    if (!tpl.Render(std::cout, {{"n", 1}}))
        return 1;

    std::cout << '\n' << text << '\n' << out << '\n' << std::string(bytes.begin(), bytes.end()) << '\n';
}
```

prints

```text
0 
0 1 2 
numbers: 0 1 2 3 
0 1 
```

`jinja2::TemplateW` is the same class for `wchar_t` templates and output; parameters are shared,
so a `std::string` parameter renders into a wide template and the other way round.

## Settings

A `jinja2::TemplateEnv` carries the settings of every template loaded through it (or
constructed with `jinja2::Template tpl(&env)`), together with global values, filters, tests and
the [filesystem handlers](include_import.html). The settings match the options of Python's
`jinja2.Environment`:

| `jinja2::Settings` | Python Jinja2 | Default |
|:-------------------|:--------------|:--------|
| `trimBlocks`, `lstripBlocks` | `trim_blocks`, `lstrip_blocks` | `false` |
| `keepTrailingNewline` | `keep_trailing_newline` | `false`: one trailing newline is removed |
| `autoescape`, `autoescapeSelector` | `autoescape` | `false` |
| `undefinedPolicy` | `undefined` (`Undefined`, `StrictUndefined`, ...) | `Default` |
| `finalize` | `finalize` | none |
| `variableStartString`, `blockStartString`, ... | `variable_start_string`, ... | `{{`, `{%`, ... |
| `lineStatementPrefix`, `lineCommentPrefix` | `line_statement_prefix`, `line_comment_prefix` | none |
| `extensions.doStatement`, `extensions.loopControls`, `extensions.i18n` | `jinja2.ext.do`, `loopcontrols`, `i18n` | off |
| `cacheSize`, `autoReload` | `cache_size`, `auto_reload` | `400`, `true` |
| `limits` | (the sandbox's limits) | none |

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/template_env.h>

#include <iostream>

int main()
{
    jinja2::TemplateEnv env;
    env.ModifySettings([](jinja2::Settings& s) {
        s.autoescape = true;
        s.extensions.loopControls = true;
    });
    env.AddGlobal("site", "Example");

    auto tpl = env.FromString("{{ site }}: {% for c in comments %}{% if loop.index > 2 %}{% break %}{% endif %}<p>{{ c }}</p>{% endfor %}");
    if (!tpl)
        return 1;
    std::cout << tpl->RenderAsString({{"comments", jinja2::ValuesList{"<b>hi</b>", "a & b", "unseen"}}}).value() << '\n';
}
```

prints

```text
Example: <p>&lt;b&gt;hi&lt;/b&gt;</p><p>a &amp; b</p>
```

Change the settings before loading templates: a template keeps the settings it was loaded with.
For templates written by people you do not trust, `Settings::limits` bounds the time and memory
a render may take; see the library's
[docs/security.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/security.md).
{% endraw %}
