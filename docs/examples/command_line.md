---
layout: prev_next_page
title: On the command line
parent: Examples
nav_order: 5
---
{% raw %}
# On the command line

The `jinja2cpp` tool renders and checks templates without a program around them. Build the library
with `-DJINJA2CPP_BUILD_CLI=ON`, and find the tool in `tools/cli/` of the build directory.

## Configuration files

The data is a YAML or JSON file, and `--set` adds or replaces a value:

```sh
cat > nginx.conf.j2 <<'END'
{% for site in sites -%}
server {
    listen {{ port }};
    server_name {{ site.name }};
}
{% endfor %}
END
cat > sites.yaml <<'END'
sites:
  - name: example.com
  - name: docs.example.com
END
jinja2cpp render nginx.conf.j2 --data sites.yaml --set port=8080
```

```text
server {
    listen 8080;
    server_name example.com;
}
server {
    listen 8080;
    server_name docs.example.com;
}
```

`-o nginx.conf` writes a file, but only once the whole render has succeeded. `--strict` makes a
missing variable an error, and `--untrusted` turns on the limits for templates you did not write.

## Checking templates in CI

`check` finds syntax errors, unknown filters, variables nobody passes and missing includes. It
exits with 1 when there is an error:

```sh
cat > mail.j2 <<'END'
Dear {{ user.name | capitalise }},
your order {{ order_id }} is on its way.
END
jinja2cpp check mail.j2 --var user || echo "exit status $?"
```

```text
mail.j2:1:21: error: No filter named 'capitalise'.
exit status 1
```

`--format json` prints the same for an editor or a script.

## A look at a chat template

`--chat` renders a model's chat template with a list of messages:

```sh
cat > chat.jinja <<'END'
{% for message in messages %}<|{{ message.role }}|>
{{ message.content }}
{% endfor %}{% if add_generation_prompt %}<|assistant|>
{% endif %}
END
echo '[{"role": "user", "content": "What is a torii?"}]' > messages.json
jinja2cpp render chat.jinja --chat messages.json --add-generation-prompt
```

```text
<|user|>
What is a torii?
<|assistant|>
```

All options are in the library's [description of the tool](https://github.com/jinja2cpp/Jinja2Cpp/blob/master/docs/cli.md).
{% endraw %}
