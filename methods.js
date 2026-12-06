export function unitQuaternion(degrees, axis) {
  const angle = degrees * Math.PI / 360;
  const v = axis.map(coordinate => coordinate / Math.hypot(...axis) * Math.sin(angle));
  return [Math.cos(angle),...v];
}

function cross(a,b) {
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
}

export function rotateVector(point,[w,...u]) {
  const uv = cross(u,point);
  const uuv = cross(u,uv);
  return point.map((coordinate,i)=>coordinate+2*w*uv[i]+2*uuv[i]);
}

export function wasserstein(a,b) {
  const aa = [...a].sort((u,v)=>u-v);
  const bb = [...b].sort((u,v)=>u-v);
  return aa.reduce((sum,value,index)=>sum+Math.abs(value-bb[index]),0)/aa.length;
}

function line(ctx, points, color, width = 2, dashed = false) {
  ctx.beginPath();
  ctx.setLineDash(dashed?[6,5]:[]);
  points.forEach(([x,y],i)=>i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([]);
}

function caption(ctx, value, y) {
  ctx.fillStyle = '#c9cfe2';
  ctx.font = '16px system-ui';
  ctx.fillText(value,17,y);
}

function quaternionPlot(host) {
  const angle = host.querySelector('input');
  const axis = host.querySelector('select');
  const result = host.querySelector('output');
  const ctx = host.querySelector('canvas').getContext('2d');
  if (!ctx) return;
  const axes = {z:[0,0,1],y:[0,1,0]};
  const project = ([x,y,z]) => [218+143*(x-.38*y),143-117*(z+.37*y)];
  const origin = project([0,0,0]);
  const initial = [1,0,0];
  function draw() {
    const degrees = Number(angle.value);
    const q = unitQuaternion(degrees,axes[axis.value]);
    const p = rotateVector(initial,q);
    ctx.clearRect(0,0,460,260);
    for (const basis of [[1,0,0],[0,1,0],[0,0,1]]) {
      line(ctx,[project(basis.map(v=>-1.13*v)),project(basis.map(v=>1.13*v))],'#747a995f',1);
    }
    const curve = Array.from({length:41},(_,i)=>project(rotateVector(initial,unitQuaternion(degrees*i/40,axes[axis.value]))));
    line(ctx,curve,'#b6a4f3',1.7,true);
    line(ctx,[origin,project(initial)],'#95dbd0',3);
    line(ctx,[origin,project(p)],'#c7b0fc',4);
    for (const [point,color] of [[initial,'#95dbd0'],[p,'#c7b0fc']]) {
      ctx.beginPath();ctx.arc(...project(point),5,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
    }
    caption(ctx,'Initial vector (teal) · Rotated vector (violet)',236);
    result.value = degrees + '° · q = (' + q.map(n=>n.toFixed(3)).join(', ') + ')';
  }
  angle.addEventListener('input',draw);
  axis.addEventListener('change',draw);
  draw();
}

export function transportPlot(host) {
  const input = host.querySelector('input');
  const scaffold = host.querySelector('select');
  const result = host.querySelector('output');
  const ctx = host.querySelector('canvas').getContext('2d');
  if (!ctx) return;
  const coords = s => 44+370*s;
  function draw() {
    const s = Number(input.value);
    const turning = scaffold.value === 'turn';
    const reference = turning ? [.2] : [.15,.2,.25];
    const sample = turning ? [s] : [s-.05,s,s+.05];
    const distance = wasserstein(reference,sample);
    ctx.clearRect(0,0,460,260);
    if (turning) {
      for (const [p,baseline,color] of [[.2,84,'#95dbd0'],[s,181,'#c7b0fc']]) {
        const x = coords(p);
        line(ctx,[[44,baseline],[x,baseline],[x,baseline-53]],color,3);
        line(ctx,[[44,baseline],[414,baseline]],'#747a995f',1,true);
      }
    } else {
      for (const [positions,baseline,color] of [[reference,83,'#95dbd0'],[sample,179,'#c7b0fc']]) {
        line(ctx,[[44,baseline],[414,baseline]],color,2);
        for (const p of positions) {
          const x = coords(p);
          line(ctx,[[x,baseline],[x+18,baseline-24]],color,3);
        }
      }
    }
    for (let i=0;i<=4;i++) {
      const x=coords(i/4);
      line(ctx,[[x,210],[x,216]],'#a6b2cb',1);
      ctx.fillStyle='#c9cfe2';ctx.font='14px system-ui';ctx.textAlign='center';
      ctx.fillText((i/4).toString(),x,233);
      ctx.textAlign='start';
    }
    result.value = 'Location ' + s.toFixed(2) + ' · W₁ = ' + distance.toFixed(2);
  }
  input.addEventListener('input',draw);
  scaffold.addEventListener('change',draw);
  draw();
}

export function mountMath(root) {
  root.className='math-lab-grid';
  root.innerHTML = `
  <section class="instrument" aria-labelledby="rotation-title"><h3 id="rotation-title">Quaternion rotation</h3>
  <p>Illustration · Rotate a unit vector about a fixed axis. The readout is scalar-first (w, x, y, z).</p>
  <div class="controls"><label>Angle<input type="range" min="-180" max="180" value="70"></label><label>Rotation axis<select class="data-control"><option value="z">z axis</option><option value="y">y axis</option></select></label></div>
  <output aria-live="polite"></output><canvas width="460" height="260" role="img" aria-label="Projected starting vector, rotated vector, and rotation arc"></canvas></section>
  <section class="instrument" aria-labelledby="location-title"><h3 id="location-title">Where features occur</h3>
  <p>Illustration · Move a 90° turn or a group of three equally weighted child attachments along a unit parent arc. W₁ is the exact distance for these equal-weight atom sets.</p>
  <div class="controls"><label>Feature<select class="data-control"><option value="turn">Equal-angle turns</option><option value="branch">Child attachments</option></select></label><label>Location<input type="range" min=".05" max=".95" step=".01" value=".8"></label></div>
  <output aria-live="polite"></output><canvas width="460" height="260" role="img" aria-label="Reference spatial feature and adjustable comparison along a zero-to-one axis"></canvas></section>`;
  quaternionPlot(root.firstElementChild);
  transportPlot(root.lastElementChild);
}
