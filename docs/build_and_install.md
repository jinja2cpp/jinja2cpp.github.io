---
layout: default
title: Build and Install
nav_order: 4
description: "Building Jinja2Cpp 2.x, installing it and linking it from CMake, pkg-config or Conan"
---
{% raw %}
# Build and install
{: .no_toc }

## Table of contents
{: .no_toc .text-delta }

1. TOC
{:toc}

This page follows the library's
[README](https://github.com/jinja2cpp/Jinja2Cpp#build-and-install), which is checked by the
library's CI. 2.0 is not tagged yet, so the commands build the master branch.

## Requirements

- CMake 3.23 or newer, and Ninja or another CMake generator.
- A C++17 compiler. C++17, C++20 and C++23 are built and tested on every pull request with
  GCC 12 and 14, Clang 18 and 20 (Linux), Apple Clang (macOS 15 and 26) and MSVC 2022 (x64);
  C++26 is built as a forward-compatibility check. Version 1.x was the last to support C++14.

The CMake target requires `cxx_std_17` publicly, so CMake consumers get at least C++17
automatically. Others need `-std=c++17` (GCC up to 10, Clang up to 15) or `/std:c++17` (MSVC,
whose default is still C++14).

## Dependencies

The library depends on three libraries:

- [expected-lite](https://github.com/nonstd-lite/expected-lite), for `jinja2::Result`;
- [fmt](https://github.com/fmtlib/fmt);
- [fast_float](https://github.com/fastfloat/fast_float), header-only and used only while building.

Boost is no longer needed. It is used only by opt-in pieces: Boost.Multiprecision for the
`boost` big-integer backend, and Boost.JSON for the `boost_json` binding. The library's
[docs/dependencies.md](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/dependencies.md)
says why each is needed, and the install carries CycloneDX and SPDX SBOMs.

## Build and install

```sh
git clone https://github.com/jinja2cpp/Jinja2Cpp.git
cmake -S Jinja2Cpp -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DJINJA2CPP_BUILD_TESTS=OFF
cmake --build build --parallel
cmake --install build --prefix <install folder>
```

In the default `internal` dependencies mode the build downloads the pinned versions of
expected-lite, fmt and fast_float and installs fmt and expected-lite next to the library.
`-DJINJA2CPP_DEPS_MODE=external` takes them from `CMAKE_PREFIX_PATH` instead. Leave out
`-DJINJA2CPP_BUILD_TESTS=OFF` to build the tests (`ctest --test-dir build`), which also fetches
GoogleTest and nlohmann/json. A release source archive builds the same way without Git.

The install contains the license (MPL-2.0) and the notices of the third-party code the library
carries, in `share/doc/Jinja2Cpp/`.

## Using the installed library

### With CMake

Point `CMAKE_PREFIX_PATH` (or `jinja2cpp_DIR`) at the install folder and link the namespaced
target:

```cmake
find_package(jinja2cpp 2 REQUIRED)
target_link_libraries(my_app PRIVATE jinja2cpp::jinja2cpp)
```

The target carries what the library was built with: include directories, the C++17 floor,
`JINJA2CPP_LINK_AS_SHARED` for a shared build and, for a static build, the libraries it depends
on. The un-namespaced `jinja2cpp` target of 1.x still works.

The install layout changed in 2.0: the CMake package is in `lib/cmake/jinja2cpp` (was
`lib/jinja2cpp`), the static library in `lib` (was `lib/static`) and `jinja2cpp.pc` in
`lib/pkgconfig` (was `share/pkgconfig`).

### With pkg-config

```sh
c++ -std=c++17 main.cpp $(pkg-config --cflags --libs jinja2cpp)            # shared library
c++ -std=c++17 main.cpp $(pkg-config --static --cflags --libs jinja2cpp)   # static library
```

This site compiles its examples this way, against the commit named at the bottom of each page
that has examples.

### JSON bindings and big integers

The JSON bindings and the big-integer adapter are header-only components of the package, each
bringing its own library:

```cmake
find_package(nlohmann_json REQUIRED)
find_package(jinja2cpp 2 REQUIRED COMPONENTS nlohmann_json)
target_link_libraries(my_app PRIVATE jinja2cpp::jinja2cpp jinja2cpp::nlohmann_json)
```

The components are `nlohmann_json`, `boost_json` and `boost_multiprecision`; with pkg-config,
`jinja2cpp-nlohmann_json` and so on. Every component is installed. The RapidJSON binding of 1.x
is gone.

## Without installing: FetchContent

Add the source tree to your build and link the same target:

```cmake
include(FetchContent)
FetchContent_Declare(jinja2cpp GIT_REPOSITORY https://github.com/jinja2cpp/Jinja2Cpp.git GIT_TAG master) # a 2.x tag once released
set(JINJA2CPP_BUILD_TESTS OFF CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(jinja2cpp)
target_link_libraries(my_app PRIVATE jinja2cpp::jinja2cpp)
```

`add_subdirectory` of a checkout works the same way.

## Conan

ConanCenter's `jinja2cpp` package is 1.3.2 at most; a 2.0 package is not published yet. Until
then, Conan 2 can provide the dependencies while you build Jinja2Cpp from source:

```sh
conan profile detect   # once, if there is no default profile
conan install . -of .conan --build=missing -s compiler.cppstd=17 -s build_type=Release
cmake -S . -B build-conan -G Ninja -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_TOOLCHAIN_FILE=.conan/conan_toolchain.cmake -DJINJA2CPP_DEPS_MODE=conan-build
cmake --build build-conan --parallel
cmake --install build-conan --prefix <install folder>
```

Run it in the Jinja2Cpp checkout, then use the install as above.

## From C and other languages

`-DJINJA2CPP_BUILD_C_API=ON` also builds and installs a C API: the header
`jinja2cpp/c/jinja2cpp_c.h` (C89, opaque handles, JSON for data and for the arguments of
callbacks) and the shared library `jinja2cpp_c`, which has an ABI version of its own. Link the
component `jinja2cpp::c` (`find_package(jinja2cpp REQUIRED COMPONENTS c)`) or use
`pkg-config jinja2cpp-c`. The library has a sample binding for
[Go](https://github.com/jinja2cpp/Jinja2Cpp/tree/master/bindings/go).
[From Go and C](examples/go_and_c.html) and [From Python](examples/python.html) show programs.

## Build options

| Option | Default | |
|:-------|:--------|:--|
| `JINJA2CPP_BUILD_TESTS` | `ON` | build the tests |
| `JINJA2CPP_BUILD_SHARED` | `OFF` | build a shared library; its SONAME carries the ABI version (`libjinja2cpp.so.2`) |
| `JINJA2CPP_BUILD_C_API` | `OFF` | build the C API |
| `JINJA2CPP_DEPS_MODE` | `internal` | `internal` (download the pinned dependencies), `external` (find them), `conan-build` |
| `JINJA2CPP_WITH_BIGINT` | `none` | `boost`: exact integer arithmetic past `int64_t`, as in Python, with Boost.Multiprecision compiled in |
| `JINJA2CPP_WITH_UNICODE_NAMES` | `ON` | decode `\N{name}` escapes in string literals (about 450 KB of tables) |
| `JINJA2CPP_STRICT_WARNINGS` | `ON` | build with `-Wall -Werror` and the like |
| `JINJA2CPP_HARDENING` | `ON` | stack protector, `_FORTIFY_SOURCE` and control-flow protection, for the library only |
| `JINJA2CPP_CONTRACT_CHECKS` | `ON` (`FULL` in Debug) | the engine's own checks; a failed check fails the render with an error, it does not abort |
| `JINJA2CPP_MSVC_RUNTIME_TYPE` | `/MD` | the MSVC runtime: `/MD` or `/MT` |

The library's README lists all options, with their details.

## Versions and ABI

- The 1.x names that 2.0 could keep still compile, marked `[[deprecated]]`, and are removed in
  3.0. The library's [migration guide](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/MIGRATION.md)
  lists every change, and `scripts/jinja2cpp_migrate.py` renames them in your code.
- Everything is declared in `jinja2::v2`, an inline namespace: you write `jinja2::Value`, but a
  program compiled against 1.x headers fails to link with a 2.x library instead of misbehaving.
  Never write `v2` yourself, and include `<jinja2cpp/fwd.h>` to declare Jinja2Cpp types instead of
  declaring them by hand.
- Within 2.x, the shared library's SONAME changes whenever the ABI does. A static consumer
  rebuilds after a minor upgrade; patch releases keep the ABI.
{% endraw %}
