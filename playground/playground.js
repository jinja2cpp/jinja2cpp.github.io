'use strict';
// The page of the playground: collects the request, sends it to the two workers and compares.
(() => {
  const EXAMPLES = {
    'A first template': {
      template: 'Hello, {{ name }}! You have {{ messages|length }} new messages.',
      context: { name: 'Ann', messages: ['Hi', 'Lunch?', 'Build is green'] },
    },
    'Template inheritance': {
      template: "{% extends 'layout.html' %}{% block title %}{{ title|upper }}{% endblock %}",
      context: { title: 'Hello' },
      templates: { 'layout.html': '<title>{% block title %}{% endblock %}</title>' },
    },
    'Loops and filters': {
      template: '{% for user in users|sort(attribute="name") %}\n{{ loop.index }}. {{ user.name|title }} ({{ user.langs|join(", ") }})\n{% endfor %}',
      context: { users: [{ name: 'linus', langs: ['c'] }, { name: 'ada', langs: ['ada', 'c++'] }] },
      options: { trimBlocks: true },
    },
    'Macros': {
      template: '{% macro field(name, type="text") -%}\n  <input name="{{ name }}" type="{{ type }}">\n{%- endmacro %}\n{{ field("user") }}\n{{ field("secret", type="password") }}',
      context: {},
    },
    'Values print as in Python': {
      template: '{{ flags }}\n{{ 7 / 2 }} {{ 7 // 2 }} {{ 2 ** 70 }}\n{{ "%.3f"|format(pi) }} {{ pi|round(2) }}',
      context: { flags: { debug: true, level: null, tags: ['a', 'b'] }, pi: 3.14159265 },
    },
  };
  const OPTIONS = ['autoescape', 'trimBlocks', 'lstripBlocks', 'strictUndefined'];
  const MAX_REQUEST = 1 << 20;
  const $ = (id) => document.getElementById('pg-' + id);

  // One worker at a time, started when first needed. A request that does not answer in time ends
  // the worker; the next one starts another.
  class Engine {
    constructor(script, timeout, show) {
      Object.assign(this, { script, timeout, show, worker: null, loaded: false, pending: null, next: 0, sent: 0 });
    }

    render(request) {
      this.pending = { id: ++this.next, request };
      if (!this.worker) this.start();
      else if (this.loaded && !this.sent) this.send();
    }

    start() {
      this.loaded = false;
      this.sent = 0;
      this.worker = new Worker(this.script);
      this.worker.onmessage = ({ data }) => this.receive(data);
      this.worker.onerror = (event) => this.fail(`The engine did not load (${event.message || this.script})`);
      this.show(null);
    }

    send() {
      const { id, request } = this.pending;
      this.sent = id;
      this.timer = setTimeout(() => this.restart(`Stopped after ${this.timeout / 1000} seconds`), this.timeout);
      this.worker.postMessage({ id, request });
    }

    receive(data) {
      if (data.failed) return this.fail(`The engine did not load (${data.failed})`);
      if (data.ready) {
        this.loaded = true;
        if (this.pending) this.send();
        return;
      }
      clearTimeout(this.timer);
      this.sent = 0;
      if (data.crashed) return this.restart(`The engine crashed: ${data.crashed}`, data.id);
      if (data.id === this.pending.id) this.show(data.result);
      else this.send();
    }

    // Reports why the request in flight got no answer; a newer one goes to a new worker
    restart(reason, id = this.sent) {
      this.stop();
      if (this.pending.id === id) this.show({ ok: false, error: reason });
      else this.start();
    }

    fail(reason) {
      this.stop();
      this.show({ ok: false, error: reason });
    }

    stop() {
      clearTimeout(this.timer);
      if (this.worker) this.worker.terminate();
      this.worker = null;
    }
  }

  const results = { cpp: null, python: null };
  const display = (id, result) => {
    const box = $(id);
    box.textContent = result ? (result.ok ? result.output : result.error) : 'Loading…';
    box.classList.toggle('pg-error', !!result && !result.ok);
    results[id] = result;
    compare();
  };
  const cpp = new Engine('cpp-worker.js', 5000, (result) => display('cpp', result));
  const python = new Engine('python-worker.js', 10000, (result) => display('python', result));
  // The page's address is /playground/ or /playground/index.html: the workers sit next to it
  if (!location.pathname.endsWith('/') && !location.pathname.endsWith('.html')) {
    cpp.script = 'playground/' + cpp.script;
    python.script = 'playground/' + python.script;
  }

  function compare() {
    const { cpp: a, python: b } = results;
    let text = '';
    if (a && b) {
      if (a.ok && b.ok && a.output === b.output) text = '✓ Same output.';
      else if (a.ok && b.ok) {
        const left = Array.from(a.output), right = Array.from(b.output);
        let i = 0;
        while (i < left.length && left[i] === right[i]) i += 1;
        text = `✗ Different output, first at character ${i + 1}.`;
      } else if (!a.ok && !b.ok) text = 'Both report an error; the wording may differ.';
      else text = `✗ Only ${a.ok ? 'Python Jinja2' : 'Jinja2Cpp'} reports an error.`;
    }
    $('verdict').textContent = text;
  }

  function templates() {
    const all = Object.create(null);
    for (const item of $('templates').children) {
      const name = item.querySelector('input').value.trim();
      if (name) all[name] = item.querySelector('textarea').value;
    }
    return all;
  }

  function addTemplate(name = '', source = '') {
    const item = document.createElement('div');
    const row = document.createElement('p');
    row.className = 'pg-row';
    const input = Object.assign(document.createElement('input'), { type: 'text', value: name, placeholder: 'name, such as layout.html', className: 'pg-name' });
    input.setAttribute('aria-label', 'Template name');
    const remove = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: 'Remove' });
    remove.onclick = () => { item.remove(); schedule(); };
    const area = Object.assign(document.createElement('textarea'), { rows: 5, spellcheck: false, value: source });
    area.setAttribute('aria-label', 'Template source');
    row.append(input, remove);
    item.append(row, area);
    $('templates').append(item);
  }

  function state() {
    const options = {};
    for (const name of OPTIONS) options[name] = $(name).checked;
    return { template: $('template').value, context: $('context').value, templates: templates(), options };
  }

  function load(saved) {
    $('template').value = String(saved.template ?? '');
    const context = saved.context ?? {};
    $('context').value = typeof context === 'string' ? context : JSON.stringify(context, null, 2);
    $('templates').textContent = '';
    for (const [name, source] of Object.entries(saved.templates ?? {})) addTemplate(name, String(source));
    for (const name of OPTIONS) $(name).checked = !!saved.options?.[name];
  }

  function render() {
    const current = state();
    const context = current.context.trim() || '{}';
    let parsed;
    try {
      parsed = JSON.parse(context);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('it must be an object, such as {"name": "World"}');
    } catch (error) {
      for (const id of ['cpp', 'python']) display(id, { ok: false, error: `Context: ${error.message}` });
      $('verdict').textContent = '';
      return;
    }
    // The context goes in as typed: parsing and writing it again here would round large integers
    // and turn 1.0 into 1
    const request = `{"template":${JSON.stringify(current.template)},"context":${context},` +
      `"templates":${JSON.stringify(current.templates)},"options":${JSON.stringify(current.options)}}`;
    if (request.length > MAX_REQUEST) {
      for (const id of ['cpp', 'python']) display(id, { ok: false, error: 'Too long for the playground' });
      return;
    }
    $('verdict').textContent = '';
    results.cpp = results.python = null;
    cpp.render(request);
    if ($('compare').checked) python.render(request);
  }

  let delay;
  const schedule = () => { clearTimeout(delay); delay = setTimeout(render, 300); };

  // A shared link carries the state after '#'. It never turns the Python comparison on: that
  // stays the reader's own choice
  const encode = (value) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const decode = (text) => JSON.parse(new TextDecoder().decode(
    Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));

  function fromAddress() {
    if (location.hash.length < 2 || ['#output', '#python-output'].includes(location.hash)) return false;
    try {
      load(decode(location.hash.slice(1)));
      return true;
    } catch {
      return false;
    }
  }

  for (const name of Object.keys(EXAMPLES)) $('example').append(new Option(name));
  $('example').onchange = () => {
    history.replaceState(null, '', location.pathname);
    load(EXAMPLES[$('example').value]);
    render();
  };
  $('add').onclick = () => addTemplate();
  $('share').onclick = async () => {
    history.replaceState(null, '', '#' + encode(state()));
    try {
      await navigator.clipboard.writeText(location.href);
      $('shared').textContent = 'Link copied.';
    } catch {
      $('shared').textContent = 'The link is in the address bar.';
    }
    setTimeout(() => { $('shared').textContent = ''; }, 3000);
  };
  $('compare').checked = false;
  $('compare').onchange = () => {
    $('python-box').hidden = !$('compare').checked;
    if ($('compare').checked) render();
    else python.stop();
  };
  const root = document.getElementById('playground');
  root.addEventListener('input', (event) => { if (event.target.id !== 'pg-example' && event.target.id !== 'pg-compare') schedule(); });
  window.addEventListener('hashchange', () => { if (fromAddress()) render(); });

  if (!fromAddress()) load(EXAMPLES[$('example').value]);
  render();
})();
