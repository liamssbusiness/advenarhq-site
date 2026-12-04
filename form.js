(() => {
  const WORKER_URL = (window.ADVENAR_WORKER_URL || '').replace(/\/+$/, ''); // set in index.html head in Task 6
  const form = document.getElementById('audit-form');
  const status = document.getElementById('form-status');
  const btn = form && form.querySelector('button[type=submit]');
  const REACH = '<a href="tel:+13237990663">call 323-799-0663</a> or <a href="mailto:advenarhq@gmail.com">email advenarhq@gmail.com</a>';
  const FALLBACK = 'Something broke on my end. Please ' + REACH + ' and I\'ll get your free call set up.';
  function say(html) { status.innerHTML = html; } // static strings only, never user input
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!WORKER_URL) { say(FALLBACK); return; }
    const data = Object.fromEntries(new FormData(form));
    const how = data.sms_consent ? 'text' : 'call'; // unchecked box: no texts, Liam calls instead
    btn.disabled = true; say('Sending...');
    try {
      const r = await fetch(WORKER_URL + '/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) {
        form.reset();
        say('Got it. I\'ll reach out to set a time for your free call.');
      } else if (r.status === 429) {
        say('You\'ve sent a few requests today. Please ' + REACH + ' and I\'ll get your free call set up.');
      } else if (r.status === 400) {
        const msg = { name: 'Add your name.', business: 'Add your business name.', phone: 'Check that phone number.', website: 'That website looks too long.', trade: 'Add your type of business.' }[j.error];
        if (msg) status.textContent = msg; else say(FALLBACK);
      } else say(FALLBACK);
    } catch { say(FALLBACK); }
    finally { btn.disabled = false; }
  });
})();
