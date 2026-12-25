---
layout: prev_next_page
title: Macros
parent: Jinja2C++ Usage
nav_order: 4
---
{% raw %}
# Macros
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Defining a macro

A macro is a function written in the template. It takes arguments, with defaults if you like,
and returns what its body renders. This one writes the declarations of a class's methods for one
access level:

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/template_env.h>

#include <iostream>

int main()
{
    jinja2::TemplateEnv env;
    env.ModifySettings([](jinja2::Settings& s) {
        s.trimBlocks = true;   // drop the newline after a {% ... %} tag
        s.lstripBlocks = true; // and the indentation before it
    });

    jinja2::Template tpl(&env);
    auto loaded = tpl.Load(R"({% macro MethodsDecl(class, access, indent=4) %}
{% for method in class.methods | rejectattr('isImplicit') | selectattr('accessType', 'in', access) %}
{{ ' ' * indent }}{{ method.fullPrototype }};
{% endfor %}
{% endmacro %}
class {{ class.name }}
{
public:
{{ MethodsDecl(class, ['Public']) -}}
private:
{{ MethodsDecl(class, ['Private', 'Undefined']) -}}
};)");
    if (!loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    using jinja2::ValuesList;
    using jinja2::ValuesMap;
    ValuesMap cls{
        {"name", "Parser"},
        {"methods", ValuesList{
            ValuesMap{{"fullPrototype", "Parser()"}, {"accessType", "Public"}, {"isImplicit", false}},
            ValuesMap{{"fullPrototype", "Parser(const Parser&)"}, {"accessType", "Public"}, {"isImplicit", true}},
            ValuesMap{{"fullPrototype", "bool Parse(std::string_view text)"}, {"accessType", "Public"}, {"isImplicit", false}},
            ValuesMap{{"fullPrototype", "void Reset()"}, {"accessType", "Private"}, {"isImplicit", false}},
        }},
    };
    std::cout << tpl.RenderAsString({{"class", cls}}).value() << '\n';
}
```

prints

```text
class Parser
{
public:
    Parser();
    bool Parse(std::string_view text);
private:
    void Reset();
};
```

`trimBlocks` and `lstripBlocks` keep the statement tags from leaving blank lines and stray
indentation, which suits generated code; the `-` in `-}}` also drops the newline after
the macro call. `MethodsDecl` drops the implicit methods (`rejectattr('isImplicit')`), keeps those with the
right access (`selectattr('accessType', 'in', access)`) and writes their prototypes. It is called
like any function: positional arguments first, then keyword arguments such as `indent=2`.

A macro also takes extra arguments when its body uses `varargs` (extra positional arguments)
or `kwargs` (extra keyword arguments). Without them, an argument the macro does not declare is
an error, as in Jinja2. A macro sees the variables of the place where it is defined, not of the
place where it is called.

## 'call' blocks

`call` passes a block of template to a macro, which renders it with `caller()`. The macro
writes the frame, the block fills it in:

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/template_env.h>

#include <iostream>

int main()
{
    jinja2::TemplateEnv env;
    env.ModifySettings([](jinja2::Settings& s) {
        s.trimBlocks = true;
        s.lstripBlocks = true;
    });

    jinja2::Template tpl(&env);
    auto loaded = tpl.Load(R"({% macro InlineMethod(resultType, methodName, methodParams=[]) %}
inline {{ resultType }} {{ methodName }}({{ methodParams | join(', ') }})
{
{{ caller() }}}
{% endmacro %}
{% call InlineMethod('const char*', enum.name ~ 'ToString', [enum.name ~ ' e']) %}
    switch (e)
    {
    {% for item in enum['items'] %}
    case {{ item }}: return "{{ item }}";
    {% endfor %}
    }
    return "Unknown Item";
{% endcall %})");
    if (!loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    jinja2::ValuesMap enumInfo{{"name", "Animals"}, {"items", jinja2::ValuesList{"Dog", "Cat"}}};
    std::cout << tpl.RenderAsString({{"enum", enumInfo}}).value() << '\n';
}
```

prints

```text
inline const char* AnimalsToString(Animals e)
{
    switch (e)
    {
    case Dog: return "Dog";
    case Cat: return "Cat";
    }
    return "Unknown Item";
}
```

`enum['items']` uses a subscript because `enum.items` would find the dict's `items()` method
first, as in Jinja2. The `call` block can take arguments too: with
`{% call(user) list_users(users) %}...{{ user.name }}...{% endcall %}`,
the macro calls `caller(u)` once for each user. Jinja2's
[documentation of macros](https://jinja.palletsprojects.com/en/3.1.x/templates/#macros) has
the details, which Jinja2C++ follows.

## The 'applymacro' filter

`applymacro` is a filter that exists only in Jinja2C++. It calls the macro named by its `macro`
keyword with the filtered value as the first argument, which lets `map` apply a macro to every
item of a list:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(
        "{% macro member(name) %}m_{{ name }}{% endmacro %}"
        "{{ 'count' | applymacro(macro='member') }}; "
        "{{ ['size', 'data'] | map('applymacro', macro='member') | join(', ') }}");
    if (!loaded)
        return 1;
    std::cout << tpl.RenderAsString({}).value() << '\n';
}
```

prints

```text
m_count; m_size, m_data
```

In Python Jinja2 the same is written `{{ member('count') }}` or with a
loop. The other filters that only Jinja2C++ has (`camelize`, `underscorize`, `escapecpp`,
`toyaml` and the prompt filters) are listed in the library's
[docs/cpp-only-filters.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/cpp-only-filters.md).
{% endraw %}
