const surfaces = [
  { id: 'base', lift: 0, parts: [
    [0,.12,0,10.5,.33,5.35,'#96978a'], [0,.33,0,10,.09,5,'#b0916d'],
  ] },
  { id: 'frame', lift: 1.27, parts: [
    ...[-4.87,-2.43,0,2.43,4.87].flatMap(x => [-2.42,2.42].map(z => [x,1.61,z,.15,2.53,.15,'#a47e57'])),
    ...[-2.42,2.42].map(z => [0,2.9,z,10,.18,.2,'#b58c61']),
    ...[-4.85,-2.43,0,2.43,4.85].map(x => [x,2.94,0,.15,.16,4.95,'#ae875e']),
  ] },
  { id: 'walls', lift: 3.2, parts: [
    ...[-3.7,-1.23,1.23,3.7].map(x => [x,1.58,-2.5,2.45,2.47,.14,'#cfccba']),
    [-4.98,1.58,0,.14,2.47,4.85,'#cfccba'], [-3.72,1.59,2.5,2.45,2.48,.14,'#cfc6ae'],
    [4.98,1.59,-1.71,.14,2.48,1.42,'#d4cbb7'], [1.2,1.62,2.5,7.2,2.27,.038,'#526a65'],
    [4.98,1.62,.74,.035,2.27,3.48,'#627972'],
    ...[-2.48,-.67,1.15,2.96,4.77].map(x => [x,1.62,2.56,.071,2.35,.095,'#303c38']),
    [1.19,2.8,2.54,7.35,.08,.105,'#33433b'], [1.19,.46,2.54,7.35,.08,.105,'#33433b'],
    ...[-.99,.72,2.42].map(z => [5.04,1.62,z,.079,2.35,.065,'#38433d']),
  ] },
  { id: 'roof', lift: 4.82, parts: [
    [0,3.09,0,10.57,.16,5.64,'#6b7671'],
    ...Array.from({length:23}, (_,i) => [-5.08+i*.462,3.19,0,.044,.043,5.61,'#959d8f']),
  ] },
];

const faces = [
  { corners:[0,3,2,1], shade:.61 }, { corners:[4,5,6,7], shade:.94 },
  { corners:[0,1,5,4], shade:.55 }, { corners:[3,7,6,2], shade:.87 },
  { corners:[0,4,7,3], shade:.66 }, { corners:[1,2,6,5], shade:.75 },
];

function tint(hex, shade) {
  return '#' + hex.slice(1).match(/../g).map(x => Math.round(Math.min(255, parseInt(x,16)*shade)).toString(16).padStart(2,'0')).join('');
}

export function createShell(canvas) {
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = .61, pitch = .45, separation = 0, layer = 'walls';
  let opened = false, animation, pointer;

  function draw() {
    if (!opened) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    context.setTransform(ratio,0,0,ratio,0,0);
    const background = context.createRadialGradient(width*.54,height*.48,0,width*.54,height*.48,width*.69);
    background.addColorStop(0,'#363b43');
    background.addColorStop(1,'#111317');
    context.fillStyle = background;
    context.fillRect(0,0,width,height);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const scale = Math.min(width/15.8,height/(8.8+separation*2));
    const centre = 1.56 + separation*2.27;
    const point = (x, y, z) => {
      const vertical = y-centre;
      const depth = -x*sy + z*cy;
      const viewDepth = depth*cp + vertical*sp;
      const perspective = 29/(29-viewDepth);
      return [width*.5 + (x*cy+z*sy)*scale*perspective, height*.52 + (depth*sp-vertical*cp)*scale*perspective,viewDepth];
    };
    const outline = (shape, fill, stroke) => {
      context.beginPath();
      shape.forEach(([x,y], i) => i ? context.lineTo(x,y) : context.moveTo(x,y));
      context.closePath();
      context.fillStyle = fill;
      context.fill();
      if (stroke) { context.strokeStyle = stroke; context.stroke(); }
    };
    outline([point(-6,-.06,-3.85),point(6,-.06,-3.85),point(6,-.06,3.85),point(-6,-.06,3.85)],'#4c4f55','#9b9ea076');

    const polygons = [];
    for (const {id,lift,parts} of surfaces) {
      for (const [x,y,z,w,d,l,colour] of parts) {
        const a=x-w/2,b=x+w/2,c=y-d/2+lift*separation,e=y+d/2+lift*separation,f=z-l/2,g=z+l/2;
        const vertices = [[a,c,f],[b,c,f],[b,c,g],[a,c,g],[a,e,f],[b,e,f],[b,e,g],[a,e,g]].map(v=>point(...v));
        for (const face of faces) {
          const shape = face.corners.map(i => vertices[i]);
          const [p,q,r] = shape;
          if ((q[0]-p[0])*(r[1]-p[1]) - (q[1]-p[1])*(r[0]-p[0]) <= 0) continue;
          const focus = id === layer && separation > .1;
          polygons.push({ shape, depth:shape.reduce((sum,v)=>sum+v[2],0)/4,
            fill:tint(colour,face.shade*(focus ? 1.17 : 1)), stroke:focus ? '#f4dbac80' : '#12131a55' });
        }
      }
    }
    polygons.sort((a,b)=>a.depth-b.depth);
    for (const {shape,fill,stroke} of polygons) outline(shape,fill,stroke);
  }

  function orbit(dx,dy) {
    yaw += dx;
    pitch = Math.max(.17, Math.min(1.18,pitch+dy));
    draw();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    pointer = [event.clientX,event.clientY];
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointer || !event.isPrimary) return;
    orbit((event.clientX-pointer[0])*.009,(event.clientY-pointer[1])*.007);
    pointer = [event.clientX,event.clientY];
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,()=>{ pointer = undefined; });
  canvas.addEventListener('keydown', event => {
    const step = {ArrowLeft:[-.11,0],ArrowRight:[.11,0],ArrowUp:[0,.07],ArrowDown:[0,-.07]}[event.key];
    if (step) { event.preventDefault(); orbit(...step); }
  });
  new ResizeObserver(draw).observe(canvas);

  return {
    open() {
      if (!context) throw new Error('Canvas drawing is unavailable.');
      opened = true;
      canvas.hidden = false;
      draw();
    },
    shell({exploded, layer: nextLayer}) {
      layer = nextLayer;
      cancelAnimationFrame(animation);
      const target = exploded ? 1 : 0;
      if (reduced.matches || separation === target) {
        separation = target;
        draw();
        return;
      }
      const from = separation, start = performance.now();
      function animate(now) {
        const progress = Math.min(1,(now-start)/460);
        separation = from+(target-from)*(1-(1-progress)**3);
        draw();
        if (progress < 1) animation = requestAnimationFrame(animate);
      }
      animation = requestAnimationFrame(animate);
    },
    reset() {
      yaw = .61;
      pitch = .45;
      draw();
    },
  };
}
