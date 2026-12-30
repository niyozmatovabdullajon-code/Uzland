import * as THREE from 'three';

export interface GameTextures {
  paxsa: THREE.CanvasTexture;
  paxsaBump: THREE.CanvasTexture;
  road: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  modernFacade: THREE.CanvasTexture;
  modernGlass: THREE.CanvasTexture;
  jeans: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  hay: THREE.CanvasTexture;
  hayBump: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  doppi: THREE.CanvasTexture;
  shirtBoy: THREE.CanvasTexture;
  shirtGirl: THREE.CanvasTexture;
  chopon: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  piyola: THREE.CanvasTexture;
  atlas: THREE.CanvasTexture;
}

export function cloneRepeatedTexture(
  src: THREE.CanvasTexture,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const cloned = src.clone();
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(repeatX, repeatY);
  cloned.needsUpdate = true;
  return cloned;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isDataMap = false,
  forceRepeat = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isDataMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (forceRepeat || repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): GameTextures {
  // 1. Sun-baked Earthen Paxsa Wall Texture + Linear Bump Map
  const [pCan, pCtx] = makeCanvas(512, 512);
  const pGrad = pCtx.createLinearGradient(0, 0, 0, 512);
  pGrad.addColorStop(0, '#DFAA76');
  pGrad.addColorStop(0.55, '#C0834F');
  pGrad.addColorStop(1, '#985E32');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 512, 512);
  pCtx.strokeStyle = 'rgba(92, 46, 16, 0.28)';
  pCtx.lineWidth = 4;
  for (let y = 56; y < 512; y += 72) {
    pCtx.beginPath();
    pCtx.moveTo(0, y);
    pCtx.bezierCurveTo(170, y + 6, 340, y - 6, 512, y);
    pCtx.stroke();
  }
  for (let i = 0; i < 650; i++) {
    pCtx.fillStyle = i % 2 === 0 ? 'rgba(254, 243, 199, 0.2)' : 'rgba(67, 34, 12, 0.14)';
    pCtx.fillRect((i * 73) % 506, (i * 137) % 508, 5 + (i % 5), 2);
  }
  const paxsa = finalizeTexture(pCan, maxAnisotropy, 2, 1, false, true);

  const [pbCan, pbCtx] = makeCanvas(256, 256);
  pbCtx.fillStyle = '#808080';
  pbCtx.fillRect(0, 0, 256, 256);
  pbCtx.strokeStyle = '#303030';
  pbCtx.lineWidth = 3;
  for (let y = 28; y < 256; y += 36) {
    pbCtx.beginPath();
    pbCtx.moveTo(0, y);
    pbCtx.bezierCurveTo(85, y + 3, 170, y - 3, 256, y);
    pbCtx.stroke();
  }
  for (let i = 0; i < 500; i++) {
    pbCtx.fillStyle = i % 2 === 0 ? '#B5B5B5' : '#4A4A4A';
    pbCtx.fillRect((i * 43) % 250, (i * 89) % 250, 4 + (i % 4), 2);
  }
  const paxsaBump = finalizeTexture(pbCan, maxAnisotropy, 2, 1, true, true);

  // 2. Warm Sunlit Village Dirt Road Texture + Linear Bump Map
  const [rCan, rCtx] = makeCanvas(512, 512);
  rCtx.fillStyle = '#C9985B';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    rCtx.fillStyle =
      i % 3 === 0
        ? 'rgba(110, 68, 28, 0.16)'
        : i % 3 === 1
        ? 'rgba(254, 243, 199, 0.14)'
        : 'rgba(150, 92, 38, 0.12)';
    rCtx.beginPath();
    rCtx.ellipse(x, y, 3 + (i % 7), 1.8 + (i % 3), (i % 3) * 0.4, 0, Math.PI * 2);
    rCtx.fill();
  }
  const road = finalizeTexture(rCan, maxAnisotropy, 12, 28, false, true);

  const [rbCan, rbCtx] = makeCanvas(256, 256);
  rbCtx.fillStyle = '#7A7A7A';
  rbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    rbCtx.fillStyle = i % 2 === 0 ? '#A8A8A8' : '#525252';
    rbCtx.beginPath();
    rbCtx.arc((i * 53) % 256, (i * 97) % 256, 1.4 + (i % 3), 0, Math.PI * 2);
    rbCtx.fill();
  }
  const roadBump = finalizeTexture(rbCan, maxAnisotropy, 12, 28, true, true);

  // 2b. Realistic Urban Asphalt Texture + Linear Bump Map
  const [asCan, asCtx] = makeCanvas(512, 512);
  asCtx.fillStyle = '#20262E';
  asCtx.fillRect(0, 0, 512, 512);
  // Subtle longitudinal tire-wear darkening along lanes
  const wearGrad = asCtx.createLinearGradient(0, 0, 512, 0);
  wearGrad.addColorStop(0, 'rgba(10, 15, 25, 0.22)');
  wearGrad.addColorStop(0.22, 'rgba(10, 15, 25, 0.06)');
  wearGrad.addColorStop(0.5, 'rgba(38, 48, 62, 0.14)');
  wearGrad.addColorStop(0.78, 'rgba(10, 15, 25, 0.06)');
  wearGrad.addColorStop(1, 'rgba(10, 15, 25, 0.22)');
  asCtx.fillStyle = wearGrad;
  asCtx.fillRect(0, 0, 512, 512);
  // Fine aggregate stone speckles
  for (let i = 0; i < 4200; i++) {
    const x = (i * 173 + (i % 19) * 7) % 512;
    const y = (i * 311 + (i % 23) * 5) % 512;
    const tone = i % 4 === 0 ? '#374151' : i % 4 === 1 ? '#2E3542' : i % 4 === 2 ? '#161B22' : '#475569';
    asCtx.fillStyle = tone;
    asCtx.globalAlpha = i % 4 === 3 ? 0.22 : 0.45;
    asCtx.fillRect(x, y, (i % 2) + 1.5, (i % 2) + 1.5);
  }
  asCtx.globalAlpha = 1;
  const asphalt = finalizeTexture(asCan, maxAnisotropy, 1, 1, false, true);

  const [abCan, abCtx] = makeCanvas(256, 256);
  abCtx.fillStyle = '#7E7E7E';
  abCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 101) % 256;
    const y = (i * 197) % 256;
    abCtx.fillStyle = i % 2 === 0 ? '#AEAEAE' : '#4E4E4E';
    abCtx.fillRect(x, y, 2, 2);
  }
  const asphaltBump = finalizeTexture(abCan, maxAnisotropy, 1, 1, true, true);

  // 2c. Concrete Curb & Sidewalk Paver Texture + Bump
  const [coCan, coCtx] = makeCanvas(512, 512);
  coCtx.fillStyle = '#CBD5E1';
  coCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    coCtx.fillStyle = i % 2 === 0 ? 'rgba(148, 163, 184, 0.24)' : 'rgba(248, 250, 252, 0.22)';
    coCtx.fillRect((i * 79) % 510, (i * 131) % 510, 3, 3);
  }
  // Crisp paver joint lines
  coCtx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  coCtx.lineWidth = 3;
  for (let y = 0; y < 512; y += 128) {
    coCtx.beginPath();
    coCtx.moveTo(0, y);
    coCtx.lineTo(512, y);
    coCtx.stroke();
  }
  for (let x = 0; x < 512; x += 128) {
    coCtx.beginPath();
    coCtx.moveTo(x, 0);
    coCtx.lineTo(x, 512);
    coCtx.stroke();
  }
  const concrete = finalizeTexture(coCan, maxAnisotropy, 1, 1, false, true);

  const [cbCan, cbCtx] = makeCanvas(256, 256);
  cbCtx.fillStyle = '#888888';
  cbCtx.fillRect(0, 0, 256, 256);
  cbCtx.strokeStyle = '#363636';
  cbCtx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    cbCtx.beginPath();
    cbCtx.moveTo(0, y);
    cbCtx.lineTo(256, y);
    cbCtx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    cbCtx.beginPath();
    cbCtx.moveTo(x, 0);
    cbCtx.lineTo(x, 256);
    cbCtx.stroke();
  }
  const concreteBump = finalizeTexture(cbCan, maxAnisotropy, 1, 1, true, true);

  // 2d. Terracotta / Architectural Brick Masonry + Bump
  const [brCan, brCtx] = makeCanvas(512, 512);
  brCtx.fillStyle = '#D6CFC4'; // mortar
  brCtx.fillRect(0, 0, 512, 512);
  const brickPalette = ['#B86B4B', '#C47755', '#A95F42', '#CE8461', '#B36547'];
  const rowH = 32;
  const colW = 64;
  for (let r = 0; r < 16; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c < 9; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      brCtx.fillStyle = brickPalette[(r * 7 + c * 3 + 10) % brickPalette.length];
      brCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
      brCtx.fillStyle = 'rgba(255,255,255,0.08)';
      brCtx.fillRect(bx + 2, by + 2, colW - 4, 4);
      brCtx.fillStyle = 'rgba(0,0,0,0.08)';
      brCtx.fillRect(bx + 2, by + rowH - 6, colW - 4, 4);
    }
  }
  const brickWall = finalizeTexture(brCan, maxAnisotropy, 2, 2, false, true);

  const [bbCan, bbCtx] = makeCanvas(256, 256);
  bbCtx.fillStyle = '#3A3A3A';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const offset = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      bbCtx.fillStyle = (r + c) % 2 === 0 ? '#C2C2C2' : '#AEAEAE';
      bbCtx.fillRect(c * 32 + offset + 2, r * 16 + 2, 28, 12);
    }
  }
  const brickBump = finalizeTexture(bbCan, maxAnisotropy, 2, 2, true, true);

  // 2e. Modern Architectural Composite Facade Panels
  const [mfCan, mfCtx] = makeCanvas(512, 512);
  mfCtx.fillStyle = '#CBD2DA';
  mfCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    mfCtx.fillStyle = i % 2 === 0 ? 'rgba(226,232,240,0.2)' : 'rgba(100,116,139,0.16)';
    mfCtx.fillRect((i * 83) % 508, (i * 149) % 508, 4, 4);
  }
  mfCtx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  mfCtx.lineWidth = 3;
  for (let y = 0; y < 512; y += 128) {
    mfCtx.beginPath();
    mfCtx.moveTo(0, y);
    mfCtx.lineTo(512, y);
    mfCtx.stroke();
  }
  for (let x = 0; x < 512; x += 256) {
    mfCtx.beginPath();
    mfCtx.moveTo(x, 0);
    mfCtx.lineTo(x, 512);
    mfCtx.stroke();
  }
  const modernFacade = finalizeTexture(mfCan, maxAnisotropy, 2, 1, false, true);

  // 2f. Modern Reflective Mullion Window Glass
  const [mgCan, mgCtx] = makeCanvas(256, 256);
  const mgGrad = mgCtx.createLinearGradient(0, 0, 256, 256);
  mgGrad.addColorStop(0, '#0C4A6E');
  mgGrad.addColorStop(0.45, '#38BDF8');
  mgGrad.addColorStop(0.58, '#BAE6FD');
  mgGrad.addColorStop(1, '#0F172A');
  mgCtx.fillStyle = mgGrad;
  mgCtx.fillRect(0, 0, 256, 256);
  // Subtle sky reflection diagonal streak
  mgCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  mgCtx.beginPath();
  mgCtx.moveTo(20, 0);
  mgCtx.lineTo(95, 0);
  mgCtx.lineTo(256, 175);
  mgCtx.lineTo(256, 235);
  mgCtx.closePath();
  mgCtx.fill();
  // Aluminum window frame & mullions
  mgCtx.strokeStyle = '#1E293B';
  mgCtx.lineWidth = 10;
  mgCtx.strokeRect(5, 5, 246, 246);
  mgCtx.lineWidth = 6;
  mgCtx.beginPath();
  mgCtx.moveTo(128, 0);
  mgCtx.lineTo(128, 256);
  mgCtx.moveTo(0, 128);
  mgCtx.lineTo(256, 128);
  mgCtx.stroke();
  const modernGlass = finalizeTexture(mgCan, maxAnisotropy, 1, 1, false, true);

  // 2g. Tailored Dark-Indigo Denim Jeans Texture
  const [jnCan, jnCtx] = makeCanvas(256, 256);
  jnCtx.fillStyle = '#1E3A5F';
  jnCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    jnCtx.fillStyle = i % 3 === 0 ? 'rgba(147, 197, 253, 0.12)' : 'rgba(15, 23, 42, 0.2)';
    const x = (i * 37) % 256;
    const y = (i * 71) % 256;
    jnCtx.fillRect(x, y, 2, 1);
  }
  // Subtle side seam stitching
  jnCtx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  jnCtx.setLineDash([4, 3]);
  jnCtx.lineWidth = 2;
  jnCtx.beginPath();
  jnCtx.moveTo(128, 0);
  jnCtx.lineTo(128, 256);
  jnCtx.stroke();
  jnCtx.setLineDash([]);
  const jeans = finalizeTexture(jnCan, maxAnisotropy, 1, 1, false, true);

  // 3. Natural Meadow & Orchard Grass Texture
  const [gCan, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#33591b';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 720; i++) {
    gCtx.fillStyle =
      i % 3 === 0 ? '#3f6c22' : i % 3 === 1 ? '#294815' : '#4a7a29';
    gCtx.fillRect((i * 61) % 254, (i * 113) % 254, 2 + (i % 2), 5 + (i % 4));
  }
  const grass = finalizeTexture(gCan, maxAnisotropy, 22, 22, false, true);

  // 4. Carved Walnut Wood Texture + Linear Bump Map
  const [wCan, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#6B3B1B';
  wCtx.fillRect(0, 0, 256, 256);
  wCtx.strokeStyle = 'rgba(42, 19, 5, 0.45)';
  wCtx.lineWidth = 3;
  for (let x = 16; x < 256; x += 24) {
    wCtx.beginPath();
    wCtx.moveTo(x, 0);
    wCtx.lineTo(x + 2, 256);
    wCtx.stroke();
  }
  const wood = finalizeTexture(wCan, maxAnisotropy, 1, 1, false, true);

  const [wbCan, wbCtx] = makeCanvas(256, 256);
  wbCtx.fillStyle = '#808080';
  wbCtx.fillRect(0, 0, 256, 256);
  wbCtx.strokeStyle = '#383838';
  wbCtx.lineWidth = 3;
  for (let x = 16; x < 256; x += 24) {
    wbCtx.beginPath();
    wbCtx.moveTo(x, 0);
    wbCtx.lineTo(x + 2, 256);
    wbCtx.stroke();
  }
  const woodBump = finalizeTexture(wbCan, maxAnisotropy, 1, 1, true, true);

  // 5. Golden Straw Haystack Texture + Linear Bump Map
  const [hCan, hCtx] = makeCanvas(256, 256);
  hCtx.fillStyle = '#D99326';
  hCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    hCtx.strokeStyle = i % 2 === 0 ? '#FDE047' : '#92400E';
    hCtx.lineWidth = 2;
    const x = (i * 47) % 256;
    const y = (i * 89) % 256;
    hCtx.beginPath();
    hCtx.moveTo(x, y);
    hCtx.lineTo(x + ((i % 7) - 3), y + 18);
    hCtx.stroke();
  }
  const hay = finalizeTexture(hCan, maxAnisotropy, 2, 2, false, true);

  const [hbCan, hbCtx] = makeCanvas(256, 256);
  hbCtx.fillStyle = '#6E6E6E';
  hbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 380; i++) {
    hbCtx.strokeStyle = i % 2 === 0 ? '#C8C8C8' : '#323232';
    hbCtx.lineWidth = 2;
    const x = (i * 47) % 256;
    const y = (i * 89) % 256;
    hbCtx.beginPath();
    hbCtx.moveTo(x, y);
    hbCtx.lineTo(x + ((i % 7) - 3), y + 18);
    hbCtx.stroke();
  }
  const hayBump = finalizeTexture(hbCan, maxAnisotropy, 2, 2, true, true);

  // 6. Shimmering Ariq Water Texture
  const [waCan, waCtx] = makeCanvas(256, 256);
  const waGrad = waCtx.createLinearGradient(0, 0, 256, 256);
  waGrad.addColorStop(0, '#0284C7');
  waGrad.addColorStop(0.5, '#0EA5E9');
  waGrad.addColorStop(1, '#0369A1');
  waCtx.fillStyle = waGrad;
  waCtx.fillRect(0, 0, 256, 256);
  waCtx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
  waCtx.lineWidth = 3;
  for (let y = 18; y < 256; y += 32) {
    waCtx.beginPath();
    waCtx.moveTo(0, y);
    waCtx.bezierCurveTo(64, y - 8, 192, y + 8, 256, y);
    waCtx.stroke();
  }
  const water = finalizeTexture(waCan, maxAnisotropy, 6, 1, false, true);

  // 7. Chust Do'ppi Embroidered Texture (velvet black + crisp almond embroidery)
  const [dCan, dCtx] = makeCanvas(256, 256);
  dCtx.fillStyle = '#0F172A';
  dCtx.fillRect(0, 0, 256, 256);
  dCtx.fillStyle = '#F8FAFC';
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    dCtx.beginPath();
    dCtx.ellipse(cx, 120, 12, 26, 0.36, 0, Math.PI * 2);
    dCtx.fill();
    dCtx.fillStyle = '#0F172A';
    dCtx.beginPath();
    dCtx.arc(cx + 4, 114, 5.5, 0, Math.PI * 2);
    dCtx.fill();
    dCtx.fillStyle = '#F8FAFC';
    // Delicate floral dot accents
    dCtx.beginPath();
    dCtx.arc(cx - 14, 146, 3, 0, Math.PI * 2);
    dCtx.arc(cx + 14, 146, 3, 0, Math.PI * 2);
    dCtx.fill();
  }
  dCtx.strokeStyle = '#F59E0B';
  dCtx.lineWidth = 7;
  dCtx.strokeRect(0, 224, 256, 16);
  const doppi = finalizeTexture(dCan, maxAnisotropy);

  // 8. Modern Tailored Smart-Casual Attire (Boy & Girl)
  const [sbCan, sbCtx] = makeCanvas(256, 256);
  const sbGrad = sbCtx.createLinearGradient(0, 0, 0, 256);
  sbGrad.addColorStop(0, '#1E3A5F');
  sbGrad.addColorStop(1, '#0F2442');
  sbCtx.fillStyle = sbGrad;
  sbCtx.fillRect(0, 0, 256, 256);
  // Subtle fabric weave
  for (let i = 0; i < 600; i++) {
    sbCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    sbCtx.fillRect((i * 41) % 256, (i * 89) % 256, 2, 2);
  }
  // Crisp white inner collar V + modern teal/gold chest trim
  sbCtx.fillStyle = '#F8FAFC';
  sbCtx.beginPath();
  sbCtx.moveTo(100, 0);
  sbCtx.lineTo(156, 0);
  sbCtx.lineTo(128, 72);
  sbCtx.closePath();
  sbCtx.fill();
  sbCtx.fillStyle = '#F59E0B';
  sbCtx.fillRect(0, 232, 256, 10);
  sbCtx.fillStyle = '#0D9488';
  sbCtx.fillRect(0, 220, 256, 8);
  const shirtBoy = finalizeTexture(sbCan, maxAnisotropy);

  const [sgCan, sgCtx] = makeCanvas(256, 256);
  const sgGrad = sgCtx.createLinearGradient(0, 0, 0, 256);
  sgGrad.addColorStop(0, '#0F766E');
  sgGrad.addColorStop(1, '#115E59');
  sgCtx.fillStyle = sgGrad;
  sgCtx.fillRect(0, 0, 256, 256);
  // Delicate modern ethnic motif band + ivory neckline
  sgCtx.fillStyle = '#FFF1F2';
  sgCtx.beginPath();
  sgCtx.moveTo(104, 0);
  sgCtx.lineTo(152, 0);
  sgCtx.lineTo(128, 66);
  sgCtx.closePath();
  sgCtx.fill();
  sgCtx.fillStyle = '#FBBF24';
  sgCtx.fillRect(0, 224, 256, 8);
  sgCtx.fillStyle = '#FB7185';
  sgCtx.fillRect(0, 236, 256, 8);
  const shirtGirl = finalizeTexture(sgCan, maxAnisotropy);

  // 9. Zardo'zi Chopon Texture
  const [cCan, cCtx] = makeCanvas(256, 256);
  const cGrad = cCtx.createLinearGradient(0, 0, 0, 256);
  cGrad.addColorStop(0, '#6D28D9');
  cGrad.addColorStop(1, '#3B0764');
  cCtx.fillStyle = cGrad;
  cCtx.fillRect(0, 0, 256, 256);
  cCtx.strokeStyle = '#FBBF24';
  cCtx.lineWidth = 6;
  for (let y = 32; y < 256; y += 64) {
    cCtx.strokeRect(12, y, 232, 42);
  }
  const chopon = finalizeTexture(cCan, maxAnisotropy);

  // 10. Soft Radial Contact Shadow Texture
  const [shCan, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  shGrad.addColorStop(0, 'rgba(18, 10, 4, 0.72)');
  shGrad.addColorStop(0.55, 'rgba(18, 10, 4, 0.3)');
  shGrad.addColorStop(1, 'rgba(18, 10, 4, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shCan, maxAnisotropy);

  // 11. Traditional Uzbek Cotton-Flower ("Paxta Gul") Piyola Texture
  const [piCan, piCtx] = makeCanvas(256, 128);
  piCtx.fillStyle = '#F8FAFC';
  piCtx.fillRect(0, 0, 256, 128);
  piCtx.fillStyle = '#F59E0B';
  piCtx.fillRect(0, 0, 256, 10);
  piCtx.fillStyle = '#1D4ED8';
  piCtx.fillRect(0, 12, 256, 4);
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 66;
    piCtx.fillStyle = '#1E40AF';
    piCtx.beginPath();
    piCtx.arc(cx, cy - 12, 11, 0, Math.PI * 2);
    piCtx.arc(cx - 11, cy + 4, 10, 0, Math.PI * 2);
    piCtx.arc(cx + 11, cy + 4, 10, 0, Math.PI * 2);
    piCtx.fill();
    piCtx.fillStyle = '#FFFFFF';
    piCtx.beginPath();
    piCtx.arc(cx, cy - 12, 6, 0, Math.PI * 2);
    piCtx.arc(cx - 11, cy + 4, 5, 0, Math.PI * 2);
    piCtx.arc(cx + 11, cy + 4, 5, 0, Math.PI * 2);
    piCtx.fill();
    piCtx.strokeStyle = '#D97706';
    piCtx.lineWidth = 3;
    piCtx.beginPath();
    piCtx.moveTo(cx, cy + 12);
    piCtx.lineTo(cx, cy + 32);
    piCtx.stroke();
  }
  const piyola = finalizeTexture(piCan, maxAnisotropy);

  // 12. Festive Uzbek Atlas / Adras Silk Texture
  const [atCan, atCtx] = makeCanvas(256, 256);
  const atColors = ['#DB2777', '#F59E0B', '#0D9488', '#FEF3C7', '#7C3AED'];
  atCtx.fillStyle = '#BE123C';
  atCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 24) {
    atCtx.fillStyle = atColors[(x / 24) % atColors.length];
    atCtx.beginPath();
    for (let y = 0; y <= 256; y += 32) {
      const w = 10 + Math.sin((y / 256) * Math.PI * 4) * 6;
      atCtx.fillRect(x, y, w, 24);
    }
  }
  const atlas = finalizeTexture(atCan, maxAnisotropy, 2, 2, false, true);

  return {
    paxsa,
    paxsaBump,
    road,
    roadBump,
    asphalt,
    asphaltBump,
    concrete,
    concreteBump,
    brickWall,
    brickBump,
    modernFacade,
    modernGlass,
    jeans,
    grass,
    wood,
    woodBump,
    hay,
    hayBump,
    water,
    doppi,
    shirtBoy,
    shirtGirl,
    chopon,
    contactShadow,
    piyola,
    atlas,
  };
}
