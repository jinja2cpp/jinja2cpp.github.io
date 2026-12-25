---
layout: prev_next_page
title: "'extends' Statement"
parent: Jinja2C++ Usage
nav_order: 3
---
{% raw %}
# Template inheritance: 'extends' and 'block'
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## A skeleton and the templates that fill it

Generated C++ headers look alike: a guard, a block of includes, then declarations in a
namespace. The common shape goes into a base template, with `block`s where the specific
templates put their own content:

```jinja
{# header_skeleton.j2 #}
#pragma once
{% for file in includes | sort %}
#include "{{ file }}"
{% endfor %}

namespace {{ ns }}
{
{% block declarations %}{% endblock %}
}
```

A template that starts with `extends` takes the base template's text and replaces its blocks
with its own:

```jinja
{# enum_header.j2 #}
{% extends "header_skeleton.j2" %}
{% block declarations %}
enum class {{ name }}
{
{% for item in items %}
    {{ item }},
{% endfor %}
};
{% endblock %}
```

Templates that refer to each other by name are loaded through a `jinja2::TemplateEnv` and its
filesystem handlers. Here the two templates are kept in a `MemoryFileSystem`:

```cpp
#include <jinja2cpp/filesystem_handler.h>
#include <jinja2cpp/template_env.h>

#include <iostream>
#include <memory>

int main()
{
    auto files = std::make_shared<jinja2::MemoryFileSystem>();
    files->AddFile("header_skeleton.j2", R"(#pragma once
{% for file in includes | sort %}
#include "{{ file }}"
{% endfor %}

namespace {{ ns }}
{
{% block declarations %}{% endblock %}
}
)");
    files->AddFile("enum_header.j2", R"({% extends "header_skeleton.j2" %}
{% block declarations %}
enum class {{ name }}
{
{% for item in items %}
    {{ item }},
{% endfor %}
};
{% endblock %}
)");

    jinja2::TemplateEnv env;
    env.ModifySettings([](jinja2::Settings& s) {
        s.trimBlocks = true;
        s.lstripBlocks = true;
    });
    env.AddFilesystemHandler({}, files);

    auto tpl = env.LoadTemplate("enum_header.j2");
    if (!tpl)
    {
        std::cerr << tpl.error() << '\n';
        return 1;
    }
    jinja2::ValuesMap params{
        {"includes", jinja2::ValuesList{"string", "cstdint"}},
        {"ns", "zoo"},
        {"name", "Animals"},
        {"items", jinja2::ValuesList{"Dog", "Cat"}},
    };
    std::cout << tpl->RenderAsString(params).value();
}
```

prints

```text
#pragma once
#include "cstdint"
#include "string"

namespace zoo
{
enum class Animals
{
    Dog,
    Cat,
};
}
```

The parameters reach the base template too: `includes` and `ns` are read there. Text outside
the blocks of the extending template is not written.

## 'super()', 'self' and scoped blocks

- `{{ super() }}` inside a block writes the block's content from the
  template it extends, so a block can add to its parent instead of replacing it.
- `{{ self.name() }}` writes the block `name` again elsewhere in the template.
- A block does not see the variables of the loop around it unless it is marked `scoped`:
  `{% for item in items %}{% block row scoped %}{{ item }}{% endblock %}{% endfor %}`.
- A block marked `required` must be overridden by a template that extends it.

```cpp
#include <jinja2cpp/filesystem_handler.h>
#include <jinja2cpp/template_env.h>

#include <iostream>
#include <memory>

int main()
{
    auto files = std::make_shared<jinja2::MemoryFileSystem>();
    files->AddFile("base.html",
                   "<title>{% block title %}Site{% endblock %}</title>"
                   "<h1>{{ self.title() }}</h1>"
                   "<ul>{% for item in items %}{% block row scoped %}<li>{{ item }}</li>{% endblock %}{% endfor %}</ul>");
    files->AddFile("page.html",
                   "{% extends 'base.html' %}"
                   "{% block title %}News - {{ super() }}{% endblock %}"
                   "{% block row %}<li><b>{{ item }}</b></li>{% endblock %}");

    jinja2::TemplateEnv env;
    env.AddFilesystemHandler({}, files);

    auto tpl = env.LoadTemplate("page.html");
    if (!tpl)
    {
        std::cerr << tpl.error() << '\n';
        return 1;
    }
    std::cout << tpl->RenderAsString({{"items", jinja2::ValuesList{"one", "two"}}}).value() << '\n';
}
```

prints

```text
<title>News - Site</title><h1>News - Site</h1><ul><li><b>one</b></li><li><b>two</b></li></ul>
```

The name after `extends` is any expression, so a template can choose its parent at render time
(`{% extends layout %}`). Chains of any length work: a template can extend
one that extends another. Jinja2's
[template inheritance](https://jinja.palletsprojects.com/en/3.1.x/templates/#template-inheritance)
describes the rest, which Jinja2C++ follows.
{% endraw %}
