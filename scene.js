import * as THREE from './vendor/three.module.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const container = document.querySelector('.hero-sculpture');
const stage = container.querySelector('.sculpture-stage');
const canvas = stage.querySelector('canvas');
const expandButton = container.querySelector('.sculpture-expand');
const hint = container.querySelector('.sculpture-hint');
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let renderer;

// WebGL is optional: a CSS sculpture stays visible if graphics are unavailable.
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: devicePixelRatio < 2, powerPreference: 'low-power' });
  initialize();
} catch (error) {
  renderer?.dispose();
  container.classList.add('scene-unavailable');
  hint.textContent = 'CÓDIGO EM OUTRA DIMENSÃO';
  expandButton.hidden = true;
  stage.removeAttribute('tabindex');
  stage.setAttribute('aria-label', 'Escultura geométrica decorativa');
  console.warn('A visualização 3D está usando a alternativa em CSS.');
}

function initialize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 761 ? 1.3 : 1.7));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 50);
  camera.position.set(0, .1, 8.4);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xe2ffd0, 0x243027, 2));
  const key = new THREE.DirectionalLight(0xffffff, 4);
  key.position.set(-3, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xb6ff45, 5);
  rim.position.set(3, -1, -2); scene.add(rim);

  const assembly = new THREE.Group();
  const core = new THREE.Group();
  assembly.add(core); scene.add(assembly);
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xc4cec0, metalness: .95, roughness: .19, clearcoat: 1, clearcoatRoughness: .2, envMapIntensity: 1.2 });
  const lime = new THREE.MeshPhysicalMaterial({ color: 0xc5f96b, metalness: .35, roughness: .26, clearcoat: .9 });
  const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(.94, .29, 144, 20, 2, 3), chrome);
  knot.rotation.set(.3, -.3, -.35); core.add(knot);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.65, .043, 12, 120), lime);
  band.rotation.set(1.12, .32, -.2); assembly.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(1.83, .014, 8, 120), chrome);
  band2.rotation.set(.4, 1.25, .7); assembly.add(band2);
  const nodes = [];
  const beadGeometry = new THREE.IcosahedronGeometry(.13, 1);
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2;
    const node = new THREE.Mesh(beadGeometry, i % 3 ? chrome : lime);
    const origin = new THREE.Vector3(Math.cos(angle) * 1.65, Math.sin(angle) * .66, Math.sin(angle) * 1.48);
    node.position.copy(origin); assembly.add(node); nodes.push({ mesh: node, origin });
  }
  const haloGeometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 75; i++) {
    const angle = i * 2.39996;
    const radius = 2.2 + (i % 7) * .07;
    positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, Math.sin(i * 1.7) * .7 - .8);
  }
  haloGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const halo = new THREE.Points(haloGeometry, new THREE.PointsMaterial({ color: 0x9ba78e, size: .017, transparent: true, opacity: .5 }));
  scene.add(halo);

  let frame = 0;
  let inView = true;
  let contextLost = false;
  let paused = root.classList.contains('motion-paused') || reduced.matches;
  let lastTime = 0;
  let time = 0;
  let drag = null;
  const target = { x: -.22, y: -.35, expansion: 0, scroll: 0 };
  const current = { ...target };
  let expanded = false;
  let pointerX = 0, pointerY = 0;
  const ease = (a, b, k) => a + (b - a) * k;

  function render(now = performance.now()) {
    frame = 0;
    if (contextLost || document.hidden || !inView) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, .05) : 1 / 60;
    lastTime = now;
    if (!paused) time += dt;
    const smoothing = paused ? 1 : 1 - Math.exp(-7 * dt);
    current.x = ease(current.x, target.x, smoothing);
    current.y = ease(current.y, target.y, smoothing);
    current.expansion = ease(current.expansion, target.expansion, smoothing);
    current.scroll = ease(current.scroll, target.scroll, smoothing);
    assembly.rotation.set(current.x + pointerY * .08, current.y + time * .12 + current.scroll * .8 + pointerX * .08, current.scroll * -.22);
    assembly.position.y = paused ? 0 : Math.sin(time * .7) * .09;
    assembly.scale.setScalar(1 - current.scroll * .12);
    knot.rotation.y = time * .06;
    knot.scale.setScalar(1 - current.expansion * .17);
    band.rotation.z = -.2 + time * .09;
    band2.rotation.z = .7 - time * .08;
    band.scale.setScalar(1 + current.expansion * .17);
    band2.scale.setScalar(1 + current.expansion * .12);
    nodes.forEach(({ mesh, origin }, i) => {
      mesh.position.copy(origin).multiplyScalar(1 + current.expansion * .33);
      mesh.rotation.set(time * .1 + i, time * .18 + i, 0);
    });
    halo.rotation.z = -time * .015;
    renderer.render(scene, camera);
    if (!paused) frame = requestAnimationFrame(render);
  }
  function requestRender() {
    if (!frame && inView && !document.hidden && !contextLost) frame = requestAnimationFrame(render);
  }
  function resize() {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    requestRender();
  }
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting;
    lastTime = 0;
    if (!inView) { cancelAnimationFrame(frame); frame = 0; } else requestRender();
  }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else requestRender();
  });
  document.addEventListener('portfolio-motion', event => {
    paused = event.detail.paused || reduced.matches;
    pointerX = 0; pointerY = 0;
    lastTime = 0;
    cancelAnimationFrame(frame); frame = 0; requestRender();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches || root.classList.contains('motion-paused');
    cancelAnimationFrame(frame); frame = 0; requestRender();
  });
  addEventListener('scroll', () => {
    if (!paused) target.scroll = Math.min(1, scrollY / document.querySelector('.hero').offsetHeight);
    // No perpetual loop is started for reduced motion; the frozen object stays still.
  }, { passive: true });
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: target.x, startY: target.y };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', event => {
    if (drag && drag.id === event.pointerId) {
      target.y = drag.startY + (event.clientX - drag.x) * .009;
      target.x = Math.max(-1.1, Math.min(1.1, drag.startX + (event.clientY - drag.y) * .006));
      requestRender();
    } else if (!paused && event.pointerType === 'mouse') {
      const rect = stage.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - .5) * 2;
      pointerY = ((event.clientY - rect.top) / rect.height - .5) * 2;
    }
  });
  function release() { drag = null; stage.classList.remove('dragging'); }
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);
  stage.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });
  stage.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') target.y -= .22;
    if (event.key === 'ArrowRight') target.y += .22;
    if (event.key === 'ArrowUp') target.x -= .15;
    if (event.key === 'ArrowDown') target.x += .15;
    if (event.key === 'Home') { target.x = -.22; target.y = -.35; }
    target.x = Math.max(-1.1, Math.min(1.1, target.x));
    requestRender();
  });
  expandButton.addEventListener('click', () => {
    expanded = !expanded;
    target.expansion = expanded ? 1 : 0;
    expandButton.setAttribute('aria-pressed', String(expanded));
    expandButton.innerHTML = expanded ? 'Reagrupar <span aria-hidden="true">↙</span>' : 'Expandir <span aria-hidden="true">↗</span>';
    requestRender();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); contextLost = true;
    cancelAnimationFrame(frame); frame = 0;
    container.classList.remove('scene-ready');
    expandButton.disabled = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false; lastTime = 0;
    container.classList.add('scene-ready'); expandButton.disabled = false; resize();
  });
  resize();
  renderer.render(scene, camera);
  container.classList.add('scene-ready');
  expandButton.disabled = false;
}
