// Python Jinja2 under Pyodide, for the comparison. Everything comes from py/, which
// bin/build-playground fills; nothing is fetched from another host.
importScripts('py/pyodide.js');

const PROGRAM = `
import json
import jinja2
from jinja2.sandbox import SandboxedEnvironment

MAX_OUTPUT = 1 << 20

def render(text):
    request = json.loads(text)
    options = request["options"]
    templates = dict(request["templates"])
    templates["<template>"] = request["template"]
    env = SandboxedEnvironment(
        loader=jinja2.DictLoader(templates),
        autoescape=options["autoescape"],
        trim_blocks=options["trimBlocks"],
        lstrip_blocks=options["lstripBlocks"],
        undefined=jinja2.StrictUndefined if options["strictUndefined"] else jinja2.Undefined,
    )
    try:
        pieces = []
        size = 0
        for piece in env.get_template("<template>").generate(request["context"]):
            pieces.append(piece)
            size += len(piece)
            if size > MAX_OUTPUT:
                raise OverflowError("the output is longer than the playground shows")
        reply = {"ok": True, "output": "".join(pieces)}
    except jinja2.TemplateSyntaxError as e:
        reply = {"ok": False, "error": f"{e.name}:{e.lineno}: {type(e).__name__}: {e.message}"}
    except BaseException as e:
        reply = {"ok": False, "error": f"{type(e).__name__}: {e}"}
    return json.dumps(reply)
`;

async function start() {
  const pyodide = await loadPyodide({ indexURL: new URL('py/', location.href).href });
  const site = pyodide.runPython('import site; site.getsitepackages()[0]');
  for (const [file, format] of [['jinja2-3.1.6-py3-none-any.whl', 'wheel'], ['markupsafe.zip', 'zip']]) {
    const response = await fetch('py/' + file);
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    pyodide.unpackArchive(await response.arrayBuffer(), format, { extractDir: site });
  }
  pyodide.runPython(PROGRAM);
  postMessage({ ready: true });
  return pyodide.globals.get('render');
}

const ready = start().catch((error) => { postMessage({ failed: String(error) }); });

onmessage = async ({ data }) => {
  const render = await ready;
  try {
    postMessage({ id: data.id, result: JSON.parse(render(data.request)) });
  } catch (error) {
    postMessage({ id: data.id, crashed: String(error) });
  }
};
