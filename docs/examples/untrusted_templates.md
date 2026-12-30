---
layout: prev_next_page
title: Templates your users write
parent: Examples
nav_order: 4
---
{% raw %}
# Templates your users write

Letting customers edit their own mail or page templates means running their programs. A template
reaches only the values, functions and loaders you give it. `UntrustedSettings()` also switches on
HTML escaping and limits on the work, the output and the memory of a render. A template that
passes a limit gets an error, and your program goes on:

```cpp
#include <jinja2cpp/template.h>
#include <jinja2cpp/template_env.h>

#include <chrono>
#include <iostream>
#include <string>

int main()
{
    jinja2::TemplateEnv env;
    env.SetSettings(jinja2::UntrustedSettings()); // limits and HTML escaping on
    auto& limits = env.GetSettings().limits;
    limits.maxTemplateSize = 64 * 1024; // characters of source
    limits.maxRenderTime = std::chrono::seconds(5);

    const auto show = [&env](const std::string& source) {
        jinja2::Template tpl(&env);
        const auto loaded = tpl.Load(source, "customer.j2");
        if (!loaded)
        {
            std::cout << "does not load: " << loaded.error().ToString() << '\n';
            return;
        }
        const auto text = tpl.RenderAsString({ { "name", "<b>Ann</b>" } });
        if (text)
        {
            std::cout << *text << '\n';
        }
        else
        {
            std::cout << "stopped: " << text.error().ToString() << '\n';
        }
    };

    show("Hello, {{ name }}!");
    show("{% for i in range(10**9) %}x{% endfor %}");
    show("{% for i in range(99999) %}{% for j in range(99999) %}{% endfor %}{% endfor %}");
    show("{{ 'x' * 10**9 }}");
    show("{% include '/etc/passwd' %}");
}
```

```text
Hello, &lt;b&gt;Ann&lt;/b&gt;!
stopped: customer.j2:1:1: error: Resource limit exceeded: range() of 1000000000 items is longer than 100000
{% for i in range(10**9) %}x{% endfor %}
^-------
stopped: customer.j2:1:28: error: Resource limit exceeded: the render took more than 10000000 step(s)
{% for i in range(99999) %}{% for j in range(99999) %}{% endfor %}{% endfor %}
                        ---^-------
stopped: customer.j2:1:1: error: Resource limit exceeded: a repeated string of length 1000000000 is longer than 1048576
{{ 'x' * 10**9 }}
^-------
stopped: customer.j2:1:1: error: Template(s) not found: /etc/passwd
{% include '/etc/passwd' %}
^-------
```

This environment has no loader, so no name leads to a file. To let templates include each other,
use `ConfinedFileSystem`, which never leaves its folder, not even through a link.

The time limit is checked between steps, so one long step can overrun it. When templates may be
hostile, also run the renders in a process of their own with a memory limit, one for each tenant.
[The trust model](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/security.md) says exactly what the library promises and what stays with
you, and [Error reporting](../usage/error_reporting.html) shows how to read an error in code.
{% endraw %}
