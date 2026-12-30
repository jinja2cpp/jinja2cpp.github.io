---
layout: prev_next_page
title: From Go and C
parent: Examples
nav_order: 3
---
{% raw %}
# From Go and C

The C API is a shared library with a stable binary interface: opaque handles, and JSON for the
data. Any language that can call C can use it. Build and install it with

```sh
git clone https://github.com/jinja2cpp/Jinja2Cpp.git
cmake -S Jinja2Cpp -B build -DCMAKE_BUILD_TYPE=Release \
  -DJINJA2CPP_BUILD_C_API=ON -DJINJA2CPP_BUILD_TESTS=OFF
cmake --build build --parallel
cmake --install build --prefix "$HOME/jinja2cpp"
export PKG_CONFIG_PATH="$HOME/jinja2cpp/lib/pkgconfig"
```

## Go

The library has a Go package over the C API. Data goes in as anything `encoding/json` can write,
and a Go function can be a filter, a test, a global function or a loader:

```go
package main

import (
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/jinja2cpp/Jinja2Cpp/bindings/go"
)

func main() {
	// Untrusted: limits and HTML escaping are on
	env, err := jinja2cpp.NewEnv(jinja2cpp.Untrusted)
	if err != nil {
		log.Fatal(err)
	}
	defer env.Close()

	// A Go function becomes a filter
	err = env.AddFilter("initials", func(args []any, _ map[string]any) (any, error) {
		name, ok := args[0].(string)
		if !ok {
			return nil, errors.New("initials needs a string")
		}
		out := ""
		for _, word := range strings.Fields(name) {
			out += string([]rune(word)[:1])
		}
		return out, nil
	})
	if err != nil {
		log.Fatal(err)
	}

	tmpl, err := env.FromString("{% for user in users %}{{ user.name }} ({{ user.name | initials }})\n{% endfor %}", "users.html")
	if err != nil {
		log.Fatal(err)
	}
	defer tmpl.Close()

	type User struct {
		Name string `json:"name"`
	}
	out, err := tmpl.Render(map[string]any{"users": []User{{"Grace Hopper"}, {"<b>Eve</b>"}}})
	if err != nil {
		log.Fatal(err)
	}
	fmt.Print(out)

	// An error says where and why
	_, err = env.FromString("Dear {{ user.name", "mail.html")
	var failure *jinja2cpp.Error
	if errors.As(err, &failure) {
		fmt.Printf("%s, line %d, column %d, code %d\n", failure.File, failure.Line, failure.Column, failure.Code)
	}
}
```

```text
Grace Hopper (GH)
&lt;b&gt;Eve&lt;/b&gt; (&lt;)
mail.html, line 1, column 18, code 1006
```

The package is a sample without versions of its own, so point a `replace` line of your `go.mod`
at the `bindings/go` directory of a checkout. It needs Go 1.22 and is tested on Linux and macOS.
Its [README](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/bindings/go/README.md) also says what a binding for another language has to get
right.

## C

```c
#include <jinja2cpp/c/jinja2cpp_c.h>

#include <stdio.h>
#include <string.h>

int main(void)
{
    const char* source = "{% for host in hosts %}{{ loop.index }}. {{ host.name }}:{{ host.port }}\n{% endfor %}";
    const char* data = "{\"hosts\": [{\"name\": \"alpha\", \"port\": 80}, {\"name\": \"beta\", \"port\": 8080}]}";
    j2_env* env = NULL;
    j2_template* tmpl = NULL;
    j2_error* err = NULL;
    char* out = NULL;
    j2_status status = j2_env_new(J2_PRESET_UNTRUSTED, &env);

    if (status == J2_OK)
        status = j2_template_from_string(env, source, strlen(source), "hosts.txt", &tmpl, &err);
    if (status == J2_OK)
        status = j2_render_json(tmpl, data, strlen(data), &out, NULL, &err);

    if (status == J2_OK)
        fputs(out, stdout);
    else
        fprintf(stderr, "%s\n", j2_error_message(err));

    /* Each of these accepts NULL */
    j2_string_free(out);
    j2_error_free(err);
    j2_template_free(tmpl);
    j2_env_free(env);
    return status == J2_OK ? 0 : 1;
}
```

```text
1. alpha:80
2. beta:8080
```

Compile it with `cc hosts.c $(pkg-config --cflags --libs jinja2cpp-c)`. Functions, filters and
loaders are callbacks; the [header](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/include/jinja2cpp/c/jinja2cpp_c.h) documents each call.
{% endraw %}
