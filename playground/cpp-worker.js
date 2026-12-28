// Runs the Jinja2C++ module off the page's thread, so that a template that takes too long can be
// stopped by ending the worker (playground.js).
importScripts('wasm/jinja2cpp_playground.js');

// The .wasm file sits next to the script that loads it, not next to this worker
const ready = createJinja2Cpp({ locateFile: (file) => 'wasm/' + file }).then(
  (module) => { postMessage({ ready: true }); return module; },
  (error) => { postMessage({ failed: String(error) }); });

onmessage = async ({ data }) => {
  const module = await ready;
  try {
    const reply = module.ccall('jinja2cpp_playground_render', 'string', ['string'], [data.request]);
    postMessage({ id: data.id, result: JSON.parse(reply) });
  } catch (error) {
    // A trap or a JavaScript stack overflow leaves the module in an unknown state: the page starts another
    postMessage({ id: data.id, crashed: String(error) });
  }
};
