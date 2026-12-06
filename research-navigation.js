const mobile = document.querySelector('.mobile-index');
const links = [...document.querySelectorAll('.section-index a[href^="#"]')];
const sections = [...document.querySelectorAll('.section-content > section[id]')];

function targetForHash() {
  try {
    return document.getElementById(decodeURIComponent(location.hash.slice(1)));
  } catch {
    return null;
  }
}
function revealHash() {
  const target = targetForHash();
  if (!target) return;
  const folded = target.closest('details.supporting-detail:not([open])');
  if (folded) {
    folded.open = true;
    target.scrollIntoView();
  }
}
let frame = 0;
function markCurrent() {
  frame = 0;
  const line = window.innerHeight * .34;
  let active = sections[0]?.id;
  for (const section of sections) {
    if (section.getBoundingClientRect().top > line) break;
    active = section.id;
  }
  for (const link of links) {
    if (link.getAttribute('href') === '#' + active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
for (const link of links) {
  link.addEventListener('click', event => {
    if (!mobile.contains(link) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section) return;
    event.preventDefault();
    mobile.open = false;
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    section.scrollIntoView({block:'start'});
    const heading = section.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
    }
  });
}
window.addEventListener('scroll', () => {
  if (!frame) frame = requestAnimationFrame(markCurrent);
}, {passive:true});
window.addEventListener('resize', markCurrent);
window.addEventListener('hashchange', revealHash);
revealHash();
markCurrent();
