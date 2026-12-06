function panels(container, title, source, frames, note) {
  const panel = document.createElement('section');
  panel.className='instrument';
  panel.innerHTML='<h3></h3><div class="toolbar"></div><canvas class="compare-image" role="img"></canvas><p></p>';
  panel.querySelector('h3').textContent=title;
  panel.querySelector('p').textContent=note;
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const image = new Image();
  const toolbar = panel.querySelector('.toolbar');
  let current = 0;
  const buttons = frames.map(([label], index)=>{
    const button = document.createElement('button');
    button.type='button';button.textContent=label;
    button.addEventListener('click',()=>{current=index;draw();});
    toolbar.append(button);
    return button;
  });
  function draw() {
    const [label,x,y,width,height] = frames[current];
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===current)));
    canvas.setAttribute('aria-label',title+' · '+label);
    if (!ctx || !image.naturalWidth) return;
    canvas.width=width;canvas.height=height;
    ctx.drawImage(image,x,y,width,height,0,0,width,height);
  }
  image.onload=draw;
  image.onerror=()=>{panel.querySelector('p').textContent='The saved view is available in the full research plate below.';};
  image.src=source;
  container.append(panel);
  draw();
}

export function compare(source, shifted) {
  panels(source,'Inspect a Model 5 validation match','assets/crater/06_model5_validation_success.png',[
    ['Original CTX input',0,96,640,598],['Catalog footprint',640,96,640,598],['Saved segmentation',1280,96,640,598]
  ],'Aligned panels extracted from one saved figure. Use the controls to switch views. CTX credit NASA/JPL/MSSS/The Murray Lab.');
  panels(shifted,'Inspect Model 4 under two window layouts','assets/crater/04_model4_window_shift.png',[
    ['Layout A · Original',126,124,952,922],['Layout B · Shifted',1236,124,952,922]
  ],'Saved inference panels use the same CTX terrain. Layout B shifts the inference window origin by (160, 96) native pixels. Cyan marks windows and orange marks predictions.');
}

function row(label,value,display){
  const node=document.createElement('div');
  node.className='chart-row';
  node.innerHTML='<span></span><div class="track" aria-hidden="true"><span></span></div><strong></strong>';
  node.firstElementChild.textContent=label;
  node.querySelector('.track span').style.width=(100*value)+'%';
  node.lastElementChild.textContent=display;
  return node;
}
function chart(container,title,label,entries,note,render) {
  const view=document.createElement('section');
  view.className='instrument';
  view.innerHTML='<h3></h3><label><span></span> <select class="data-control"></select></label><div class="chart-bars" aria-live="polite"></div><p></p>';
  view.querySelector('h3').textContent=title;
  view.querySelector('label span').textContent=label;
  view.querySelector('p').textContent=note;
  const select=view.querySelector('select');
  for (const [key,text] of entries) select.add(new Option(text,key));
  const bars=view.querySelector('.chart-bars');
  const update=()=>bars.replaceChildren(...render(select.value));
  select.addEventListener('change',update);update();container.append(view);
}

export async function mountCharts(root) {
  try {
    const response=await fetch('assets/data/mars.json');
    if (!response.ok) throw new Error('Chart data unavailable');
    const data=await response.json();
    chart(root,'Shared catalog validation','Mask metric', [['ap50','AP50'],['meanAP','mAP50–95'],['ratio','Matched at fixed threshold']],
      'The four models use the same validation inputs. Recipe budgets differ. The inherited model did not enter this benchmark.', key =>
      data.validation.map(d=>{
        const v=key==='ratio'?d.matched/d.count:d[key];
        const display=key==='ratio' ? d.matched+'/'+d.count : v<.0001 ? v.toExponential(2) : v.toFixed(4);
        return row(d.model.replace('Model','Model '),v,display);
      }));
    chart(root,'Recall by source diameter','Segmentation model', [['Model5','Model 5'],['Model4','Model 4'],['Model3','Model 3'],['Model2','Model 2']],
      'Rows show matched/catalog counts at the fixed thresholds. Empty intervals have no catalog references. Large-size bins have very few examples.', key =>
      data.recall.filter(d=>d.model===key && d.count>0).map(d=>row(d.interval,d.matched/d.count,d.matched+'/'+d.count)));
  } catch {
    root.textContent='The retained static charts below show the validation and size-bin results.';
  }
}
