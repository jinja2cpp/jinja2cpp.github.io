---
layout: prev_next_page
title: From Python
parent: Examples
nav_order: 2
---
{% raw %}
# From Python

The Python module has Jinja2's API, so for most code the import is the only line that changes. The
C++ engine loads and renders the templates; [the comparison page](../comparison/) has the measured
speed.

The module needs CPython 3.12 or later. Until 2.0 is released there is no package to download, so
pip builds it from source:

```sh
pip install git+https://github.com/jinja2cpp/Jinja2Cpp
```

## The same templates and objects

```python
import jinja2cpp as jinja2

env = jinja2.Environment(
    loader=jinja2.DictLoader({
        "base.html": "<title>{% block title %}Shop{% endblock %}</title>",
        "order.html": (
            "{% extends 'base.html' %}"
            "{% block title %}{{ super() }}: {{ order.items | map(attribute='name') | join(', ') }}{% endblock %}"
        ),
    }),
    autoescape=True,
)


class Item:
    def __init__(self, name):
        self.name = name


class Order:
    items = [Item("tea"), Item("<cake>")]


print(env.get_template("order.html").render(order=Order()))

try:
    env.from_string("Dear {{ name }},\ntotal: {{ order.total( }}")
except jinja2.TemplateSyntaxError as error:
    print(f"The template has an error in line {error.lineno}")
```

```text
<title>Shop: tea, &lt;cake&gt;</title>
The template has an error in line 2
```

Your Python objects, functions and loaders are used as they are. What the engine does not do, such
as a custom extension or async rendering, goes to the real Jinja2 when it is installed;
`fallback="never"` makes that an error instead.

## A model's chat template

`chat_template_environment` is the environment `transformers` uses for chat templates:

```python
from jinja2cpp.integrations.transformers import chat_template_environment

env = chat_template_environment()
template = env.from_string("""\
{% if tools %}
<|im_start|>system
Tools: {{ tools | tojson }}<|im_end|>
{% endif %}
{% for message in messages %}
<|im_start|>{{ message.role }}
{{ message.content }}<|im_end|>
{% endfor %}
{% if add_generation_prompt %}
<|im_start|>assistant
{% endif %}""")

print(template.render(
    messages=[{"role": "user", "content": "Is it raining in Kyoto?"}],
    tools=[{"name": "get_weather", "parameters": {"city": "string"}}],
    add_generation_prompt=True,
))
```

```text
<|im_start|>system
Tools: [{"name": "get_weather", "parameters": {"city": "string"}}]<|im_end|>
<|im_start|>user
Is it raining in Kyoto?<|im_end|>
<|im_start|>assistant
```

To speed up code that already calls `apply_chat_template`, call
`jinja2cpp.integrations.transformers.patch()` once at the start. `transformers` then renders
its chat templates with Jinja2Cpp.

## The sandbox

`SandboxedEnvironment` and `ImmutableSandboxedEnvironment` work as Jinja2's do:

```python
from jinja2cpp.sandbox import SandboxedEnvironment, SecurityError

env = SandboxedEnvironment()
print(env.from_string("{{ 6 * 7 }}").render())
try:
    env.from_string("{{ x.__class__.__mro__ }}").render(x=1)
except SecurityError as error:
    print("refused:", error)
```

```text
42
refused: access to attribute '__class__' of 'int' object is unsafe.
```

The library's [Python page](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/python.md) lists what is supported and every known difference.
{% endraw %}
