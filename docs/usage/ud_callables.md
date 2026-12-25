---
layout: prev_next_page
title: User-defined Callables
parent: Jinja2C++ Usage
nav_order: 7
---
{% raw %}
# User-defined callables, filters and tests
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Functions the template can call

`jinja2::MakeCallable` turns a C++ function, lambda or function object into a value the template
calls like a macro. Each parameter is described by a `jinja2::ArgInfo`: its name, whether it is
mandatory, and its default value.

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/user_callable.h>

#include <iostream>
#include <string>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("{{ concat('Hello', 'World!') }} | {{ concat(str2='World!', str1='Hello') }} | "
                           "{{ concat('Hello') }} | {{ concat(str1='Bye', str2=user) }}");
    if (!loaded)
        return 1;

    jinja2::ValuesMap params{
        {"user", "Ann"},
        {"concat", jinja2::MakeCallable(
                       [](const std::string& str1, const std::string& str2) { return str1 + " " + str2; },
                       jinja2::ArgInfo{"str1", true},                // mandatory
                       jinja2::ArgInfo{"str2", false, "default"})}, // optional, with a default
    };
    std::cout << tpl.RenderAsString(params).value() << '\n';
}
```

prints

```text
Hello World! | Hello World! | Hello default | Bye Ann
```

Arguments are matched to parameters by position and by name, as in Python, and each is converted
to the C++ parameter's type: a number to another arithmetic type, a string to the other character
width, `none` to a default-constructed value. A number that does not fit an integer parameter
fails the call with `ErrorCode::IntegerOutOfRange` rather than wrap. A parameter of type
`jinja2::Value` takes the argument as it is. The result goes back to the template through the
same conversions as [parameters](basic.html#parameters).

The parameter types are read from the signature. For a generic lambda, which has none, describe
them with `jinja2::ArgInfoT<T>{"name"}` instead of `ArgInfo`.

## Extra arguments and the context

Three parameter names have a special meaning, as in Python:

| `ArgInfo` name | The parameter receives | C++ type |
|:---------------|:-----------------------|:---------|
| `jinja2::ArgInfo::VarArgs` (`"*args"`) | the positional arguments left over | `jinja2::ValuesList` |
| `jinja2::ArgInfo::VarKwArgs` (`"**kwargs"`) | the keyword arguments left over | `jinja2::ValuesMap` |
| `jinja2::ArgInfo::Context` (`"*context"`) | the variables of the calling template | `jinja2::GenericMap` |

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/user_callable.h>

#include <iostream>
#include <string>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("{{ tag('br') }} {{ tag('a', 'link', href='/x', title='X') }}");
    if (!loaded)
        return 1;

    auto tag = [](const std::string& name, const jinja2::ValuesList& children, const jinja2::ValuesMap& attrs) {
        std::string out = "<" + name;
        for (const auto& [key, value] : attrs)
            out += " " + key + "=\"" + value.AsString() + "\"";
        if (children.empty())
            return out + "/>";
        out += ">";
        for (const auto& child : children)
            out += child.AsString();
        return out + "</" + name + ">";
    };
    jinja2::ValuesMap params{
        {"tag", jinja2::MakeCallable(tag, jinja2::ArgInfo{"name", true}, jinja2::ArgInfo{jinja2::ArgInfo::VarArgs},
                                     jinja2::ArgInfo{jinja2::ArgInfo::VarKwArgs})},
    };
    std::cout << tpl.RenderAsString(params).value() << '\n';
}
```

prints

```text
<br/> <a href="/x" title="X">link</a>
```

## Filters, tests and globals

A callable added to a `jinja2::TemplateEnv` with `AddFilter` is a filter, with the filtered value
as its first argument: `{{ x|name(1, b=2) }}` calls `name(x, 1, b=2)`.
`AddTest` adds a test the same way (`x is name(1)`), and `AddGlobal` makes any value, a callable
included, visible to every template of the environment. A filter or test added under the name of
a built-in one replaces it.

```cpp
#include <jinja2cpp/template_env.h>
#include <jinja2cpp/user_callable.h>

#include <iostream>
#include <string>

int main()
{
    jinja2::TemplateEnv env;
    env.AddFilter("shout", jinja2::MakeCallable(
                               [](const std::string& text, int times) { return text + std::string(times, '!'); },
                               jinja2::ArgInfo{"text"}, jinja2::ArgInfo{"times", false, 1}));
    env.AddTest("palindrome", jinja2::MakeCallable(
                                  [](const std::string& s) { return std::string(s.rbegin(), s.rend()) == s; },
                                  jinja2::ArgInfo{"s"}));
    env.AddGlobal("version", "2.0");

    // Add filters and tests before loading: a template binds them when it is loaded
    auto tpl = env.FromString("{{ 'hey'|shout }} {{ 'hey'|shout(3) }} "
                              "{{ ['level', 'lever']|select('palindrome')|list }} v{{ version }}");
    if (!tpl)
    {
        std::cerr << tpl.error() << '\n';
        return 1;
    }
    std::cout << tpl->RenderAsString({}).value() << '\n';
}
```

prints

```text
hey! hey!!! ['level'] v2.0
```

A filter or test the template names but nobody added is an error when the template is loaded
(`ErrorCode::UnknownFilter`, `UnknownTest`), as in Jinja2.

## Errors in callables

An exception thrown by a callable fails the render with `ErrorCode::UserCallableException`; the
error keeps the exception (`GetException()`) and the place in the template that made the call.
To report one of the library's own error codes, throw `jinja2::Exception` with it: a host that
enforces a budget throws `jinja2::Exception(jinja2::ErrorCode::ResourceLimitExceeded, ...)`.
[Error reporting](error_reporting.html) shows how to read these errors.

A callable runs during the render, on the rendering thread, and may run in several renders at
once: keep it free of unsynchronized shared state.
{% endraw %}
