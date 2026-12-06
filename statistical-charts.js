const mounts = [...document.querySelectorAll('[data-stat-chart]')];
const ns = 'http://www.w3.org/2000/svg';
const palette = ['#69c9bc','#b6a0eb','#e8b86d','#e88d62','#aebfef'];
const policyName = {
  single_trial:'Single trial', retry_open_sites:'Retry open sites',
  always_retry:'Fixed always retry', never_retry:'Fixed never retry', probabilistic_retry:'Probabilistic'
};
const modelName = model=>model.replace('Model','Model ');
const pretty = value=>value == null ? 'not recorded' : Math.abs(value)>0&&Math.abs(value)<.001
  ? value.toExponential(3) : Number(value.toPrecision(6)).toLocaleString('en-US',{maximumFractionDigits:5});
const unique = array=>[...new Set(array)];
const ordered = array=>unique(array).sort((a,b)=>a-b);
function keyed(rows,key) {
  const groups=new Map();
  for (const row of rows) {
    const id=key(row);
    if(!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(row);
  }
  return [...groups.values()];
}
const point = (x,y,detail,shade=palette[0],r=4.2)=>({x,y,detail,shade,r});
const median = values=>{
  const data=values.slice().sort((a,b)=>a-b);
  const cursor=Math.floor(data.length/2);
  return data.length%2?data[cursor]:(data[cursor-1]+data[cursor])/2;
};
const fieldOptions = Object.entries({
  axis_count:'Root axis count', total_root_length:'Total root length (native units)',
  architecture_depth:'Maximum depth (native units)',architecture_width:'Architecture width (native units)'
});
const nameOf = key=>fieldOptions.find(([value])=>value===key)?.[1];

function el(tag,text,attrs={}) {
  const node=document.createElement(tag);
  node.textContent=text;
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  return node;
}
function svg(tag,attrs,text='') {
  const node=document.createElementNS(ns,tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,String(value));
  if (text) node.textContent=text;
  return node;
}
const list=(key,label,options,value)=>({key,label,options,value});
const slider=(key,label,min,max,value)=>({key,label,min,max,value});
const numericOptions = (values,suffix='')=>values.map(value=>[String(value),pretty(value)+suffix]);
function extent(values) {
  const min=Math.min(...values),max=Math.max(...values);
  const pad=(max-min||Math.abs(min)||1)*.07;
  return [min-pad,max+pad];
}

function graph(target,spec) {
  const width=Math.max(230,Math.round(target.clientWidth));
  const [height,margin]=[Math.min(390,Math.max(278,width*.61)),{left:53,right:18,top:25,bottom:55}];
  const [a,b]=spec.xRange??extent(spec.points.map(p=>p.x));
  const [c,d]=spec.yRange??extent(spec.points.map(p=>p.y));
  const w=width-margin.left-margin.right, h=height-margin.top-margin.bottom;
  const plotW=spec.square?Math.min(w,h):w, plotH=spec.square?Math.min(w,h):h;
  const left=margin.left+(w-plotW)/2;
  const X=x=>left+plotW*(x-a)/(b-a);
  const Y=y=>margin.top+plotH*(d-y)/(d-c);
  const draw=svg('svg',{viewBox:`0 0 ${width} ${height}`,role:'img','aria-label':spec.label});
  const detail=target.parentElement.querySelector('.stat-readout');
  const picker=target.parentElement.querySelector('.stat-observation');
  const ticks=([start,end])=>Array.from({length:5},(_,i)=>[start+i*(end-start)/4,pretty(start+i*(end-start)/4)]);
  const base=Y(c);
  const labelStyle={class:'stat-axis-label'};
  if (!spec.hideGrid) {
    for(const [y,label] of spec.yTicks??ticks([c,d])){
      if(y<c||y>d) continue;
      draw.append(svg('path',{d:`M${left} ${Y(y)}h${plotW}`,class:'stat-grid'}));
      draw.append(svg('text',{x:left-7,y:Y(y)+4,'text-anchor':'end',...labelStyle},label));
    }
    for(const [x,label] of spec.xTicks??ticks([a,b])){
      draw.append(svg('path',{d:`M${X(x)} ${base}v5`,class:'stat-grid'}));
      draw.append(svg('text',{x:X(x),y:base+18,'text-anchor':'middle',...labelStyle},label));
    }
    draw.append(svg('path',{d:`M${left} ${margin.top}V${base}h${plotW}`,class:'stat-grid'}));
    draw.append(svg('text',{x:left+plotW/2,y:base+40,'text-anchor':'middle',...labelStyle},spec.xLabel));
    draw.append(svg('text',{x:left,y:15,...labelStyle},spec.yLabel));
  }
  for(const line of spec.lines??[]){
    if(line.points.length<2) continue;
    const d=line.points.map((p,i)=>(i?'L':'M')+X(p[0])+' '+Y(p[1])).join(' ');
    draw.append(svg('path',{d,fill:'none',stroke:line.shade??'#b5bfd1','stroke-width':line.weight??1.15,opacity:line.alpha??.7,'stroke-dasharray':line.dash??''}));
    if(line.label){
      const p=line.points.at(-1);
      draw.append(svg('text',{x:X(p[0]),y:Y(p[1])-7,'text-anchor':'middle',...labelStyle},line.label));
    }
  }
  picker.replaceChildren(new Option('Choose a plotted observation',''));
  const rendered=[];
  function inspect(index){
    rendered.forEach((mark,i)=>mark.classList.toggle('stat-chosen',i===index));
    detail.textContent=spec.points[index]?.detail??spec.note;
  }
  for(const [i,p] of spec.points.entries()){
    const circle=svg('circle',{cx:X(p.x),cy:Y(p.y),r:p.r,fill:p.shade,class:'stat-point'});
    circle.append(svg('title',{},p.detail));
    circle.addEventListener('pointerenter',()=>inspect(i));
    circle.addEventListener('click',()=>{picker.value=String(i);inspect(i);});
    rendered.push(circle);
    draw.append(circle);
    picker.add(new Option(p.detail,String(i)));
  }
  picker.onchange=()=>inspect(picker.value===''?-1:Number(picker.value));
  detail.textContent=spec.note;
  target.replaceChildren(draw);
}

function mount(host,source) {
  const chart=el('section','',{class:'instrument stat-chart'});
  const controls=el('div','',{class:'stat-control-row'});
  const summary=el('p','',{class:'stat-summary'});
  const plot=el('div','',{class:'stat-plot'});
  const observation=el('label','Inspect an observation');
  observation.className='stat-inspection';
  const picker=el('select','',{class:'stat-observation'});
  const detail=el('p','',{class:'stat-readout',role:'status'});
  observation.append(picker);
  chart.append(el('h3',source.title),el('p',source.caption),controls,summary,plot,observation,detail);
  host.append(chart);
  const opts={};
  let spec;
  const wrappers=[];
  function update(){
    for(const [config,wrapper] of wrappers) wrapper.hidden=Boolean(config.hide?.(opts));
    spec=source.make(opts);
    summary.textContent=spec.note;
    graph(plot,spec);
  }
  for(const control of source.controls){
    const {key,label,options,value,min,max}=control;
    const wrapper=el('label',label);
    const input=options?el('select',''):el('input','',{type:'range',min,max,value,step:'1'});
    if(options) for(const [k,text] of options) input.add(new Option(text,k));
    input.value=value??options[0][0];
    opts[key]=input.value;
    input.addEventListener(options?'change':'input',()=>{
      opts[key]=input.value;
      update();
    });
    wrapper.append(input);
    controls.append(wrapper);
    wrappers.push([control,wrapper]);
  }
  update();
  let last=plot.clientWidth;
  new ResizeObserver(()=>{
    const width=plot.clientWidth;
    if(width!==last){last=width;graph(plot,spec);}
  }).observe(plot);
}

function pairs(data,opt,fixed) {
  const rows=fixed?data.filter(r=>r.steps===Number(opt.steps)):data;
  const key=opt.metric, categories=fixed?['single_trial','retry_open_sites']:[.1,1,7];
  const at=r=>categories.indexOf(fixed?r.mode:r.thickness_increment);
  const label=fixed?(key==='axis_count'?'Root axis count':'Maximum depth (native units)'):(key==='first_order_count'?'First-order lateral count':'Total lateral length (native units)');
  const lines=keyed(rows,r=>r.seed).map(pair=>({
    points:pair.slice().sort((a,b)=>at(a)-at(b)).map(r=>[at(r),r[key]]),
    shade:'#b6a0eb',alpha:.33
  }));
  const points=rows.map(r=>point(at(r),r[key],
    'Seed '+r.seed+' · '+(fixed?policyName[r.mode]+', '+r.steps+' steps':'TI '+pretty(r.thickness_increment)+', 500 steps')+' · '+label+' '+pretty(r[key])));
  for(const [position,setting] of categories.entries()){
    const value=median(rows.filter(r=>at(r)===position).map(r=>r[key]));
    points.push(point(position,value,'Median · '+(fixed?policyName[setting]:'TI '+pretty(setting))+' · '+label+' '+pretty(value),palette[2],6));
  }
  return {label:label+' by matched seed',points,lines,xRange:[-.25,categories.length-.75],
    xTicks:categories.map((v,i)=>[i,fixed?policyName[v]:'TI '+pretty(v)]),
    xLabel:fixed?'Fixed retry policy':'Thickness increment',yLabel:label,
    note:fixed?opt.steps+' steps · Five seed-matched pairs · Gold marks are medians.':'500 steps · 20 matched seeds per setting · Gold marks are medians.'};
}

function grids(data,opt,sweep) {
  const rain=Number(opt.rain);
  const pool=data.filter(r=>opt.policy===r.branch_retry_mode&&(sweep||r.rain_probability===rain));
  const x=ordered(pool.map(r=>r.branch_probability)), y=sweep?[]:ordered(pool.map(r=>r.thickness_increment));
  const full=pool.filter(r=>r.developmental_steps_completed===500).length;
  const points=pool.map(r=>{
    const steps=r.developmental_steps_completed;
    const label=policyName[r.branch_retry_mode]+' · BP '+pretty(r.branch_probability)+(sweep?' · Seed '+r.seed:' · TI '+pretty(r.thickness_increment)+' · Rain '+pretty(r.rain_probability));
    return point(x.indexOf(r.branch_probability),sweep?steps:y.indexOf(r.thickness_increment),label+' · '+steps+'/500 steps · '+(steps===500?'Reached endpoint':'Time-limited')+' · '+(r.stop_reason??r.status),steps===500?palette[0]:palette[3],sweep?5:8);
  });
  return {label:'Observed stop steps and completion coverage',points,xRange:[-.4,x.length-.6],xTicks:x.map((v,i)=>[i,pretty(v)]),
    yRange:sweep?[0,520]:[-.3,y.length-.65],yTicks:sweep?[0,125,250,375,500].map(v=>[v,String(v)]):y.map((v,i)=>[i,pretty(v)]),
    xLabel:'Branching probability',yLabel:sweep?'Observed steps (target 500)':'Thickness increment',
    note:policyName[opt.policy]+' · Rain '+(sweep?'.50':pretty(rain))+' · '+full+'/'+pool.length+' observed attempts reached 500 steps · Teal: reached endpoint · Copper: time-limited.'};
}

function scatter(data,opt) {
  const in3d=opt.view==='3d';
  const rows=data.filter(r=>in3d?r.retry_probability!==null:(opt.policy==='all'||r.campaign===opt.policy));
  const detail=r=>`${r.simulation_id} · ${policyName[r.campaign]} · BP ${pretty(r.branch_probability)} · TI ${pretty(r.thickness_increment)} · RP ${r.retry_probability===null?'not applicable':pretty(r.retry_probability)} · rain .50 · 100 steps · axes ${r.axis_count} · length ${pretty(r.total_root_length)} · depth ${pretty(r.architecture_depth)} · width ${pretty(r.architecture_width)}`;
  if (!in3d) return {
    label:'Observed morphology scatterplot',points:rows.map(r=>point(r[opt.x],r[opt.y],detail(r),palette[Object.keys(policyName).indexOf(r.campaign)-2],5)),
    xRange:extent(data.map(r=>r[opt.x])),yRange:extent(data.map(r=>r[opt.y])),
    xLabel:nameOf(opt.x),yLabel:nameOf(opt.y),
    note:rows.length+'/30 selected outputs · Teal: fixed always · Lavender: fixed never · Gold: probabilistic · Length, depth and width use native units.'
  };
  const keys=['branch_probability','thickness_increment','retry_probability'];
  const ranges=keys.map(k=>[Math.min(...rows.map(r=>r[k])),Math.max(...rows.map(r=>r[k]))]);
  const yaw=Number(opt.yaw)*Math.PI/180, tilt=Number(opt.tilt)*Math.PI/180;
  const rotate=([a,b,c])=>{
    const x=a*Math.cos(yaw)-b*Math.sin(yaw);
    const z=a*Math.sin(yaw)+b*Math.cos(yaw);
    return [x,c*Math.cos(tilt)-z*Math.sin(tilt)];
  };
  const normalize=r=>keys.map((k,i)=>(r[k]-ranges[i][0])/(ranges[i][1]-ranges[i][0])-.5);
  const axisLabels=['BP','TI','RP'];
  const lines=axisLabels.map((label,i)=>{
    const low=[-.5,-.5,-.5],high=[...low];high[i]=.57;
    return {points:[rotate(low),rotate(high)],shade:palette[i],label};
  });
  const max=Math.max(...rows.map(r=>r[opt.y]));
  const points=rows.map(r=>point(...rotate(normalize(r)),detail(r),palette[0],3+4*r[opt.y]/max));
  return {label:'Rotatable projection of observed BP, TI and RP settings',hideGrid:true,square:true,points,lines,xRange:[-1,1],yRange:[-1,1],
    note:`18 observed probabilistic outputs · BP .01–.07 · TI .01–.75 · RP .01–.99 · Marker radius scaled by ${nameOf(opt.y).toLowerCase()}. Fixed policies have no RP and are excluded. Axes are independently scaled.`};
}

function orders(data,opt) {
  const rows=data.filter(r=>r.campaign+'/'+r.simulation_id===opt.run);
  const key=opt.metric;
  const label={fraction_total_length:'Emitted length fraction',total_length:'Total length (native units)',node_count:'Node count'}[key];
  const points=rows.map(r=>point(r.strahler_order,r[key],`${r.simulation_id} · Order ${r.strahler_order} · fraction ${pretty(r.fraction_total_length)} · length ${pretty(r.total_length)} native units · nodes ${r.node_count}`));
  return {label:'Horton–Strahler order composition',points,xRange:[.5,8.5],xTicks:rows.map(r=>[r.strahler_order,String(r.strahler_order)]),
    yRange:[0,key==='fraction_total_length'?1:Math.max(1,...rows.map(r=>r[key]))*1.08],xLabel:'Horton–Strahler order',yLabel:label,
    note:policyName[rows[0].campaign]+' · Orders 1–8 as emitted · Raw fractions have no added normalization.'};
}

function orientation(data,opt){
  const key=opt.metric;
  const labels={mean_extension_direction_z:'Mean vertical component',fraction_near_horizontal_segments:'Near-horizontal fraction',fraction_upward_segments:'Upward fraction'};
  const rows=data.filter(r=>r.environment===opt.environment).slice().sort((a,b)=>a[key]-b[key]);
  const range=key==='mean_extension_direction_z'?[-1,1]:[0,1];
  const points=rows.map((r,i)=>point(r[key],(i+1)/rows.length,`${r.environment} · replicate ${r.replicate} · ${labels[key]} ${pretty(r[key])} · ECDF ${i+1}/${rows.length}`));
  const path=[[range[0],0]];
  for(const [i,p] of points.entries()) path.push([p.x,i/rows.length],[p.x,p.y]);
  path.push([range[1],1]);
  return {label:'Scenario empirical cumulative distribution',points,lines:[{points:path,shade:palette[0]}],
    xRange:range,yRange:[0,1],xLabel:labels[key]+' (unitless)',yLabel:'Empirical CDF',note:'20 completed records in this scenario · Descriptive distribution at 100 steps.'};
}

function diameter(data,opt){
  const signed=opt.panel==='difference';
  const points=data.map(r=>point(signed?(r.source_diameter_m+r.predicted_surface_equivalent_diameter_m)/2:r.source_diameter_m,
    signed?r.error_m:r.predicted_surface_equivalent_diameter_m,
    `Catalog ID ${r.source_id} · catalog ${pretty(r.source_diameter_m)} m · estimated ${pretty(r.predicted_surface_equivalent_diameter_m)} m · signed difference ${pretty(r.error_m)} m · mask IoU ${pretty(r.mask_iou)} · confidence score ${pretty(r.confidence)}`,signed?palette[3]:palette[0],5.2));
  const common=extent(data.flatMap(r=>[r.source_diameter_m,r.predicted_surface_equivalent_diameter_m]));
  const xrange=signed?extent(points.map(r=>r.x)):common;
  const bias=data.reduce((sum,r)=>sum+r.error_m,0)/data.length;
  const lines=signed?[0,bias].map((v,i)=>({points:xrange.map(x=>[x,v]),dash:i?'':'5 4',shade:i?palette[2]:'#b5bfd1'})):[{points:common.map(v=>[v,v]),dash:'5 4'}];
  return {label:signed?'Western signed diameter differences':'Western catalog and estimated diameter agreement',points,lines,square:!signed,xRange:xrange,
    yRange:signed?extent([...points.map(r=>r.y),0]):common,
    xLabel:signed?'Mean paired diameter (m)':'Catalog diameter (m)',yLabel:signed?'Estimated − catalog (m)':'Estimated diameter (m)',
    note:'November west · 14 qualifying matches / 24 catalog craters · '+(signed?'Gold line: mean signed difference −5.41 m.':'Dashed line: exact agreement.')};
}
function training(data,opt){
  const key=opt.metric, logged=key==='train_loss';
  const labels={train_loss:'Training objective (log scale)',catalog_reference_mask_AP50:'Mask AP50',catalog_reference_mask_mAP50_95:'Mask mAP50–95'};
  const transform=v=>logged?Math.log10(v):v;
  const rows=data.filter(r=>opt.model==='all'||r.model===opt.model);
  const models=unique(data.map(r=>r.model));
  const points=rows.filter(r=>Number.isFinite(r[key])&&(!logged||r[key]>0)).map(r=>point(r.epoch,transform(r[key]),
    `${modelName(r.model)} · epoch ${r.epoch} · ${labels[key]} ${pretty(r[key])} · ${r.validation_unique_craters} catalog references`,palette[models.indexOf(r.model)],2.8));
  const series=keyed(rows,r=>r.model);
  const lines=series.map(block=>({points:block.filter(r=>Number.isFinite(r[key])&&(!logged||r[key]>0)).map(r=>[r.epoch,transform(r[key])]),shade:palette[models.indexOf(block[0].model)]}));
  const range=logged?extent(data.filter(r=>r[key]>0).map(r=>transform(r[key]))):[0,1];
  return {label:'October saved epoch trajectories',points,lines,xRange:[1,101],xTicks:[1,25,50,75,100].map(v=>[v,String(v)]),yRange:range,
    yTicks:logged?Array.from({length:5},(_,i)=>{const v=range[0]+i*(range[1]-range[0])/4;return [v,pretty(10**v)];}):undefined,
    xLabel:'Epoch',yLabel:labels[key],note:'October · 100 records per model · Teal: Model 2 · Lavender: Model 3 · Gold: Model 4 · Copper: Model 5.'};
}
function performance(data,opt){
  const labels={mask_AP50:'Mask AP50',mask_mAP50_95:'Mask mAP50–95',mask_precision_conf025_IoU05:'Precision',mask_recall_conf025_IoU05:'Recall',matched_catalog_craters:'Matched catalog craters'};
  const counts=opt.metric==='matched_catalog_craters';
  const points=data.map((r,i)=>point(i,r[opt.metric],`${modelName(r.model)} · ${labels[opt.metric]} ${pretty(r[opt.metric])} · matched ${r.matched_catalog_craters}/${r.catalog_denominator}`,palette[i],6));
  return {label:'October shared mask benchmark',points,xRange:[-.35,3.35],xTicks:data.map((r,i)=>[i,modelName(r.model)]),yRange:counts?[0,45]:[0,1],
    xLabel:'Segmenter',yLabel:labels[opt.metric],note:'October · 697 native views · 44 catalog craters · Matched counts, precision and recall use confidence ≥ .25 and IoU ≥ .50.'};
}

function charts(data){
  const fixed=[['single_trial','Single trial'],['retry_open_sites','Retry open sites']];
  const modelOptions=[['all','All four models'],...unique(data.training.map(r=>r.model)).map(m=>[m,modelName(m)])];
  const hideFlat=control=>({...control,hide:o=>o.view==='3d'});
  const hideRot=control=>({...control,hide:o=>o.view!=='3d'});
  return {
    thickness:{title:'Inspect matched thickness observations',caption:'Read a seed at any point. Paired lines connect the three observed thickness settings.',controls:[list('metric','Measurement',[['total_lateral_length','Total lateral length'],['first_order_count','First-order lateral count']])],make:o=>pairs(data.thickness,o,false)},
    fixed:{title:'Inspect paired retry results',caption:'The axis-count and depth contrasts use the same seeds within an endpoint.',controls:[list('steps','Endpoint',[['50','50 steps'],['100','100 steps']],'100'),list('metric','Measurement',[['axis_count','Axes'],['architecture_depth','Depth']])],make:o=>pairs(data.fixed,o,true)},
    coverage:{title:'Inspect the observed performance grid',caption:'Select a policy and rainfall slice. Marker color distinguishes observed completion from a time limit.',controls:[list('policy','Policy',fixed),list('rain','Rain probability',numericOptions(ordered(data.coverage.map(r=>r.rain_probability))))],make:o=>grids(data.coverage,o,false)},
    sweep:{title:'Inspect individual branching-sweep attempts',caption:'Identical observed stop steps may overlap. The observation menu lists each attempt and its seed.',controls:[list('policy','Policy',fixed)],make:o=>grids(data.sweep,o,true)},
    morphology:{title:'Explore observed morphology',caption:'Switch between a measured-outcome scatterplot and a rotatable view of observed probabilistic settings.',controls:[
      list('view','View',[['2d','2D outcomes'],['3d','3D observed parameter settings']]),
      hideFlat(list('policy','Policy',[['all','All selected outputs'],...['always_retry','never_retry','probabilistic_retry'].map(k=>[k,policyName[k]])])),
      hideFlat(list('x','Horizontal measurement',fieldOptions,'total_root_length')),
      list('y','Vertical measurement / 3D marker size',fieldOptions,'axis_count'),
      hideRot(slider('yaw','Rotate around vertical axis',-180,180,-45)),hideRot(slider('tilt','Tilt angle',-75,75,28))
    ],make:o=>scatter(data.morphology,o)},
    orders:{title:'Inspect emitted order composition',caption:'Select one receipt-verified output. Unreported orders cannot be inferred from the eight stored rows.',controls:[
      list('run','Selected run',data.morphology.map(r=>[r.campaign+'/'+r.simulation_id,policyName[r.campaign]+' · '+r.simulation_id]),'always_retry/atlas-v1-bp005-ti050-rep0'),
      list('metric','Measurement',[['fraction_total_length','Emitted length fraction'],['total_length','Total length (native units)'],['node_count','Node count']])
    ],make:o=>orders(data.orders,o)},
    orientation:{title:'Inspect scenario distributions',caption:'Each step is based on an observed replicate. The plot is an empirical description of the selected scenario.',controls:[
      list('environment','Environment',unique(data.orientation.map(r=>r.environment)).map(x=>[x,x.replaceAll('_',' ')])),
      list('metric','Measurement',[['mean_extension_direction_z','Mean vertical component'],['fraction_near_horizontal_segments','Near-horizontal fraction'],['fraction_upward_segments','Upward fraction']])
    ],make:o=>orientation(data.orientation,o)},
    diameter:{title:'Inspect individual crater diameter pairs',caption:'Choose a saved Western observation to see its catalog and calculated diameters, mask IoU and confidence score.',controls:[list('panel','View',[['agreement','Agreement'],['difference','Signed differences']])],make:o=>diameter(data.diameter,o)},
    training:{title:'Explore the saved learning trajectories',caption:'Each point is a saved epoch. Training loss uses a logarithmic axis. AP is catalog validation performance.',controls:[
      list('model','Model',modelOptions),list('metric','Series',[['catalog_reference_mask_mAP50_95','Mask mAP50–95'],['catalog_reference_mask_AP50','Mask AP50'],['train_loss','Training objective']])
    ],make:o=>training(data.training,o)},
    performance:{title:'Compare October mask outcomes',caption:'Choose the evaluation metric on the shared October benchmark. Model 1 was outside this numerical comparison.',controls:[list('metric','Metric',[
      ['mask_AP50','Mask AP50'],['mask_mAP50_95','Mask mAP50–95'],['mask_precision_conf025_IoU05','Precision'],
      ['mask_recall_conf025_IoU05','Recall'],['matched_catalog_craters','Matched craters']])],make:o=>performance(data.comparison,o)}
  };
}
if(mounts.length){
  fetch('assets/data/statistical-charts.json').then(response=>{
    if(!response.ok) throw Error('Statistical dataset unavailable');
    return response.json();
  }).then(data=>{
    const specs=charts(data);
    mounts.forEach(host=>mount(host,specs[host.dataset.statChart]));
  }).catch(error=>{
    for(const host of mounts) if(!host.childElementCount) host.textContent='Interactive data are unavailable. The original PNG and SVG remain available below.';
    console.error(error);
  });
}
