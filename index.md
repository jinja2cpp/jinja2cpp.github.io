---
layout: home
title: "Python's Jinja2 templates in C++"
nav_order: 1
description: "Python's Jinja2 template engine for C++: generated code, reports, web pages and LLM chat templates"
permalink: /
---
{% raw %}
## Add it to your project

<div class="two">
<div markdown="1">

```cmake
include(FetchContent)
FetchContent_Declare(jinja2cpp
  GIT_REPOSITORY https://github.com/jinja2cpp/Jinja2Cpp.git
  GIT_TAG master)
set(JINJA2CPP_BUILD_TESTS OFF CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(jinja2cpp)
target_link_libraries(my_app
  PRIVATE jinja2cpp::jinja2cpp)
```

You need a C++17 compiler and CMake 3.23 or newer.
[Build and install](/docs/build_and_install.html) has the other ways: an installed package,
`pkg-config`, Conan and shared libraries.

</div>
<div markdown="1">

```cpp
#include <jinja2cpp/template.h>
#include <iostream>

int main()
{
    jinja2::Template tpl;
    if (auto loaded = tpl.Load("Hello, {{ name }}!"); !loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    auto text = tpl.RenderAsString({{"name", "Ann"}});
    if (!text)
    {
        std::cerr << text.error() << '\n';
        return 1;
    }
    std::cout << *text << '\n';
}
```

```text
Hello, Ann!
```

</div>
</div>

## Which version to use

| Version | State | Read |
|:--------|:------|:-----|
| **2.x** | In development, 2.0 is not released yet | [Getting started](/docs/getting_started.html), and the [roadmap](/docs/roadmap/) for what is left before the release |
| **1.x** | Latest release: [1.3.2](https://github.com/jinja2cpp/Jinja2Cpp/releases/tag/1.3.2) | [1.x documentation](/1.x/), kept as it was for 1.3.2 |

2.0 changes some behaviour and API on purpose. For example, values print as Python prints them,
and `None` and undefined differ. The [changelog](/docs/download.html) names the changes, and the
[migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md) says how to
move a 1.x project.
{% endraw %}
