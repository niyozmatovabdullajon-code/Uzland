import { travel, zoneAt } from './navigation';
import * as T from 'three';
import { architecture } from './architecture';
import { people } from './people';
import { shapes } from './shapes';
import { kitchen } from './kitchen';
export type Mode = 'intro' | 'walk' | 'map' | 'cook' | 'gate';
export type Controls = {
  mode: Mode;
  x: number;
  z: number;
  dish: number;
  step: number;
  target: [number, number] | null;
};
export function mount(
  canvas: HTMLCanvasElement,
  c: Controls,
  girl: boolean,
  chopon: boolean,
  near: (n: string) => void,
  fail: () => void,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const software =
    !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.08, 180);
  scene.background = new T.Color('#d8e7e6');
  scene.fog = new T.FogExp2('#f3dabc', 0.011);
  const sun = new T.DirectionalLight('#ffebcf', 2.15);
  sun.position.set(-15, 19, 12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, bottom: -20, top: 20, near: 0.1, far: 60 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.033;
  renderer.shadowMap.enabled = !software;
  renderer.shadowMap.type = T.PCFShadowMap;
  scene.add(sun, new T.HemisphereLight('#deefff', '#e8c9a2', 1.56));
  const kit = shapes(),
    environment = architecture(scene, kit, fail),
    cast = people(scene, kit, girl, chopon),
    cook = kitchen(scene, kit);
  const hero = cast.player.root,
    at = hero.position;
  hero.rotation.y = Math.PI;
  const keys = new Set<string>(),
    motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scale = Math.min(devicePixelRatio, 1.55),
    frame = 0,
    last = 0,
    time = 0,
    walk = 0,
    zone = '',
    samples = 0,
    elapsed = 0;
  const resize = () => {
    const w = canvas.clientWidth || 1,
      h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(software ? 0.68 : scale, Math.sqrt(1750000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 66 : 51;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const down = (e: KeyboardEvent) => {
    if (
      !e.repeat &&
      c.mode === 'walk' &&
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(
        e.code,
      )
    ) {
      keys.add(e.code);
      e.preventDefault();
      c.target = null;
    }
  };
  const up = (e: KeyboardEvent) => keys.delete(e.code);
  const clear = () => {
    keys.clear();
    c.x = c.z = 0;
    last = 0;
  };
  const visibility = () => {
    clear();
    cancelAnimationFrame(frame);
    if (!document.hidden) frame = requestAnimationFrame(tick);
  };
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    fail();
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', visibility);
  canvas.addEventListener('webglcontextlost', lost);
  const eye = new T.Vector3(),
    focus = new T.Vector3(),
    look = new T.Vector3();
  const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  function tick(now: number) {
    const raw = last ? (now - last) * 0.001 : 0,
      dt = Math.min(raw, 0.1);
    last = now;
    time += dt;
    if (raw > 0 && raw < 0.25) {
      samples++;
      elapsed += raw;
      if (samples >= 90) {
        const next = T.MathUtils.clamp(
          scale + (elapsed > 1.95 ? -0.15 : elapsed < 1.59 ? 0.05 : 0),
          0.72,
          Math.min(devicePixelRatio, 1.55),
        );
        if (next !== scale) {
          scale = next;
          resize();
        }
        samples = elapsed = 0;
      }
    }
    let dx = c.x + key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
      dz = c.z + key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp');
    if (c.mode !== 'walk') {
      clearInput();
      dx = dz = 0;
    }
    const input = { x: dx, z: dz, target: c.target };
    const heading = travel(at, input, dt);
    c.target = input.target;
    if (heading !== null) {
      hero.rotation.y = heading;
      walk += dt * 10;
    }
    const n = zoneAt(at.x, at.z);
    if (n !== zone) {
      zone = n;
      near(n);
    }
    const calm = motion ? 0 : time;
    environment(calm);
    cast.animate(calm, heading !== null ? 0.55 * Math.sin(walk) : 0);
    cook(calm, c.dish, c.step);
    const narrow = camera.aspect < 0.8;
    if (c.mode === 'intro') {
      eye.set(Math.sin(calm * 0.123) * 1.45, 3.1, narrow ? 11 : 9);
      focus.set(0, narrow ? 5 : 6.2, -11);
    } else if (c.mode === 'cook') {
      eye.set(4.94, 2.82, 3.96);
      focus.set(narrow ? 4.94 : 5.48, narrow ? 1.24 : 1.53, 2.62);
    } else if (c.mode === 'map') {
      eye.set(0, Math.max(24, 16 / camera.aspect), 3);
      focus.set(0, 0, 1);
    } else {
      eye.set(at.x * 0.93, 3.27, at.z + 5.2);
      focus.set(at.x, 1.5, at.z - 2.45);
    }
    const alpha = motion || !raw ? 1 : 1 - Math.exp(-Math.min(0.35, raw) * 6);
    camera.position.lerp(eye, alpha);
    look.lerp(focus, alpha);
    camera.lookAt(look);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  }
  function clearInput() {
    keys.clear();
    c.x = c.z = 0;
  }
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', clear);
    document.removeEventListener('visibilitychange', visibility);
    canvas.removeEventListener('webglcontextlost', lost);
    const resources = new Set<{ dispose: () => void }>();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) resources.add(o);
      if (o instanceof T.Mesh || o instanceof T.Sprite) {
        resources.add(o.geometry);
        resources.add(o.material);
        if (o.material.map) resources.add(o.material.map);
      }
    });
    resources.forEach((r) => r.dispose());
    sun.shadow.dispose();
    renderer.dispose();
  };
}
