// The "Know more" windows, their tabs, and pictures that enlarge on a click.
(() => {
const root = document.documentElement, big = document.getElementById('big');
const show = d => { d.showModal(); root.style.overflow = 'hidden'; };
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { const d = document.getElementById(b.dataset.open); show(d); d.querySelector('.body').scrollTop = 0; }));
document.querySelectorAll('dialog').forEach(d => {
  d.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) root.style.overflow = ''; });
  d.addEventListener('click', e => { if (e.target == d || e.target.closest('.x') || d == big) d.close(); });
});
document.querySelectorAll('.tabs').forEach(t => {
  const all = [...t.children], win = t.parentElement;
  const pick = b => { all.forEach(x => { const on = x == b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; }); win.querySelector('.body').scrollTop = 0; };
  all.forEach((b, i) => { b.tabIndex = i ? -1 : 0; b.addEventListener('click', () => pick(b)); });
  t.addEventListener('keydown', e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; const b = all[(all.indexOf(document.activeElement) + s + all.length) % all.length]; pick(b); b.focus(); });
});
document.querySelectorAll('.zoom').forEach(b => b.addEventListener('click', () => {
  const s = b.querySelector('img'), i = big.querySelector('img'); i.src = s.src; i.alt = s.alt; i.style.width = s.src.endsWith('.svg') ? '1200px' : '';
  big.querySelector('p').textContent = b.nextElementSibling.textContent; show(big);
}));
})();
