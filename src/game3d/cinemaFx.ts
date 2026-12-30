import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// ============================================================================
// 1. ANIMATED REFLECTIVE PBR WATER SHADER (onBeforeCompile over MeshPhysicalMaterial)
// ============================================================================
export interface AnimatedWaterHandle {
  material: THREE.MeshPhysicalMaterial;
  update: (elapsed: number) => void;
}

export function createAnimatedWaterMaterial(
  waterTex: THREE.Texture
): AnimatedWaterHandle {
  const timeUniform = { value: 0 };
  const material = new THREE.MeshPhysicalMaterial({
    map: waterTex,
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = timeUniform;

    shader.vertexShader =
      'uniform float uWaterTime;\nvarying vec3 vWaterWorldPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float w1 = sin(wp.x * 1.15 + uWaterTime * 3.1) * 0.028;
        float w2 = cos(wp.z * 2.2 - uWaterTime * 2.4) * 0.022;
        transformed.z += w1 + w2;
        vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader =
      'uniform float uWaterTime;\nvarying vec3 vWaterWorldPos;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float flowA = sin(vWaterWorldPos.x * 1.9 + uWaterTime * 3.6 + cos(vWaterWorldPos.z * 2.7));
        float flowB = cos(vWaterWorldPos.x * 3.4 - uWaterTime * 2.8 + vWaterWorldPos.z * 3.1);
        float caustic = smoothstep(0.58, 0.98, (flowA + flowB) * 0.5 + 0.35);
        totalEmissiveRadiance += vec3(0.32, 0.78, 0.98) * caustic * 0.95;`
      );
  };
  material.customProgramCacheKey = () => 'ariq-water-pbr-v2';

  return {
    material,
    update: (elapsed: number) => {
      timeUniform.value = elapsed;
    },
  };
}

// ============================================================================
// 2. GOLDEN VOLUMETRIC SUNBEAMS + FLOATING DUST MOTES
// ============================================================================
export interface SunbeamRigHandle {
  group: THREE.Group;
  update: (elapsed: number, centerX: number, centerZ: number) => void;
  dispose: () => void;
}

export function createSunbeamRig3D(): SunbeamRigHandle {
  // Clean non-glare rig: removes blinding additive yellow beams/dust haze so daylight scenes stay crisp
  const group = new THREE.Group();

  return {
    group,
    update: () => {},
    dispose: () => {},
  };
}

// ============================================================================
// 3. EXPLODING 3D FEATHER BURST POOL (for Slow-Motion Pillow Impact Frames)
// ============================================================================
interface FeatherItem {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
  phase: number;
}

export interface FeatherPoolHandle {
  spawnBurst: (x: number, y: number, z: number, count?: number) => void;
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

export function createFeatherBurstPool(scene: THREE.Scene, poolSize = 32): FeatherPoolHandle {
  // Curved elongated feather geometry
  const geo = new THREE.PlaneGeometry(0.14, 0.42, 1, 3);
  const posAttr = geo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const x = posAttr.getX(i);
    // Taper ends and add slight curl along Z
    const taper = 1 - Math.abs(y / 0.21) * 0.65;
    posAttr.setX(i, x * taper);
    posAttr.setZ(i, Math.sin(y * 7) * 0.035);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 1.25,
    roughness: 0.52,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96,
  });

  const feathers: FeatherItem[] = [];
  for (let i = 0; i < poolSize; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene.add(mesh);
    feathers.push({
      active: false,
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      life: 0,
      maxLife: 1.6,
      phase: i * 0.7,
    });
  }

  const spawnBurst = (x: number, y: number, z: number, count = 14) => {
    let spawned = 0;
    for (const f of feathers) {
      if (f.active) continue;
      f.active = true;
      f.life = 0;
      f.maxLife = 1.45 + Math.random() * 0.75;
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.8;
      f.vx = Math.cos(ang) * spd;
      f.vy = 2.2 + Math.random() * 3.5;
      f.vz = Math.sin(ang) * spd;
      f.rx = (Math.random() - 0.5) * 7;
      f.ry = (Math.random() - 0.5) * 7;
      f.rz = (Math.random() - 0.5) * 7;
      f.mesh.position.set(x, y, z);
      f.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      f.mesh.scale.setScalar(0.85 + Math.random() * 0.55);
      f.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  };

  const update = (dt: number, elapsed: number) => {
    for (const f of feathers) {
      if (!f.active) continue;
      f.life += dt;
      if (f.life >= f.maxLife) {
        f.active = false;
        f.mesh.visible = false;
        continue;
      }
      // Air resistance & gentle feather flutter
      f.vx *= Math.pow(0.28, dt);
      f.vz *= Math.pow(0.28, dt);
      f.vy = Math.max(-1.6, f.vy - 4.2 * dt);
      const flutter = Math.sin(elapsed * 8 + f.phase) * 0.85 * dt;
      f.mesh.position.x += f.vx * dt + flutter;
      f.mesh.position.y += f.vy * dt;
      f.mesh.position.z += f.vz * dt;
      f.mesh.rotation.x += f.rx * dt;
      f.mesh.rotation.y += f.ry * dt;
      f.mesh.rotation.z += f.rz * dt;
      const fade = Math.max(0, 1 - Math.pow(f.life / f.maxLife, 2));
      f.mesh.scale.setScalar(0.85 * fade + 0.15);
    }
  };

  const dispose = () => {
    geo.dispose();
    mat.dispose();
  };

  return { spawnBurst, update, dispose };
}

// ============================================================================
// 4. 8D CINEMATIC POST-PROCESSING PIPELINE (Bloom + Chromatic Dash + Vignette)
// ============================================================================
const Cinematic8DShader = {
  uniforms: {
    tDiffuse: { value: null },
    uDashAmount: { value: 0 },
    uSlowMoAmount: { value: 0 },
    uVignette: { value: 0.12 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uDashAmount;
    uniform float uSlowMoAmount;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 dir = vUv - vec2(0.5);
      float dist = length(dir);
      float aber = (0.0008 + uDashAmount * 0.0085 + uSlowMoAmount * 0.004) * dist;

      float r = texture2D(tDiffuse, vUv + dir * aber).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir * aber).b;
      vec3 col = vec3(r, g, b);

      // Subtle cinema edge framing + neutral high-clarity impact contrast
      float vig = smoothstep(0.98, 0.42, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);
      col = mix(col, col * vec3(1.03, 1.01, 0.98), uSlowMoAmount * 0.35);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export interface CinematicComposerHandle {
  render: () => void;
  setSize: (w: number, h: number) => void;
  setEffects: (dashAmount: number, slowMoAmount: number) => void;
  dispose: () => void;
}

export function createCinematicComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isSoftwareGl: boolean
): CinematicComposerHandle {
  if (isSoftwareGl) {
    return {
      render: () => renderer.render(scene, camera),
      setSize: () => {},
      setEffects: () => {},
      dispose: () => {},
    };
  }

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // High HDR threshold (1.25) keeps daylight crisp with zero white washout
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
    0.18,
    0.22,
    1.25
  );
  composer.addPass(bloomPass);

  const cinemaPass = new ShaderPass(Cinematic8DShader);
  composer.addPass(cinemaPass);

  return {
    render: () => {
      composer.render();
    },
    setSize: (w: number, h: number) => {
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    },
    setEffects: (dashAmount: number, slowMoAmount: number) => {
      cinemaPass.uniforms.uDashAmount.value = dashAmount;
      cinemaPass.uniforms.uSlowMoAmount.value = slowMoAmount;
    },
    dispose: () => {
      bloomPass.dispose();
      composer.dispose();
    },
  };
}
