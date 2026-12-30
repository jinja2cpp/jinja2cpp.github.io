---
layout: default
title: Getting Started
nav_order: 2
description: "How to add Jinja2Cpp 2.x to a project and render a first template"
---
{% raw %}
# Getting started
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Get Jinja2Cpp {#get-jinja2c}

2.0 is not released yet: build it from the [master branch](https://github.com/jinja2cpp/Jinja2Cpp).
You need CMake 3.23 or newer and a C++17 compiler. Either build and install it:

```sh
git clone https://github.com/jinja2cpp/Jinja2Cpp.git
cmake -S Jinja2Cpp -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DJINJA2CPP_BUILD_TESTS=OFF
cmake --build build --parallel
cmake --install build --prefix <install folder>
```

and link the installed package from your `CMakeLists.txt`:

```cmake
find_package(jinja2cpp 2 REQUIRED)
target_link_libraries(my_app PRIVATE jinja2cpp::jinja2cpp)
```

or add the source tree to your own build with `FetchContent`:

```cmake
include(FetchContent)
FetchContent_Declare(jinja2cpp GIT_REPOSITORY https://github.com/jinja2cpp/Jinja2Cpp.git GIT_TAG master)
set(JINJA2CPP_BUILD_TESTS OFF CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(jinja2cpp)
target_link_libraries(my_app PRIVATE jinja2cpp::jinja2cpp)
```

The build downloads its three dependencies (fmt, expected-lite and fast_float) itself.
[Build and install](build_and_install.html) has the other routes: `pkg-config`, Conan,
shared libraries and the build options. ConanCenter and the release page still carry 1.3.2;
for that version read the [1.x documentation](/1.x/).

## A first template

```cpp
#include <jinja2cpp/template.h>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("Hello, {{ name }}! You have {{ messages|length }} new messages.");
    if (!loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    jinja2::ValuesMap params{
        {"name", "Ann"},
        {"messages", jinja2::ValuesList{"Hi", "Lunch?", "Build is green"}},
    };
    auto rendered = tpl.RenderAsString(params);
    if (!rendered)
    {
        std::cerr << rendered.error() << '\n';
        return 1;
    }
    std::cout << *rendered << '\n';
}
```

prints

```text
Hello, Ann! You have 3 new messages.
```

Three things to notice:

- `Load` parses the template once; `RenderAsString` can then run many times, with different
  parameters and from several threads at once.
- The parameters are a `jinja2::ValuesMap`: names mapped to `jinja2::Value`, which holds
  strings, numbers, booleans, `None`, lists and nested maps. [Reflection](usage/reflection.html)
  passes your own C++ types and JSON documents.
- `Load` and `RenderAsString` return a `jinja2::Result`, which holds either the value or a
  `jinja2::ErrorInfo`. Both are `[[nodiscard]]`. Printing the error gives the file, line, column
  and a pointer to the place, as [Error reporting](usage/error_reporting.html) shows.

## Templates in files

A `jinja2::TemplateEnv` loads templates by name, caches them, and lets them `extends`,
`include` and `import` each other. Tell it where the files are with a filesystem handler:

```cpp
#include <jinja2cpp/filesystem_handler.h>
#include <jinja2cpp/template_env.h>

#include <iostream>
#include <memory>

int main()
{
    auto files = std::make_shared<jinja2::MemoryFileSystem>();
    files->AddFile("layout.html", "<title>{% block title %}{% endblock %}</title>");
    files->AddFile("page.html", "{% extends 'layout.html' %}{% block title %}{{ title|upper }}{% endblock %}");

    jinja2::TemplateEnv env;
    env.AddFilesystemHandler({}, files); // or a jinja2::ConfinedFileSystem("templates")

    auto page = env.LoadTemplate("page.html");
    if (!page)
    {
        std::cerr << page.error() << '\n';
        return 1;
    }
    std::cout << page->RenderAsString({{"title", "Hello"}}).value() << '\n';
}
```

prints

```text
<title>HELLO</title>
```

`MemoryFileSystem` keeps the templates in memory, which suits tests and templates compiled into
the program. For files on disk use `ConfinedFileSystem`, which never opens a file outside its
root folder, even through `..` or a symbolic link; `RealFileSystem` follows the path as given.
The environment also carries the [settings](usage/basic.html#settings), global values, and your
own filters and tests.

## Where next

- [Usage](usage.html): the template language as Jinja2Cpp runs it, and the C++ API around it.
- [Examples](examples): prompts for language models, Python, Go and C, and the command line.
- [Jinja2 compatibility](j2_compatibility.html): what renders as in Python Jinja2, and what does not.
- Coming from 1.x: the library's [migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md)
  lists every change, and `scripts/jinja2cpp_migrate.py` renames the deprecated names in your code.
- Templates written by your users: [docs/security.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/security.md)
  says which settings bound what a template can do.
{% endraw %}
