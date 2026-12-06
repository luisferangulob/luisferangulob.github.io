
(() => {
'use strict';
const rail=document.createElement('aside');
rail.id='portfolio-rail';rail.className='portfolio-rail';rail.setAttribute('aria-label','Portfolio navigation');rail.inert=true;
rail.innerHTML='<div class="portfolio-rail-top"><strong>L<span>∿</span>A / PORTFOLIO</strong><button class="portfolio-rail-close" type="button" aria-label="Close portfolio menu">×</button></div><nav aria-label="Portfolio menu"></nav>';
const nav=rail.querySelector('nav');
const toggle=document.createElement('button');toggle.type='button';toggle.className='portfolio-rail-toggle';toggle.textContent='☰ Menu';toggle.setAttribute('aria-controls',rail.id);toggle.setAttribute('aria-expanded','false');
const backdrop=document.createElement('button');backdrop.type='button';backdrop.className='portfolio-rail-backdrop';backdrop.hidden=true;backdrop.tabIndex=-1;backdrop.setAttribute('aria-label','Close portfolio menu');
const page=location.pathname.split('/').pop()||'index.html';
const localLinks=[...document.querySelectorAll('.desktop-index nav a,.article-intro .jump a')];
function label(value){const p=document.createElement('p');p.className='rail-label';p.textContent=value;nav.append(p)}
function link(name,href,cls='',parent=nav){const a=document.createElement('a');a.href=href;a.textContent=name;a.className=cls;const path=href.split('#')[0];if(path&&path===page&&!href.includes('#'))a.setAttribute('aria-current','page');parent.append(a);return a}
function sublinks(){if(!localLinks.length)return;const div=document.createElement('div');div.className='rail-sub';for(const a of localLinks)link(a.textContent,a.getAttribute('href'),'',div);nav.append(div)}
label('Portfolio');link('Home','index.html#home');
label('Research');link('Computational plant science','plant.html','rail-plant');if(page==='plant.html')sublinks();
link('Applied mathematics','descriptors.html','rail-math');if(page==='descriptors.html')sublinks();
link('Planetary science','mars.html','rail-mars');if(page==='mars.html')sublinks();
link('Research in motion','index.html#research-motion','rail-plant');
label('Academic');link('About & academic profile','academic.html');if(page==='academic.html')sublinks();else {link('Experience','academic.html#experience');link('Publications & presentations','academic.html#works');}
link('Curriculum vitae','assets/public/Luis_Angulo_CV.pdf','rail-cv');link('Contact','academic.html#contact');
document.body.append(toggle,backdrop,rail);
let pinned=false,open=false,closeTimer;
const hover=matchMedia('(hover: hover) and (pointer: fine)');
function show(pin=false){clearTimeout(closeTimer);pinned=pin||pinned;open=true;rail.inert=false;rail.classList.add('is-open');toggle.setAttribute('aria-expanded','true');backdrop.hidden=!pinned}
function hide(restore=false){clearTimeout(closeTimer);if(restore||rail.contains(document.activeElement))toggle.focus({preventScroll:true});open=false;pinned=false;rail.inert=true;rail.classList.remove('is-open');toggle.setAttribute('aria-expanded','false');backdrop.hidden=true}
function schedule(){clearTimeout(closeTimer);if(!pinned&&!rail.contains(document.activeElement))closeTimer=setTimeout(()=>hide(),180)}
toggle.addEventListener('pointerenter',()=>{if(hover.matches)show()});
toggle.addEventListener('pointerleave',()=>{if(hover.matches)schedule()});
rail.addEventListener('pointerenter',()=>clearTimeout(closeTimer));
rail.addEventListener('pointerleave',()=>{if(hover.matches)schedule()});
rail.addEventListener('focusout',()=>setTimeout(()=>{if(open&&!pinned&&!rail.contains(document.activeElement)&&!rail.matches(':hover')&&!toggle.matches(':hover'))hide()},0));
toggle.addEventListener('click',()=>{if(pinned){hide(true);return}show(true);rail.querySelector('button').focus({preventScroll:true})});
rail.querySelector('button').addEventListener('click',()=>hide(true));backdrop.addEventListener('click',()=>hide(true));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){e.preventDefault();hide(true)}});
document.addEventListener('pointermove',e=>{if(hover.matches&&!open&&e.clientX<=5&&e.clientY>80&&e.clientY<innerHeight-40)show()},{passive:true});
nav.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;hide();});
const sectionLinks=[...nav.querySelectorAll('a[href^="#"]')];
let pending=false;
function current(){pending=false;let id='';for(const a of sectionLinks){const el=document.getElementById(a.hash.slice(1));if(el&&el.getBoundingClientRect().top<=innerHeight*.35)id=el.id}for(const a of sectionLinks){if(a.hash==='#'+id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')}}
window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(current)}},{passive:true});current();
document.body.classList.add('portfolio-rail-ready');
for(const button of document.querySelectorAll('[data-motion-gif]')){
 const article=button.closest('article'),img=article.querySelector('img');let playing=false;
 function stop(){playing=false;img.src=img.dataset.still;button.textContent='Play GIF';button.setAttribute('aria-pressed','false')}
 button.addEventListener('click',()=>{if(playing){stop();return}playing=true;img.src=button.dataset.motionGif;button.textContent='Stop GIF';button.setAttribute('aria-pressed','true')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
 document.getElementById('motion')?.addEventListener('click',()=>{if(playing&&document.getElementById('motion').getAttribute('aria-pressed')==='true')stop()});
}
})();
