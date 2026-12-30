import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Gender, Outfit } from '../game/types';
import { createProceduralTextures } from './textures';
import {
  createBush3D,
  createCarvedGate3D,
  createHero3D,
  createMulberryTree3D,
  createStreetLamp3D,
  createWoodenBridge3D,
} from './models';
import { createAnimatedWaterMaterial, createCinematicComposer } from './cinemaFx';

interface StartMenu3DViewProps {
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarUrl: string | null;
}

interface FlyingBirdRig {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  cx: number;
  cz: number;
  radiusX: number;
  radiusZ: number;
  baseY: number;
  speed: number;
  phase: number;
}

interface SwayingTreeRig {
  group: THREE.Group;
  phase: number;
  amp: number;
}

export const StartMenu3DView: React.FC<StartMenu3DViewProps> = ({
  gender,
  outfit,
  speedBoosted,
  avatarUrl,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef<StartMenu3DViewProps>({
    gender,
    outfit,
    speedBoosted,
    avatarUrl,
  });
  const appearanceSyncRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    propsRef.current = { gender, outfit, speedBoosted, avatarUrl };
    appearanceSyncRef.current?.();
  }, [gender, outfit, speedBoosted, avatarUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = Math.max(320, container.clientWidth);
    const initH = Math.max(240, container.clientHeight);
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 105, 290);

    const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.2, 260);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.28;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x8ec2e6, 0x4a3b2b, 0.48);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.42);
    sunLight.position.set(12, 22, 16);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.radius = 3;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -20;
    sunLight.shadow.camera.right = 20;
    sunLight.shadow.camera.top = 20;
    sunLight.shadow.camera.bottom = -20;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createProceduralTextures(maxAnisotropy);
    textures.grass.repeat.set(36, 36);
    textures.road.repeat.set(4, 18);
    textures.roadBump.repeat.set(4, 18);
    textures.paxsaBump.repeat.set(2, 1);

    const extraTextures: THREE.Texture[] = [];
    const registerTex = <T extends THREE.Texture>(t: T): T => {
      extraTextures.push(t);
      return t;
    };

    // Ground & Village Road
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const grassMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 })
    );
    grassMesh.rotation.x = -Math.PI / 2;
    grassMesh.position.set(0, 0, -45);
    grassMesh.receiveShadow = true;
    worldGroup.add(grassMesh);

    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 90),
      new THREE.MeshStandardMaterial({
        map: textures.road,
        bumpMap: textures.roadBump,
        bumpScale: 0.04,
        roughness: 0.88,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(-1.1, 0.02, -32);
    roadMesh.receiveShadow = true;
    worldGroup.add(roadMesh);

    const curbMat = new THREE.MeshStandardMaterial({
      map: textures.concrete,
      bumpMap: textures.concreteBump,
      bumpScale: 0.02,
      roughness: 0.8,
    });
    for (const sx of [-4.65, 2.45]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 90), curbMat);
      curb.position.set(sx, 0.07, -32);
      curb.receiveShadow = true;
      curb.castShadow = true;
      worldGroup.add(curb);
    }

    for (const lz of [-4.5, -19.5, -34.0]) {
      const lLamp = createStreetLamp3D(false);
      lLamp.position.set(-5.0, 0, lz);
      const rLamp = createStreetLamp3D(false);
      rLamp.position.set(2.8, 0, lz - 6);
      rLamp.rotation.y = Math.PI;
      worldGroup.add(lLamp, rLamp);
    }

    for (const [bx, bz, bs] of [
      [-5.5, -1.8, 1.0],
      [-5.9, -7.2, 0.85],
      [3.3, -2.5, 1.05],
      [3.5, -7.4, 0.9],
      [-5.3, -13.6, 1.0],
      [3.4, -14.2, 0.95],
    ] as [number, number, number][]) {
      const bush = createBush3D(bs);
      bush.position.set(bx, 0, bz);
      worldGroup.add(bush);
    }

    // Distant Fergana Mountain Ring
    const mountainRockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    for (let i = 0; i < 16; i++) {
      const x = -115 + i * 16;
      const z = -115 - (i % 3) * 18;
      const h = 24 + (i % 4) * 9;
      const r = 18 + (i % 3) * 6;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mountainRockMat);
      peak.position.set(x, h / 2 - 0.5, z);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), snowCapMat);
      cap.position.set(x, h * 0.81, z);
      worldGroup.add(peak, cap);
    }

    // Iconic Nursux Carved Wooden Gate & Earthen Paxsa Walls
    const gate = createCarvedGate3D(textures);
    gate.position.set(-1.1, 0, -8.5);
    worldGroup.add(gate);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 768;
    signCanvas.height = 176;
    const sctx = signCanvas.getContext('2d')!;
    sctx.fillStyle = '#064E3B';
    sctx.fillRect(0, 0, 768, 176);
    sctx.strokeStyle = '#FBBF24';
    sctx.lineWidth = 10;
    sctx.strokeRect(8, 8, 752, 160);
    sctx.fillStyle = '#FEF3C7';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.font = '900 48px "Plus Jakarta Sans", sans-serif';
    sctx.fillText('NURSUX QISHLOG‘I', 384, 68);
    sctx.fillStyle = '#6EE7B7';
    sctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    sctx.fillText('Farg‘ona sarguzashtining boshlanishi', 384, 126);
    const gateSignTex = registerTex(new THREE.CanvasTexture(signCanvas));
    gateSignTex.colorSpace = THREE.SRGBColorSpace;
    gateSignTex.anisotropy = maxAnisotropy;

    const gateBanner = new THREE.Mesh(
      new THREE.BoxGeometry(3.7, 0.88, 0.16),
      new THREE.MeshStandardMaterial({ map: gateSignTex, roughness: 0.35 })
    );
    gateBanner.position.set(-1.1, 4.15, -7.75);
    gateBanner.castShadow = true;
    worldGroup.add(gateBanner);

    const paxsaMat = new THREE.MeshStandardMaterial({
      map: textures.paxsa,
      bumpMap: textures.paxsaBump,
      bumpScale: 0.055,
      roughness: 0.88,
    });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.92 });
    for (const wx of [-12.5, 10.3]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(19.2, 2.75, 0.95), paxsaMat);
      wall.position.set(wx, 1.375, -8.5);
      wall.castShadow = true;
      wall.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(19.38, 0.22, 1.12), wallCapMat);
      cap.position.set(wx, 2.84, -8.5);
      cap.castShadow = true;
      worldGroup.add(wall, cap);
    }

    // Shimmering Ariq Water Canal & Wooden Bridge
    const animatedWater = createAnimatedWaterMaterial(textures.water);
    const canalWater = new THREE.Mesh(new THREE.PlaneGeometry(80, 3.2, 32, 4), animatedWater.material);
    canalWater.rotation.x = -Math.PI / 2;
    canalWater.position.set(0, 0.05, -16.0);
    canalWater.receiveShadow = true;
    worldGroup.add(canalWater);

    const bridge = createWoodenBridge3D(textures, 4.4, 4.2);
    bridge.position.set(-1.1, 0, -16.0);
    worldGroup.add(bridge);

    // Swaying Mulberry & Poplar Trees
    const swayingTrees: SwayingTreeRig[] = [];
    const mulberryPositions: [number, number, boolean][] = [
      [-6.8, -5.0, true],
      [4.5, -5.6, false],
      [-9.8, -12.5, false],
      [6.4, -13.0, false],
      [-5.6, -22.0, false],
      [4.2, -25.0, true],
      [-12.5, -2.5, false],
    ];
    mulberryPositions.forEach(([tx, tz, ancient], idx) => {
      const tree = createMulberryTree3D(textures, ancient);
      tree.position.set(tx, 0, tz);
      worldGroup.add(tree);
      swayingTrees.push({ group: tree, phase: idx * 0.95, amp: 0.025 + (idx % 2) * 0.01 });
    });

    // Slender Fergana Poplar Trees swaying behind the village walls
    const poplarTrunkMat = new THREE.MeshStandardMaterial({
      map: textures.wood,
      color: 0x7c4d25,
      roughness: 0.88,
    });
    const poplarLeafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 });
    const poplarCoords: [number, number][] = [
      [-15, -11],
      [-11, -18],
      [-7, -29],
      [8, -11],
      [12, -19],
      [7, -32],
    ];
    poplarCoords.forEach(([px, pz], idx) => {
      const pop = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 4.2, 8), poplarTrunkMat);
      trunk.position.y = 2.1;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 8), poplarLeafMat);
      crown.position.y = 5.4;
      crown.castShadow = true;
      pop.add(trunk, crown);
      pop.position.set(px, 0, pz);
      worldGroup.add(pop);
      swayingTrees.push({ group: pop, phase: idx * 1.15 + 0.5, amp: 0.036 });
    });

    // Animated Flying 3D Birds overhead in the azure sky
    const birds: FlyingBirdRig[] = [];
    const birdBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const birdWingMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    const birdBodyGeo = new THREE.ConeGeometry(0.08, 0.34, 6);
    birdBodyGeo.rotateX(Math.PI / 2);
    const birdWingGeo = new THREE.PlaneGeometry(0.36, 0.14);
    birdWingGeo.translate(0.18, 0, 0);

    for (let i = 0; i < 7; i++) {
      const root = new THREE.Group();
      const body = new THREE.Mesh(birdBodyGeo, birdBodyMat);
      const leftWing = new THREE.Mesh(birdWingGeo, birdWingMat);
      leftWing.rotation.y = Math.PI;
      const rightWing = new THREE.Mesh(birdWingGeo, birdWingMat);
      root.add(body, leftWing, rightWing);
      scene.add(root);
      birds.push({
        root,
        leftWing,
        rightWing,
        cx: -2 + (i % 3) * 3,
        cz: -14 - (i % 2) * 6,
        radiusX: 7 + i * 1.8,
        radiusZ: 5 + i * 1.4,
        baseY: 5.4 + (i % 4) * 0.9,
        speed: 0.36 + (i % 3) * 0.08,
        phase: i * 1.1,
      });
    }

    // Selective HDR Glowing Coins floating along the gate path
    const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      metalness: 0.88,
      roughness: 0.16,
    });
    const coins: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(coinGeo, coinMat);
      c.rotation.z = Math.PI / 2;
      c.position.set(-1.1 + (i % 2 === 0 ? -0.8 : 0.8), 0.95, -2.2 - i * 1.65);
      c.castShadow = true;
      worldGroup.add(c);
      coins.push(c);
    }

    // Live Hero Character (on left side so right glass card stays completely clear on desktop!)
    const hero = createHero3D(textures);
    hero.root.position.set(-1.75, 0, 0.75);
    hero.root.rotation.y = 0.28;
    scene.add(hero.root);

    const composer = createCinematicComposer(renderer, scene, camera, initW, initH, isSoftwareGl);

    // Selfie & Appearance Sync
    let loadedAvatarTex: THREE.Texture | null = null;
    let lastAvatarUrl: string | null = null;

    const syncAppearance = () => {
      const { gender: g, outfit: o, speedBoosted: sb, avatarUrl: url } = propsRef.current;
      if (url !== lastAvatarUrl) {
        lastAvatarUrl = url;
        if (loadedAvatarTex) {
          loadedAvatarTex.dispose();
          loadedAvatarTex = null;
        }
        if (url) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const tex = new THREE.Texture(img);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            loadedAvatarTex = tex;
            hero.updateAppearance(g, o, sb, loadedAvatarTex);
          };
          img.src = url;
        } else {
          hero.updateAppearance(g, o, sb, null);
        }
      } else {
        hero.updateAppearance(g, o, sb, loadedAvatarTex);
      }
    };
    appearanceSyncRef.current = syncAppearance;
    syncAppearance();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag to inspect Hero under Chust Do'ppi
    let heroYawOffset = 0;
    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      heroYawOffset += dx * 0.012;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      // Water ripples & caustics
      textures.water.offset.x = (elapsed * 0.42) % 1;
      animatedWater.update(elapsed);

      // Gentle breeze swaying trees
      for (const t of swayingTrees) {
        t.group.rotation.z = Math.sin(elapsed * 1.35 + t.phase) * t.amp;
        t.group.rotation.x = Math.cos(elapsed * 0.95 + t.phase) * t.amp * 0.6;
      }

      // Soaring 3D birds
      for (const b of birds) {
        const ang = elapsed * b.speed + b.phase;
        const bx = b.cx + Math.cos(ang) * b.radiusX;
        const bz = b.cz + Math.sin(ang) * b.radiusZ;
        const by = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 0.45;
        const dx = -Math.sin(ang) * b.radiusX * b.speed;
        const dz = Math.cos(ang) * b.radiusZ * b.speed;
        b.root.position.set(bx, by, bz);
        b.root.rotation.y = Math.atan2(dx, dz);
        const flap = Math.sin(elapsed * 10.5 + b.phase) * 0.55;
        b.leftWing.rotation.z = flap;
        b.rightWing.rotation.z = -flap;
      }

      // Spinning coins
      coins.forEach((c, idx) => {
        c.rotation.y = elapsed * 2.4 + idx;
        c.position.y = 0.92 + Math.sin(elapsed * 3.0 + idx) * 0.12;
      });

      // Live Hero Waving & Breathing Animation
      if (!dragging) {
        heroYawOffset = THREE.MathUtils.damp(heroYawOffset, Math.sin(elapsed * 0.55) * 0.24, 2.2, dt);
      }
      hero.root.rotation.y = 0.3 + heroYawOffset;
      hero.bodyPivot.position.y = 0.88 + Math.sin(elapsed * 2.4) * 0.02;
      hero.headPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.12;
      hero.headPivot.rotation.z = Math.sin(elapsed * 1.7) * 0.04;
      hero.leftArmPivot.rotation.z = 0.12 + Math.sin(elapsed * 2.0) * 0.04;
      hero.leftElbowPivot.rotation.x = -0.18;
      hero.rightArmPivot.rotation.x = -2.15 + Math.sin(elapsed * 5.2) * 0.08;
      hero.rightArmPivot.rotation.z = -0.32;
      hero.rightElbowPivot.rotation.x = -0.38;
      hero.rightElbowPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.34;
      hero.leftKneePivot.rotation.x = 0.04;
      hero.rightKneePivot.rotation.x = 0.04;

      // Responsive Camera Framing (keeps Hero clear on desktop left, upper half on mobile)
      const isWide = container.clientWidth >= 900;
      const targetCamX = (isWide ? -0.35 : -1.65) + Math.sin(elapsed * 0.35) * 0.22;
      const targetCamY = (isWide ? 1.62 : 1.55) + Math.sin(elapsed * 0.5) * 0.06;
      const targetCamZ = isWide ? 4.45 : 4.85;
      const lookX = isWide ? -0.55 : -1.72;
      const lookY = isWide ? 1.32 : 0.75;

      camera.position.set(targetCamX, targetCamY, targetCamZ);
      camera.lookAt(lookX, lookY, -2.5);

      composer.setEffects(0, 0);
      composer.render();
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) frameId = window.setTimeout(tick, 16);
    else frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      canvasEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      appearanceSyncRef.current = null;
      composer.dispose();
      if (loadedAvatarTex) loadedAvatarTex.dispose();
      Object.values(textures).forEach((t) => t.dispose());
      extraTextures.forEach((t) => t.dispose());
      envRT.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-400 select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 text-amber-200 text-xs font-bold">
          3D ko‘rinish qayta tiklanmoqda...
        </div>
      )}
    </div>
  );
};
