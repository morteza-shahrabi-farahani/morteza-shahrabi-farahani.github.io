const languageLink = document.querySelector('[data-language]');
const otherLanguage = new URL(languageLink.href);
function syncLanguageLink() {
  otherLanguage.hash = document.getElementById(location.hash.slice(1)) ? location.hash : '';
  languageLink.href = otherLanguage.href;
}
syncLanguageLink();
window.addEventListener('hashchange', syncLanguageLink);

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  });
  document.documentElement.classList.add('motion');
  for (const item of document.querySelectorAll('[data-reveal]')) observer.observe(item);
}
