const release = '8.0.0';
const forestRoot = 'https://raw.githubusercontent.com/jplovensa/forest-sanctuary/990dac8dd1034224f019043fca7bea3019a24747/assets/';
export const forestPoster = 'studio/media/future-forest.webp';
export const cameraStops = [
  { id: 'arrival', label: 'Pool arrival', eye: [23.6, 6.9, 6.6], target: [13.35, 2.6, -9.2] },
  { id: 'courtyard', label: 'Courtyard', eye: [15.6, 2.45, -5.5], target: [12.86, 1.07, -6.78] },
  { id: 'overview', label: 'Overview', eye: [37, 18, 17], target: [13.4, 1.25, -8.6] },
];

const raw = 'https://raw.githubusercontent.com/jplovensa/';
export const nativeModels = {
  forest: { stops: cameraStops, walk: 'courtyard' },
  solara: {
    url: 'https://jplovensa.github.io/solara-tide/assets/two-bedroom.glb?v=20261119-r6',
    stops: [
      { id:'overview', label:'Coast', eye:[26.4,20,32.2], target:[0,1.8,0] },
      { id:'terrace', label:'Terrace', eye:[8.1,2.34,5.2], target:[6.5,1.1,6] },
      { id:'living', label:'Living', eye:[7.8,2.34,-3], target:[4.9,1.3,-3.6] },
      { id:'bedroom', label:'Bedroom', eye:[-9.3,2.34,1.6], target:[-7.6,1.2,1.1] },
    ],
    walk: 'terrace',
  },
  shelter: {
    url: raw + 'shelter-of-sky/769db1bd4bf75946ba6c8772bb8ce7971159f80d/dist/assets/shelter.glb',
    stops: [
      { id:'overview', label:'Whole villa', eye:[15,9,23], target:[0,1,0] },
      { id:'terrace', label:'Garden terrace', eye:[-1.5,1.65,6], target:[0,1,-1.5] },
      { id:'living', label:'Living', eye:[.8,1.65,-.4], target:[-1.95,.75,1] },
      { id:'bedroom', label:'West pavilion', eye:[-6.1,1.6,2.6], target:[-4.4,.85,.4] },
    ],
    walk: 'terrace',
  },
  veil: {
    url: raw + 'veil-of-light/df3c23e09f44852bb29c505835aa3db4b588bbc9/dist/assets/optimized/villa-shell.glb',
    stops: [
      { id:'overview', label:'Whole villa', eye:[-26.5,5.8,13], target:[-41.5,2.7,-3.8] },
      { id:'living', label:'Living', eye:[-42.25,1.72,-4.4], target:[-39.35,.98,-6.35] },
      { id:'dining', label:'Dining', eye:[-41.65,1.65,-4.55], target:[-38.5,.98,-1.7] },
    ],
    walk: 'living',
  },
};

async function buildVilla(B, engine, definition) {
  const view = commonScene(B, engine, true);
  const { scene, camera, shadow } = view;
  const { eye, target } = definition.stops[0];
  setCamera(B, camera, eye, target);
  try {
    const url = new URL(definition.url);
    const folder = url.href.slice(0, url.href.lastIndexOf('/') + 1);
    const name = url.pathname.split('/').pop() + url.search;
    const result = await B.SceneLoader.ImportMeshAsync(null, folder, name, scene, undefined, '.glb');
    if (result.meshes.length < 2) throw new Error('The villa model is unavailable.');
    for (const mesh of result.meshes) {
      if (!mesh.getTotalVertices?.()) continue;
      mesh.receiveShadows = true;
      if (!/water|glass|ocean/i.test(mesh.name)) shadow.addShadowCaster(mesh);
    }
    scene.render();
    shadow.getShadowMap().refreshRate = B.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    return view;
  } catch (error) {
    scene.dispose();
    throw error;
  }
}

let runtime;
function script(url) {
  return new Promise((resolve, reject) => {
    const element = document.createElement('script');
    element.src = url;
    const timeout = setTimeout(() => {
      element.remove();
      reject(new Error('The 3D renderer took too long to load.'));
    }, 14000);
    element.onload = () => { clearTimeout(timeout); resolve(); };
    element.onerror = () => { clearTimeout(timeout); element.remove(); reject(new Error('The 3D renderer could not load.')); };
    document.head.append(element);
  });
}

function babylon() {
  if (!runtime) {
    runtime = (async () => {
      if (!window.BABYLON) {
        await script(`https://cdn.jsdelivr.net/npm/babylonjs@${release}/babylon.js`);
      }
      if (!window.BABYLON.SceneLoader.IsPluginForExtensionAvailable('.glb')) {
        await script(`https://cdn.jsdelivr.net/npm/babylonjs-loaders@${release}/babylonjs.loaders.min.js`);
      }
      return window.BABYLON;
    })().catch(error => { runtime = undefined; throw error; });
  }
  return runtime;
}

function setCamera(B, camera, eye, target) {
  camera.setTarget(new B.Vector3(...target));
  camera.setPosition(new B.Vector3(...eye));
  camera.inertialAlphaOffset = 0;
  camera.inertialBetaOffset = 0;
  camera.inertialRadiusOffset = 0;
}

function commonScene(B, engine, forest) {
  const scene = new B.Scene(engine);
  scene.useRightHandedSystem = true;
  scene.clearColor = forest ? new B.Color4(.72, .8, .84, 1) : new B.Color4(.7, .76, .72, 1);
  scene.ambientColor = new B.Color3(.45, .48, .44);
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.exposure = 1.28;
  scene.imageProcessingConfiguration.contrast = 1.08;
  const camera = new B.ArcRotateCamera('Architecture camera', 0, 1, 18, B.Vector3.Zero(), scene);
  camera.fov = .78;
  camera.minZ = .07;
  camera.maxZ = 300;
  camera.lowerRadiusLimit = forest ? 1.1 : 7;
  camera.upperRadiusLimit = forest ? 86 : 34;
  camera.upperBetaLimit = Math.PI / 2 - .012;
  camera.panningSensibility = 0;
  camera.pinchDeltaPercentage = .008;
  camera.wheelDeltaPercentage = .021;
  const sky = new B.HemisphericLight('Sky fill', new B.Vector3(-.28, 1, .3), scene);
  sky.groundColor = new B.Color3(.43, .47, .37);
  sky.specular = new B.Color3(.65, .67, .58);
  sky.intensity = forest ? 1.13 : .9;
  const day = new B.DirectionalLight('Afternoon sun', new B.Vector3(-.6, -1, -.42), scene);
  day.position = forest ? new B.Vector3(32, 35, 12) : new B.Vector3(8, 15, 7);
  day.intensity = forest ? 1.5 : 1.8;
  const shadow = new B.ShadowGenerator(forest ? 1024 : 1024, day);
  shadow.usePercentageCloserFiltering = true;
  shadow.filteringQuality = B.ShadowGenerator.QUALITY_LOW;
  shadow.bias = .001;
  shadow.normalBias = .025;
  return { scene, camera, shadow };
}

async function buildForest(B, engine) {
  const view = commonScene(B, engine, true);
  const { scene, camera, shadow } = view;
  setCamera(B, camera, cameraStops[0].eye, cameraStops[0].target);
  try {
    const result = await B.SceneLoader.ImportMeshAsync(null, forestRoot, 'sanctuary.glb', scene);
    if (result.meshes.length < 2) throw new Error('No architecture meshes were found.');
    for (const mesh of result.meshes) {
      if (!mesh.getTotalVertices?.()) continue;
      mesh.receiveShadows = true;
      if (!/water|glass/i.test(mesh.material?.name ?? '')) shadow.addShadowCaster(mesh);
    }
    // The embedded glTF material maps are the primary source. The HDR provides reflections.
    const environment = new B.HDRCubeTexture(forestRoot + 'pbr/forest.hdr', scene, 128, false, true, false, true);
    scene.environmentTexture = environment;
    scene.environmentIntensity = .8;
    scene.render();
    // The architecture and sun are static, so the shadow map can be reused while orbiting.
    shadow.getShadowMap().refreshRate = B.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
    return view;
  } catch (error) {
    scene.dispose();
    throw error;
  }
}

function buildShell(B, engine, studio) {
  const view = commonScene(B, engine, false);
  const { scene, camera, shadow } = view;
  setCamera(B, camera, [12, 8, 13], [0, 1.45, 0]);
  if (studio) {
    scene.clearColor = new B.Color4(.045,.09,.10,1);
    scene.lights[0].intensity = 1.22;
    scene.lights[1].intensity = 2.05;
    const rim = new B.DirectionalLight('Studio edge light', new B.Vector3(.4,-.5,.62), scene);
    rim.diffuse = new B.Color3(.64,.84,1);
    rim.intensity = .68;
  }

  function finish(name, hex, roughness) {
    const material = new B.PBRMaterial(name, scene);
    material.albedoColor = B.Color3.FromHexString(hex);
    material.metallic = 0;
    material.roughness = roughness;
    return material;
  }
  const plaster = finish('Warm mineral plaster', '#e0d9c6', .83);
  const concrete = finish('Exposed concrete plinth', '#898f7d', .95);
  const timber = finish('Smoked teak', '#855b40', .67);
  const roof = finish('Standing seam charcoal roof', '#4a5351', .51);
  roof.metallic = .24;
  const metal = finish('Anodised frames', '#333c38', .36);
  metal.metallic = .35;
  const glass = finish('Glazed openings', '#a4c5bb', .19);
  glass.alpha = .34;
  glass.backFaceCulling = false;
  const landscape = finish('Gravel and ground cover', studio ? '#263a39' : '#989e79', .98);
  const fabric = finish('Linen upholstery', '#c3bba5', .92);
  const gravel = finish('Stone terrace', '#b8b3a0', .89);
  const leaf = finish('Native foliage', '#4d6e3a', .92);
  const leafLight = finish('Foliage tips', '#75964f', .94);
  const roots = Object.fromEntries(['base','frame','walls','roof'].map(id => [id, new B.TransformNode(id, scene)]));

  function box(name, size, at, material, group, cast = true) {
    const [width, height, depth] = size;
    const mesh = B.MeshBuilder.CreateBox(name, { width, height, depth }, scene);
    mesh.position.set(...at);
    mesh.material = material;
    mesh.receiveShadows = true;
    if (group) mesh.parent = roots[group];
    if (cast && material !== glass) shadow.addShadowCaster(mesh);
    return mesh;
  }
  box('Garden', [56,.12,56], [0,-.21,0], landscape, null, false);
  box('Stone terrace', [13,.15,8], [0,-.10,.55], gravel, 'base');
  box('Concrete slab', [10.1,.32,5.1], [0,.15,0], concrete, 'base');
  for (let i = 0; i < 41; i++) {
    box('Timber deck board', [.239,.10,5.02], [-4.88+i*.244,.34,0], timber, 'base', false);
  }

  for (const z of [-2.42, 2.42]) {
    for (const x of [-4.84,-2.37,0,2.37,4.84]) {
      box('Frame post', [.15,2.65,.15], [x,1.68,z], timber, 'frame');
    }
    box('Continuous beam', [10,.22,.23], [0,3.03,z], timber, 'frame');
  }
  for (const x of [-4.86,-2.44,0,2.44,4.86]) {
    box('Roof bearer', [.16,.24,5], [x,3.04,0], timber, 'frame');
  }
  box('Rear enclosure', [9.84,2.61,.15], [0,1.69,-2.47], plaster, 'walls');
  box('End enclosure', [.16,2.61,4.88], [-4.92,1.69,0], plaster, 'walls');
  box('End return', [.16,2.61,1.84], [4.92,1.69,-1.53], plaster, 'walls');
  box('Front return', [2.38,2.61,.16], [-3.69,1.69,2.48], plaster, 'walls');
  box('Glazed façade', [7.24,2.24,.04], [1.22,1.62,2.50], glass, 'walls', false);
  box('Side glazing', [.04,2.28,2.9], [4.96,1.60,.93], glass, 'walls', false);
  for (const x of [-2.43,-.62,1.19,3.0,4.82]) {
    box('Glazing mullion', [.054,2.28,.07], [x,1.63,2.54], metal, 'walls');
  }
  box('Head rail', [7.3,.075,.08], [1.21,2.78,2.54], metal, 'walls');
  box('Roof deck', [10.55,.18,5.5], [0,3.30,0], roof, 'roof');
  for (let i = 0; i < 23; i++) {
    box('Standing seam', [.032,.038,5.47], [-5.22 + i*.474,3.41,0], metal, 'roof', false);
  }
  box('Sofa base', [2.7,.32,.90], [-2.5,.57,.4], timber, 'base');
  box('Seat cushions', [2.64,.19,.82], [-2.5,.81,.4], fabric, 'base');
  box('Sofa back', [2.67,.47,.18], [-2.5,1.06,-.01], fabric, 'base');
  box('Coffee table', [1.28,.10,.65], [-2.48,.87,1.47], timber, 'base');
  for (const x of [-2.97,-1.99]) {
    for (const z of [1.25,1.69]) box('Table leg', [.07,.43,.07], [x,.59,z], timber, 'base');
  }
  if (!studio) for (const [x,z,scale] of [[-7,-3.6,1.3],[-6.8,4.25,.78],[6.3,-3.1,1.1],[7.9,3.67,.82],[-3.6,-5.9,.92]]) {
    box('Tree trunk', [.21,1.9*scale,.23], [x,.93*scale,z], timber);
    for (let i = 0; i < 4; i++) {
      const mesh = B.MeshBuilder.CreateIcoSphere('Leaf canopy', { radius: (1.0 + i*.055)*scale, subdivisions: 2 }, scene);
      mesh.position.set(x + Math.sin(i*2.5)*.57*scale, (2.1+i*.18)*scale, z+Math.cos(i*2.5)*.66*scale);
      mesh.scaling.set(1.0,.77,1.12);
      mesh.material = i%2 ? leaf : leafLight;
      mesh.receiveShadows = true;
      shadow.addShadowCaster(mesh);
    }
  }
  view.roots = roots;
  view.materials = { base: concrete, frame: timber, walls: plaster, roof };
  return view;
}

export function createArchitecture(canvas, frame, { studio = false } = {}) {
  let engine;
  let B;
  let active;
  let kind;
  let ready;
  let visible = true;
  let exploded = true;
  let layer = 'walls';
  let cameraFrame = 0;

  function stopWalking() {
    if (!active) return;
    active.walkCamera?.detachControl();
    active.scene.activeCamera = active.camera;
  }
  const views = new Map();
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  observer.observe(frame);
  const size = new ResizeObserver(() => engine?.resize());
  size.observe(frame);

  function cancelCamera() {
    if (cameraFrame) cancelAnimationFrame(cameraFrame);
    cameraFrame = 0;
  }

  function moveCamera(eye, target, duration) {
    cancelCamera();
    if (!active) return;
    const view = active;
    const toEye = new B.Vector3(...eye);
    const toTarget = new B.Vector3(...target);
    if (!duration || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCamera(B, view.camera, eye, target);
      return;
    }
    const fromEye = view.camera.position.clone();
    const fromTarget = view.camera.target.clone();
    const start = performance.now();
    const frame = now => {
      if (active !== view) return;
      const progress = Math.min(1, (now - start) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      const pose = B.Vector3.Lerp(fromEye, toEye, eased);
      const look = B.Vector3.Lerp(fromTarget, toTarget, eased);
      setCamera(B, view.camera, pose.asArray(), look.asArray());
      if (progress < 1) cameraFrame = requestAnimationFrame(frame);
      else cameraFrame = 0;
    };
    cameraFrame = requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', cancelCamera);

  function styleShell(view, snap = false) {
    const offsets = {base:0, frame:1.25, walls:2.32, roof:3.48};
    for (const [id, root] of Object.entries(view.roots)) {
      const destination = exploded ? offsets[id] : 0;
      if (snap || matchMedia('(prefers-reduced-motion: reduce)').matches) root.position.y = destination;
      else {
        view.scene.stopAnimation(root);
        const keys = [{frame:0,value:root.position.y},{frame:27,value:destination}];
        const movement = new B.Animation('Separate architectural layers','position.y',60,B.Animation.ANIMATIONTYPE_FLOAT);
        movement.setKeys(keys);
        const easing = new B.CubicEase();
        easing.setEasingMode(B.EasingFunction.EASINGMODE_EASEOUT);
        movement.setEasingFunction(easing);
        view.scene.beginDirectAnimation(root,[movement],0,27,false);
      }
      view.materials[id].emissiveColor = id === layer ? new B.Color3(.07,.11,.08) : B.Color3.Black();
    }
  }

  return {
    async open(next) {
      if (!ready) {
        ready = (async () => {
          B = await babylon();
          if (!B.Engine.isSupported()) throw new Error('WebGL is unavailable on this device.');
          engine = new B.Engine(canvas, true, { preserveDrawingBuffer:false, stencil:true });
          engine.setHardwareScalingLevel(window.devicePixelRatio > 1.8 ? 1.35 : 1);
          engine.runRenderLoop(() => { if (visible && active) active.scene.render(); });
        })().catch(error => { ready = undefined; throw error; });
      }
      await ready;
      if (!views.has(next)) {
        const pending = next === 'forest' ? buildForest(B, engine)
          : next === 'assembly' ? Promise.resolve(buildShell(B, engine, studio))
          : buildVilla(B, engine, nativeModels[next]);
        views.set(next, pending);
      }
      let view;
      try { view = await views.get(next); }
      catch (error) { views.delete(next); throw error; }
      cancelCamera();
      stopWalking();
      active?.camera.detachControl();
      active = view;
      kind = next;
      canvas.hidden = false;
      // Wheel zoom is deliberately removed so a desktop visitor can scroll past the canvas.
      active.camera.inputs.removeByType('ArcRotateCameraMouseWheelInput');
      active.camera.attachControl(canvas, true);
      if (next === 'assembly') styleShell(view, true);
      engine.resize();
      return true;
    },
    pause() {
      cancelCamera();
      stopWalking();
      active?.camera.detachControl();
      active = undefined;
      canvas.hidden = true;
    },
    camera(id, duration = 0) {
      if (!active) return;
      const stop = nativeModels[kind]?.stops.find(item => item.id === id);
      if (!stop) return;
      const walk = active.walkCamera;
      if (walk && active.scene.activeCamera === walk) {
        walk.position.set(...stop.eye);
        walk.setTarget(new B.Vector3(...stop.target));
      } else moveCamera(stop.eye, stop.target, duration);
    },
    walk(enabled) {
      const model = nativeModels[kind];
      if (!active || !model) return;
      cancelCamera();
      const { camera, scene } = active;
      if (!enabled) {
        stopWalking();
        camera.attachControl(canvas, true);
        return;
      }
      camera.detachControl();
      if (!active.walkCamera) {
        const walk = new B.UniversalCamera('Walk camera', B.Vector3.Zero(), scene);
        walk.minZ = .04;
        walk.speed = .65;
        walk.keysUp = [38,87];
        walk.keysDown = [40,83];
        walk.keysLeft = [37,65];
        walk.keysRight = [39,68];
        active.walkCamera = walk;
      }
      scene.activeCamera = active.walkCamera;
      active.walkCamera.attachControl(canvas, true);
      this.camera(model.walk);
    },
    step(direction) {
      const walk = active?.walkCamera;
      if (!walk || active.scene.activeCamera !== walk) return;
      const forward = walk.getForwardRay().direction;
      forward.y = 0;
      forward.normalize();
      const right = B.Vector3.Cross(forward, B.Axis.Y);
      const offset = direction === 'forward' ? forward : direction === 'back' ? forward.negate()
        : direction === 'left' ? right.negate() : right;
      walk.position.addInPlace(offset.scale(.45));
    },
    stopCamera: cancelCamera,
    shell(state) {
      exploded = state.exploded;
      layer = state.layer;
      if (kind === 'assembly' && active) styleShell(active);
    },
    reset() {
      cancelCamera();
      if (!active) return;
      if (nativeModels[kind]) {
        const pose = nativeModels[kind].stops[0];
        setCamera(B, active.camera, pose.eye, pose.target);
      } else setCamera(B, active.camera, [12, 8, 13], [0, 1.45, 0]);
    },
  };
}
