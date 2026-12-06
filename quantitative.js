const mount = [
  ['plant-numbers','selected-monte-carlo.json',mountPlant],
  ['ari-numbers','descriptor-results.json',mountAri],
  ['osr-numbers','descriptor-results.json',mountBean],
  ['mars-operating-point','mask-metrics.json',mountMask]
];
const files = new Map();

for (const [id,file,render] of mount) {
  const target=document.getElementById(id);
  if (!target) continue;
  if (!files.has(file)) files.set(file,fetch('assets/data/'+file).then(response=>{
    if (!response.ok) throw new Error(file);
    return response.json();
  }));
  files.get(file).then(data=>render(target,data)).catch(()=>{
    target.textContent='The saved research figures and numerical summaries remain available on this page.';
  });
}
function node(tag,text, className='') {
  const el=document.createElement(tag);
  el.className=className;
  el.textContent=text;
  return el;
}
function instrument(root,heading,description){
  const box=node('section','','instrument quantified');
  box.append(node('h3',heading),node('p',description));
  const controls=node('div','','metric-controls');
  const bars=node('div','','chart-bars');
  bars.setAttribute('aria-live','polite');
  box.append(controls,bars);
  root.append(box);
  return {controls,bars};
}
function select(parent,title,list,initial){
  const label=node('label',title);
  const input=node('select','','data-control');
  for(const [value,text] of list) input.add(new Option(text,value));
  if(initial) input.value=initial;
  label.append(input);
  parent.append(label);
  return input;
}
function paint(element,records,min,max){
  const children=records.map(([label,value,display])=>{
    const bar=node('div','','chart-row');
    const track=node('div','','track');
    const mark=node('span','','quant-mark');
    track.setAttribute('aria-hidden','true');
    const zero=(0-min)/(max-min)*100;
    const at=(value-min)/(max-min)*100;
    mark.style.left=Math.min(zero,at)+'%';
    mark.style.width=Math.abs(at-zero)+'%';
    if(min<0){
      const origin=node('i','','zero-line');
      origin.style.left=zero+'%';
      track.append(origin);
    }
    track.append(mark);
    bar.append(node('span',label),track,node('strong',display));
    return bar;
  });
  element.replaceChildren(...children);
}
function val(v,places=3){
  return v!==0&&Math.abs(v)<.001 ? v.toExponential(2) : Number(v.toFixed(places)).toLocaleString('en-US',{maximumFractionDigits:places});
}
function mountPlant(root,data){
  const {controls,bars}=instrument(root,'Observed root morphology','One saved output per policy and sampled setting. Bar scale is held fixed across setting selections for the chosen metric.');
  const cells=[...new Map(data.map(r=>[r.bp+' / '+r.ti,[r.bp,r.ti]])).entries()];
  const settings=select(controls,'Branching probability / thickness increment',cells.map(([key,[bp,ti]])=>[key,`BP ${bp.toFixed(2)} / TI ${ti.toFixed(2)}`]),'0.05 / 0.5');
  const metric=select(controls,'Metric',[['axes','Axis count'],['length','Total root length (native units)'],['depth','Maximum depth (native units)'],['order','Global Strahler order']]);
  const rank={never_retry:0,always_retry:1,probabilistic_retry:2};
  const update=()=>{
    const selected=data.filter(r=>r.bp+' / '+r.ti===settings.value).sort((a,b)=>rank[a.campaign]-rank[b.campaign] || a.rp-b.rp);
    const key=metric.value;
    const labels={never_retry:'Never retry',always_retry:'Always retry'};
    paint(bars,selected.map(r=>[labels[r.campaign]??'Probabilistic · RP '+r.rp.toFixed(2),r[key],val(r[key],2)]),0,Math.max(...data.map(r=>r[key])));
  };
  settings.addEventListener('change',update);
  metric.addEventListener('change',update);
  update();
}
function mountAri(root,data){
  const {controls,bars}=instrument(root,'Adjusted Rand index under resampling','Use the same index scale for both evidence sets. The vertical marker represents zero agreement above chance.');
  const cohort=select(controls,'Evidence',[['exported','79 selected exported axes'],['synthetic','40 held-out synthetic curves']]);
  const metric=select(controls,'Model',[['2','2 clusters'],['3','3 clusters']]);
  const update=()=>{
    metric.parentElement.hidden=cohort.value==='synthetic';
    const selected=cohort.value==='synthetic'?data.synthetic:data.exported.filter(row=>row.k===metric.value);
    paint(bars,selected.map(row=>[`${row.segments} segments · offset ${row.offset.toFixed(1)}`,row.ari,val(row.ari)]),-.1,1);
  };
  cohort.addEventListener('change',update);
  metric.addEventListener('change',update);
  update();
}
function mountBean(root,data){
  const {controls,bars}=instrument(root,'Depth-normalized centerline distances','Select an actual stochastic export to compare the matched day-20/day-40 reference pair. Lower distance indicates closer centerlines under this alignment.');
  const cases=[...new Map(data.osr.map(r=>[r.case,r.axes])).entries()];
  const candidate=select(controls,'Stochastic export',cases.map(([token,n])=>[token,`${token} · ${n} axes`]));
  const metric=select(controls,'Distance',[['distance','Symmetric Chamfer'],['p95','Robust p95']]);
  const update=()=>{
    const key=metric.value;
    paint(bars,data.osr.filter(r=>r.case===candidate.value).map(r=>[`Bean day ${r.day} · ${r.beanAxes.toLocaleString()} axes`,r[key],val(r[key],4)]),0,Math.max(...data.osr.map(r=>r[key])));
  };
  candidate.addEventListener('change',update);
  metric.addEventListener('change',update);
  update();
}
function mountMask(root,data){
  const {controls,bars}=instrument(root,'October mask operating point','Precision and recall are measured at confidence .25 and IoU .50. Recall divides matches by 44 catalog craters. Precision divides matches by the number of retained predictions.');
  const metric=select(controls,'Mask metric',[['precision','Precision at cutoff'],['recall','Recall at cutoff'],['ap50','Mask AP50'],['meanAP','Mask mAP50–95']]);
  const update=()=>{
    const key=metric.value;
    paint(bars,data.map(r=>[r.model.replace('Model','Model '),r[key],key==='recall'?val(r[key],4)+' · '+r.matched+'/'+r.count:val(r[key],4)]),0,1);
  };
  metric.addEventListener('change',update);
  update();
}
