/* Pizza House — the 3D stage.
   A closed pizza box that opens on scroll, her real pizza inside, warm oven light.
   Loaded lazily by app.js so it never blocks first paint. */

import * as THREE from '../vendor/three.module.min.js';

const canvas = document.getElementById('pizzaCanvas');
const stage = document.getElementById('stage');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const conn = navigator.connection || {};
const lowEnd = conn.saveData === true || (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2);
if (canvas && stage && !reduce && !lowEnd) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }

  const DPR = Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.5 : 1.25);
  renderer.setPixelRatio(DPR);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  /* ---------- lights ---------- */
  scene.add(new THREE.HemisphereLight(0xffdcb0, 0x140b06, 0.5));

  const key = new THREE.DirectionalLight(0xffd0a0, 3.4);
  key.position.set(2.4, 7.6, 3.2);
  key.castShadow = false;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 26;
  key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 6; key.shadow.camera.bottom = -6;
  key.shadow.bias = -0.0015;
  key.shadow.radius = 3;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xff6a2a, 2.2);
  rim.position.set(-5, 3.2, -4.5);
  scene.add(rim);

  const fill = new THREE.PointLight(0xffa860, 1.0, 20, 2);
  fill.position.set(-3.2, 2.4, 4.4);
  scene.add(fill);

  const cardboard = cardboardTexture();

  /* ---------- floor shadow ---------- */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.4 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- box ---------- */
  const S = 4.6;      // outer size
  const H = 0.62;     // wall height
  const WT = 0.07;    // wall thickness

  const cardMat = new THREE.MeshStandardMaterial({ map: cardboard, roughness: 0.95, metalness: 0 });
  const box = new THREE.Group();

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(S, 0.07, S), cardMat);
  bottom.position.y = 0.035;
  bottom.receiveShadow = true;
  box.add(bottom);

  const walls = [
    [S, H, WT, 0, H / 2, -S / 2 + WT / 2],
    [S, H, WT, 0, H / 2, S / 2 - WT / 2],
    [WT, H, S - WT * 2, -S / 2 + WT / 2, H / 2, 0],
    [WT, H, S - WT * 2, S / 2 - WT / 2, H / 2, 0]
  ];
  walls.forEach(([w, h, d, x, y, z]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cardMat);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    box.add(m);
  });

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(S - 0.3, 0.02, S - 0.3),
    new THREE.MeshStandardMaterial({ color: 0xf6efdd, roughness: 0.96 })
  );
  paper.position.y = 0.08;
  paper.receiveShadow = true;
  box.add(paper);

  // lid, hinged at the back edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, H + 0.02, -S / 2);
  box.add(lidPivot);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.08, S / 2);
  lidPivot.add(lidGroup);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(S, 0.16, S), cardMat);
  lid.castShadow = true; lid.receiveShadow = true;
  lidGroup.add(lid);

  const lidFaceMat = new THREE.MeshBasicMaterial({ color: 0xf7e8c5, toneMapped: false });
  const lidFace = new THREE.Mesh(
    new THREE.PlaneGeometry(S - 0.26, S - 0.26),
    lidFaceMat
  );
  lidFace.rotation.x = -Math.PI / 2;
  lidFace.position.y = 0.081;
  lidGroup.add(lidFace);

  /* ---------- the pizza (her real photo on a domed disc) ---------- */
  const pizza = new THREE.Group();
  pizza.position.y = 0.1;
  box.add(pizza);

  const R = 1.84;

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R * 0.985, 0.1, 72, 1),
    new THREE.MeshStandardMaterial({ color: 0xc98f4e, roughness: 0.85 })
  );
  body.position.y = 0.05;
  body.castShadow = true; body.receiveShadow = true;
  pizza.add(body);

  const discGeo = new THREE.CircleGeometry(R, 128);
  dome(discGeo, 0.045, R);
  const discMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.02 });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.1;
  disc.receiveShadow = true;
  pizza.add(disc);

  new THREE.TextureLoader().load('assets/img/pizza-top.jpg', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    discMat.map = tex;
    discMat.bumpMap = tex;
    discMat.bumpScale = 0.012;
    discMat.needsUpdate = true;
  });

  scene.add(box);

  /* ---------- logo on the lid ---------- */
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const tex = new THREE.Texture(img);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    lidFaceMat.map = tex;
    lidFaceMat.color.set(0xffffff);
    lidFaceMat.needsUpdate = true;
  };
  img.src = 'assets/img/logo.jpg';

  /* ---------- state ---------- */
  const state = {
    pointer: { x: 0, y: 0 }, target: { x: 0, y: 0 },
    open: 0, fade: 1, scroll: 0, heroH: window.innerHeight
  };

  function layout() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 44 : 34;
    camera.updateProjectionMatrix();
  }
  layout();

  function onScroll(y, heroH) {
    state.scroll = y;
    state.heroH = heroH || window.innerHeight;
  }
  window.PizzaStage = { onScroll };

  if (window.matchMedia('(hover:hover)').matches) {
    window.addEventListener('pointermove', (e) => {
      state.target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      state.target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }
  window.addEventListener('resize', layout);
  window.addEventListener('orientationchange', layout);

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let visible = true;
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  let lastPaint = 0;
  let stillSince = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || state.fade < 0.02) { clock.getDelta(); return; }
    // once the box is fully open and nothing is moving, stop drawing until the next input
    const settled = state.open > 0.995 && state.fade > 0.99 && Math.abs(state.scroll - state.lastScroll) < 0.5;
    if (settled) {
      if (!stillSince) stillSince = now;
      if (now - stillSince > 900) { clock.getDelta(); lastPaint = now; return; }
    } else { stillSince = 0; }
    const idle = now - lastPaint < 33 ? false : true;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (dt < 0.033 && state.scroll === state.lastScroll) { /* still render, keeps damping smooth */ }
    state.lastScroll = state.scroll;
    const t = clock.elapsedTime;
    const p = clamp01(state.scroll / (state.heroH * 1.02));

    state.pointer.x += (state.target.x - state.pointer.x) * Math.min(1, dt * 3);
    state.pointer.y += (state.target.y - state.pointer.y) * Math.min(1, dt * 3);

    const openRaw = easeInOut(clamp01((p - 0.03) / 0.36));
    state.open += (openRaw - state.open) * Math.min(1, dt * 6);
    lidPivot.rotation.x = -state.open * 2.1;

    const camY = 4.5 + state.open * 1.7;
    const camZ = 10.2 - state.open * 1.9;
    camera.position.set(
      Math.sin(t * 0.22) * 0.08 + state.pointer.x * 0.5,
      camY + Math.sin(t * 0.55) * 0.04 - state.pointer.y * 0.3,
      camZ
    );
    camera.lookAt(0, 0.35 + state.open * 0.25, 0);

    pizza.rotation.y += dt * (0.08 + state.open * 0.16);
    box.rotation.y = Math.sin(t * 0.16) * 0.04 + state.pointer.x * 0.05;
    box.position.y = Math.sin(t * 0.85) * 0.018;

    const fade = 1 - clamp01((p - 0.34) / 0.16);
    if (Math.abs(fade - state.fade) > 0.008) {
      state.fade = fade;
      stage.style.opacity = fade.toFixed(3);
      stage.style.visibility = fade < 0.02 ? 'hidden' : 'visible';
    }

    renderer.render(scene, camera);
    lastPaint = now;
  }

  stage.classList.add('is-live');
  requestAnimationFrame(frame);
}

/* ---------- geometry helpers ---------- */

// push a flat circle into a shallow dome so it catches the key light
function dome(geo, height, radius) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = Math.min(1, Math.hypot(v.x, v.y) / radius);
    v.z += height * (1 - d * d);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
}

function canvas2d(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, x: c.getContext('2d') };
}

function cardboardTexture() {
  const { c, x } = canvas2d(512);
  x.fillStyle = '#dcc7a4';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const a = Math.random() * 0.08;
    x.fillStyle = Math.random() > 0.5 ? `rgba(122,92,58,${a})` : `rgba(255,248,230,${a})`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  for (let i = 0; i < 22; i++) {
    x.strokeStyle = `rgba(140,110,74,${0.04 + Math.random() * 0.05})`;
    x.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 512;
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 2);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.4, 1.4);
  return t;
}
