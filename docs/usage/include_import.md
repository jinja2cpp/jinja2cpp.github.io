---
layout: prev_next_page
title: "'include' and 'import'"
parent: Jinja2C++ Usage
nav_order: 5
---
{% raw %}
# 'include', 'import' and 'from'
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Where templates come from

`include`, `import`, `from` and `extends` name other templates. A template finds them through
the `jinja2::TemplateEnv` it was loaded with, which asks its filesystem handlers in turn:

| Handler | Reads |
|:--------|:------|
| `jinja2::MemoryFileSystem` | templates added with `AddFile(name, text)` |
| `jinja2::ConfinedFileSystem(root)` | files under `root`; a name that leads outside it, through `..`, an absolute path or a symbolic link, is not found |
| `jinja2::RealFileSystem(root)` | files under `root`, with the name joined to it as given |
| your own `jinja2::IFilesystemHandler` | anything: a database, resources compiled into the program |

`env.AddFilesystemHandler(prefix, handler)` adds one; with a non-empty `prefix` the handler is
only asked for names that start with it. Prefer `ConfinedFileSystem` for directories on disk, above all
when template names come from users. A template loaded without an environment (a plain
`jinja2::Template`) that uses these statements fails to load, with
`ErrorCode::TemplateEnvAbsent`.

## 'include'

`include` renders another template in place, with the current variables. `ignore missing` skips
a template that does not exist, and a list of names takes the first one that does:

```cpp
#include <jinja2cpp/filesystem_handler.h>
#include <jinja2cpp/template_env.h>

#include <iostream>
#include <memory>

int main()
{
    auto files = std::make_shared<jinja2::MemoryFileSystem>();
    files->AddFile("banner.j2", "// {{ file }}: generated, do not edit");
    files->AddFile("default_footer.j2", "// end of {{ file }}");
    files->AddFile("main.j2",
                   "{% include 'banner.j2' %}\n"
                   "{% include 'license.j2' ignore missing %}"
                   "int answer = 42;\n"
                   "{% include ['footer_' ~ file ~ '.j2', 'default_footer.j2'] %}");

    jinja2::TemplateEnv env;
    env.AddFilesystemHandler({}, files);

    auto tpl = env.LoadTemplate("main.j2");
    if (!tpl)
    {
        std::cerr << tpl.error() << '\n';
        return 1;
    }
    std::cout << tpl->RenderAsString({{"file", "answer.h"}}).value() << '\n';
}
```

prints

```text
// answer.h: generated, do not edit
int answer = 42;
// end of answer.h
```

`license.j2` does not exist, so `ignore missing` writes nothing for it; `footer_answer.h.j2`
does not exist either, so the list falls back to `default_footer.j2`. Without
`ignore missing`, a missing template fails the render with `ErrorCode::TemplateNotFound`.
`{% include 'x.j2' without context %}` renders it without the current
variables.

## 'import' and 'from'

`import` loads a template as a module: its macros and its top-level variables become attributes.
`from ... import` takes chosen names, optionally renamed with `as`:

```jinja
{# fields.j2 #}
{% set version = '1.2' %}
{% macro field(type, name) %}{{ type }} m_{{ name }};{% endmacro %}
{% macro getter(type, name) %}{{ type }} {{ name }}() const { return m_{{ name }}; }{% endmacro %}
```

```cpp
#include <jinja2cpp/filesystem_handler.h>
#include <jinja2cpp/template_env.h>

#include <iostream>
#include <memory>

int main()
{
    auto files = std::make_shared<jinja2::MemoryFileSystem>();
    files->AddFile("fields.j2", R"({% set version = '1.2' %}
{% macro field(type, name) %}{{ type }} m_{{ name }};{% endmacro %}
{% macro getter(type, name) %}{{ type }} {{ name }}() const { return m_{{ name }}; }{% endmacro %}
)");
    files->AddFile("class.j2", R"({% import 'fields.j2' as f %}
{% from 'fields.j2' import getter as get %}
// fields.j2 version {{ f.version }}
class {{ name }}
{
public:
{% for m in members %}
    {{ get(m.type, m.name) }}
{% endfor %}
private:
{% for m in members %}
    {{ f.field(m.type, m.name) }}
{% endfor %}
};
)");

    jinja2::TemplateEnv env;
    env.ModifySettings([](jinja2::Settings& s) {
        s.trimBlocks = true;
        s.lstripBlocks = true;
    });
    env.AddFilesystemHandler({}, files);

    auto tpl = env.LoadTemplate("class.j2");
    if (!tpl)
    {
        std::cerr << tpl.error() << '\n';
        return 1;
    }
    using jinja2::ValuesList;
    using jinja2::ValuesMap;
    ValuesList members{ValuesMap{{"type", "int"}, {"name", "x"}}, ValuesMap{{"type", "int"}, {"name", "y"}}};
    std::cout << tpl->RenderAsString({{"name", "Point"}, {"members", members}}).value() << '\n';
}
```

prints

```text
// fields.j2 version 1.2
class Point
{
public:
    int x() const { return m_x; }
    int y() const { return m_y; }
private:
    int m_x;
    int m_y;
};
```

An imported template does not see the variables of the template that imports it, unless the
import says `with context`: `{% from 'fields.j2' import field with context %}`.
This, and the rest of the rules, follow Jinja2's
[import documentation](https://jinja.palletsprojects.com/en/3.1.x/templates/#import).

## Modules from C++

`Template::MakeModule` does from C++ what `import` does in a template: it runs the template's
top level once and returns its variables and macros, which C++ code can read and call. The
library's [API reference](/docs/api_reference.html) describes
`jinja2::TemplateModule`.
{% endraw %}
