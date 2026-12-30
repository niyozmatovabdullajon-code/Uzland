import * as THREE from 'three';
import { Gender, Outfit } from '../game/types';
import { GameTextures } from './textures';

export interface HeroRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torsoMesh: THREE.Mesh;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  headPivot: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  piyolaGroup: THREE.Group;
  leftShoeMat: THREE.MeshStandardMaterial;
  rightShoeMat: THREE.MeshStandardMaterial;
  contactShadow: THREE.Mesh;
  updateAppearance: (
    gender: Gender,
    outfit: Outfit,
    speedBoosted: boolean,
    avatarTex: THREE.Texture | null
  ) => void;
}

export interface OqsoqolRig3D {
  root: THREE.Group;
  torsoPivot: THREE.Group;
  whisperArmPivot: THREE.Group;
  whisperRings: THREE.Mesh[];
}

export interface ChaserRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headPivot: THREE.Group;
  contactShadow: THREE.Mesh;
}

function enableShadows(group: THREE.Object3D): void {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

export function createHero3D(textures: GameTextures): HeroRig3D {
  const root = new THREE.Group();

  // Contact Shadow Plane grounded at y = 0.025
  const shadowGeo = new THREE.PlaneGeometry(1.4, 1.4);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.88;
  root.add(bodyPivot);

  const trouserMat = new THREE.MeshStandardMaterial({
    map: textures.jeans,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1be9b, roughness: 0.58 });
  const torsoMat = new THREE.MeshStandardMaterial({
    map: textures.shirtBoy,
    roughness: 0.65,
    metalness: 0.05,
  });
  const leftShoeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.08 });
  const rightShoeMat = leftShoeMat.clone();
  const shoeAccentMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.68 });
  const rubberTreadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  // Tailored Pelvis / Hip block + Leather Belt & Brass Buckle
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.21, 0.14, 16), trouserMat);
  pelvis.position.y = 0.02;
  bodyPivot.add(pelvis);

  // Mature Athletic Torso (broader shoulders tapering cleanly to waist)
  const torsoGeo = new THREE.CylinderGeometry(0.25, 0.195, 0.56, 16);
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.scale.set(1.06, 1.0, 0.78);
  torsoMesh.position.y = 0.34;
  bodyPivot.add(torsoMesh);

  // Sculpted Collar / Shoulder Yoke
  const shoulderYoke = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115, 0.34, 6, 12),
    torsoMat
  );
  shoulderYoke.rotation.z = Math.PI / 2;
  shoulderYoke.scale.set(0.85, 1.0, 1.25);
  shoulderYoke.position.set(0, 0.56, 0);
  bodyPivot.add(shoulderYoke);

  const collarRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.105, 0.022, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 })
  );
  collarRim.rotation.x = Math.PI / 2 + 0.18;
  collarRim.position.set(0, 0.615, 0.015);
  bodyPivot.add(collarRim);

  // Waist Belt & Brushed Metal Buckle
  const sashGeo = new THREE.CylinderGeometry(0.215, 0.215, 0.075, 16);
  const sashMat = new THREE.MeshStandardMaterial({
    color: 0x3b2314,
    roughness: 0.48,
    metalness: 0.12,
  });
  const sashMesh = new THREE.Mesh(sashGeo, sashMat);
  sashMesh.scale.set(1.05, 1, 0.82);
  sashMesh.position.y = 0.085;
  bodyPivot.add(sashMesh);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.06, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 })
  );
  buckle.position.set(0, 0.085, 0.175);
  bodyPivot.add(buckle);

  // Articulated Legs with Knee Pivots & Multi-Part Sneakers (grounded at y = -0.88 from bodyPivot)
  const buildLeg = (xOffset: number, shoeMat: THREE.MeshStandardMaterial) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.02, 0);

    const upperLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.24, 6, 12), trouserMat);
    upperLeg.position.y = -0.2;
    legPivot.add(upperLeg);

    // Knee Pivot at y = -0.40 relative to hip
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.4, 0);
    legPivot.add(kneePivot);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 10), trouserMat);
    kneePivot.add(kneeJoint);

    const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.06, 0.34, 12), trouserMat);
    lowerLeg.position.y = -0.18;
    kneePivot.add(lowerLeg);

    // Multi-part Modern Sneaker (sole bottom sits at -0.48 from knee = -0.88 from bodyPivot -> y=0 ground)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.39, 0.05);
    kneePivot.add(shoeGroup);

    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 6, 10), shoeMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(1.05, 1.0, 0.85);
    shoeBody.position.set(0, -0.015, 0.01);

    const heelCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.08, 10), shoeMat);
    heelCollar.position.set(0, 0.01, -0.05);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.09), shoeAccentMat);
    tongue.rotation.x = -0.4;
    tongue.position.set(0, 0.035, 0.03);

    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.025, 0.11), shoeAccentMat);
    sideStripe.position.set(0, -0.015, 0.01);

    const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.034, 0.28), soleMat);
    midsole.position.set(0, -0.066, 0.01);

    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.018, 0.29), rubberTreadMat);
    outsole.position.set(0, -0.082, 0.01);

    shoeGroup.add(shoeBody, heelCollar, tongue, sideStripe, midsole, outsole);

    bodyPivot.add(legPivot);
    return { legPivot, kneePivot };
  };

  const leftLeg = buildLeg(-0.115, leftShoeMat);
  const rightLeg = buildLeg(0.115, rightShoeMat);

  // Articulated Arms with Elbow Pivots
  const buildArm = (xOffset: number, sideSign: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.55, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 10), torsoMat);
    armPivot.add(shoulderCap);

    const upperSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.16, 6, 10), torsoMat);
    upperSleeve.position.y = -0.13;
    armPivot.add(upperSleeve);

    // Elbow Pivot at y = -0.25
    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.25, 0);
    armPivot.add(elbowPivot);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), skinMat);
    elbowPivot.add(elbowJoint);

    const sleeveCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.06, 0.045, 10), torsoMat);
    sleeveCuff.position.y = 0.015;
    elbowPivot.add(sleeveCuff);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.044, 0.19, 10), skinMat);
    forearm.position.y = -0.11;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 10), skinMat);
    hand.scale.set(0.88, 1.12, 0.72);
    hand.position.y = -0.23;
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.032, 4, 6), skinMat);
    thumb.position.set(-sideSign * 0.038, -0.22, 0.028);
    thumb.rotation.z = sideSign * 0.45;
    elbowPivot.add(hand, thumb);

    bodyPivot.add(armPivot);
    return { armPivot, elbowPivot };
  };

  const leftArm = buildArm(-0.31, -1);
  const rightArm = buildArm(0.31, 1);

  // Cotton-flower Piyola ("Paxta gulli piyola") held in right hand during tea breaks
  const piyolaGroup = new THREE.Group();
  piyolaGroup.position.set(0, -0.25, 0.08);
  const piyolaProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.046, 0.015),
    new THREE.Vector2(0.072, 0.045),
    new THREE.Vector2(0.088, 0.088),
    new THREE.Vector2(0.082, 0.088),
    new THREE.Vector2(0.064, 0.045),
    new THREE.Vector2(0.036, 0.015),
    new THREE.Vector2(0.0, 0.015),
  ];
  const piyolaGeo = new THREE.LatheGeometry(piyolaProfile, 16);
  const piyolaMat = new THREE.MeshStandardMaterial({
    map: textures.piyola,
    roughness: 0.22,
    metalness: 0.08,
  });
  const piyolaCup = new THREE.Mesh(piyolaGeo, piyolaMat);
  const teaSurface = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 16),
    new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      emissive: 0x65a30d,
      emissiveIntensity: 0.25,
      roughness: 0.12,
    })
  );
  teaSurface.rotation.x = -Math.PI / 2;
  teaSurface.position.y = 0.068;
  piyolaGroup.add(piyolaCup, teaSurface);
  piyolaGroup.visible = false;
  rightArm.elbowPivot.add(piyolaGroup);

  // Neck + Sculpted Mature Head + Facial Features + Selfie Patch + Chust Do'ppi
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.64, 0);
  bodyPivot.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.078, 0.14, 12), skinMat);
  neck.position.y = 0.03;
  headPivot.add(neck);

  const headGeo = new THREE.SphereGeometry(0.205, 22, 18);
  const baseHeadMat = new THREE.MeshStandardMaterial({ color: 0xf4c4a1, roughness: 0.54 });
  const headMesh = new THREE.Mesh(headGeo, baseHeadMat);
  headMesh.scale.set(0.95, 1.07, 0.98);
  headMesh.position.y = 0.23;
  headPivot.add(headMesh);

  // Sculpted Ears
  for (const ex of [-0.192, 0.192]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), baseHeadMat);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(ex, 0.225, -0.01);
    headPivot.add(ear);
  }

  // Front-face selfie portrait patch (mapped upright & centered directly on +Z face!)
  const faceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const facePatch = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.208,
      20,
      16,
      Math.PI * 0.24,
      Math.PI * 0.52,
      Math.PI * 0.24,
      Math.PI * 0.52
    ),
    faceMat
  );
  facePatch.scale.set(0.95, 1.07, 0.98);
  facePatch.position.y = 0.23;
  facePatch.visible = false;
  headPivot.add(facePatch);

  // Natural Hair Cap & Back Nape Trim
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.82 });
  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.212, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairMesh.scale.set(0.96, 1.05, 0.99);
  hairMesh.position.set(0, 0.25, -0.02);
  hairMesh.rotation.x = -0.22;
  headPivot.add(hairMesh);

  // Expressive Default Face Group (hidden when uploaded selfie is shown)
  const defaultFaceGroup = new THREE.Group();
  headPivot.add(defaultFaceGroup);

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.22 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.12 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.78 });

  for (const sx of [-0.064, 0.064]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), scleraMat);
    sclera.scale.set(1.05, 0.86, 0.5);
    sclera.position.set(sx, 0.248, 0.185);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), irisMat);
    iris.scale.set(1, 1, 0.5);
    iris.position.set(sx, 0.248, 0.194);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), pupilMat);
    pupil.position.set(sx, 0.248, 0.199);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.018), browMat);
    brow.position.set(sx, 0.288, 0.186);
    brow.rotation.z = sx < 0 ? 0.06 : -0.06;

    defaultFaceGroup.add(sclera, iris, pupil, brow);
  }

  const noseBridge = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.014, 0.036, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0xe7b28e, roughness: 0.6 })
  );
  noseBridge.rotation.x = 0.28;
  noseBridge.position.set(0, 0.214, 0.198);
  defaultFaceGroup.add(noseBridge);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.008, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.45 })
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.166, 0.19);
  defaultFaceGroup.add(smile);

  // Chust Do'ppi (4-sided embroidered Uzbek cap)
  const doppiMat = new THREE.MeshStandardMaterial({
    map: textures.doppi,
    roughness: 0.52,
    metalness: 0.08,
  });
  const doppiBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.214, 0.14, 4), doppiMat);
  doppiBody.rotation.y = Math.PI / 4;
  doppiBody.position.y = 0.44;
  headPivot.add(doppiBody);

  const doppiTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.198, 0.013, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.55 })
  );
  doppiTrim.rotation.x = Math.PI / 2;
  doppiTrim.position.y = 0.376;
  headPivot.add(doppiTrim);

  enableShadows(root);
  contactShadow.castShadow = false;
  contactShadow.receiveShadow = false;

  const updateAppearance = (
    gender: Gender,
    outfit: Outfit,
    speedBoosted: boolean,
    avatarTex: THREE.Texture | null
  ) => {
    if (outfit === 'chopon') {
      torsoMat.map = textures.chopon;
      trouserMat.map = null;
      trouserMat.color.setHex(0x1e293b);
    } else {
      torsoMat.map = gender === 'boy' ? textures.shirtBoy : textures.shirtGirl;
      trouserMat.map = textures.jeans;
      trouserMat.color.setHex(0xffffff);
    }
    torsoMat.needsUpdate = true;
    trouserMat.needsUpdate = true;

    const shoeCol = speedBoosted ? 0x06b6d4 : 0xdc2626;
    leftShoeMat.color.setHex(shoeCol);
    rightShoeMat.color.setHex(shoeCol);

    if (avatarTex) {
      faceMat.map = avatarTex;
      faceMat.needsUpdate = true;
      facePatch.visible = true;
      defaultFaceGroup.visible = false;
    } else {
      faceMat.map = null;
      faceMat.needsUpdate = true;
      facePatch.visible = false;
      defaultFaceGroup.visible = true;
    }
  };

  return {
    root,
    bodyPivot,
    torsoMesh,
    leftLegPivot: leftLeg.legPivot,
    rightLegPivot: rightLeg.legPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    leftArmPivot: leftArm.armPivot,
    rightArmPivot: rightArm.armPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    headPivot,
    faceMat,
    piyolaGroup,
    leftShoeMat,
    rightShoeMat,
    contactShadow,
    updateAppearance,
  };
}

/**
 * Animates articulated elbow & knee pivots naturally based on locomotion mode
 * without overriding custom hip/shoulder swings already applied by views.
 */
export function animateHeroJoints(
  hero: HeroRig3D,
  mode: 'idle' | 'walk' | 'run' | 'jump' | 'bike' | 'pillow',
  stridePhase = 0
): void {
  if (mode === 'bike') {
    // Riding bent elbows reaching toward handlebars + natural knee flexion with crank
    hero.leftElbowPivot.rotation.x = -0.35;
    hero.rightElbowPivot.rotation.x = -0.35;
    hero.leftKneePivot.rotation.x = Math.max(0.18, 0.65 - hero.leftLegPivot.rotation.x * 0.65);
    hero.rightKneePivot.rotation.x = Math.max(0.18, 0.65 - hero.rightLegPivot.rotation.x * 0.65);
    return;
  }
  if (mode === 'jump') {
    hero.leftElbowPivot.rotation.x = -0.55;
    hero.rightElbowPivot.rotation.x = -0.55;
    hero.leftKneePivot.rotation.x = 0.62;
    hero.rightKneePivot.rotation.x = 0.78;
    return;
  }
  if (mode === 'run') {
    hero.leftElbowPivot.rotation.x = -0.82 - Math.max(0, -hero.leftArmPivot.rotation.x) * 0.25;
    hero.rightElbowPivot.rotation.x = -0.82 - Math.max(0, -hero.rightArmPivot.rotation.x) * 0.25;
    hero.leftKneePivot.rotation.x = Math.max(0.05, Math.sin(stridePhase - 0.5) * 0.72 + 0.28);
    hero.rightKneePivot.rotation.x = Math.max(0.05, Math.sin(stridePhase + Math.PI - 0.5) * 0.72 + 0.28);
    return;
  }
  if (mode === 'walk') {
    hero.leftElbowPivot.rotation.x = -0.28;
    hero.rightElbowPivot.rotation.x = -0.28;
    hero.leftKneePivot.rotation.x = Math.max(0.02, Math.sin(stridePhase - 0.4) * 0.46 + 0.16);
    hero.rightKneePivot.rotation.x = Math.max(0.02, Math.sin(stridePhase + Math.PI - 0.4) * 0.46 + 0.16);
    return;
  }
  if (mode === 'pillow') {
    hero.leftElbowPivot.rotation.x = -0.65;
    hero.rightElbowPivot.rotation.x = -0.58;
    hero.leftKneePivot.rotation.x = 0.14;
    hero.rightKneePivot.rotation.x = 0.14;
    return;
  }
  // idle
  hero.leftElbowPivot.rotation.x = -0.14;
  hero.rightElbowPivot.rotation.x = -0.14;
  hero.leftKneePivot.rotation.x = 0.04;
  hero.rightKneePivot.rotation.x = 0.04;
}

export function createOqsoqol3D(textures: GameTextures): OqsoqolRig3D {
  const root = new THREE.Group();

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.7),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const choponMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.3,
    metalness: 0.6,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0c09a, roughness: 0.6 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });

  // Lower Chopon Skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.95, 14), choponMat);
  skirt.position.y = 0.48;
  root.add(skirt);

  // Wooden Staff (Hassa)
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.026, 1.65, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
  );
  staff.position.set(0.45, 0.82, 0.16);
  root.add(staff);

  // Leaning Torso Pivot
  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 0.95;
  root.add(torsoPivot);

  const upperBody = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.65, 14), choponMat);
  upperBody.position.y = 0.32;
  torsoPivot.add(upperBody);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.13, 14), goldMat);
  belt.position.y = 0.06;
  torsoPivot.add(belt);

  // Head + Flowing White Beard + Salla Turban
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.74, 0.04);
  torsoPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 16), skinMat);
  head.position.y = 0.16;
  headGroup.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 12), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.04, 0.14);
  headGroup.add(beard);

  const turban = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.085, 10, 20),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
  );
  turban.rotation.x = Math.PI / 2;
  turban.position.y = 0.33;
  headGroup.add(turban);

  const doppiTop = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.14, 12), choponMat);
  doppiTop.position.y = 0.39;
  headGroup.add(doppiTop);

  // Whispering Arm (raises cupped hand toward mouth!)
  const whisperArmPivot = new THREE.Group();
  whisperArmPivot.position.set(-0.32, 0.56, 0.06);
  torsoPivot.add(whisperArmPivot);

  const wSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 6, 10), choponMat);
  wSleeve.position.y = -0.15;
  whisperArmPivot.add(wSleeve);

  const wHand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), skinMat);
  wHand.position.y = -0.34;
  whisperArmPivot.add(wHand);

  // Golden Acoustic Whisper Rings
  const whisperRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.014, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0,
      })
    );
    ring.position.set(0, 0.85, 0.38);
    torsoPivot.add(ring);
    whisperRings.push(ring);
  }

  enableShadows(root);
  shadow.castShadow = false;
  shadow.receiveShadow = false;

  return { root, torsoPivot, whisperArmPivot, whisperRings };
}

export function createChaser3D(
  textures: GameTextures,
  shirtHex: number,
  vestHex: number
): ChaserRig3D {
  const root = new THREE.Group();

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.024;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.82;
  root.add(bodyPivot);

  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 });
  const vestMat = new THREE.MeshStandardMaterial({ color: vestHex, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c19e, roughness: 0.6 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.56, 12), shirtMat);
  torso.position.y = 0.28;
  bodyPivot.add(torso);

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.215, 0.42, 12), vestMat);
  vest.position.y = 0.32;
  bodyPivot.add(vest);

  const buildLeg = (xOff: number) => {
    const p = new THREE.Group();
    p.position.set(xOff, 0.02, 0);
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.48, 6, 8), trouserMat);
    l.position.y = -0.34;
    p.add(l);
    const sh = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.1, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    sh.position.set(0, -0.74, 0.05);
    p.add(sh);
    bodyPivot.add(p);
    return p;
  };
  const leftLegPivot = buildLeg(-0.11);
  const rightLegPivot = buildLeg(0.11);

  const buildArm = (xOff: number) => {
    const p = new THREE.Group();
    p.position.set(xOff, 0.5, 0);
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 8), shirtMat);
    a.position.y = -0.22;
    p.add(a);
    bodyPivot.add(p);
    return p;
  };
  const leftArmPivot = buildArm(-0.27);
  const rightArmPivot = buildArm(0.27);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.62, 0);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), skinMat);
  head.position.y = 0.18;
  headPivot.add(head);

  const doppi = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.13, 4),
    new THREE.MeshStandardMaterial({ map: textures.doppi, roughness: 0.55 })
  );
  doppi.rotation.y = Math.PI / 4;
  doppi.position.y = 0.37;
  headPivot.add(doppi);

  enableShadows(root);
  contactShadow.castShadow = false;
  contactShadow.receiveShadow = false;

  return {
    root,
    bodyPivot,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    headPivot,
    contactShadow,
  };
}

export function createGoldenArrow3D(): THREE.Group {
  const group = new THREE.Group();

  const shape = new THREE.Shape();
  shape.moveTo(0, 0.52);
  shape.lineTo(0.32, 0.08);
  shape.lineTo(0.13, 0.08);
  shape.lineTo(0.13, -0.45);
  shape.lineTo(-0.13, -0.45);
  shape.lineTo(-0.13, 0.08);
  shape.lineTo(-0.32, 0.08);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  geo.center();

  const mat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    metalness: 0.88,
    roughness: 0.16,
  });

  const arrowMesh = new THREE.Mesh(geo, mat);
  // Orient extruded arrow flat horizontally pointing along +Z
  arrowMesh.rotation.x = Math.PI / 2;
  group.add(arrowMesh);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.03, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55 })
  );
  halo.rotation.x = Math.PI / 2;
  group.add(halo);

  return group;
}

export function createMulberryTree3D(
  textures: GameTextures,
  isAncient = false
): THREE.Group {
  const group = new THREE.Group();
  const s = isAncient ? 1.32 : 1.0;

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.045,
    color: 0x7c4e2a,
    roughness: 0.92,
  });
  // Flared Root Base + Main Trunk + Fork Branches
  const rootBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * s, 0.56 * s, 0.55 * s, 10), barkMat);
  rootBase.position.y = 0.275 * s;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.36 * s, 2.5 * s, 10), barkMat);
  trunk.position.y = 1.45 * s;
  const branchL = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.16 * s, 1.3 * s, 8), barkMat);
  branchL.position.set(-0.42 * s, 2.35 * s, 0.16 * s);
  branchL.rotation.z = 0.52;
  const branchR = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.15 * s, 1.25 * s, 8), barkMat);
  branchR.position.set(0.45 * s, 2.4 * s, -0.18 * s);
  branchR.rotation.z = -0.48;
  group.add(rootBase, trunk, branchL, branchR);

  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.84 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const leafMat3 = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.76 });

  const puffs = [
    { x: 0, y: 3.35 * s, z: 0, r: 1.38 * s, sx: 1.12, sy: 0.86, sz: 1.05, m: leafMat1 },
    { x: -0.95 * s, y: 2.85 * s, z: 0.42 * s, r: 1.02 * s, sx: 1.05, sy: 0.88, sz: 1.0, m: leafMat2 },
    { x: 0.98 * s, y: 2.9 * s, z: -0.35 * s, r: 1.06 * s, sx: 1.08, sy: 0.86, sz: 0.96, m: leafMat1 },
    { x: 0.12 * s, y: 2.82 * s, z: -0.92 * s, r: 0.96 * s, sx: 1.0, sy: 0.85, sz: 1.05, m: leafMat3 },
    { x: -0.35 * s, y: 2.95 * s, z: 0.86 * s, r: 0.92 * s, sx: 1.0, sy: 0.84, sz: 0.96, m: leafMat3 },
    { x: 0.25 * s, y: 3.92 * s, z: 0.12 * s, r: 0.85 * s, sx: 1.1, sy: 0.78, sz: 1.05, m: leafMat2 },
  ];
  for (const p of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), p.m);
    m.position.set(p.x, p.y, p.z);
    m.scale.set(p.sx, p.sy, p.sz);
    group.add(m);
  }

  if (isAncient) {
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.14, 0.34, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    lantern.position.set(-1.1, 2.0, 0.65);
    group.add(lantern);
  }

  enableShadows(group);
  return group;
}

export function createBush3D(scale = 1): THREE.Group {
  const group = new THREE.Group();
  const darkLeaf = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.86 });
  const midLeaf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 });
  const brightLeaf = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.78 });

  const puffs = [
    { x: 0, y: 0.42 * scale, z: 0, r: 0.56 * scale, m: darkLeaf },
    { x: -0.44 * scale, y: 0.34 * scale, z: 0.16 * scale, r: 0.42 * scale, m: midLeaf },
    { x: 0.46 * scale, y: 0.36 * scale, z: -0.14 * scale, r: 0.44 * scale, m: brightLeaf },
    { x: 0.12 * scale, y: 0.34 * scale, z: 0.42 * scale, r: 0.38 * scale, m: midLeaf },
    { x: -0.12 * scale, y: 0.65 * scale, z: -0.12 * scale, r: 0.36 * scale, m: brightLeaf },
  ];
  for (const p of puffs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), p.m);
    m.position.set(p.x, p.y, p.z);
    m.scale.set(1.1, 0.82, 1.04);
    group.add(m);
  }
  enableShadows(group);
  return group;
}

export function createStreetLamp3D(lit = false): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, metalness: 0.2 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.78 });
  const lampBodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.82 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde68a,
    emissiveIntensity: lit ? 0.85 : 0.32,
    roughness: 0.2,
  });

  // Grounded concrete-steel plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.45, 10), baseMat);
  plinth.position.y = 0.225;
  group.add(plinth);

  // Tapered main steel pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.7, 10), poleMat);
  pole.position.y = 2.78;
  group.add(pole);

  // Decorative collar ring
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 10), lampBodyMat);
  collar.position.y = 0.52;
  group.add(collar);

  // Angled cantilever arm extending toward road (+X by default)
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 1.35, 8), poleMat);
  arm.rotation.z = -1.18;
  arm.position.set(0.58, 5.26, 0);
  group.add(arm);

  // Sleek LED streetlamp head
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.26), lampBodyMat);
  hood.position.set(1.22, 5.46, 0);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.18), bulbMat);
  lens.position.set(1.24, 5.4, 0);
  group.add(hood, lens);

  enableShadows(group);
  lens.castShadow = false;
  return group;
}

export function createHaystack3D(textures: GameTextures): THREE.Group {
  const group = new THREE.Group();
  const hayMat = new THREE.MeshStandardMaterial({
    map: textures.hay,
    bumpMap: textures.hayBump,
    bumpScale: 0.05,
    roughness: 0.92,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.32, 1.15, 14), hayMat);
  base.position.y = 0.575;
  group.add(base);

  const dome = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.35, 14), hayMat);
  dome.position.y = 1.82;
  group.add(dome);

  enableShadows(group);
  return group;
}

export function createCarvedGate3D(textures: GameTextures): THREE.Group {
  const group = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    map: textures.paxsa,
    bumpMap: textures.paxsaBump,
    bumpScale: 0.05,
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.72,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.75,
    roughness: 0.28,
  });

  // Archway pillars & lintel
  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 1.55), frameMat);
  leftPillar.position.set(-1.45, 1.6, 0);
  const rightPillar = leftPillar.clone();
  rightPillar.position.x = 1.45;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 1.65), frameMat);
  lintel.position.set(0, 3.3, 0);
  group.add(leftPillar, rightPillar, lintel);

  // Double Wooden Doors
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.9, 0.22), woodMat);
  doorLeft.position.set(-0.63, 1.45, 0.68);
  const doorRight = doorLeft.clone();
  doorRight.position.x = 0.63;
  group.add(doorLeft, doorRight);

  // Brass Knockers
  const knockerL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), goldMat);
  knockerL.position.set(-0.22, 1.45, 0.82);
  const knockerR = knockerL.clone();
  knockerR.position.x = 0.22;
  group.add(knockerL, knockerR);

  enableShadows(group);
  return group;
}

export function createWoodenBridge3D(textures: GameTextures, width: number, span: number): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.04,
    roughness: 0.78,
  });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3317, roughness: 0.85 });

  // Planks
  const plankCount = 9;
  for (let i = 0; i < plankCount; i++) {
    const zOff = -span / 2 + (i + 0.5) * (span / plankCount);
    const archY = Math.sin(((i + 0.5) / plankCount) * Math.PI) * 0.22 + 0.14;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.12, span / plankCount - 0.05),
      woodMat
    );
    plank.position.set(0, archY, zOff);
    group.add(plank);
  }

  // Posts & Railings
  for (const sx of [-width / 2 + 0.1, width / 2 - 0.1]) {
    for (const sz of [-span / 2 + 0.2, 0, span / 2 - 0.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 8), postMat);
      post.position.set(sx, 0.58, sz);
      group.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, span), postMat);
    rail.position.set(sx, 1.02, 0);
    group.add(rail);
  }

  enableShadows(group);
  return group;
}

export function createWaterPump3D(): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.88 });
  const tealMetal = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    metalness: 0.55,
    roughness: 0.35,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), stoneMat);
  plinth.position.y = 0.1;
  group.add(plinth);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.25, 10), tealMetal);
  col.position.y = 0.78;
  group.add(col);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), tealMetal);
  cap.position.y = 1.42;
  group.add(cap);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), tealMetal);
  spout.rotation.z = Math.PI / 2.6;
  spout.position.set(0.24, 0.85, 0);
  group.add(spout);

  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 })
  );
  handle.rotation.z = -Math.PI / 3;
  handle.position.set(-0.34, 1.1, 0);
  group.add(handle);

  enableShadows(group);
  return group;
}

export function createTandoor3D(textures: GameTextures): THREE.Group {
  const group = new THREE.Group();
  const clayMat = new THREE.MeshStandardMaterial({
    map: textures.paxsa,
    bumpMap: textures.paxsaBump,
    bumpScale: 0.05,
    roughness: 0.88,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.6,
    roughness: 0.4,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 1.8), clayMat);
  base.position.y = 0.275;
  group.add(base);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 12), clayMat);
  dome.position.y = 0.85;
  group.add(dome);

  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.3, 12), emberMat);
  mouth.rotation.x = Math.PI / 2;
  mouth.position.set(0, 0.88, 0.68);
  group.add(mouth);

  enableShadows(group);
  return group;
}

export function createTreasureChest3D(textures: GameTextures): {
  group: THREE.Group;
  lidPivot: THREE.Group;
} {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.2,
  });

  // Guzar Decorative Archway Behind Chest
  const pillarGeo = new THREE.BoxGeometry(0.4, 3.6, 0.4);
  const pL = new THREE.Mesh(pillarGeo, woodMat);
  pL.position.set(-2.3, 1.8, -1.2);
  const pR = pL.clone();
  pR.position.x = 2.3;
  const topBeam = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.65, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 })
  );
  topBeam.position.set(0, 3.75, -1.2);
  group.add(pL, pR, topBeam);

  // Chest Base
  const chestBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.0), woodMat);
  chestBox.position.y = 0.425;
  group.add(chestBox);

  const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, 1.04), goldMat);
  strapL.position.set(-0.45, 0.44, 0);
  const strapR = strapL.clone();
  strapR.position.x = 0.45;
  group.add(strapL, strapR);

  // Hinged Lid Pivot
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.85, -0.5);
  group.add(lidPivot);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 1.5, 12, 1, false, 0, Math.PI),
    woodMat
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.set(0, 0, 0.5);
  lidPivot.add(lid);

  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.14), goldMat);
  lock.position.set(0, -0.04, 1.02);
  lidPivot.add(lock);

  enableShadows(group);
  return { group, lidPivot };
}

export interface ChoyxonaRig3D {
  group: THREE.Group;
  steamPuffs: THREE.Mesh[];
  signTexture: THREE.CanvasTexture;
}

export function createChoyxonaTapchan3D(
  textures: GameTextures,
  anisotropy: number
): ChoyxonaRig3D {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.72,
  });
  const carvedWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c2d14, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.9,
    roughness: 0.2,
  });
  const korpachaMat = new THREE.MeshStandardMaterial({ map: textures.atlas, roughness: 0.8 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.75 });

  // Stone base pad grounded on y = 0
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.14, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.92 })
  );
  pad.position.y = 0.07;
  group.add(pad);

  // Raised Tapchan platform
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 3.6), woodMat);
  deck.position.y = 0.62;
  group.add(deck);

  for (const [lx, lz] of [
    [-1.7, -1.6],
    [1.7, -1.6],
    [-1.7, 1.6],
    [1.7, 1.6],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.56, 10), carvedWoodMat);
    leg.position.set(lx, 0.35, lz);
    group.add(leg);
  }

  // Carved wooden side railings around back/sides of tapchan
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.42, 0.12), carvedWoodMat);
  backRail.position.set(0, 0.92, -1.72);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 3.5), carvedWoodMat);
  rightRail.position.set(1.82, 0.92, 0);
  group.add(backRail, rightRail);

  // Ko'rpacha mattresses & bolsters
  const matBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.95), korpachaMat);
  matBack.position.set(0, 0.76, -1.18);
  const matRight = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 2.3), korpachaMat);
  matRight.position.set(1.22, 0.76, 0.35);
  const matFront = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.9), cushionMat);
  matFront.position.set(-0.5, 0.76, 1.2);
  group.add(matBack, matRight, matFront);

  // Low Xontaxta Tea Table
  const xontaxta = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.32, 1.1), carvedWoodMat);
  xontaxta.position.set(-0.1, 0.87, 0);
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.04, 1.13),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 })
  );
  cloth.position.set(-0.1, 1.04, 0);
  group.add(xontaxta, cloth);

  // Brass Samovar + Porcelain Choynak + 2 Piyolas
  const samovarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.48, 12), brassMat);
  samovarBody.position.set(0.35, 1.29, -0.25);
  const samovarCrown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), brassMat);
  samovarCrown.position.set(0.35, 1.54, -0.25);
  const choynak = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    new THREE.MeshStandardMaterial({ map: textures.piyola, roughness: 0.25 })
  );
  choynak.position.set(-0.15, 1.18, 0.06);
  group.add(samovarBody, samovarCrown, choynak);

  const piyolaMat = new THREE.MeshStandardMaterial({ map: textures.piyola, roughness: 0.22 });
  for (const [px, pz] of [
    [-0.45, 0.26],
    [-0.08, -0.24],
  ]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.045, 0.085, 12), piyolaMat);
    p.position.set(px, 1.1, pz);
    group.add(p);
  }

  // Rising steam puffs above Samovar
  const steamPuffs: THREE.Mesh[] = [];
  const steamGeo = new THREE.SphereGeometry(0.09, 8, 8);
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.Mesh(
      steamGeo,
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45 })
    );
    sm.position.set(0.35, 1.7 + i * 0.24, -0.25);
    group.add(sm);
    steamPuffs.push(sm);
  }

  // Ayvon Pergola Roof & Lantern
  for (const [px, pz] of [
    [-2.4, -2.2],
    [2.4, -2.2],
    [-2.4, 2.2],
    [2.4, 2.2],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 10), carvedWoodMat);
    post.position.set(px, 1.68, pz);
    group.add(post);
  }
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(5.3, 0.22, 4.9),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 })
  );
  roof.position.set(0, 3.35, 0);
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.34, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    })
  );
  lantern.position.set(-1.9, 2.85, 1.7);
  group.add(roof, lantern);

  // Choyxona Signboard
  const cCan = document.createElement('canvas');
  cCan.width = 512;
  cCan.height = 160;
  const ctx = cCan.getContext('2d')!;
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#FEF3C7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CHOYXONA · TAPCHAN', 256, 62);
  ctx.fillStyle = '#6EE7B7';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Issiq ko‘k choy · Quvvat tiklash', 256, 114);
  const signTexture = new THREE.CanvasTexture(cCan);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = anisotropy;

  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.85, 0.12),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.38 })
  );
  signBoard.position.set(0, 3.85, 2.35);
  group.add(signBoard);

  enableShadows(group);
  return { group, steamPuffs, signTexture };
}

export interface WeddingPavilionRig3D {
  group: THREE.Group;
  kuyovLeftArm: THREE.Group;
  kuyovRightArm: THREE.Group;
  kelinLeftArm: THREE.Group;
  kelinRightArm: THREE.Group;
  signTexture: THREE.CanvasTexture;
}

export function createWeddingPavilion3D(
  textures: GameTextures,
  anisotropy: number
): WeddingPavilionRig3D {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.wood,
    bumpMap: textures.woodBump,
    bumpScale: 0.035,
    roughness: 0.62,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.35,
    metalness: 0.25,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.22,
  });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.72 });

  // Raised ornate platform (Ayvoncha base)
  const stepBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.26, 3.6), woodMat);
  stepBase.position.y = 0.13;
  const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.3, 3.0), woodMat);
  stageDeck.position.y = 0.41;
  const stageCarpet = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.04, 2.75), velvetMat);
  stageCarpet.position.y = 0.58;
  group.add(stepBase, stageDeck, stageCarpet);

  // 4 Decorated Columns & Scalloped Golden Roof
  for (const [cx, cz] of [
    [-1.75, -1.25],
    [1.75, -1.25],
    [-1.75, 1.25],
    [1.75, 1.25],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.1, 12), tealMat);
    col.position.set(cx, 2.1, cz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 3.45, cz);
    group.add(col, ring);
  }

  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.32, 3.3), velvetMat);
  canopyRoof.position.y = 3.72;
  const domeRoof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.05, 4), tealMat);
  domeRoof.rotation.y = Math.PI / 4;
  domeRoof.position.y = 4.4;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), goldMat);
  finial.position.y = 5.02;
  group.add(canopyRoof, domeRoof, finial);

  // Wedding Banner across front beam
  const bCan = document.createElement('canvas');
  bCan.width = 768;
  bCan.height = 160;
  const ctx = bCan.getContext('2d')!;
  ctx.fillStyle = '#881337';
  ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 752, 144);
  ctx.fillStyle = '#FEF3C7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 46px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('KELIN VA KUYOV · BAXTLI BO‘LING!', 384, 80);
  const signTexture = new THREE.CanvasTexture(bCan);
  signTexture.colorSpace = THREE.SRGBColorSpace;
  signTexture.anisotropy = anisotropy;

  const frontBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.72),
    new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.35 })
  );
  frontBanner.position.set(0, 3.72, 1.68);
  group.add(frontBanner);

  // Decorative backdrop arch & throne sofa behind couple
  const throneBack = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 0.25), velvetMat);
  throneBack.position.set(0, 1.35, -0.92);
  const throneTrim = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.14, 0.3), goldMat);
  throneTrim.position.set(0, 2.02, -0.92);
  group.add(throneBack, throneTrim);

  // KUYOV (Groom) in Zardo'zi Chopon & Chust Do'ppi (left of center, x = -0.62)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.58 });
  const kuyovGroup = new THREE.Group();
  kuyovGroup.position.set(-0.62, 0.6, 0.05);
  group.add(kuyovGroup);

  const kuyovRobeMat = new THREE.MeshStandardMaterial({ map: textures.chopon, roughness: 0.6 });
  const kuyovBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.22, 14), kuyovRobeMat);
  kuyovBody.position.y = 0.62;
  const kuyovSash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 14), goldMat);
  kuyovSash.position.y = 0.68;
  const kuyovHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), skinMat);
  kuyovHead.position.y = 1.42;
  const kuyovDoppi = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.14, 4),
    new THREE.MeshStandardMaterial({ map: textures.doppi, roughness: 0.5 })
  );
  kuyovDoppi.rotation.y = Math.PI / 4;
  kuyovDoppi.position.y = 1.61;
  kuyovGroup.add(kuyovBody, kuyovSash, kuyovHead, kuyovDoppi);

  const makeArm = (parent: THREE.Group, x: number, y: number, mat: THREE.Material) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.36, 6, 8), mat);
    sleeve.position.y = -0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), skinMat);
    hand.position.y = -0.44;
    p.add(sleeve, hand);
    parent.add(p);
    return p;
  };
  const kuyovLeftArm = makeArm(kuyovGroup, -0.29, 1.14, kuyovRobeMat);
  const kuyovRightArm = makeArm(kuyovGroup, 0.29, 1.14, kuyovRobeMat);

  // KELIN (Bride) in Uzbek Atlas Wedding Gown, Tillaqosh Crown & Sheer White Veil (x = +0.62)
  const kelinGroup = new THREE.Group();
  kelinGroup.position.set(0.62, 0.6, 0.05);
  group.add(kelinGroup);

  const kelinGownMat = new THREE.MeshStandardMaterial({ map: textures.atlas, roughness: 0.5 });
  const kelinSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.44, 1.18, 16), kelinGownMat);
  kelinSkirt.position.y = 0.59;
  const kelinGoldVest = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.45, 14), goldMat);
  kelinGoldVest.position.y = 0.96;
  const kelinHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), skinMat);
  kelinHead.position.y = 1.38;
  const tillaqosh = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 20), goldMat);
  tillaqosh.rotation.x = Math.PI / 2.2;
  tillaqosh.position.set(0, 1.54, 0.04);
  const veil = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.15, 14, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
      roughness: 0.4,
    })
  );
  veil.position.set(0, 1.12, -0.14);
  kelinGroup.add(kelinSkirt, kelinGoldVest, kelinHead, tillaqosh, veil);

  const kelinLeftArm = makeArm(kelinGroup, -0.26, 1.1, kelinGownMat);
  const kelinRightArm = makeArm(kelinGroup, 0.26, 1.1, kelinGownMat);

  enableShadows(group);
  veil.castShadow = false;
  return {
    group,
    kuyovLeftArm,
    kuyovRightArm,
    kelinLeftArm,
    kelinRightArm,
    signTexture,
  };
}

export interface VillagerRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  phase: number;
}

export function createClappingVillager3D(
  textures: GameTextures,
  coatHex: number,
  isWoman: boolean,
  phase: number
): VillagerRig3D {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.8;
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c19e, roughness: 0.62 });
  const coatMat = new THREE.MeshStandardMaterial({
    ...(isWoman ? { map: textures.atlas } : {}),
    color: isWoman ? 0xffffff : coatHex,
    roughness: 0.7,
  });

  if (isWoman) {
    const dress = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.34, 1.15, 12), coatMat);
    dress.position.y = -0.16;
    bodyPivot.add(dress);
  } else {
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.72, 12), coatMat);
    robe.position.y = 0.14;
    const pants = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
    );
    pants.position.y = -0.46;
    bodyPivot.add(robe, pants);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skinMat);
  head.position.y = 0.7;
  bodyPivot.add(head);

  if (isWoman) {
    const scarf = new THREE.Mesh(
      new THREE.SphereGeometry(0.195, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.7 })
    );
    scarf.position.set(0, 0.72, -0.02);
    scarf.rotation.x = -0.25;
    bodyPivot.add(scarf);
  } else {
    const doppi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.19, 0.12, 4),
      new THREE.MeshStandardMaterial({ map: textures.doppi, roughness: 0.55 })
    );
    doppi.rotation.y = Math.PI / 4;
    doppi.position.y = 0.88;
    bodyPivot.add(doppi);
  }

  const buildArm = (x: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0.44, 0.04);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 5, 8), coatMat);
    arm.position.y = -0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    hand.position.y = -0.41;
    p.add(arm, hand);
    bodyPivot.add(p);
    return p;
  };
  const leftArmPivot = buildArm(-0.24);
  const rightArmPivot = buildArm(0.24);

  enableShadows(root);
  return { root, bodyPivot, leftArmPivot, rightArmPivot, phase };
}
