import { Chaser, Gender, Outfit } from './types';

export interface HeroRenderOptions {
  x: number;
  groundY: number;
  jumpY: number;
  vx: number;
  facing: 1 | -1;
  runPhase: number;
  isHidden: boolean;
  isDashing: boolean;
  gender: Gender;
  outfit: Outfit;
  speedBoosted: boolean;
  avatarImg: HTMLImageElement | null;
  time: number;
  surprised?: boolean;
}

export function drawHeroCharacter(ctx: CanvasRenderingContext2D, opts: HeroRenderOptions): void {
  const {
    x,
    groundY,
    jumpY,
    vx,
    facing,
    runPhase,
    isHidden,
    isDashing,
    gender,
    outfit,
    speedBoosted,
    avatarImg,
    time,
    surprised = false,
  } = opts;

  const isRunning = Math.abs(vx) > 0.25 && jumpY < 4;
  const isAirborne = jumpY >= 4;
  const stride = isRunning ? Math.sin(runPhase) : 0;
  const bob = isRunning
    ? Math.abs(Math.cos(runPhase)) * 5.5
    : isAirborne
    ? 0
    : Math.sin(time * 3.1) * 1.6;
  const lean = isDashing ? 0.3 : isRunning ? 0.15 : isAirborne ? 0.11 : 0;

  // Dynamic Ground Shadow (soft radial ellipse on ground plane)
  const shadowScale = Math.max(0.35, 1 - jumpY / 200);
  ctx.save();
  const shadowGrad = ctx.createRadialGradient(
    x,
    groundY + 5,
    4,
    x,
    groundY + 5,
    34 * shadowScale
  );
  shadowGrad.addColorStop(0, `rgba(28, 16, 6, ${0.42 * shadowScale})`);
  shadowGrad.addColorStop(1, 'rgba(28, 16, 6, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 5, 34 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Character Body Container
  ctx.save();
  const baseY = groundY - jumpY - (isHidden ? 16 : 0);
  ctx.translate(x, baseY);
  if (isHidden) {
    ctx.globalAlpha = 0.78;
  }

  // Dash speed aura
  if (isDashing) {
    ctx.save();
    const dashGrad = ctx.createLinearGradient(-facing * 60, -60, 10, -40);
    dashGrad.addColorStop(0, 'rgba(251, 191, 36, 0)');
    dashGrad.addColorStop(0.6, 'rgba(251, 191, 36, 0.32)');
    dashGrad.addColorStop(1, 'rgba(56, 189, 248, 0.45)');
    ctx.fillStyle = dashGrad;
    ctx.beginPath();
    ctx.ellipse(-facing * 24, -54, 34, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.scale(facing, 1);
  ctx.translate(0, -bob);
  ctx.rotate(lean);

  const crouchY = isHidden ? 18 : 0;

  const drawLeg = (hipX: number, hipY: number, angle: number, isFront: boolean) => {
    ctx.save();
    ctx.translate(hipX, hipY);
    const legAngle = isAirborne
      ? isFront
        ? -0.68
        : 0.52
      : isHidden
      ? isFront
        ? -0.75
        : 0.42
      : angle;
    ctx.rotate(legAngle);

    // Thigh with 3D cylindrical shading
    const thighGrad = ctx.createLinearGradient(-7, 0, 7, 0);
    thighGrad.addColorStop(0, isFront ? '#334155' : '#1E293B');
    thighGrad.addColorStop(1, isFront ? '#0F172A' : '#090D16');
    ctx.fillStyle = thighGrad;
    ctx.beginPath();
    ctx.roundRect(-7, 0, 14, 25, 6);
    ctx.fill();

    ctx.translate(0, 22);
    const kneeBend = isAirborne
      ? isFront
        ? 0.96
        : 0.78
      : isRunning
      ? Math.max(0, -angle * 0.9 + 0.35)
      : isHidden
      ? 1.18
      : 0.05;
    ctx.rotate(kneeBend);

    // Shin
    ctx.fillStyle = thighGrad;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 23, 5);
    ctx.fill();

    // Shoe / Turbo Krossovka
    ctx.translate(0, 21);
    const shoeGrad = ctx.createLinearGradient(-6, -1, 14, 9);
    shoeGrad.addColorStop(0, speedBoosted ? '#22D3EE' : '#EF4444');
    shoeGrad.addColorStop(1, speedBoosted ? '#0284C7' : '#991B1B');
    ctx.fillStyle = shoeGrad;
    ctx.beginPath();
    ctx.roundRect(-6, -2, 21, 11, [4, 8, 4, 4]);
    ctx.fill();
    ctx.fillStyle = speedBoosted ? '#FEF08A' : '#F8FAFC';
    ctx.fillRect(-6, 6, 21, 3);
    ctx.restore();
  };

  const drawArm = (shX: number, shY: number, angle: number, isFront: boolean) => {
    ctx.save();
    ctx.translate(shX, shY);
    const armAng = isAirborne ? (isFront ? -1.12 : -0.48) : isDashing ? -0.95 : angle;
    ctx.rotate(armAng);

    // Sleeve with warm rim highlight
    const sleeveGrad = ctx.createLinearGradient(-6, 0, 6, 0);
    if (outfit === 'chopon') {
      sleeveGrad.addColorStop(0, isFront ? '#8B5CF6' : '#6D28D9');
      sleeveGrad.addColorStop(1, isFront ? '#5B21B6' : '#3B0764');
    } else {
      sleeveGrad.addColorStop(0, isFront ? '#F0F9FF' : '#BAE6FD');
      sleeveGrad.addColorStop(1, isFront ? '#BAE6FD' : '#7DD3FC');
    }
    ctx.fillStyle = sleeveGrad;
    ctx.beginPath();
    ctx.roundRect(-6, 0, 12, 23, 6);
    ctx.fill();
    if (outfit === 'chopon') {
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(-6, 17, 12, 4);
    }

    // Forearm
    ctx.translate(0, 21);
    ctx.rotate(isRunning ? -0.58 : -0.2);
    const skinGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    skinGrad.addColorStop(0, '#FAD5B8');
    skinGrad.addColorStop(1, '#DFA37D');
    ctx.fillStyle = skinGrad;
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9, 17, 4.5);
    ctx.fill();

    // Hand
    ctx.beginPath();
    ctx.arc(0, 17, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Back leg & arm
  drawLeg(-4, -44 + crouchY, -stride * 0.85, false);
  drawArm(-5, -80 + crouchY, stride * 0.85, false);

  // Flowing Chopon coat tail
  if (outfit === 'chopon') {
    ctx.save();
    const flutter = Math.sin(time * 12) * 4 + (isRunning ? -11 : -2);
    const tailGrad = ctx.createLinearGradient(-22, -82, 10, -26);
    tailGrad.addColorStop(0, '#7C3AED');
    tailGrad.addColorStop(1, '#4C1D95');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(-12, -82 + crouchY);
    ctx.quadraticCurveTo(-24 + flutter, -52 + crouchY, -22 + flutter, -24 + crouchY);
    ctx.lineTo(10, -32 + crouchY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  // Torso (Traditional Uzbek Striped Shirt or Zardo'zi Chopon)
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-16, -86 + crouchY, 32, 45, 11);
  if (outfit === 'chopon') {
    const grad = ctx.createLinearGradient(-16, -86 + crouchY, 16, -42 + crouchY);
    grad.addColorStop(0, '#8B5CF6');
    grad.addColorStop(0.55, '#6D28D9');
    grad.addColorStop(1, '#4C1D95');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#FBBF24';
    ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(2, -84 + crouchY, 5, 39);
  } else {
    ctx.fillStyle = gender === 'boy' ? '#FFFBEB' : '#FDF2F8';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const stripeColors =
      gender === 'boy'
        ? ['#0284C7', '#F59E0B', '#0F766E', '#0369A1']
        : ['#DB2777', '#F59E0B', '#0D9488', '#BE185D'];
    for (let sx = -16; sx < 17; sx += 7) {
      const idx = Math.abs(Math.floor(sx / 7)) % stripeColors.length;
      ctx.fillStyle = stripeColors[idx];
      ctx.fillRect(sx, -88 + crouchY, 3.6, 50);
    }
    // 2.5D cylindrical rim shadow on left side of torso
    const torsoShade = ctx.createLinearGradient(-16, 0, 16, 0);
    torsoShade.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
    torsoShade.addColorStop(0.4, 'rgba(255, 255, 255, 0.08)');
    torsoShade.addColorStop(1, 'rgba(255, 255, 255, 0.14)');
    ctx.fillStyle = torsoShade;
    ctx.fillRect(-16, -88 + crouchY, 32, 50);
    ctx.restore();

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Waist Sash (Belbog')
  const sashGrad = ctx.createLinearGradient(-16, -52 + crouchY, 16, -44 + crouchY);
  sashGrad.addColorStop(0, '#92400E');
  sashGrad.addColorStop(0.5, '#F59E0B');
  sashGrad.addColorStop(1, '#78350F');
  ctx.fillStyle = sashGrad;
  ctx.beginPath();
  ctx.roundRect(-16, -52 + crouchY, 32, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#FEF3C7';
  ctx.fillRect(-16, -49 + crouchY, 32, 2);
  ctx.restore();

  // Front leg
  drawLeg(5, -44 + crouchY, stride * 0.85, true);

  // Neck & Expressive Head
  ctx.save();
  ctx.translate(2, -96 + crouchY);

  // Neck
  ctx.fillStyle = '#E5AD87';
  ctx.fillRect(-5, 3, 10, 11);

  const headRadius = 19.5;
  ctx.save();
  ctx.translate(0, -10);

  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatarImg, -headRadius, -headRadius, headRadius * 2, headRadius * 2);
    ctx.restore();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Soft 3D spherical face gradient
    const faceGrad = ctx.createRadialGradient(5, -5, 3, 0, 0, headRadius);
    faceGrad.addColorStop(0, '#FCE0C8');
    faceGrad.addColorStop(0.7, '#F2BE98');
    faceGrad.addColorStop(1, '#D5956E');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.arc(0, 0, headRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B87B54';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hair
    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-3, -4, headRadius, Math.PI * 0.85, Math.PI * 1.95);
    ctx.fill();
    if (gender === 'girl') {
      ctx.beginPath();
      ctx.roundRect(-18, -2, 6, 22, 3);
      ctx.fill();
    }

    // Rosy cheek
    ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
    ctx.beginPath();
    ctx.ellipse(7, 5.5, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ear
    ctx.fillStyle = '#EBB48D';
    ctx.beginPath();
    ctx.arc(-16, 1, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Blinking expressive eyes
    const isBlinking = Math.sin(time * 1.8) > 0.975;
    if (isBlinking && !surprised) {
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.lineTo(11, -2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(8.2, -2, 4.6, surprised ? 5.6 : 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(9.8, -2, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(10.6, -3.2, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyebrow
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (surprised) {
      ctx.moveTo(3, -10);
      ctx.quadraticCurveTo(8, -13, 13, -10);
    } else {
      ctx.moveTo(4, -8);
      ctx.lineTo(13, isDashing ? -6 : -8.5);
    }
    ctx.stroke();

    // Mouth
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (surprised) {
      ctx.fillStyle = '#7C2D12';
      ctx.ellipse(8, 8, 3.2, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isDashing) {
      ctx.fillStyle = '#FFFFFF';
      ctx.arc(8, 7, 4.5, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.arc(8, 5.5, 4.6, 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }

  // Iconic Chust Do'ppi
  ctx.save();
  ctx.translate(0, -14.5);
  ctx.rotate(-0.08);
  const doppiGrad = ctx.createLinearGradient(-16, -14, 16, 2);
  doppiGrad.addColorStop(0, '#1F2937');
  doppiGrad.addColorStop(1, '#030712');
  ctx.fillStyle = doppiGrad;
  ctx.beginPath();
  ctx.moveTo(-18, 2);
  ctx.lineTo(-14, -13);
  ctx.quadraticCurveTo(0, -18, 15, -12);
  ctx.lineTo(18, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Traditional White Bodom Embroidery
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(-6, -4.5, 3.8, 2.2, -0.5, 0, Math.PI * 2);
  ctx.ellipse(6, -4.5, 3.8, 2.2, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
  ctx.restore();

  // Front arm
  drawArm(3, -78 + crouchY, -stride * 0.9, true);

  ctx.restore();
}

export interface OqsoqolRenderOptions {
  x: number;
  groundY: number;
  leanProgress: number;
  time: number;
  showWhisperWaves: boolean;
}

export function drawOqsoqol(ctx: CanvasRenderingContext2D, opts: OqsoqolRenderOptions): void {
  const { x, groundY, leanProgress, time, showWhisperWaves } = opts;

  ctx.save();
  const shGrad = ctx.createRadialGradient(x, groundY + 5, 4, x, groundY + 5, 36);
  shGrad.addColorStop(0, 'rgba(28, 16, 6, 0.36)');
  shGrad.addColorStop(1, 'rgba(28, 16, 6, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(x, groundY + 5, 36, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, groundY);

  // Carved Wooden Staff (Hassa)
  ctx.save();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 2);
  ctx.lineTo(25 + leanProgress * 4, -92);
  ctx.stroke();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(25 + leanProgress * 4, -95, 5, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Boots
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.roundRect(-16, -12, 14, 14, 4);
  ctx.roundRect(2, -12, 14, 14, 4);
  ctx.fill();

  // Lower Chopon skirt
  const skirtGrad = ctx.createLinearGradient(-22, -54, 22, -8);
  skirtGrad.addColorStop(0, '#047857');
  skirtGrad.addColorStop(1, '#064E3B');
  ctx.fillStyle = skirtGrad;
  ctx.beginPath();
  ctx.moveTo(-19, -54);
  ctx.lineTo(19, -54);
  ctx.lineTo(24, -8);
  ctx.lineTo(-24, -8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Leaning upper body pivot
  ctx.save();
  ctx.translate(0, -52);
  const leanAngle = -leanProgress * 0.44;
  const dipY = leanProgress * 11;
  ctx.translate(0, dipY);
  ctx.rotate(leanAngle);

  const torsoGrad = ctx.createLinearGradient(-18, -42, 18, 0);
  torsoGrad.addColorStop(0, '#059669');
  torsoGrad.addColorStop(1, '#064E3B');
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.roundRect(-18, -42, 36, 46, 10);
  ctx.fill();
  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gold Sash
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-18, -8, 36, 9);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(-18, -5, 36, 3);

  ctx.fillStyle = '#065F46';
  ctx.beginPath();
  ctx.roundRect(10, -34, 14, 26, 6);
  ctx.fill();

  // Head & Flowing Beard
  ctx.save();
  ctx.translate(-2, -58);

  const faceGrad = ctx.createRadialGradient(-4, -3, 2, 0, 0, 18);
  faceGrad.addColorStop(0, '#FAD2B1');
  faceGrad.addColorStop(1, '#D99E76');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.quadraticCurveTo(-18, 22, -4, 31);
  ctx.quadraticCurveTo(10, 24, 12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.ellipse(-7, 5, 7, 3, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(-8, -3, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-13, -8);
  ctx.lineTo(-3, -7);
  ctx.stroke();

  // Salla / Turban
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(0, -14, 21, 11, 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#065F46';
  ctx.beginPath();
  ctx.arc(0, -18, 11, Math.PI, Math.PI * 2);
  ctx.fill();

  // Cupped Whisper Hand
  if (leanProgress > 0.25) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, (leanProgress - 0.25) / 0.45);
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.roundRect(-14, 12, 12, 22, 5);
    ctx.fill();
    ctx.fillStyle = '#F0C09A';
    ctx.beginPath();
    ctx.ellipse(-15, 7, 5.5, 8.5, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C98A63';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Acoustic Whisper Wave Arcs
  if (showWhisperWaves) {
    for (let i = 0; i < 3; i++) {
      const phase = (time * 2.1 + i * 0.33) % 1;
      const r = 10 + phase * 32;
      ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - phase) * 0.85})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-20, 6, r, Math.PI * 0.72, Math.PI * 1.28);
      ctx.stroke();
    }
  }

  ctx.restore();
  ctx.restore();
  ctx.restore();
}

export function drawChaser(
  ctx: CanvasRenderingContext2D,
  chaser: Chaser,
  groundY: number,
  time: number
): void {
  const isSearching = chaser.aiState === 'searching';
  const isWalkingAway = chaser.aiState === 'walking_away';
  const isRespotting = chaser.aiState === 'respotting';
  const isSprinting = chaser.aiState === 'chase';

  const stride = isSearching || isRespotting ? 0 : Math.sin(chaser.runPhase);
  const bob =
    isSearching || isRespotting ? 0 : Math.abs(Math.cos(chaser.runPhase)) * (isSprinting ? 5.5 : 3);
  const bodyFacing = isSearching ? chaser.lookDir : chaser.facing;

  ctx.save();
  // Ground shadow
  const shGrad = ctx.createRadialGradient(chaser.x, groundY + 4, 3, chaser.x, groundY + 4, 28);
  shGrad.addColorStop(0, 'rgba(28, 16, 6, 0.35)');
  shGrad.addColorStop(1, 'rgba(28, 16, 6, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(chaser.x, groundY + 4, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(chaser.x, groundY - bob);
  ctx.save();
  ctx.scale(bodyFacing, 1);
  ctx.rotate(isSprinting ? 0.18 : isWalkingAway ? 0.05 : 0);

  const drawLeg = (ang: number, front: boolean) => {
    ctx.save();
    ctx.translate(front ? 4 : -4, -40);
    ctx.rotate(ang);
    ctx.fillStyle = front ? '#334155' : '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 36, 4);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-5, 31, 16, 8, 3);
    ctx.fill();
    ctx.restore();
  };

  drawLeg(-stride * 0.85, false);

  // Shirt + Traditional Uzbek Vest (Nimcha)
  ctx.fillStyle = chaser.shirtColor;
  ctx.beginPath();
  ctx.roundRect(-14, -80, 28, 42, 9);
  ctx.fill();
  ctx.fillStyle = chaser.vestColor;
  ctx.beginPath();
  ctx.roundRect(-14, -80, 28, 34, [9, 9, 3, 3]);
  ctx.fill();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  drawLeg(stride * 0.85, true);

  // Head
  ctx.save();
  ctx.translate(2, -96);
  const fGrad = ctx.createRadialGradient(4, -3, 2, 0, 0, 16);
  fGrad.addColorStop(0, '#FAD1B2');
  fGrad.addColorStop(1, '#D79870');
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & Expression
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(7, -2, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (isSearching || isWalkingAway) {
    // Raised curious eyebrow
    ctx.moveTo(3, -8);
    ctx.quadraticCurveTo(7, -11, 12, -8);
  } else {
    // Fierce chasing brow
    ctx.moveTo(3, -9);
    ctx.lineTo(12, -5.5);
  }
  ctx.stroke();

  // Shouting or Puzzled Mouth
  if (isSprinting || isRespotting) {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(8, 7, 4.2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(5, 7);
    ctx.lineTo(11, 6.5);
    ctx.stroke();
  }

  // Doppi
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(-14, -19, 28, 10, [6, 6, 2, 2]);
  ctx.fill();
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Front pumping arm (or scratching head / hand on brow while searching!)
  ctx.save();
  ctx.translate(2, -72);
  if (isSearching) {
    ctx.rotate(-2.1);
    ctx.fillStyle = chaser.shirtColor;
    ctx.beginPath();
    ctx.roundRect(-4, 0, 9, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#F2C19E';
    ctx.beginPath();
    ctx.arc(0, 21, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(-stride * 0.9);
    ctx.fillStyle = chaser.shirtColor;
    ctx.beginPath();
    ctx.roundRect(-4, 0, 9, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#F2C19E';
    ctx.beginPath();
    ctx.arc(0, 25, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore(); // end facing scale

  // Animated AI Status Icon (? or !) + Speech Bubble
  if (isSearching) {
    const bounce = Math.sin(time * 7 + chaser.id) * 4;
    ctx.save();
    ctx.translate(0, -135 + bounce);
    // Glowing Amber '?' Badge
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = '900 18px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 6);
    ctx.restore();
  } else if (isRespotting) {
    const pulse = 1 + Math.sin(time * 18) * 0.14;
    ctx.save();
    ctx.translate(0, -138);
    ctx.scale(pulse, pulse);
    // Flashing Red '!' Alert Badge
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#FEE2E2';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 20px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 7);
    ctx.restore();
  }

  // Speech Bubble Callout
  const showBubble =
    isSearching ||
    isRespotting ||
    isWalkingAway ||
    (isSprinting && Math.sin(time * 2.8 + chaser.id * 2.1) > 0.15);

  if (showBubble && chaser.shoutText) {
    ctx.save();
    ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(chaser.shoutText).width + 20;
    const by = isSearching || isRespotting ? -172 : -136;

    ctx.fillStyle = isRespotting
      ? '#991B1B'
      : isSearching || isWalkingAway
      ? 'rgba(30, 41, 59, 0.94)'
      : 'rgba(255, 255, 255, 0.96)';
    ctx.strokeStyle = isRespotting
      ? '#FCA5A5'
      : isSearching || isWalkingAway
      ? '#FBBF24'
      : '#EF4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-textW / 2, by - 14, textW, 26, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isRespotting
      ? '#FFFFFF'
      : isSearching || isWalkingAway
      ? '#FDE68A'
      : '#B91C1C';
    ctx.textAlign = 'center';
    ctx.fillText(chaser.shoutText, 0, by + 3);
    ctx.restore();
  }

  ctx.restore();
}

export function drawGoldenCompassArrow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  label: string
): void {
  const pulse = 1 + Math.sin(time * 5.2) * 0.08;
  const floatX = Math.sin(time * 4.5) * 7;

  ctx.save();
  ctx.translate(x + floatX, y);

  // Outer Golden Bloom Glow
  const bloom = ctx.createRadialGradient(0, 0, 4, 0, 0, 42 * pulse);
  bloom.addColorStop(0, 'rgba(251, 191, 36, 0.72)');
  bloom.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
  bloom.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, 0, 42 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse, pulse);

  // 3D Drop Shadow beneath the Arrow
  ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
  ctx.beginPath();
  ctx.moveTo(26, 4);
  ctx.lineTo(-4, -13);
  ctx.lineTo(3, 4);
  ctx.lineTo(-4, 21);
  ctx.closePath();
  ctx.fill();

  // Top Illuminated Bevel Facet
  const topGrad = ctx.createLinearGradient(-10, -16, 26, 0);
  topGrad.addColorStop(0, '#FEF08A');
  topGrad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-6, -16);
  ctx.lineTo(2, 0);
  ctx.closePath();
  ctx.fill();

  // Bottom Shaded Bevel Facet (creates rich 3D metallic edge!)
  const botGrad = ctx.createLinearGradient(-6, 0, 26, 16);
  botGrad.addColorStop(0, '#D97706');
  botGrad.addColorStop(1, '#92400E');
  ctx.fillStyle = botGrad;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(2, 0);
  ctx.lineTo(-6, 16);
  ctx.closePath();
  ctx.fill();

  // Crisp Gold Outline
  ctx.strokeStyle = '#FEF9C3';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.lineTo(-6, -16);
  ctx.lineTo(2, 0);
  ctx.lineTo(-6, 16);
  ctx.closePath();
  ctx.stroke();

  // Target Label Tag underneath
  ctx.font = '800 10.5px Outfit, sans-serif';
  const tw = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(-tw / 2, 20, tw, 18, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.7)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, 32.5);

  ctx.restore();
}
