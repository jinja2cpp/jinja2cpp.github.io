---
layout: prev_next_page
title: Error Reporting
parent: Jinja2C++ Usage
nav_order: 8
---
{% raw %}
# Error reporting
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Results instead of exceptions

Every call that loads or renders a template returns a `jinja2::Result<T>`: either the value
(`void` for `Load`) or a `jinja2::ErrorInfo` that says what went wrong. The calls are
`[[nodiscard]]`, so a dropped result is a compiler warning.

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    if (auto loaded = tpl.Load("{{ greeting }}, world"); !loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    auto rendered = tpl.RenderAsString({{"greeting", "Hello"}});
    if (rendered)
        std::cout << *rendered << '\n';                 // has_value(), operator*, operator->
    std::cout << rendered.value_or("failed") << '\n';   // value() throws if there is no value
}
```

`Result` is `nonstd::expected` from the expected-lite library, which follows `std::expected`.

The library throws nothing across these calls except `std::bad_alloc`, which means only that
memory ran out. Template errors, exceptions from your [callables](ud_callables.html), reflected
types and filesystem handlers, and every limit the template hits all arrive as an `ErrorInfo`.
A failed `Load` keeps the template that was loaded before; a failed render leaves the template
and the environment as they were.

## What an error tells

| `ErrorInfo` | |
|:------------|:--|
| `GetCode()` | a `jinja2::ErrorCode`; the values never change, so they can be logged and stored |
| `GetErrorLocation()` | file name, line and column (from 1) of the error |
| `GetLocationDescr()` | the line of the template with a marker under the place |
| `GetExtraParams()` | details that depend on the code: the unexpected token, the missing template's name, the message |
| `GetException()` | the C++ exception the error began as, when your code or the standard library threw one |
| `ToString()`, `operator<<` | all of it as text, in the form compilers use |

## Errors in the template's text

A template that cannot be parsed fails to load:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("Hello, {{ user.name }}!\n{% for item in items %}{{ item }}", "greeting.j2");
    if (!loaded)
    {
        const jinja2::ErrorInfo& error = loaded.error();
        std::cout << error << '\n';
        std::cout << "code " << static_cast<int>(error.GetCode()) << ", line " << error.GetErrorLocation().line << '\n';
    }
}
```

prints

```text
greeting.j2:2:34: error: Unexpected end of template. Jinja was looking for the following tags: 'endfor' or 'else'. The innermost block that needs to be closed is 'for'.
{% for item in items %}{{ item }}
                              ---^-------
code 1023, line 2
```

The second argument of `Load` names the template in messages; templates loaded through a
`TemplateEnv` carry their file name. Errors that Python Jinja2 reports with a message of its own
carry the same message.

## Errors while rendering

A render fails when the template does something Python Jinja2 would raise an exception for:
an attribute of an undefined value (`ErrorCode::UndefinedError`), dividing by zero or adding a
string to a number (`TemplateRuntimeError`, Python's `ZeroDivisionError` and `TypeError`), a
missing template in an `include` (`TemplateNotFound`). The message is Python's, and the error
points at the tag that was running, in the template that holds it:

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    if (!tpl.Load("{% for n in numbers %}{{ 100 // n }} {% endfor %}", "ratios.j2"))
        return 1;

    auto rendered = tpl.RenderAsString({{"numbers", jinja2::ValuesList{4, 0}}});
    if (!rendered)
    {
        const auto& error = rendered.error();
        std::cout << error << '\n';
        if (error.GetCode() == jinja2::ErrorCode::TemplateRuntimeError)
            std::cout << "message: " << error.GetExtraParams().at(0).AsString() << '\n';
    }
}
```

prints

```text
ratios.j2:1:23: error: integer division or modulo by zero
{% for n in numbers %}{{ 100 // n }} {% endfor %}
                   ---^-------
message: integer division or modulo by zero
```

Output written before the error is not returned by `RenderAsString`; `RenderTo` cuts a string
back to its size before the call. Undefined values print as nothing and only fail when used
further, unless `Settings::undefinedPolicy` is `Strict`.

## Exceptions from your code

An exception thrown by a callable, an accessor or a filesystem handler becomes
`ErrorCode::UserCallableException` (or `UnexpectedException` outside a call), with the exception
kept in `GetException()`. Rethrow it to handle it in its own type, or throw `jinja2::Exception`
to give the error a code of the library's:

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/user_callable.h>

#include <iostream>
#include <stdexcept>

int main()
{
    jinja2::Template tpl;
    if (!tpl.Load("price: {{ lookup('tea') }}, {{ lookup('cake') }}", "prices.j2"))
        return 1;

    auto lookup = jinja2::MakeCallable(
        [](const std::string& item) -> double {
            if (item == "tea")
                return 2.5;
            throw std::out_of_range("no price for " + item);
        },
        jinja2::ArgInfo{"item"});

    auto rendered = tpl.RenderAsString({{"lookup", lookup}});
    if (!rendered)
    {
        const auto& error = rendered.error();
        std::cout << error.GetErrorLocation().fileName << ':' << error.GetErrorLocation().col << ": ";
        try
        {
            std::rethrow_exception(error.GetException());
        }
        catch (const std::out_of_range& e)
        {
            std::cout << "out_of_range: " << e.what() << '\n';
        }
    }
}
```

prints

```text
prices.j2:29: out_of_range: no price for cake
```

## Error codes and std::error_code

`jinja2::ErrorCode` plugs into `std::error_code`, so code that already handles system errors can
take Jinja2C++ errors too:

```cpp
#include <jinja2cpp/error_info.h>

#include <iostream>
#include <system_error>

int main()
{
    std::error_code ec = jinja2::ErrorCode::TemplateNotFound;
    std::cout << ec.category().name() << ": " << ec.message() << '\n';
    std::cout << std::boolalpha << (ec == std::errc::no_such_file_or_directory) << '\n';
}
```

prints

```text
jinja2cpp: template not found
true
```

The full list of codes, with what `GetExtraParams()` holds for each, is in
`jinja2cpp/error_info.h` and the [API reference](/docs/api_reference.html).
Parse errors have codes from 1001 up, the others are below 1000.

## Limits

A template can ask for more than you want to give: `range(10**9)`, `'x' * 10**12`, a macro that
calls itself forever. Recursion is always bounded (`ErrorCode::RecursionLimitExceeded`). For
templates written by people you do not trust, set `Settings::limits`, for example to
`jinja2::UntrustedLimits()`, which bounds `range()`, the size of the lists and strings a template
builds, the output, the number of render steps and the memory a render holds (a time limit,
`maxRenderTime`, is there too, off by default); a limit that is passed is `ErrorCode::ResourceLimitExceeded`, and
`GetExtraParams()[1]` names it. The library's
[docs/security.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/security.md) says what
these settings promise.
{% endraw %}
