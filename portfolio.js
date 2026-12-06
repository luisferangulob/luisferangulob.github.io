const policies = [
  ['never','Never retry',8],
  ['always','Always retry',554],
  ['probabilistic','Probabilistic · RP .50',177]
];

function buildOrbit(root) {
  const holder = document.createElement('section');
  holder.className='instrument orbit-with-controls';
  holder.innerHTML=`
    <div class="toolbar" aria-label="Select a retry example"></div>
    <div class="orbit-host" data-root="always" aria-label="Selected root centerline">
      <img class="orbit-poster" src="assets/comparative/root-always-standalone.png" alt="Always-retry saved projection"><div class="orbit-surface"></div>
    </div>
    <div class="controls"><label>View angle<input type="range" min="-180" max="180" step="1" value="-37"></label></div>
    <p role="status"></p>`;
  const host=holder.querySelector('.orbit-host');
  const angle=holder.querySelector('input');
  const status=holder.querySelector('[role="status"]');
  const controls=holder.querySelector('.controls');
  let viewer;
  const buttons=policies.map(([key,label,count])=>{
    const button = document.createElement('button');
    button.type='button';
    button.textContent=label;
    button.addEventListener('click',()=>select(key,count));
    holder.querySelector('.toolbar').append(button);
    return button;
  });
  function select(key,count) {
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(policies[i][0]===key)));
    host.dataset.root=key;
    status.textContent=count+' exported axes · Selected 100-step example';
    if (viewer) viewer.show(key);
    else {
      const poster=host.querySelector('img');
      poster.src='assets/comparative/root-'+key+'-standalone.png';
      poster.alt=policies.find(p=>p[0]===key)[1]+' saved root projection';
    }
  }
  angle.disabled=true;
  controls.hidden=true;
  holder.querySelector('input').addEventListener('input',()=>viewer?.setAngle(Number(angle.value)));
  root.append(holder);
  select('always',554);
  import('./root-view.js').then(({rootOrbit})=>{
    viewer=rootOrbit(host,(message,live)=>{
      status.textContent=message;
      controls.hidden=!live;
      angle.disabled=!live;
    });
    viewer.setAngle(Number(angle.value));
    const key=host.dataset.root;
    select(key,policies.find(p=>p[0]===key)[2]);
  }).catch(()=>{status.textContent='Saved projections are available for all three examples.';});
}

const retryViewer=document.querySelector('#retry-viewer');
if (retryViewer) buildOrbit(retryViewer);
const math=document.querySelector('#math-lab');
if (math) import('./methods.js').then(({mountMath})=>mountMath(math));
const compare=document.querySelector('#mars-compare');
if (compare) import('./crater-view.js').then(module=>{
  const shifts=document.createElement('div');
  shifts.id='window-interaction';
  document.querySelector('#window-shift .figure-grid').before(shifts);
  module.compare(compare,shifts);
  module.mountCharts(document.querySelector('#mars-charts'));
});

for (const button of document.querySelectorAll('[data-gif]')) {
  const target=button.parentElement.querySelector('.gif-media');
  const start=button.textContent;
  button.setAttribute('aria-pressed','false');
  button.addEventListener('click',()=>{
    if (target.firstChild) {
      target.replaceChildren();
      button.textContent=start;
      button.setAttribute('aria-pressed','false');
      return;
    }
    const image=new Image();
    image.alt=button.dataset.alt;
    image.src=button.dataset.gif;
    target.append(image);
    button.textContent='Stop GIF';
    button.setAttribute('aria-pressed','true');
  });
}
