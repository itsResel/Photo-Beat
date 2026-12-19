/* Photo Beat – kleine Helfer, ohne Bibliotheken */
(() => {
  /* Neue Seite immer oben beginnen (außer bei Sprungmarken) */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const toTop = () => {
    if (location.hash) return;
    scrollTo(0, 0);
    // falls die Seite in einem Rahmen läuft (z. B. Vorschau), auch den äußeren Bereich nach oben holen
    try { document.documentElement.scrollIntoView({ block: 'start', behavior: 'instant' }); } catch {}
  };
  toTop();
  addEventListener('pageshow', toTop);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Header: schwarz beim Scrollen, Mobilmenü */
  const header = document.querySelector('[data-header]');
  const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 40);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.querySelector('[data-nav-toggle]');
  const nav = document.getElementById('hauptmenue');
  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open);
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
  });
  nav?.addEventListener('click', e => { if (e.target.closest('a')) toggle?.click(); });

  /* Seitenleiste „Weitere Informationen“ */
  const side = document.querySelector('[data-side]');
  const sideBtn = document.querySelector('[data-side-toggle]');
  const setSide = open => {
    if (open) { side.hidden = false; requestAnimationFrame(() => side.classList.add('is-open')); }
    else { side.classList.remove('is-open'); setTimeout(() => { side.hidden = true; }, 350); }
    sideBtn.setAttribute('aria-expanded', open);
  };
  sideBtn?.addEventListener('click', () => setSide(!side.classList.contains('is-open')));
  side?.querySelector('[data-side-close]').addEventListener('click', () => setSide(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && side?.classList.contains('is-open')) setSide(false); });

  /* Hero-Slider */
  const slider = document.querySelector('[data-slider]');
  if (slider) {
    const slides = [...slider.querySelectorAll('.slide')];
    const dots = [...slider.querySelectorAll('[data-slide]')];
    let i = 0, timer;
    const show = n => {
      slides[i].classList.remove('is-active'); dots[i]?.removeAttribute('aria-selected');
      i = (n + slides.length) % slides.length;
      const img = slides[i].querySelector('img'); img.loading = 'eager';
      slides[i].classList.add('is-active'); dots[i]?.setAttribute('aria-selected', 'true');
      // nächstes Bild schon vorladen
      const nxt = slides[(i + 1) % slides.length].querySelector('img'); nxt.loading = 'eager';
    };
    const start = () => { if (!reduce) timer = setInterval(() => show(i + 1), 6000); };
    dots.forEach((d, n) => d.addEventListener('click', () => { clearInterval(timer); show(n); start(); }));
    start();
  }

  /* Einblenden + Zähler */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      e.target.querySelectorAll('[data-count-to]').forEach(count);
      io.unobserve(e.target);
    });
  }, { threshold: .3 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  function count(el) {
    const to = +el.dataset.countTo, from = +el.dataset.countFrom || 0, dur = reduce ? 0 : (+el.dataset.dur || 3000);
    const fmt = n => Math.round(n).toLocaleString('de-DE');
    const t0 = performance.now();
    const step = t => {
      const p = dur ? Math.min((t - t0) / dur, 1) : 1;
      el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* Karussells: sanft weiterblättern */
  document.querySelectorAll('[data-autoplay]').forEach(c => {
    if (reduce) return;
    let paused = false;
    c.addEventListener('pointerenter', () => paused = true);
    c.addEventListener('pointerleave', () => paused = false);
    setInterval(() => {
      if (paused || document.hidden) return;
      const step = c.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(c).columnGap || 0);
      const end = c.scrollLeft + c.clientWidth >= c.scrollWidth - 5;
      c.scrollTo({ left: end ? 0 : c.scrollLeft + step, behavior: 'smooth' });
    }, 4000);
  });

  /* YouTube erst nach Klick laden (Datenschutz) */
  document.querySelectorAll('[data-yt]').forEach(box => {
    box.querySelector('button').addEventListener('click', () => {
      box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${box.dataset.yt}?autoplay=1" title="YouTube-Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    });
  });

  /* FAQ: weich auf- und zuklappen */
  document.querySelectorAll('.el-acc details').forEach(d => {
    const sum = d.querySelector('summary'), body = d.querySelector('.acc-body');
    sum.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (d.dataset.anim) return;
      d.dataset.anim = 1;
      if (!d.open) {
        d.open = true;
        const h = body.scrollHeight;
        body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' })
          .onfinish = () => delete d.dataset.anim;
      } else {
        body.animate([{ height: body.scrollHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'ease-in' })
          .onfinish = () => { d.open = false; delete d.dataset.anim; };
      }
    });
  });

  /* Footer: immer das aktuelle Jahr */
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  /* Lightbox */
  const lb = document.querySelector('[data-lightbox]');
  if (lb) {
    const img = lb.querySelector('img');
    let group = [], idx = 0, last;
    const open = (links, n) => { group = links; last = document.activeElement; go(n); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('[data-lb-close]').focus(); };
    const go = n => { idx = (n + group.length) % group.length; img.src = group[idx].href; };
    const close = () => { lb.hidden = true; img.removeAttribute('src'); document.body.style.overflow = ''; last?.focus(); };
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-lb]');
      if (!a) return;
      e.preventDefault();
      const links = [...(a.closest('[data-gallery]') || document).querySelectorAll('[data-lb]')];
      open(links, links.indexOf(a));
    });
    lb.querySelector('[data-lb-close]').onclick = close;
    lb.querySelector('[data-lb-prev]').onclick = () => go(idx - 1);
    lb.querySelector('[data-lb-next]').onclick = () => go(idx + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') go(idx - 1);
      if (e.key === 'ArrowRight') go(idx + 1);
    });
  }

  /* Formular per fetch senden (funktioniert mit Netlify Forms oder einem Formular-Dienst) */
  /* Spamschutz: Aufgabe vom Server holen und im Hintergrund lösen (SHA-256, ohne externen Dienst) */
  const sha256hex = async str => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)))]
    .map(b => b.toString(16).padStart(2, '0')).join('');
  async function solvePow(form) {
    const box = form.querySelector('[data-pow]');
    if (!box) return true;
    if (box._done) return box._done;
    const text = box.querySelector('.pow-text');
    box.classList.add('is-busy'); text.textContent = 'Spamschutz wird geprüft …';
    box._done = (async () => {
      try {
        const res = await fetch(form.action + '?aufgabe=1', { headers: { Accept: 'application/json' }, cache: 'no-store' });
        const t = await res.json();
        for (let n = 0; n <= t.maxnumber; n++) {
          if (await sha256hex(t.salt + n) === t.challenge) {
            const set = (k, v) => form.querySelector(`[name=${k}]`).value = v;
            set('pow_salt', t.salt); set('pow_challenge', t.challenge); set('pow_signature', t.signature); set('pow_number', n);
            box.classList.remove('is-busy'); box.classList.add('is-ok'); text.textContent = 'Spamschutz bestätigt';
            return true;
          }
        }
        throw new Error('nicht gelöst');
      } catch {
        box.classList.remove('is-busy'); box.classList.add('is-err');
        text.textContent = 'Spamschutz konnte nicht geladen werden. Bitte Seite neu laden.';
        box._done = null;
        return false;
      }
    })();
    return box._done;
  }

  document.querySelectorAll('[data-form]').forEach(form => {
    form.addEventListener('focusin', () => solvePow(form), { once: true });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const status = form.querySelector('.form-status');
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true; status.className = 'form-status'; status.textContent = 'Wird gesendet …';
      if (!(await solvePow(form))) { btn.disabled = false; status.textContent = ''; return; }
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Accept': 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(form)).toString()
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          status.classList.add('err');
          status.textContent = data.message || 'Das hat leider nicht geklappt.';
          if (res.status >= 500 || !data.message) status.innerHTML += ' Schreib mir gern direkt an <a href="mailto:info@photo-beat.de">info@photo-beat.de</a>.';
          return;
        }
        form.reset();
        status.classList.add('ok'); status.textContent = data.message || 'Danke! Deine Nachricht ist angekommen – ich melde mich bald.';
      } catch {
        status.classList.add('err');
        status.innerHTML = 'Das hat leider nicht geklappt. Schreib mir gern direkt an <a href="mailto:info@photo-beat.de">info@photo-beat.de</a>.';
      } finally { btn.disabled = false; }
    });
  });
})();
