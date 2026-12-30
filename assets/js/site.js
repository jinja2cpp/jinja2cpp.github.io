// The site's own behaviour. The search and the copy buttons are just-the-docs'.
(function () {
  // Theme button: names the theme it switches to
  const toggle = document.querySelector('.theme-toggle');
  function label() {
    const light = jtd.getTheme() === 'light';
    toggle.querySelector('span').textContent = light ? 'Dark' : 'Light';
    toggle.setAttribute('aria-label', light ? 'Dark theme' : 'Light theme');
    toggle.querySelector('.to-light').style.display = light ? 'none' : '';
    toggle.querySelector('.to-dark').style.display = light ? '' : 'none';
  }
  label();
  toggle.hidden = false;
  toggle.addEventListener('click', function () {
    const theme = jtd.getTheme() === 'light' ? 'dark' : 'light';
    jtd.setTheme(theme);
    try { localStorage.setItem('theme', theme); } catch (e) {}
    label();
  });

  // Menu button on narrow windows
  const top = document.querySelector('.top');
  const menu = document.querySelector('.menu-button');
  menu.addEventListener('click', function () {
    menu.setAttribute('aria-expanded', String(top.classList.toggle('open')));
  });

  // The version list closes on Escape and on a click elsewhere
  const version = document.querySelector('.version');
  document.addEventListener('click', function (e) {
    if (!version.contains(e.target)) version.open = false;
  });
  version.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      version.open = false;
      version.querySelector('summary').focus();
    }
  });

  // The headings of the page, in the right column
  const docs = document.querySelector('.docs');
  const list = docs && docs.querySelector('.page-toc ul');
  const headings = docs ? docs.querySelectorAll('main > h2[id]:not(.text-delta), main > .speed h2[id]') : [];
  if (headings.length > 1) {
    headings.forEach(function (heading) {
      const link = document.createElement('a');
      link.href = '#' + heading.id;
      link.textContent = heading.textContent.trim();
      const item = document.createElement('li');
      item.append(link);
      list.append(item);
    });
    docs.classList.add('has-toc');
  }
})();
