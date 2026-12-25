---
layout: prev_next_page
title: Reflection
parent: Jinja2C++ Usage
nav_order: 6
---
{% raw %}
# Reflection: passing C++ data to templates
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Your own structs

Copying every field of a struct into a `jinja2::ValuesMap` by hand is tedious and falls out of
date. Describe the struct once instead, by specializing `jinja2::TypeReflection`, and pass it with
`jinja2::Reflect`:

```cpp
#include <jinja2cpp/reflected_value.h>
#include <jinja2cpp/template.h>

#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

// Filled by a code-parsing tool, for example
struct EnumDescriptor
{
    std::string enumName;
    std::string nsScope;
    std::vector<std::string> enumItems;
};

template<>
struct jinja2::TypeReflection<EnumDescriptor> : jinja2::TypeReflected<EnumDescriptor>
{
    static auto& GetAccessors()
    {
        static std::unordered_map<std::string, FieldAccessor> accessors = {
            {"name", [](const EnumDescriptor& obj) { return Reflect(obj.enumName); }},
            {"nsScope", [](const EnumDescriptor& obj) { return Reflect(obj.nsScope); }},
            {"items", [](const EnumDescriptor& obj) { return Reflect(obj.enumItems); }},
        };
        return accessors;
    }
};

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load(
        "{% set prefix = enum.nsScope ~ '::' if enum.nsScope else '' %}"
        "{% for item in enum['items'] %}case {{ prefix }}{{ item }}: return \"{{ item }}\";\n{% endfor %}"
        "{{ enum.name }} has {{ enum['items']|length }} items, the last is {{ enum['items'][-1] }}");
    if (!loaded)
    {
        std::cerr << loaded.error() << '\n';
        return 1;
    }

    EnumDescriptor descr{"Animals", "zoo", {"Dog", "Cat", "Monkey"}};
    std::cout << tpl.RenderAsString({{"enum", jinja2::Reflect(descr)}}).value() << '\n';
}
```

prints

```text
case zoo::Dog: return "Dog";
case zoo::Cat: return "Cat";
case zoo::Monkey: return "Monkey";
Animals has 3 items, the last is Monkey
```

Each accessor names a field as the template sees it and returns its value. Wrap a field in
`Reflect` too: the accessor gets a const reference, so a string, a container or another reflected
struct is then read in place rather than copied. `Reflect(descr)` copies `descr` itself, because
it is a non-const lvalue; see the next section. Fields are read with a dot or a subscript: `enum.name` and `enum['name']` are the
same, except that a dot finds a method of the value first, which is why the template writes
`enum['items']` rather than `enum.items` (that would be the `items()` method every mapping has,
as in Jinja2).

Specialize `TypeReflection` as above, with its qualified name, or inside `namespace jinja2 { ... }`.
Do not write `namespace jinja2::v2`: the version namespace is an implementation detail of the ABI.

## Containers and ownership

`Reflect` turns a `std::vector` or a `std::set` into a list, a `std::string` or
`std::string_view` (and their wide forms) into a string, numbers and `bool` into themselves, and a
pointer or `std::shared_ptr` into what it points to, as long as the element type can itself be
reflected. A struct goes through its `TypeReflection`. For a map, build a `jinja2::ValuesMap`; for
any other type, specialize `jinja2::Reflector` (as the JSON bindings below do) or wrap it in a
`jinja2::GenericList` or `jinja2::GenericMap`.

Who owns the data depends on the argument, so that the template never reads freed memory by
accident:

| Argument | The value |
|:---------|:----------|
| a non-const lvalue: `Reflect(names)` | holds a copy of `names` |
| a const reference or `std::as_const`: `Reflect(std::as_const(names))` | borrows `names`, which must outlive every render that uses the value |
| a pointer: `Reflect(&names)` | borrows, like a const reference |
| an rvalue: `Reflect(std::move(names))` | takes `names` over |
| a `std::shared_ptr` | shares the object |

A template cannot change the data it was passed. A method such as `append`, called on a
reflected list, changes a copy that belongs to the render, so two renders never see each other's
changes and the C++ object stays as it was:

```cpp
#include <jinja2cpp/reflected_value.h>
#include <jinja2cpp/template.h>

#include <iostream>
#include <set>
#include <string>
#include <utility>
#include <vector>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("{{ names|map('upper')|join(' ') }}; tags {{ tags }}; "
                           "{{ names.append('eve') }} {{ names }}");
    if (!loaded)
        return 1;

    std::vector<std::string> names{"ann", "bob"};
    std::set<int> tags{3, 1, 2};
    jinja2::ValuesMap params{
        {"names", jinja2::Reflect(std::as_const(names))}, // borrowed: names must outlive the render
        {"tags", jinja2::Reflect(tags)},                  // copied
    };
    std::cout << tpl.RenderAsString(params).value() << '\n';
    std::cout << "names still has " << names.size() << " items\n";
}
```

prints

```text
ANN BOB; tags [1, 2, 3]; None ['ann', 'bob', 'eve']
names still has 2 items
```

`append` returns `None`, as in Python, which the template prints before the list.

## JSON documents

The JSON bindings are package components: link `jinja2cpp::nlohmann_json` (with
`find_package(jinja2cpp COMPONENTS nlohmann_json)`) or `jinja2cpp::boost_json`, include the
binding's header, and `Reflect` takes a document. Objects become dicts in the document's key
order, arrays become lists.

```cpp
#include <jinja2cpp/binding/nlohmann_json.h>
#include <jinja2cpp/template.h>

#include <nlohmann/json.hpp>

#include <iostream>

int main()
{
    jinja2::Template tpl;
    auto loaded = tpl.Load("{% for name, cfg in services.items() %}{{ name }}: port {{ cfg.port }}"
                           "{{ ' (debug)' if cfg.debug }}{{ ', ' if not loop.last }}{% endfor %}");
    if (!loaded)
        return 1;

    auto services = nlohmann::json::parse(R"({"web": {"port": 8080, "debug": true}, "db": {"port": 5432}})");
    std::cout << tpl.RenderAsString({{"services", jinja2::Reflect(services)}}).value() << '\n';
}
```

prints

```text
db: port 5432, web: port 8080 (debug)
```

`nlohmann::json` keeps object keys sorted, so `db` comes first; `nlohmann::ordered_json` keeps
them in the order of the document. A document passed as a non-const lvalue is copied, as other
values are; pass `std::as_const(doc)` to read a large document in place.

## Objects with behaviour

`TypeReflection` exposes fields. A C++ object that also has methods the template calls, or that
computes its attributes on demand, implements `jinja2::IHostObject` (`jinja2cpp/host_object.h`)
instead. Functions on their own are passed as [user-defined callables](ud_callables.html).
{% endraw %}
