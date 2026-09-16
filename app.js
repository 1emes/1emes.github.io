const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
const root = document.documentElement;
const button = document.querySelector('.motion-toggle');
const cursor = document.querySelector('.cursor-label');
const curtain = document.querySelector('.section-transition');
const activeAnimations = new Set();
let paused = reduced.matches;
let navigationId = 0;
let navigationAnimations = [];
const slats = Array.from(curtain.querySelectorAll('.transition-slats i'));
const curtainTitle = curtain.querySelector(':scope > span');
const cancelNavigation = () => { navigationAnimations.forEach(a => a.cancel()); navigationAnimations = []; };
function animateSlats(opening) {
  if (!curtain.animate) return Promise.resolve();
  navigationAnimations = slats.map((slat, index) => slat.animate(
    opening ? [{ transform: 'rotateX(-92deg) scaleY(.8)' }, { transform: 'rotateX(0deg) scaleY(1.02)' }]
      : [{ transform: 'rotateX(0deg) scaleY(1.02)' }, { transform: 'rotateX(92deg) scaleY(.8)' }],
    { duration: opening ? 350 : 500, delay: index * 35, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }));
  return Promise.all(navigationAnimations.map(a => a.finished.catch(() => {})));
}

function animate(element, frames, options) {
  if (paused || typeof element.animate !== 'function') return Promise.resolve();
  const animation = element.animate(frames, options);
  activeAnimations.add(animation);
  return animation.finished.catch(() => {}).finally(() => activeAnimations.delete(animation));
}
function resetPointers() {
  document.querySelectorAll('.magnetic,.project-visual,.hero h1').forEach(el => {
    ['--mx','--my','--rx','--ry','--shine-x','--shine-y'].forEach(p => el.style.removeProperty(p));
  });
  cursor.style.opacity = '0';
}
function syncMotion() {
  root.classList.toggle('motion-paused', paused);
  button.setAttribute('aria-pressed', String(paused));
  button.setAttribute('aria-label', paused ? 'Ativar animações' : 'Pausar animações');
  button.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
  if (paused) {
    activeAnimations.forEach(a => a.cancel());
    cancelNavigation();
    resetPointers();
  }
  document.dispatchEvent(new CustomEvent('portfolio-motion', { detail: { paused } }));
}
button.addEventListener('click', () => { paused = !paused; syncMotion(); });
reduced.addEventListener('change', e => { paused = e.matches; syncMotion(); });
syncMotion();

// Letter entrances retain a single readable name for assistive technology.
document.querySelector('.hero h1').setAttribute('aria-label', 'Matheus Lemes');
document.querySelectorAll('.name-line > span:first-child').forEach((line, row) => {
  const text = line.textContent;
  line.replaceChildren(...Array.from(text, (letter, index) => {
    const span = document.createElement('span');
    span.className = 'name-letter' + (letter === '.' ? ' period' : '');
    span.textContent = letter;
    span.setAttribute('aria-hidden', 'true');
    animate(span, [{ transform: 'perspective(800px) translateY(85%) rotateX(-80deg) translateZ(-80px)', opacity: 0 }, { transform: 'perspective(800px) translateY(0) rotateX(0deg) translateZ(0)', opacity: 1 }],
      { duration: 800, delay: row * 160 + index * 38, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    return span;
  }));
});

// Reveal small groups in sequence; the HTML remains fully readable without JS.
const revealTargets = document.querySelectorAll('.section-heading,.project-card,.about-side,.about-copy h2,.about-copy > p,.stack,.contact-title,.contact-bottom,.section-label');
const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add('visible');
  revealObserver.unobserve(entry.target);
}), { threshold: .12 });
revealTargets.forEach(el => { el.classList.add('reveal'); revealObserver.observe(el); });
document.querySelectorAll('.project-card').forEach((el, i) => el.style.setProperty('--reveal-delay', i % 2 * 90 + 'ms'));

// Rolling labels work for pointer hover and keyboard focus, without duplicate announcements.
document.querySelectorAll('.text-link,.all-projects,.socials a').forEach(link => {
  const node = Array.from(link.childNodes).find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
  if (!node) return;
  const wrap = document.createElement('span');
  wrap.className = 'roll-label';
  const text = document.createElement('span'); text.textContent = node.textContent.trim();
  const clone = text.cloneNode(true); clone.setAttribute('aria-hidden', 'true');
  wrap.append(text, clone); node.replaceWith(wrap);
});

// In-page curtain transition. Modified clicks and external links stay native.
const navLinks = Array.from(document.querySelectorAll('.header nav a'));
function showSection(target, hash, keyboard) {
  target.scrollIntoView({ behavior: 'instant', block: 'start' });
  if (location.hash !== hash) history.pushState(null, '', hash);
  if (keyboard) {
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
}
document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', async event => {
  const hash = link.getAttribute('href');
  const target = document.getElementById(hash.slice(1));
  if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  const id = ++navigationId;
  cancelNavigation();
  const keyboard = event.detail === 0;
  if (paused || link.classList.contains('skip') || !curtain.animate) {
    curtain.style.visibility = 'hidden';
    showSection(target, hash, keyboard);
    return;
  }
  const labels = { inicio: 'MATHEUS LEMES', projetos: 'PROJETOS', sobre: 'POR TRÁS DO CÓDIGO', contato: 'VAMOS CONVERSAR' };
  curtainTitle.textContent = labels[target.id] || '';
  curtainTitle.style.opacity = '0';
  curtain.style.visibility = 'visible';
  await animateSlats(true);
  if (id !== navigationId) return;
  showSection(target, hash, keyboard);
  target.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
  cancelNavigation();
  if (!paused) {
    animate(curtainTitle, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)', offset: .35 }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 540, easing: 'ease-out' });
    await animateSlats(false);
  }
  if (id !== navigationId) return;
  curtain.style.visibility = 'hidden';
  cancelNavigation();
}));

// A single frame per pointer event batch; no permanent cursor-rendering loop.
document.querySelectorAll('.brand,.motion-toggle,.copy-email,.nav-contact,.socials a').forEach(el => el.classList.add('magnetic'));
document.querySelectorAll('.magnetic,.project-visual,.hero h1').forEach(el => {
  let frame = 0;
  let point;
  const isCard = el.classList.contains('project-visual');
  el.addEventListener('pointermove', event => {
    if (paused || !finePointer.matches || event.pointerType === 'touch') return;
    point = { x: event.clientX, y: event.clientY };
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (paused) return;
      const rect = el.getBoundingClientRect();
      const x = (point.x - rect.left) / rect.width - .5;
      const y = (point.y - rect.top) / rect.height - .5;
      el.style.setProperty('--mx', x * (isCard ? 14 : 9) + 'px');
      el.style.setProperty('--my', y * (isCard ? 14 : 9) + 'px');
      if (isCard) {
        el.style.setProperty('--rx', -y * 12 + 'deg');
        el.style.setProperty('--ry', x * 12 + 'deg');
        el.style.setProperty('--shine-x', (x + .5) * 100 + '%');
        el.style.setProperty('--shine-y', (y + .5) * 100 + '%');
        cursor.style.transform = `translate3d(${point.x - 44}px,${point.y - 44}px,0)`;
        cursor.style.opacity = '1';
      }
    });
  });
  el.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame); frame = 0;
    ['--mx','--my','--rx','--ry'].forEach(p => el.style.removeProperty(p));
    if (isCard) cursor.style.opacity = '0';
  });
});

// Press feedback is also available to touch and keyboard users.
document.querySelectorAll('.motion-toggle,.copy-email,.socials a,.project-card > a').forEach(el => {
  el.addEventListener('pointerdown', () => animate(el, [{ scale: 1 }, { scale: .975 }, { scale: 1 }], { duration: 320, easing: 'ease-out' }));
  el.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') animate(el, [{ opacity: 1 }, { opacity: .6 }, { opacity: 1 }], { duration: 260 });
  });
});

const copy = document.querySelector('.copy-email');
const status = document.querySelector('.copy-status');
let copyTimer;
copy.addEventListener('click', async () => {
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText('matheuslemesam@gmail.com');
    copy.classList.add('copied');
    copy.querySelector('.copy-label').textContent = 'Copiado';
    copy.firstElementChild.textContent = '✓';
    status.textContent = 'E-mail copiado!';
  } catch {
    status.textContent = 'Não foi possível copiar. Use o link de e-mail ao lado.';
  }
  status.classList.add('show');
  copyTimer = setTimeout(() => {
    copy.classList.remove('copied');
    copy.querySelector('.copy-label').textContent = 'Copiar';
    copy.firstElementChild.textContent = '⧉';
    status.classList.remove('show');
  }, 3200);
});

let scrollQueued = false;
function updateScroll() {
  scrollQueued = false;
  const max = root.scrollHeight - innerHeight;
  updateDepth();
  document.querySelector('.progress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  const sections = Array.from(document.querySelectorAll('main > section'));
  const current = sections.filter(s => s.getBoundingClientRect().top < innerHeight * .45).at(-1);
  navLinks.forEach(link => {
    const active = link.getAttribute('href') === '#' + current?.id;
    link.classList.toggle('is-current', active);
    if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
  });
  if (!paused) {
    const progress = Math.min(1, Math.max(0, scrollY / document.querySelector('.hero').offsetHeight));
    document.querySelector('.asterisk').style.translate = `0 ${progress * 28}px`;
  } else document.querySelector('.asterisk').style.translate = 'none';
}
addEventListener('scroll', () => {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(updateScroll); }
}, { passive: true });
addEventListener('resize', updateScroll);
const depthCards = Array.from(document.querySelectorAll('.project-card'));
const depthHero = document.querySelector('.hero');
const depthAbout = document.querySelector('.about-side');
const depthContact = document.querySelector('.contact-title');
function updateDepth() {
  const mobile = innerWidth < 761;
  const factor = paused ? 0 : (mobile ? .35 : 1);
  const heroProgress = Math.min(1, Math.max(0, scrollY / depthHero.offsetHeight));
  depthHero.style.setProperty('--hero-depth', heroProgress * factor);
  depthCards.forEach((card, index) => {
    const rect = card.getBoundingClientRect();
    if (rect.bottom < -100 || rect.top > innerHeight + 150) return;
    const position = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - innerHeight / 2) / innerHeight));
    card.style.setProperty('--card-scroll-x', -position * 8 * factor + 'deg');
    card.style.setProperty('--card-scroll-y', (index % 2 ? -1 : 1) * Math.abs(position) * 5 * factor + 'deg');
    card.style.setProperty('--card-depth', -Math.abs(position) * 65 * factor + 'px');
  });
  const about = depthAbout.getBoundingClientRect();
  depthAbout.style.setProperty('--portrait-y', Math.max(-1, Math.min(1, (about.top - innerHeight * .2) / innerHeight)) * -10 * factor + 'deg');
  const contact = depthContact.getBoundingClientRect();
  const entry = Math.max(0, Math.min(1, (contact.top - innerHeight * .5) / (innerHeight * .5)));
  depthContact.style.setProperty('--contact-fold', entry * 22 * factor + 'deg');
}
document.addEventListener('portfolio-motion', () => { if (typeof depthCards !== 'undefined') updateScroll(); });
updateScroll();
const time = () => { document.querySelector('.clock').textContent = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date()); };
time(); setInterval(time, 1000);
document.querySelector('#year').textContent = new Date().getFullYear();
// Pause off-screen ambient graphics; return to their state when visible again.
const ambient = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('offscreen', !e.isIntersecting)), { rootMargin: '80px' });
document.querySelectorAll('.project-visual,.hero').forEach(el => ambient.observe(el));
