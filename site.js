const root = document.documentElement;
const header = document.querySelector('.masthead');
const menu = header.querySelector('.menu');
const navigation = header.querySelector('#navigation');
const languageLink = header.querySelector('[data-language]');
const links = [...navigation.querySelectorAll('a')];
// Each research article has a translation but shares the Research navigation link.
const sections = links.flatMap(link => {
  const section = document.querySelector(link.hash);
  const articles = section.querySelectorAll(':scope > article[id]');
  return [section, ...articles].map(target => ({ link, target }));
});
const smallScreen = matchMedia('(max-width: 57rem)');

function setMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? menu.dataset.close : menu.dataset.open);
}
root.classList.add('enhanced');
menu.hidden = false;
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
smallScreen.addEventListener('change', () => setMenu(false));
document.addEventListener('click', event => {
  if (header.classList.contains('open') && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});

// Preserve deep links, even if the destination is too short to reach the top.
function syncLanguageLink() {
  languageLink.hash = document.getElementById(location.hash.slice(1)) ? location.hash : '';
}
syncLanguageLink();
window.addEventListener('hashchange', syncLanguageLink);

const motion = header.querySelector('.motion-control');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const techVisual = document.querySelector('.tech-visual');
const signalLayer = techVisual.querySelector('.signal-layer');
function moveTech(event) {
  if (event.pointerType !== 'mouse') return;
  const bounds = techVisual.getBoundingClientRect();
  signalLayer.style.setProperty('--shift-x', ((event.clientX - bounds.left) / bounds.width - .5) * 18 + 'px');
  signalLayer.style.setProperty('--shift-y', ((event.clientY - bounds.top) / bounds.height - .5) * 18 + 'px');
}
function resetTech() {
  signalLayer.style.removeProperty('--shift-x');
  signalLayer.style.removeProperty('--shift-y');
}
function applyMotion() {
  const paused = reduced.matches || root.classList.contains('still');
  const label = paused ? motion.dataset.play : motion.dataset.pause;
  motion.hidden = reduced.matches;
  motion.setAttribute('aria-label', label);
  motion.title = label;
  if (paused) {
    techVisual.removeEventListener('pointermove', moveTech);
    resetTech();
  } else {
    techVisual.addEventListener('pointermove', moveTech);
  }
}
techVisual.addEventListener('pointerleave', resetTech);
reduced.addEventListener('change', applyMotion);
try {
  root.classList.toggle('still', localStorage.getItem('motion') === 'off');
} catch (error) {
  if (error.name !== 'SecurityError') throw error;
}
applyMotion();
motion.addEventListener('click', () => {
  const paused = root.classList.toggle('still');
  applyMotion();
  try {
    localStorage.setItem('motion', paused ? 'off' : 'on');
  } catch (error) {
    if (error.name !== 'SecurityError' && error.name !== 'QuotaExceededError') throw error;
  }
});

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      reveal.unobserve(entry.target);
    }
  });
  document.querySelectorAll('[data-reveal]').forEach(item => reveal.observe(item));

  const scenery = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('outside', !entry.isIntersecting);
  });
  document.querySelectorAll('.hero, .cover, .positions, footer').forEach(item => scenery.observe(item));
}

// Keep the full-size image links usable without the dialog or JavaScript.
const viewer = document.querySelector('.viewer');
if (viewer.showModal) {
  const pictures = [...document.querySelectorAll('.moments figure > a')];
  const slide = viewer.querySelector('.slide');
  const counter = viewer.querySelector('output');
  const number = new Intl.NumberFormat(root.lang);
  const direction = root.dir === 'rtl' ? -1 : 1;
  let photoIndex;

  function showPhoto(index) {
    photoIndex = (index + pictures.length) % pictures.length;
    const moment = pictures[photoIndex].closest('li');
    const image = moment.querySelector('img').cloneNode();
    image.loading = 'eager';
    const caption = moment.querySelector('figcaption').cloneNode(true);
    caption.querySelector('h3').prepend(moment.querySelector('.year').cloneNode(true));
    const frame = document.createElement('figure');
    frame.append(image, caption);
    slide.replaceChildren(frame);
    counter.value = `${number.format(photoIndex + 1)} / ${number.format(pictures.length)}`;
    viewer.scrollTop = 0;
  }

  function enableViewer(link, index) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showPhoto(index);
      viewer.showModal();
    });
  }
  pictures.forEach(enableViewer);
  const school = document.querySelector('.school-photo');
  const schoolIndex = pictures.findIndex(photo => photo.href === school.href);
  if (schoolIndex !== -1) enableViewer(school, schoolIndex);

  viewer.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => showPhoto(photoIndex + Number(button.dataset.step)));
  });
  viewer.querySelector('.dismiss').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPhoto(photoIndex - direction);
    if (event.key === 'ArrowRight') showPhoto(photoIndex + direction);
  });

  let start;
  slide.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  slide.addEventListener('touchend', event => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = start.clientX - end.clientX;
    if (Math.abs(dx) > Math.max(48, Math.abs(start.clientY - end.clientY))) {
      showPhoto(photoIndex + direction * Math.sign(dx));
    }
  });
}

let activeSection;
function updateNavigation() {
  const atBottom = scrollY + innerHeight >= root.scrollHeight - 1;
  const current = atBottom ? sections.at(-1) :
    sections.findLast(({ target }) => target.getBoundingClientRect().top <= innerHeight * .35);
  if (current === activeSection) return;
  activeSection?.link.removeAttribute('aria-current');
  activeSection = current;
  current?.link.setAttribute('aria-current', 'location');
  languageLink.hash = current?.target.id ?? '';
}
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
updateNavigation();
