// The "Request a demo" pop-up. Without JavaScript the buttons stay ordinary email links.
(() => {
  const dialog = document.getElementById('demo');
  if (!dialog || !dialog.showModal) return;
  const form = dialog.querySelector('form');
  const done = dialog.querySelector('.demo-done');
  const send = form.querySelector('.demo-go');
  const failed = form.querySelector('.demo-failed');
  const hint = form.querySelector('.demo-hint');
  const PERSONAL = /@(gmail|yahoo|hotmail|outlook|live|icloud|me|aol|proton|protonmail)\.[a-z.]+$/i;
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const part = (d, o) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(d);
  const clock = (t) => { const [h, m] = t.split(':'); return `${h - 12}:${m} PM`; };

  const pill = (name, value, html, checked) => {
    const label = document.createElement('label');
    label.className = 'demo-chip';
    label.innerHTML = `<input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span>${html}</span>`;
    return label;
  };

  // The next five weekdays after today, counted in Pacific time (where the demos are given).
  function fill() {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
    const days = form.querySelector('.demo-days');
    days.textContent = '';
    for (let d = new Date(`${today}T00:00:00Z`), n = 0; n < 5;) {
      d = new Date(d.getTime() + 86400000);
      if (d.getUTCDay() % 6 === 0) continue;
      days.append(pill('day', d.toISOString().slice(0, 10), `${part(d, { weekday: 'short' })}<b>${d.getUTCDate()}</b>${part(d, { month: 'short' })}`, n++ === 0));
    }
    const times = form.querySelector('.demo-times');
    times.textContent = '';
    ['15:00', '15:30', '16:00', '16:30', '17:00', '17:30'].forEach((t, i) => times.append(pill('time', t, clock(t), i === 0)));
  }

  const check = (input, ok, message) => {
    input.closest('.demo-field').classList.toggle('bad', !ok);
    input.setAttribute('aria-invalid', String(!ok));
    const error = form.querySelector(`[data-for="${input.name}"]`);
    error.textContent = ok ? '' : message;
    return ok;
  };

  document.querySelectorAll('[data-demo]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    if (!done.hidden) form.reset();
    done.hidden = true;
    form.hidden = false;
    failed.textContent = '';
    fill();
    dialog.showModal();
  }));
  dialog.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  form.addEventListener('input', (e) => {
    if (e.target.type !== 'radio') check(e.target, true, '');
    if (e.target.name === 'workEmail') hint.hidden = true;
  });
  form.workEmail.addEventListener('blur', () => { hint.hidden = !PERSONAL.test(form.workEmail.value.trim()); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const nameOk = check(form.elements.name, data.name.trim() !== '', 'Enter your name');
    const emailOk = check(form.workEmail, EMAIL.test(data.workEmail.trim()), 'Enter a valid email');
    if (!nameOk || !emailOk) return void (nameOk ? form.workEmail : form.elements.name).focus();
    failed.textContent = '';
    send.disabled = true;
    send.textContent = 'Sending…';
    try {
      const res = await fetch(dialog.dataset.endpoint, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data),
        signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined,
      });
      if (!res.ok) throw new Error(String(res.status));
      const day = part(new Date(`${data.day}T00:00:00Z`), { weekday: 'long', month: 'long', day: 'numeric' });
      done.querySelector('.demo-when').textContent = `${day}, ${clock(data.time)} Pacific.`;
      form.hidden = true;
      done.hidden = false;
      done.querySelector('button').focus();
    } catch {
      failed.textContent = "Couldn't send. Try again, or email hello@medument.com.";
    } finally {
      send.disabled = false;
      send.textContent = 'Request demo';
    }
  });
})();
