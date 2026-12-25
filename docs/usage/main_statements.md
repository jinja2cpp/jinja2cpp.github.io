---
layout: prev_next_page
title: "Main statements"
parent: Jinja2C++ Usage
nav_order: 2
---
{% raw %}
# Main statements
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

The statements work as in Python Jinja2; its
[template designer documentation](https://jinja.palletsprojects.com/en/3.1.x/templates/#list-of-control-structures)
describes each in full. The examples below are whole programs that this site compiles and runs
against Jinja2C++; the output under each is what they print.

## 'if'

`if` writes its body when the condition is true; `elif` and `else` are optional. A condition
is any expression: empty strings, lists and dicts, zero, `none` and undefined values are false,
as in Python.

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(
        "{% for n in [0, 7, 42, 1000] %}"
        "{% if n == 0 %}none{% elif n < 10 %}few{% elif n is divisibleby 2 and n < 100 %}some{% else %}many{% endif %} "
        "{% endfor %}| {{ 'yes' if items else 'no items' }}");
    if (!loaded)
        return 1;
    std::cout << tpl.RenderAsString({{"items", jinja2::ValuesList{}}}).value() << '\n';
}
```

prints

```text
none few some many | no items
```

The last tag is the inline form, `a if condition else b`, like `condition ? a : b` in C++.

## 'for'

`for` writes its body once for each item of a list, a string or a dict (whose items are its
keys). Inside the body, `loop` describes the iteration:

| | |
|:--|:--|
| `loop.index`, `loop.index0` | the number of the iteration, from 1 or from 0 |
| `loop.revindex`, `loop.revindex0` | the number of iterations left, ending at 1 or at 0 |
| `loop.first`, `loop.last` | true in the first or the last iteration |
| `loop.length` | the number of items |
| `loop.previtem`, `loop.nextitem` | the items around the current one (undefined at the ends) |
| `loop.cycle(a, b, ...)` | `a`, `b`, ... in turn, one per iteration |
| `loop.changed(x)` | true when `x` differs from its value in the previous iteration |
| `loop.depth`, `loop.depth0` | the level of a recursive loop |

An `if` after the list skips items, and `else` is written when no item was left:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(R"({% for name, price in prices.items() if price > 1 -%}
{{ loop.index }}. {{ name }}: {{ '%.2f'|format(price) }}{{ ',' if not loop.last }}
{% else -%}
nothing over 1
{% endfor %}
{%- for x in [] %}{{ x }}{% else %}empty{% endfor %})");
    if (!loaded)
        return 1;

    jinja2::ValuesMap prices{{"tea", 2.5}, {"bun", 0.8}, {"cake", 4}};
    std::cout << tpl.RenderAsString({{"prices", prices}}).value() << '\n';
}
```

prints

```text
1. tea: 2.50,
2. cake: 4.00
empty
```

`for name, price in ...` unpacks each item, a pair here, as Python does.

### Recursive loops

A loop marked `recursive` calls `loop(children)` to run its body over a nested list:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(
        "{% for node in tree recursive %}"
        "{{ '  ' * loop.depth0 }}- {{ node.name }}\n"
        "{%- if node.children %}\n{{ loop(node.children) }}{% else %}\n{% endif %}"
        "{% endfor %}");
    if (!loaded)
        return 1;

    using jinja2::ValuesList;
    using jinja2::ValuesMap;
    ValuesList tree{
        ValuesMap{{"name", "src"}, {"children", ValuesList{ValuesMap{{"name", "main.cpp"}}, ValuesMap{{"name", "util.cpp"}}}}},
        ValuesMap{{"name", "README.md"}},
    };
    std::cout << tpl.RenderAsString({{"tree", tree}}).value();
}
```

prints

```text
- src
  - main.cpp
  - util.cpp
- README.md
```

### 'break' and 'continue'

`break` and `continue` come from Jinja2's `loopcontrols` extension. Turn it on with
`Settings::extensions.loopControls`; without it, they are a syntax error, as in Jinja2.

## 'set'

`set` assigns a variable. The block form assigns what its body renders, and a filter can be
applied to it:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(R"({% set prefix = nsScope ~ '::' if nsScope else '' -%}
{% set a, b = 1, 2 -%}
{% set greeting | upper %}hello {{ prefix }}Animals{% endset -%}
{{ greeting }} {{ a + b }})");
    if (!loaded)
        return 1;
    std::cout << tpl.RenderAsString({{"nsScope", "world"}}).value() << '\n';
}
```

prints

```text
HELLO WORLD::ANIMALS 3
```

A variable set inside a loop body or a block does not survive it, as in Jinja2. To carry a value
out of a loop, keep it in a `namespace`:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(
        "{% set total = 0 %}{% set ns = namespace(total=0) %}"
        "{% for n in [1, 2, 3] %}{% set total = total + n %}{% set ns.total = ns.total + n %}{% endfor %}"
        "total={{ total }} ns.total={{ ns.total }}");
    if (!loaded)
        return 1;
    std::cout << tpl.RenderAsString({}).value() << '\n';
}
```

prints

```text
total=0 ns.total=6
```

## 'with'

`with` opens a scope: the variables it sets, and those set inside it, are gone after `endwith`.

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("{% with x = 42, y = x * 2 %}{{ x }} {{ y }}{% endwith %} [{{ x }}]");
    if (!loaded)
        return 1;
    std::cout << tpl.RenderAsString({{"x", 1}}).value() << '\n';
}
```

prints

```text
42 2 [1]
```

`y = x * 2` reads the outer `x`, which is 1, as in Jinja2: the names of one `with` are
assigned together, from the values outside it.

## 'filter', 'raw' and 'do'

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/template_env.h>

#include <iostream>

int main()
{
    jinja2::TemplateEnv env;
    env.GetSettings().extensions.doStatement = true;

    auto tpl = env.FromString(
        "{% filter upper %}shout {{ word }}{% endfilter %} | "
        "{% raw %}{{ not an expression }}{% end" "raw %} | " // split only for this web page
        "{% set items = [1] %}{% do items.append(2) %}{{ items }}");
    if (!tpl)
        return 1;
    std::cout << tpl->RenderAsString({{"word", "this"}}).value() << '\n';
}
```

prints

```text
SHOUT THIS | {{ not an expression }} | [1, 2]
```

- `filter` applies a filter to everything its body writes.
- `raw` writes its body as text, tags included.
- `do` evaluates an expression and writes nothing. It comes from Jinja2's `do` extension:
  turn it on with `Settings::extensions.doStatement`.

## Whitespace control

A `-` inside a tag removes the whitespace, newlines included, on that side of it:
`{%- ... %}` strips before the tag, `{{ ... -}}` after
it. `Settings::trimBlocks` drops the first newline after a statement tag and
`Settings::lstripBlocks` the spaces before it on its line; a `+` in a tag
(`{%+ ... %}`) turns `lstripBlocks` off for that tag. One newline at the end
of the template is removed unless `Settings::keepTrailingNewline` is set. All of this matches
Jinja2's [whitespace control](https://jinja.palletsprojects.com/en/3.1.x/templates/#whitespace-control).
{% endraw %}
