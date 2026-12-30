import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowDown, ArrowUp, Heart, Sparkles } from 'lucide-react';
import { Gender, Outfit } from '../game/types';
import { Lang } from '../data/districtsData';
import { createProceduralTextures } from './textures';
import { animateHeroJoints, createHero3D } from './models';
import { playSound } from '../game/sound';
import { triggerHaptic } from '../game/haptics';
import { disposeObject3D } from '../components/3d/disposal';

interface NursuxHomeIntro3DProps {
  displayName: string;
  gender: Gender;
  outfit: Outfit;
  muted: boolean;
  lang: Lang;
  onExitGate: () => void;
}

function makeLargeSignTexture(
  line1: string,
  line2: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, c.width / 2, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(line2, c.width / 2, 144);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildBuvijon3D(): {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
} {
  const group = new THREE.Group();

  const dressMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.75 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c29c, roughness: 0.62 });

  // Flowing dress skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 1.38, 14), dressMat);
  skirt.position.y = 0.7;
  skirt.castShadow = true;
  group.add(skirt);

  // Velvet vest torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.58, 12), vestMat);
  torso.position.y = 1.48;
  torso.castShadow = true;
  group.add(torso);

  // Head & warm white ro'mol headscarf
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
  head.position.y = 1.98;
  const scarf = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.72),
    scarfMat
  );
  scarf.position.set(0, 2.04, -0.04);
  const drape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.45, 0.24), scarfMat);
  drape.position.set(0, 1.82, -0.18);
  group.add(head, scarf, drape);

  // Gentle smiling eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
  eyeL.position.set(-0.08, 2.0, 0.23);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  group.add(eyeL, eyeR);

  // Arms pivoted at shoulders so Buvijon smoothly raises both hands in prayer (duo)
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 1.66, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.58, 8), dressMat);
    sleeve.position.y = -0.25;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
    hand.position.y = -0.56;
    pivot.add(sleeve, hand);
    group.add(pivot);
    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  return { group, leftArm, rightArm };
}

export const NursuxHomeIntro3D: React.FC<NursuxHomeIntro3DProps> = ({
  displayName,
  gender,
  outfit,
  muted,
  lang,
  onExitGate,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef({ fwd: false, back: false, left: false, right: false });
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onExitRef = useRef(onExitGate);
  onExitRef.current = onExitGate;

  const [dialogueStep, setDialogueStep] = useState<'buvijon' | 'hero' | 'done'>('buvijon');
  const [gateOpen, setGateOpen] = useState(false);
  const [distanceToGate, setDistanceToGate] = useState(14);
  const [movingDir, setMovingDir] = useState<'idle' | 'fwd' | 'back'>('idle');

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.fwd = true;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keysRef.current.back = true;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = true;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') keysRef.current.fwd = false;
      if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') keysRef.current.back = false;
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') keysRef.current.left = false;
      if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const info = gl.getParameter(gl.RENDERER) as string | null;
    const isSoftwareGl = Boolean(info && /SwiftShader|llvmpipe|Software/i.test(info));

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x2d7db8);
    scene.fog = new THREE.Fog(0x6da3c9, 36, 95);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);

    // Balanced warm indoor + crisp natural outdoor daylight
    const hemi = new THREE.HemisphereLight(0x9cc7e8, 0x5c4028, 0.52);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffefd6, 1.45);
    sun.position.set(10, 18, 12);
    sun.castShadow = !isSoftwareGl;
    scene.add(sun);

    const roomLight = new THREE.PointLight(0xffc975, 2.5, 16);
    roomLight.position.set(0, 3.8, 3.5);
    scene.add(roomLight);

    const textures = createProceduralTextures(isSoftwareGl ? 1 : 4);
    const roomSignTex = makeLargeSignTexture("NURSUX QISHLOG'IGA", 'XUSH KELIBSIZ!', '#082f49', '#fde047');

    const root = new THREE.Group();
    scene.add(root);

    // Materials
    const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.72 });
    const wallWarmMat = new THREE.MeshStandardMaterial({ color: 0xe3cf9d, roughness: 0.88 });
    const wallWhiteMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe6, roughness: 0.78 });
    const carpetMat = new THREE.MeshStandardMaterial({ map: textures.atlas, roughness: 0.85 });
    const kurpachaMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.86 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0x0b5f58, roughness: 0.82 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.28 });
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28 });
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, color: 0x8ab36b, roughness: 0.94 });
    const turqMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.3, metalness: 0.22 });

    // === 1. WARM TRADITIONAL UZBEK HOME INTERIOR ("UY ICHI", z = +8 to 0) ===
    const floorIndoor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 9.2), woodMat);
    floorIndoor.position.set(0, -0.1, 4.2);
    floorIndoor.receiveShadow = true;
    root.add(floorIndoor);

    // Colorful Gilam carpet
    const gilam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 6.4), carpetMat);
    gilam.position.set(0, 0.03, 4.0);
    root.add(gilam);

    // Cozy kurpacha floor mattresses & yostiq bolsters
    for (const sx of [-2.4, 2.4]) {
      const matMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 3.8), kurpachaMat);
      matMesh.position.set(sx, 0.1, 4.2);
      const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 10), cushionMat);
      bolster.rotation.x = Math.PI / 2;
      bolster.position.set(sx + (sx < 0 ? -0.45 : 0.45), 0.34, 4.2);
      root.add(matMesh, bolster);
    }

    // Low carved wooden table (xon-taxta) with tea, piyolas & golden patir bread
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 1.4), woodMat);
    table.position.set(-1.55, 0.24, 3.6);
    table.castShadow = true;
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), porcelainMat);
    teapot.position.set(-1.7, 0.62, 3.5);
    const patir = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.1, 14), breadMat);
    patir.position.set(-1.25, 0.54, 3.7);
    const piyola = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.09, 10), porcelainMat);
    piyola.position.set(-1.6, 0.53, 3.9);
    root.add(table, teapot, patir, piyola);

    // Hanging warm brass lantern
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), brassMat);
    lantern.position.set(0, 3.85, 3.5);
    root.add(lantern);

    // Side & back walls with doorway opening straight ahead at z = -0.2
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 9.2), wallWarmMat);
    leftWall.position.set(-5.0, 2.2, 4.2);
    const rightWall = leftWall.clone();
    rightWall.position.x = 5.0;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.4, 4.4, 0.4), wallWarmMat);
    backWall.position.set(0, 2.2, 8.8);
    // Front wall with wide doorway opening (x: -1.6..+1.6)
    const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.4), wallWarmMat);
    frontLeft.position.set(-3.3, 2.2, -0.2);
    const frontRight = frontLeft.clone();
    frontRight.position.x = 3.3;
    const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 0.42), wallWarmMat);
    frontHeader.position.set(0, 3.75, -0.2);
    // Ceiling beam roof
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.35, 9.4), woodMat);
    ceiling.position.set(0, 4.4, 4.2);
    root.add(leftWall, rightWall, backWall, frontLeft, frontRight, frontHeader, ceiling);

    // Framed decorative Uzbek suzani panel on side wall
    const suzani = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 2.6), carpetMat);
    suzani.position.set(-4.76, 2.25, 4.2);
    root.add(suzani);

    // === 2. GRANDMOTHER ("BUVIJON") NEAR ROOM EXIT ===
    const buvijon = buildBuvijon3D();
    buvijon.group.position.set(1.55, 0, 1.35);
    buvijon.group.rotation.y = -0.55;
    root.add(buvijon.group);

    // === 3. SUNNY MODERN COURTYARD (z = -0.2 to -12) ===
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(42, 38), grassMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, 0, -14);
    yard.receiveShadow = true;
    root.add(yard);

    const path = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.08, 26),
      new THREE.MeshStandardMaterial({ map: textures.concrete, color: 0xe2e8f0, roughness: 0.85 })
    );
    path.position.set(0, 0.02, -12.5);
    root.add(path);

    // Blooming garden flower beds flanking courtyard walkway
    const flowerPalette = [0xf43f5e, 0xfbbf24, 0xf472b6, 0x38bdf8];
    const flowerGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const flowerInst = new THREE.InstancedMesh(
      flowerGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
      24
    );
    const dummy = new THREE.Object3D();
    const fc = new THREE.Color();
    let fi = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        dummy.position.set(side * (2.6 + (i % 2) * 0.65), 0.25, -1.6 - Math.floor(i / 2) * 1.45);
        dummy.scale.setScalar(0.85 + (i % 3) * 0.16);
        dummy.updateMatrix();
        flowerInst.setMatrixAt(fi, dummy.matrix);
        fc.setHex(flowerPalette[fi % flowerPalette.length]);
        flowerInst.setColorAt(fi, fc);
        fi++;
      }
    }
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    root.add(flowerInst);

    // === 4. AUTOMATIC SWINGING WOODEN "DARVOZA" (z = -9.6) ===
    const gateZ = -9.6;
    // Modern white courtyard pillars (no mud paxsa walls)
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.1, 1.1), wallWhiteMat);
      pillar.position.set(side * 2.55, 2.05, gateZ);
      pillar.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.3, 1.35), turqMat);
      cap.position.set(side * 2.55, 4.2, gateZ);
      const wallExt = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.6, 0.5), wallWhiteMat);
      wallExt.position.set(side * 7.8, 1.3, gateZ);
      root.add(pillar, cap, wallExt);
    }

    // Grand welcome sign visible right at the automatically opening gate exit
    const headerBeam = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.46, 1.15), turqMat);
    headerBeam.position.set(0, 4.35, gateZ);
    const gateSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 1.65, 0.24),
      new THREE.MeshStandardMaterial({
        map: roomSignTex,
        emissiveMap: roomSignTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    );
    gateSign.position.set(0, 5.32, gateZ);
    root.add(headerBeam, gateSign);

    // Hinged left & right wooden door leaves (automatically swing outward!)
    const leftHinge = new THREE.Group();
    leftHinge.position.set(-2.0, 0, gateZ);
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 3.6, 0.16), woodMat);
    leftDoor.position.set(0.99, 1.8, 0);
    leftDoor.castShadow = true;
    const leftKnob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), brassMat);
    leftKnob.position.set(1.75, 1.45, 0.14);
    leftHinge.add(leftDoor, leftKnob);
    root.add(leftHinge);

    const rightHinge = new THREE.Group();
    rightHinge.position.set(2.0, 0, gateZ);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(1.98, 3.6, 0.16), woodMat);
    rightDoor.position.set(-0.99, 1.8, 0);
    rightDoor.castShadow = true;
    const rightKnob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), brassMat);
    rightKnob.position.set(-1.75, 1.45, 0.14);
    rightHinge.add(rightDoor, rightKnob);
    root.add(rightHinge);

    // Distant modern Nursux Mosque silhouette beyond the gate
    const mosqueBody = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 6.0), wallWhiteMat);
    mosqueBody.position.set(-6.5, 2.1, -21);
    const mDome = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      turqMat
    );
    mDome.position.set(-6.5, 4.2, -21);
    const min = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 8.2, 12), wallWhiteMat);
    min.position.set(-1.8, 4.1, -20.5);
    const minCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), turqMat);
    minCap.position.set(-1.8, 8.3, -20.5);
    root.add(mosqueBody, mDome, min, minCap);

    // === 5. PLAYER HERO ===
    const hero = createHero3D(textures);
    hero.root.rotation.y = Math.PI; // facing forward (-Z) toward Buvijon & the gate
    root.add(hero.root);

    let px = 0;
    let pz = 5.6;
    let pyaw = Math.PI;
    let walkPhase = 0;
    let gateAngle = 0;
    let creakPlayed = false;
    let blessingPlayed = false;
    let exited = false;
    let lastHudUpdate = 0;

    // Play serene duo chime when entering the room
    const chimeTimer = window.setTimeout(() => {
      if (!blessingPlayed) {
        blessingPlayed = true;
        playSound('duo', mutedRef.current);
      }
    }, 350);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();
    const startTime = prevTime;

    const tick = () => {
      if (disposed || exited) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) * 0.001));
      const t = (now - startTime) * 0.001;
      prevTime = now;

      const k = keysRef.current;
      let speed = 0;
      if (k.fwd) speed += 4.6;
      if (k.back) speed -= 3.6; // smooth brake & reverse!

      let strafe = 0;
      if (k.left) strafe -= 3.2;
      if (k.right) strafe += 3.2;

      if (speed !== 0 || strafe !== 0) {
        pz -= speed * dt;
        px += strafe * dt;
        px = Math.max(-3.8, Math.min(3.8, px));
        // Keep inside house wall margins when indoors
        if (pz > -0.6 && pz < 0.2) {
          px = Math.max(-1.25, Math.min(1.25, px));
        }
        pz = Math.min(7.2, pz);
        pyaw = speed < 0 ? Math.PI : Math.atan2(strafe, -speed);
        walkPhase += dt * Math.abs(speed || strafe) * 2.8;
      }

      hero.root.position.set(px, 0, pz);
      hero.root.rotation.y = pyaw;
      const moveMag = Math.hypot(speed, strafe);
      const swing = moveMag > 0.2 ? Math.sin(walkPhase) * 0.45 : 0;
      hero.leftLegPivot.rotation.x = swing;
      hero.rightLegPivot.rotation.x = -swing;
      hero.leftArmPivot.rotation.x = -swing * 0.75;
      hero.rightArmPivot.rotation.x = swing * 0.75;
      animateHeroJoints(hero, moveMag > 0.2 ? 'walk' : 'idle', walkPhase);

      // Buvijon gently raises both arms in prayer (duo) toward the hero
      const prayerAmt = 1.0 + Math.sin(t * 2.1) * 0.08;
      buvijon.leftArm.rotation.x = -1.15 * prayerAmt;
      buvijon.leftArm.rotation.z = -0.25;
      buvijon.rightArm.rotation.x = -1.15 * prayerAmt;
      buvijon.rightArm.rotation.z = 0.25;

      // Automatic gate swing when hero approaches within 5.4m (NO [E] button!)
      const distGate = pz - gateZ;
      if (distGate <= 5.4 && distGate > -3.5) {
        if (!creakPlayed) {
          creakPlayed = true;
          setGateOpen(true);
          playSound('creak', mutedRef.current);
          triggerHaptic('coin');
        }
        gateAngle = Math.min(Math.PI * 0.56, gateAngle + dt * 2.1);
      }
      leftHinge.rotation.y = gateAngle;
      rightHinge.rotation.y = -gateAngle;

      // Smooth cinematic follow camera (never blocked by ceiling)
      const camY = pz > 0.2 ? 2.85 : 3.35;
      const camZ = pz + (pz > 0.2 ? 4.4 : 6.2);
      camera.position.lerp(new THREE.Vector3(px * 0.55, camY, Math.min(8.1, camZ)), dt * 5.0);
      camera.lookAt(px * 0.35, 1.45, pz - 3.6);

      renderer.render(scene, camera);

      if (now - lastHudUpdate > 120) {
        lastHudUpdate = now;
        setDistanceToGate(Math.max(0, Math.round(distGate)));
        setMovingDir(k.back ? 'back' : k.fwd ? 'fwd' : 'idle');
      }

      // Seamless transition straight out into Nursux Village street!
      if (pz < gateZ - 1.2) {
        exited = true;
        playSound('win', mutedRef.current);
        triggerHaptic('win');
        onExitRef.current();
        return;
      }

      if (isSoftwareGl) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(tick);
        }, 55);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.clearTimeout(chimeTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      disposeObject3D(root);
      roomSignTex.dispose();
      Object.values(textures).forEach((tx) => tx.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [gender, outfit]);

  return (
    <div className="w-full max-w-5xl rounded-3xl overflow-hidden border-2 border-amber-400/60 bg-slate-950 shadow-2xl flex flex-col">
      {/* Live 3D Home Interior -> Courtyard -> Auto-Opening Gate Viewport */}
      <div className="relative h-[430px] sm:h-[500px] w-full">
        <div ref={containerRef} className="w-full h-full" />

        {/* Big Clear Header */}
        <div
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.90)' }}
          className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl border border-amber-400/50 text-white"
        >
          <div className="text-sm sm:text-base font-black text-amber-300">
            🏡 {lang === 'uz' ? `1-bosqich · ${displayName}ning uyi (Nursux)` : `Stage 1 · ${displayName}’s Home (Nursukh)`}
          </div>
          <div className="text-sm font-extrabold text-sky-200 tabular-nums">
            {gateOpen
              ? lang === 'uz'
                ? '🚪 Darvoza ochildi! Ko‘chaga chiqing →'
                : '🚪 Gate opened! Step outside →'
              : lang === 'uz'
              ? `Darvozagacha: ${distanceToGate} m`
              : `To gate: ${distanceToGate} m`}
          </div>
        </div>

        {/* Interactive Conversation with Grandmother ("Buvijon") — Large Readable Text */}
        {dialogueStep !== 'done' ? (
          <div
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.94)' }}
            className="absolute bottom-3 left-3 right-3 sm:left-5 sm:right-5 rounded-2xl border-2 border-amber-400 p-4 sm:p-5 space-y-3 shadow-2xl"
          >
            {dialogueStep === 'buvijon' ? (
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-3xl shrink-0">
                    👵
                  </div>
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black uppercase tracking-wide text-amber-300">
                      <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />
                      Buvijon
                    </div>
                    <p className="text-base sm:text-xl font-extrabold text-white leading-snug">
                      &ldquo;Yo&apos;ling yorug&apos; bo&apos;lsin, bolam! Yurtimiz tinch bo&apos;lsin! Safaring bexatar o&apos;tsin!&rdquo;
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSound('duo', mutedRef.current);
                    setDialogueStep('hero');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer shadow"
                >
                  {lang === 'uz' ? 'Javob berish →' : 'Reply →'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-500/20 border-2 border-sky-400 flex items-center justify-center text-3xl shrink-0">
                    {gender === 'boy' ? '👦' : '👧'}
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs sm:text-sm font-black uppercase tracking-wide text-sky-300">
                      {displayName}
                    </div>
                    <p className="text-base sm:text-xl font-extrabold text-white leading-snug">
                      &ldquo;Rahmat, buvijon! Duoingiz menga kuch beradi!&rdquo;
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDialogueStep('done')}
                  className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer shadow"
                >
                  {lang === 'uz' ? 'Darvoza tomon yurish →' : 'Walk to Gate →'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setDialogueStep('buvijon')}
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.90)' }}
            className="absolute bottom-3 left-3 px-4 py-2.5 rounded-xl border border-amber-400/70 text-amber-200 hover:text-white font-black text-sm flex items-center gap-2 cursor-pointer shadow-lg"
          >
            <span>👵</span>
            <span>{lang === 'uz' ? 'Buvijon bilan suhbatlashish' : 'Talk to Grandmother'}</span>
          </button>
        )}
      </div>

      {/* Large Clear Bottom Controls (Forward, Brake/Reverse, Enter Street) */}
      <div className="p-3.5 sm:p-4 bg-slate-900 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={() => (keysRef.current.fwd = true)}
            onPointerUp={() => (keysRef.current.fwd = false)}
            onPointerLeave={() => (keysRef.current.fwd = false)}
            className={`px-5 py-3 rounded-xl font-black text-sm sm:text-base flex items-center gap-2 cursor-pointer shadow transition ${
              movingDir === 'fwd'
                ? 'bg-emerald-300 text-slate-950'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
            {lang === 'uz' ? 'Oldinga (W / ↑)' : 'Walk Forward (W / ↑)'}
          </button>

          <button
            type="button"
            onPointerDown={() => (keysRef.current.back = true)}
            onPointerUp={() => (keysRef.current.back = false)}
            onPointerLeave={() => (keysRef.current.back = false)}
            className={`px-5 py-3 rounded-xl font-black text-sm sm:text-base flex items-center gap-2 cursor-pointer shadow transition ${
              movingDir === 'back'
                ? 'bg-rose-300 text-slate-950'
                : 'bg-rose-500/90 hover:bg-rose-400 text-white'
            }`}
          >
            <ArrowDown className="w-5 h-5" />
            {lang === 'uz' ? 'Orqaga / Tormoz (S / ↓)' : 'Reverse / Brake (S / ↓)'}
          </button>
        </div>

        <button
          type="button"
          onClick={onExitGate}
          className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base flex items-center gap-2 cursor-pointer shadow"
        >
          <Sparkles className="w-4 h-4" />
          {lang === 'uz' ? 'Nursux ko‘chasiga chiqish →' : 'Step Out to Nursukh →'}
        </button>
      </div>
    </div>
  );
};
