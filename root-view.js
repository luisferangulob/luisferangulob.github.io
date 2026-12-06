import * as THREE from './vendor/three.module.min.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const colors = {never:0x8ad6ed, always:0xb6e8dc, probabilistic:0xc8b4ee};
const cache = new Map();
let metadata;

async function load(url, type) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Local geometry asset unavailable');
  return response[type]();
}

function geometry(key) {
  if (cache.has(key)) return cache.get(key);
  metadata ??= load('assets/data/roots.json','json');
  const resource = Promise.all([
    metadata,
    load('assets/data/' + key + '-points.bin','arrayBuffer'),
    load('assets/data/' + key + '-offsets.bin','arrayBuffer')
  ]).then(([records, pointBytes, offsetBytes]) => {
    const info = records.find(record => record.key === key);
    const coordinates = new Float64Array(pointBytes);
    const offsets = new Uint32Array(offsetBytes);
    const values = new Float32Array((info.vertices - info.axes) * 6);
    let position = 0;
    for (let axis = 0; axis < offsets.length - 1; axis++) {
      for (let i = offsets[axis]; i < offsets[axis+1]-1; i++) {
        for (const vertex of [i,i+1]) {
          values[position++] = coordinates[vertex*3];
          values[position++] = coordinates[vertex*3+2] + 9.319;
          values[position++] = -coordinates[vertex*3+1];
        }
      }
    }
    const segments = new THREE.BufferGeometry();
    segments.setAttribute('position', new THREE.BufferAttribute(values,3));
    return { segments, info };
  }).catch(error => {
    cache.delete(key);
    throw error;
  });
  cache.set(key,resource);
  return resource;
}

export function rootOrbit(host, onStatus, passive = false) {
  const target = host.querySelector('.orbit-surface');
  const poster = host.querySelector('.orbit-poster');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-9,9,11.2,-11.2,.1,150);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  const renderer = context && new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  let line;
  let azimuth = -.65;
  let tilt = .19;
  let frame = 0;
  let sequence = 0;
  let active = Boolean(renderer);
  let selected = host.dataset.root;
  if (active) {
    target.append(canvas);
    canvas.setAttribute('aria-hidden','true');
    canvas.addEventListener('webglcontextlost', () => {
      active = false;
      host.dataset.live = 'false';
      onStatus('Saved orthographic figure shown because the 3D context is unavailable.', false);
    });
    new ResizeObserver(resize).observe(host);
  }

  function resize() {
    if (!active || !host.clientWidth || !host.clientHeight) return;
    const aspect = host.clientWidth / host.clientHeight;
    camera.left = -11.2 * aspect;
    camera.right = 11.2 * aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.65));
    renderer.setSize(host.clientWidth,host.clientHeight,false);
    paint();
  }

  function paint() {
    if (frame || !active) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const r = 34;
      camera.position.set(r*Math.sin(azimuth)*Math.cos(tilt),r*Math.sin(tilt),r*Math.cos(azimuth)*Math.cos(tilt));
      camera.lookAt(0,0,0);
      renderer.render(scene,camera);
    });
  }

  async function show(key) {
    selected = key;
    const request = ++sequence;
    const display = {never:'Never-retry',always:'Always-retry',probabilistic:'Probabilistic-retry'}[key];
    poster.src = 'assets/comparative/root-' + key + '-standalone.png';
    poster.alt = display + ' saved orthographic root projection';
    if (!active) {
      onStatus(display + ' · Saved projection. Interactive rotation needs WebGL.', false);
      return;
    }
    try {
      const newRoot = await geometry(key);
      if (request !== sequence || selected !== key || !active) return;
      if (line) {
        scene.remove(line);
        line.material.dispose();
      }
      line = new THREE.LineSegments(newRoot.segments,new THREE.LineBasicMaterial({color:colors[key],transparent:true,opacity:key==='never'?.94:.61,depthWrite:false}));
      scene.add(line);
      host.dataset.live = 'true';
      resize();
      onStatus(display + ' · ' + newRoot.info.axes + ' axes · ' + newRoot.info.vertices.toLocaleString('en-US') + ' exported vertices', true);
    } catch {
      if (request !== sequence) return;
      if (line) scene.remove(line);
      host.dataset.live = 'false';
      onStatus(display + ' · Saved projection. The geometry could not load.',false);
    }
  }

  function setAngle(degrees) {
    azimuth = degrees * Math.PI/180;
    paint();
  }
  if (passive) {
    host.addEventListener('pointermove', event => {
      if (reduced.matches || event.pointerType !== 'mouse') return;
      const box = host.getBoundingClientRect();
      azimuth = -.65 + (event.clientX-box.left)/box.width*.85 - .4;
      tilt = .19 + (.5 - (event.clientY-box.top)/box.height)*.4;
      paint();
    },{passive:true});
  }
  return { show,setAngle };
}
