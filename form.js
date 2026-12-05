(() => {
  const WORKER_URL = (window.ADVENAR_WORKER_URL || '').replace(/\/+$/, '');
  const form = document.getElementById('audit-form');
  const status = document.getElementById('form-status');
  const btn = form && form.querySelector('button[type=submit]');
  const REACH = '<a href="tel:+18777110006">call 877-711-0006</a> or <a href="mailto:liam@advenarhq.com">email liam@advenarhq.com</a>';
  const FALLBACK = 'Something broke on my end. Please ' + REACH + ' and I\'ll set up your growth audit.';
  function say(html) { status.innerHTML = html; } // static strings only, never user input
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!WORKER_URL) { say(FALLBACK); return; }
    const data = Object.fromEntries(new FormData(form));
    btn.disabled = true; say('Sending...');
    try {
      const r = await fetch(WORKER_URL + '/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        form.reset();
        say('Got it. I\'ll reach out to set a time.');
      } else if (r.status === 429) {
        say('You\'ve sent a few requests today. Please ' + REACH + ' and I\'ll set up your growth audit.');
      } else if (r.status === 400) {
        const msg = { name: 'Add your name.', business: 'Add your business name.', phone: 'Check that phone number.', website: 'That website looks too long.', trade: 'Add your type of business.' }[j.error];
        if (msg) status.textContent = msg; else say(FALLBACK);
      } else say(FALLBACK);
    } catch { say(FALLBACK); }
    finally { btn.disabled = false; }
  });
})();

/* ---- Booking form field messages (display only; submit code above is unchanged) ---- */
(() => {
  const form = document.getElementById('audit-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const MSG = { name: 'Add your name.', business: 'Add your company name.', phone: 'Add a cell phone number.', trade: 'Add your type of business.' };
  function clear(field) {
    field.classList.remove('bad');
    const e = field.querySelector('.err'); if (e) e.remove();
    const i = field.querySelector('input'); if (i) i.removeAttribute('aria-invalid');
  }
  form.addEventListener('invalid', ev => {
    ev.preventDefault(); // replace the browser bubble with an inline message
    const input = ev.target, field = input.closest('.field');
    if (!field) return;
    clear(field);
    const p = document.createElement('p');
    p.className = 'err'; p.id = input.id + '-err'; p.textContent = MSG[input.name] || 'Check this field.';
    field.appendChild(p);
    field.classList.add('bad');
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', p.id);
    if (!form.querySelector('.bad.first')) { field.classList.add('first'); input.focus(); }
  }, true);
  form.addEventListener('input', ev => { const f = ev.target.closest('.field'); if (f) clear(f); });
  form.addEventListener('submit', () => form.querySelectorAll('.first').forEach(f => f.classList.remove('first')), true);
  form.querySelector('button[type=submit]').addEventListener('click', () => form.querySelectorAll('.first').forEach(f => f.classList.remove('first')));
  new MutationObserver(() => {
    const t = status.textContent;
    status.classList.toggle('ok', /^Got it/.test(t));
    status.classList.toggle('fail', /broke|a few requests|Check that|Add your|too long/.test(t));
  }).observe(status, { childList: true, characterData: true, subtree: true });
})();

/* ---- Timed pop-up: once per session, never in or past the form ---- */
(() => {
  const pop = document.getElementById('audit-pop');
  const book = document.getElementById('book');
  const form = document.getElementById('audit-form');
  const status = document.getElementById('form-status');
  if (!pop || !book || !form) return;
  const panel = pop.querySelector('.pop-panel');
  const KEY = 'advenar_pop';
  const store = {
    get() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { sessionStorage.setItem(KEY, v); } catch (e) {} }
  };
  if (store.get()) return; // shown, dismissed or submitted already this session
  let blocked = false, shown = false, timer = null, lastFocus = null;
  const DELAY = 30000, SCROLL = 0.6;
  const inert = () => document.querySelectorAll('header.top, main, footer');

  function inOrPastBook() { return book.getBoundingClientRect().top < window.innerHeight; }
  function stop() { blocked = true; clearTimeout(timer); removeEventListener('scroll', onScroll); }
  function onScroll() {
    if (inOrPastBook()) { stop(); return; }
    const d = document.documentElement;
    if ((window.scrollY + window.innerHeight) / d.scrollHeight >= SCROLL) tryShow();
  }
  function tryShow() {
    if (shown || blocked) return;
    if (document.hidden) { document.addEventListener('visibilitychange', tryShow, { once: true }); return; }
    if (inOrPastBook() || form.contains(document.activeElement) || Array.from(form.elements).some(el => el.type !== 'checkbox' && el.type !== 'submit' && el.value)) { stop(); return; }
    open();
  }
  function open() {
    shown = true; stop(); store.set('shown');
    lastFocus = document.activeElement;
    pop.hidden = false; pop.classList.add('is-in');
    document.documentElement.classList.add('pop-lock');
    inert().forEach(n => n.setAttribute('inert', ''));
    panel.focus();
  }
  function close() {
    pop.hidden = true; pop.classList.remove('is-in');
    document.documentElement.classList.remove('pop-lock');
    inert().forEach(n => n.removeAttribute('inert'));
    store.set('dismissed');
  }
  function focusables() { return Array.from(panel.querySelectorAll('button')); }
  pop.addEventListener('click', e => { if (e.target.closest('[data-pop-close]')) { close(); if (lastFocus && document.contains(lastFocus) && lastFocus !== document.body && lastFocus.focus) lastFocus.focus(); } });
  document.addEventListener('keydown', e => {
    if (pop.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); if (lastFocus && document.contains(lastFocus) && lastFocus !== document.body && lastFocus.focus) lastFocus.focus(); return; }
    if (e.key === 'Tab') {
      const f = focusables(); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.getElementById('pop-go').addEventListener('click', () => {
    close();
    const first = document.getElementById('f-name');
    book.scrollIntoView();
    if (first) first.focus({ preventScroll: true });
  });
  form.addEventListener('focusin', stop);
  form.addEventListener('input', stop);
  new MutationObserver(() => { if (/^Got it/.test(status.textContent)) { store.set('submitted'); stop(); } }).observe(status, { childList: true, characterData: true, subtree: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  timer = setTimeout(tryShow, DELAY);
})();
