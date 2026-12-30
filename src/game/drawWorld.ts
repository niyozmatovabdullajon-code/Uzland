import { Canal, Collectible, HidingSpot, LandmarkProp, Obstacle, Particle } from './types';

export function drawSkyAndBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number
): void {
  // Golden-hour Fergana Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.68);
  skyGrad.addColorStop(0, '#0B2239');
  skyGrad.addColorStop(0.34, '#184E68');
  skyGrad.addColorStop(0.68, '#D97706');
  skyGrad.addColorStop(1, '#FEF08A');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft Drifting High Clouds
  ctx.save();
  ctx.fillStyle = 'rgba(254, 243, 199, 0.16)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 260 - camX * 0.04 + time * 5) % (width + 260)) - 130;
    const cy = 58 + (i % 3) * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 85, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 38, cy - 6, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Warm Golden Sun & Atmospheric Glow
  const sunX = width * 0.8 - (camX * 0.012);
  const sunY = 88;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, 210);
  sunGlow.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
  sunGlow.addColorStop(0.22, 'rgba(253, 224, 71, 0.56)');
  sunGlow.addColorStop(0.6, 'rgba(245, 158, 11, 0.16)');
  sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 210, 0, Math.PI * 2);
  ctx.fill();

  // Diagonal Golden-Hour Sunlight Rays
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const targetX = sunX - 310 + i * 145 + Math.sin(time * 0.35 + i) * 18;
    const rayGrad = ctx.createLinearGradient(sunX, sunY, targetX, height * 0.85);
    rayGrad.addColorStop(0, 'rgba(254, 249, 195, 0.18)');
    rayGrad.addColorStop(0.7, 'rgba(253, 224, 71, 0.05)');
    rayGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(sunX - 18, sunY);
    ctx.lineTo(sunX + 24, sunY);
    ctx.lineTo(targetX + 120, height * 0.85);
    ctx.lineTo(targetX - 35, height * 0.85);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Parallax Layer 1 (0.10x): Snow-Capped Alay Mountains with 3D Sunlit & Shaded Ridge Faces
  ctx.save();
  const mStep = 280;
  const mOffset = -(camX * 0.1) % (mStep * 2);
  for (let mx = mOffset - mStep * 2; mx < width + mStep * 2; mx += mStep) {
    const peakX = mx + 145;
    const peakY = 142 + ((Math.abs(Math.round(mx)) % 3) * 14);
    // Shaded left face
    ctx.fillStyle = '#2B4257';
    ctx.beginPath();
    ctx.moveTo(mx - 20, 325);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(peakX + 12, 325);
    ctx.closePath();
    ctx.fill();

    // Sunlit right face (catching warm golden light)
    const litGrad = ctx.createLinearGradient(peakX, peakY, mx + mStep, 310);
    litGrad.addColorStop(0, '#5B7A94');
    litGrad.addColorStop(1, '#365169');
    ctx.fillStyle = litGrad;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(mx + mStep + 25, 325);
    ctx.lineTo(peakX + 10, 325);
    ctx.closePath();
    ctx.fill();

    // Crisp Snow Cap on Ridge
    ctx.fillStyle = 'rgba(254, 249, 195, 0.65)';
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(peakX + 34, peakY + 38);
    ctx.lineTo(peakX + 14, peakY + 30);
    ctx.lineTo(peakX - 4, peakY + 42);
    ctx.lineTo(peakX - 24, peakY + 32);
    ctx.closePath();
    ctx.fill();
  }

  // Atmospheric Valley Mist along Mountain Foothills
  const mistGrad = ctx.createLinearGradient(0, 230, 0, 325);
  mistGrad.addColorStop(0, 'rgba(254, 240, 138, 0)');
  mistGrad.addColorStop(1, 'rgba(254, 215, 170, 0.42)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, 230, width, 95);
  ctx.restore();

  // Parallax Layer 2 (0.28x): Swaying Poplar Trees (Terak) & Distant Village Silhouettes
  ctx.save();
  const vStep = 340;
  const vOffset = -(camX * 0.28) % (vStep * 2);
  for (let vx = vOffset - vStep * 2; vx < width + vStep * 2; vx += vStep) {
    // Distant Adobe House & Turquoise Ayvon Dome
    ctx.fillStyle = '#8C5832';
    ctx.beginPath();
    ctx.roundRect(vx + 22, 248, 92, 56, 3);
    ctx.fill();
    ctx.fillStyle = '#6D4122';
    ctx.fillRect(vx + 18, 244, 100, 7);

    // Turquoise Mosque/Guzar Dome
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.arc(vx + 178, 246, 22, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A66E3E';
    ctx.fillRect(vx + 152, 246, 52, 58);

    // Swaying Tall Poplar Trees (Terak)
    for (let t = 0; t < 3; t++) {
      const tx = vx + 236 + t * 28;
      const sway = Math.sin(time * 1.5 + t * 0.9 + vx * 0.01) * 5;
      ctx.fillStyle = t % 2 === 0 ? '#1B4332' : '#2D6A4F';
      ctx.beginPath();
      ctx.moveTo(tx - 8, 305);
      ctx.quadraticCurveTo(tx - 14 + sway * 0.5, 240, tx + sway, 178 + t * 12);
      ctx.quadraticCurveTo(tx + 14 + sway * 0.5, 240, tx + 8, 305);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawVillageWallsAndGround(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  groundY: number
): void {
  const wallBaseY = 330;
  const wallStep = 460;
  const startIdx = Math.floor((camX * 0.68) / wallStep) - 1;
  const endIdx = startIdx + Math.ceil(width / wallStep) + 3;

  // Parallax Layer 3 (0.68x): Textured Sun-Baked Earthen Paxsa Devor with 3D Top Caps & Carved Gates
  ctx.save();
  for (let i = startIdx; i <= endIdx; i++) {
    const wx = i * wallStep - camX * 0.68;

    // 2.5D Wall Base Shadow on Road
    const baseSh = ctx.createLinearGradient(0, wallBaseY, 0, wallBaseY + 26);
    baseSh.addColorStop(0, 'rgba(67, 34, 12, 0.34)');
    baseSh.addColorStop(1, 'rgba(67, 34, 12, 0)');
    ctx.fillStyle = baseSh;
    ctx.fillRect(wx, wallBaseY, wallStep - 4, 26);

    // Sun-baked Earthen Wall Body
    const wallGrad = ctx.createLinearGradient(0, 228, 0, wallBaseY);
    wallGrad.addColorStop(0, '#DDA16E');
    wallGrad.addColorStop(0.55, '#BA7B49');
    wallGrad.addColorStop(1, '#8D552B');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(wx, 232, wallStep - 4, wallBaseY - 232);

    // Organic Paxsa Mud-Brick Layer Courses
    ctx.strokeStyle = 'rgba(92, 46, 16, 0.28)';
    ctx.lineWidth = 2;
    for (let ly = 254; ly < wallBaseY - 6; ly += 24) {
      ctx.beginPath();
      ctx.moveTo(wx, ly);
      ctx.bezierCurveTo(
        wx + wallStep * 0.33,
        ly + 3,
        wx + wallStep * 0.66,
        ly - 3,
        wx + wallStep - 4,
        ly
      );
      ctx.stroke();
    }

    // Subtle Straw / Clay Texture Flecks
    ctx.fillStyle = 'rgba(254, 243, 199, 0.2)';
    for (let f = 0; f < 10; f++) {
      const fx = wx + 25 + ((f * 41) % (wallStep - 50));
      const fy = 244 + ((f * 29) % 72);
      ctx.fillRect(fx, fy, 6, 1.8);
    }

    // 3D Beveled Top Cap (Sunlit top ridge + shaded underside overhang)
    ctx.fillStyle = 'rgba(67, 34, 12, 0.35)';
    ctx.fillRect(wx, 234, wallStep - 4, 6);
    const capGrad = ctx.createLinearGradient(0, 222, 0, 235);
    capGrad.addColorStop(0, '#F5CBA0');
    capGrad.addColorStop(1, '#C58652');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.roundRect(wx - 2, 222, wallStep, 13, 6);
    ctx.fill();

    // Draped Green Grapevines (Uzum tok) hanging over wall top
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(wx + 62, 232, 16, 0, Math.PI);
    ctx.arc(wx + 82, 234, 12, 0, Math.PI);
    ctx.arc(wx + 370, 231, 18, 0, Math.PI);
    ctx.fill();

    // Recessed Carved Wooden Darvoza Gate
    const gx = wx + 150;
    // Brick archway frame
    ctx.fillStyle = '#7C431E';
    ctx.beginPath();
    ctx.roundRect(gx - 12, 206, 114, 124, [20, 20, 0, 0]);
    ctx.fill();
    // 2.5D Inner Door Recess Shadow
    ctx.fillStyle = '#3B1B08';
    ctx.beginPath();
    ctx.roundRect(gx - 3, 214, 96, 116, [15, 15, 0, 0]);
    ctx.fill();

    // Carved Walnut Doors
    const doorGrad = ctx.createLinearGradient(gx, 216, gx + 90, 330);
    doorGrad.addColorStop(0, '#6B3B1B');
    doorGrad.addColorStop(1, '#4A260F');
    ctx.fillStyle = doorGrad;
    ctx.beginPath();
    ctx.roundRect(gx + 2, 218, 86, 112, [13, 13, 0, 0]);
    ctx.fill();

    ctx.strokeStyle = '#2A1305';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx + 45, 218);
    ctx.lineTo(gx + 45, 330);
    ctx.stroke();

    // Golden Rosettes & Brass Knockers
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(gx + 10, 236, 26, 40);
    ctx.strokeRect(gx + 54, 236, 26, 40);
    ctx.beginPath();
    ctx.arc(gx + 23, 256, 7.5, 0, Math.PI * 2);
    ctx.arc(gx + 67, 256, 7.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(gx + 39, 282, 3, 0, Math.PI * 2);
    ctx.arc(gx + 51, 282, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Playable 2.5D Sunlit Village Road Plane (1.0x)
  const roadGrad = ctx.createLinearGradient(0, wallBaseY, 0, height);
  roadGrad.addColorStop(0, '#EAC794');
  roadGrad.addColorStop(0.5, '#D7A564');
  roadGrad.addColorStop(1, '#B47D3E');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, wallBaseY, width, height - wallBaseY);

  // Foreground Lush Grass Verge & Wildflowers
  const grassGrad = ctx.createLinearGradient(0, groundY + 40, 0, height);
  grassGrad.addColorStop(0, '#4D7C0F');
  grassGrad.addColorStop(0.3, '#3F6212');
  grassGrad.addColorStop(1, '#1A2E05');
  ctx.fillStyle = grassGrad;
  ctx.fillRect(0, groundY + 42, width, height - (groundY + 42));

  // Road Perspective Stones & Soft Rut Shading
  const trackStep = 160;
  const tStart = Math.floor(camX / trackStep) - 1;
  const tEnd = tStart + Math.ceil(width / trackStep) + 3;
  for (let i = tStart; i <= tEnd; i++) {
    const px = i * trackStep - camX;
    ctx.fillStyle = 'rgba(120, 72, 28, 0.16)';
    ctx.beginPath();
    ctx.ellipse(px + 28, groundY + 14, 22, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(px + 96, groundY - 24, 15, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny roadside wildflowers
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(px + 42, groundY + 54, 2.5, 0, Math.PI * 2);
    ctx.arc(px + 118, groundY + 62, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLandmarkProps(
  ctx: CanvasRenderingContext2D,
  camX: number,
  groundY: number,
  time: number,
  props: LandmarkProp[]
): void {
  for (const prop of props) {
    const px = prop.x - camX;
    if (px < -180 || px > 1180) continue;

    ctx.save();
    ctx.translate(px, groundY - 24);

    if (prop.kind === 'pump') {
      // Traditional Village Hand Water Pump (Kachalka)
      // Shadow
      ctx.fillStyle = 'rgba(28, 16, 6, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 44, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone base & water puddle
      ctx.fillStyle = '#78716C';
      ctx.beginPath();
      ctx.roundRect(-24, -8, 48, 12, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(14, 165, 233, 0.6)';
      ctx.beginPath();
      ctx.ellipse(-28, 4, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cast-iron Turquoise Pump Body
      const pumpGrad = ctx.createLinearGradient(-10, -76, 10, -8);
      pumpGrad.addColorStop(0, '#0D9488');
      pumpGrad.addColorStop(1, '#115E59');
      ctx.fillStyle = pumpGrad;
      ctx.beginPath();
      ctx.roundRect(-9, -74, 18, 66, 5);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, -77, 11, 0, Math.PI * 2);
      ctx.fill();

      // Curved Pump Spout & Water Drip
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-9, -46);
      ctx.quadraticCurveTo(-24, -46, -24, -34);
      ctx.stroke();

      const dripY = ((time * 42) % 28);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(-24, -30 + dripY, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Pump Lever Handle
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -66);
      ctx.lineTo(36, -42);
      ctx.stroke();
    } else {
      // Clay Tandoor Oven (Tandir) under Wooden Awning
      ctx.fillStyle = 'rgba(28, 16, 6, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 62, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Wooden Awning Posts & Roof (Bostirma)
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-54, -125, 9, 128);
      ctx.fillRect(46, -125, 9, 128);
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.moveTo(-66, -120);
      ctx.lineTo(66, -132);
      ctx.lineTo(66, -118);
      ctx.lineTo(-66, -108);
      ctx.closePath();
      ctx.fill();

      // Mud-Brick Tandoor Platform
      ctx.fillStyle = '#B47B48';
      ctx.beginPath();
      ctx.roundRect(-42, -26, 84, 30, 5);
      ctx.fill();

      // Domed Clay Tandoor Body
      const tanGrad = ctx.createRadialGradient(-8, -56, 6, 0, -48, 38);
      tanGrad.addColorStop(0, '#EA9A5C');
      tanGrad.addColorStop(1, '#9A5B2C');
      ctx.fillStyle = tanGrad;
      ctx.beginPath();
      ctx.arc(0, -26, 36, Math.PI, Math.PI * 2);
      ctx.fill();

      // Glowing Ember Opening
      const ember = 0.75 + Math.sin(time * 8) * 0.25;
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(0, -34, 13, Math.PI, Math.PI * 2);
      ctx.lineTo(13, -26);
      ctx.lineTo(-13, -26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(249, 115, 22, ${ember})`;
      ctx.beginPath();
      ctx.ellipse(0, -28, 9, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawCanalsAndObstacles(
  ctx: CanvasRenderingContext2D,
  camX: number,
  groundY: number,
  time: number,
  canals: Canal[],
  obstacles: Obstacle[]
): void {
  // Shimmering Animated Ariq Water Canals + 2.5D Wooden Plank Bridges
  for (const canal of canals) {
    const sx = canal.x - camX;
    if (sx + canal.width < -140 || sx > 1120) continue;

    ctx.save();
    const skew = 54;
    // Earthen Canal Banks
    ctx.fillStyle = '#6D4726';
    ctx.beginPath();
    ctx.moveTo(sx - 10, 330);
    ctx.lineTo(sx + canal.width + 10, 330);
    ctx.lineTo(sx + canal.width - skew + 10, 540);
    ctx.lineTo(sx - skew - 10, 540);
    ctx.closePath();
    ctx.fill();

    // Shimmering Turquoise-Emerald Water
    const waterGrad = ctx.createLinearGradient(sx, 330, sx - skew, 540);
    waterGrad.addColorStop(0, '#0284C7');
    waterGrad.addColorStop(0.5, '#0EA5E9');
    waterGrad.addColorStop(1, '#0369A1');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(sx, 330);
    ctx.lineTo(sx + canal.width, 330);
    ctx.lineTo(sx + canal.width - skew, 540);
    ctx.lineTo(sx - skew, 540);
    ctx.closePath();
    ctx.fill();

    // Golden Sky Reflection Shimmer & Flowing Ripples
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.42)';
    ctx.lineWidth = 2.2;
    for (let r = 0; r < 6; r++) {
      const prog = (time * 0.85 + r * 0.19) % 1;
      const ry = 336 + prog * 195;
      const rx = sx + canal.width * (0.2 + (r % 3) * 0.26) - prog * skew + Math.sin(time * 4 + r) * 5;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
      ctx.stroke();
    }

    // Detailed 2.5D Wooden Plank Bridge (Yog'och ko'prik)
    if (canal.hasBridge) {
      const bx = sx - 30;
      const bw = canal.width + 36;
      // Bridge shadow on water
      ctx.fillStyle = 'rgba(7, 45, 72, 0.45)';
      ctx.beginPath();
      ctx.roundRect(bx + 6, groundY - 4, bw, 32, 4);
      ctx.fill();

      // Bridge Deck Planks
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.roundRect(bx, groundY - 14, bw, 28, 4);
      ctx.fill();
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.6;
      for (let p = bx + 12; p < bx + bw - 6; p += 13) {
        ctx.beginPath();
        ctx.moveTo(p, groundY - 14);
        ctx.lineTo(p + 3, groundY + 14);
        ctx.stroke();
      }
      // Wooden Guardrail Posts & Beam
      ctx.fillStyle = '#78350F';
      ctx.fillRect(bx + 4, groundY - 38, 7, 26);
      ctx.fillRect(bx + bw - 11, groundY - 38, 7, 26);
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(bx, groundY - 40, bw, 6, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // Jumpable Clay Xum Amphorae & Wooden Hurdles
  for (const obs of obstacles) {
    const ox = obs.x - camX;
    if (ox < -100 || ox > 1100) continue;

    ctx.save();
    ctx.fillStyle = 'rgba(28, 16, 6, 0.3)';
    ctx.beginPath();
    ctx.ellipse(ox + obs.width / 2, groundY + 5, obs.width * 0.65, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (obs.kind === 'xum') {
      const cx = ox + obs.width / 2;
      const grad = ctx.createRadialGradient(cx - 6, groundY - 28, 4, cx, groundY - 22, 24);
      grad.addColorStop(0, '#F97316');
      grad.addColorStop(0.65, '#C2410C');
      grad.addColorStop(1, '#7C2D12');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, groundY - 20, 19, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9A3412';
      ctx.beginPath();
      ctx.roundRect(cx - 10, groundY - 46, 20, 8, 3);
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 15, groundY - 22);
      ctx.lineTo(cx + 15, groundY - 22);
      ctx.stroke();
    } else {
      // Wooden Village Fence Hurdle
      ctx.fillStyle = '#78350F';
      ctx.fillRect(ox + 4, groundY - obs.height, 8, obs.height);
      ctx.fillRect(ox + obs.width - 12, groundY - obs.height, 8, obs.height);
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(ox, groundY - obs.height + 6, obs.width, 10, 3);
      ctx.roundRect(ox, groundY - 22, obs.width, 10, 3);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawHidingSpots(
  ctx: CanvasRenderingContext2D,
  camX: number,
  groundY: number,
  time: number,
  spots: HidingSpot[],
  layer: 'back' | 'front',
  activeSpotId: number | null
): void {
  for (const spot of spots) {
    const sx = spot.x - camX;
    if (sx < -220 || sx > 1200) continue;
    const sc = spot.scale ?? 1;
    const isHighlighted = activeSpotId === spot.id;

    ctx.save();
    ctx.translate(sx, groundY - 6);

    if (spot.kind === 'tree') {
      ctx.scale(sc, sc);
      const sway = Math.sin(time * 1.4 + spot.x * 0.01) * 3.5;

      if (layer === 'back') {
        ctx.fillStyle = 'rgba(20, 45, 16, 0.26)';
        ctx.beginPath();
        ctx.ellipse(0, 12, 84, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        const barkGrad = ctx.createLinearGradient(-20, -120, 20, 8);
        barkGrad.addColorStop(0, '#714729');
        barkGrad.addColorStop(1, '#432814');
        ctx.fillStyle = barkGrad;
        ctx.beginPath();
        ctx.moveTo(-20, 8);
        ctx.quadraticCurveTo(-15, -65, -25, -122);
        ctx.lineTo(24, -122);
        ctx.quadraticCurveTo(15, -65, 22, 8);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.translate(sway, 0);
        const blobs = [
          { x: -48, y: -145, r: 46, c: '#15803D' },
          { x: 48, y: -142, r: 46, c: '#166534' },
          { x: 0, y: -176, r: 60, c: '#16A34A' },
          { x: -24, y: -135, r: 42, c: '#22C55E' },
          { x: 26, y: -132, r: 38, c: '#15803D' },
        ];
        for (const b of blobs) {
          ctx.fillStyle = b.c;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F3E8FF';
        ctx.beginPath();
        ctx.arc(-28, -126, 3.2, 0, Math.PI * 2);
        ctx.arc(18, -144, 3.2, 0, Math.PI * 2);
        ctx.arc(38, -122, 3.2, 0, Math.PI * 2);
        ctx.fill();

        if (spot.isAncient) {
          const swing = Math.sin(time * 2.2) * 4;
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-36, -110);
          ctx.lineTo(-36 + swing, -86);
          ctx.stroke();
          ctx.fillStyle = '#FBBF24';
          ctx.beginPath();
          ctx.roundRect(-43 + swing, -86, 14, 18, 4);
          ctx.fill();
        }
      }
    } else if (spot.kind === 'haystack') {
      if (layer === 'front') {
        // Golden Layered Haystack (Pichan g'arami)
        ctx.fillStyle = 'rgba(28, 16, 6, 0.28)';
        ctx.beginPath();
        ctx.ellipse(0, 10, 58, 13, 0, 0, Math.PI * 2);
        ctx.fill();

        const hayGrad = ctx.createRadialGradient(-12, -55, 8, 0, -34, 58);
        hayGrad.addColorStop(0, '#FDE047');
        hayGrad.addColorStop(0.6, '#D97706');
        hayGrad.addColorStop(1, '#92400E');
        ctx.fillStyle = hayGrad;
        ctx.beginPath();
        ctx.moveTo(-48, 6);
        ctx.quadraticCurveTo(-46, -86, 0, -96);
        ctx.quadraticCurveTo(46, -86, 48, 6);
        ctx.closePath();
        ctx.fill();

        // Crisp Straw Texture Wisps
        ctx.strokeStyle = '#FEF08A';
        ctx.lineWidth = 1.8;
        for (let w = -32; w <= 32; w += 12) {
          ctx.beginPath();
          ctx.moveTo(w, -6);
          ctx.lineTo(w * 0.7, -42 - (32 - Math.abs(w)) * 0.6);
          ctx.stroke();
        }
      }
    } else if (spot.kind === 'wall_corner') {
      // Projecting 2.5D Earthen Wall Buttress / Shaded Alcove Corner
      if (layer === 'back') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath();
        ctx.ellipse(12, 8, 46, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 3D Projecting Clay Buttress Pillar
        const sideGrad = ctx.createLinearGradient(-34, -124, 24, 6);
        sideGrad.addColorStop(0, '#D49B6A');
        sideGrad.addColorStop(1, '#854D27');
        ctx.fillStyle = sideGrad;
        ctx.beginPath();
        ctx.roundRect(-34, -124, 48, 130, [6, 6, 2, 2]);
        ctx.fill();
        // Dark shaded hiding recess on right side of corner
        ctx.fillStyle = 'rgba(28, 16, 6, 0.45)';
        ctx.fillRect(14, -118, 22, 124);
        // 3D coping cap
        ctx.fillStyle = '#F5CBA0';
        ctx.beginPath();
        ctx.roundRect(-38, -132, 56, 12, 5);
        ctx.fill();
      }
    }

    // Subtle Emerald/Gold Hiding Affordance Prompt right above spot when player is nearby
    if (layer === 'front' && isHighlighted) {
      const bob = Math.sin(time * 5) * 3;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-52, -135 + bob, 104, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6EE7B7';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YASHIRINISH (▼)', 0, -120 + bob);
    }

    ctx.restore();
  }
}

export function drawCollectiblesAndChest(
  ctx: CanvasRenderingContext2D,
  camX: number,
  groundY: number,
  time: number,
  collectibles: Collectible[],
  chestX: number,
  chestOpened: boolean
): void {
  for (const item of collectibles) {
    if (item.collected) continue;
    const ix = item.x - camX;
    if (ix < -80 || ix > 1100) continue;
    const bobY = item.y + Math.sin(time * 4.5 + item.id) * 6;

    ctx.save();
    ctx.translate(ix, bobY);
    if (item.kind === 'coin') {
      const spin = Math.cos(time * 5 + item.id);
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, Math.abs(spin) * 14), 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.roundRect(-14, -10, 28, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#D97706';
      ctx.fillRect(-16, -12, 5, 24);
      ctx.fillRect(11, -12, 5, 24);
    }
    ctx.restore();
  }

  // Nursux Guzar & Ornate Treasure Chest
  const cx = chestX - camX;
  if (cx > -200 && cx < 1200) {
    ctx.save();
    ctx.translate(cx, groundY);

    ctx.fillStyle = '#78350F';
    ctx.fillRect(-76, -172, 15, 172);
    ctx.fillRect(61, -172, 15, 172);
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(-88, -198, 176, 36, 10);
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '900 14px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NURSUX GUZARI · XAZINA', 0, -175);

    const glow = ctx.createRadialGradient(0, -28, 8, 0, -28, 92);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.58)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -28, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.roundRect(-38, -44, 76, 44, 6);
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.translate(-38, -44);
    if (chestOpened) ctx.rotate(-0.55);
    ctx.fillStyle = '#9A3412';
    ctx.beginPath();
    ctx.roundRect(0, -22, 76, 24, [14, 14, 2, 2]);
    ctx.fill();
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.roundRect(-8, -48, 16, 18, 4);
    ctx.fill();

    ctx.restore();
  }
}

export function drawParticlesAndForeground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  particles: Particle[]
): void {
  for (const p of particles) {
    const px = p.x - camX;
    if (px < -40 || px > width + 40) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    if (p.kind === 'leaf' || p.kind === 'straw') {
      ctx.ellipse(px, p.y, p.size * 1.5, p.size * 0.65, p.life * 0.25, 0, Math.PI * 2);
    } else {
      ctx.arc(px, p.y, p.size, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }

  // Foreground Parallax Silhouette Reeds (1.28x)
  ctx.save();
  const fgStep = 360;
  const fgOffset = -(camX * 1.28) % fgStep;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  for (let fx = fgOffset - fgStep; fx < width + fgStep; fx += fgStep) {
    ctx.beginPath();
    ctx.moveTo(fx, height);
    ctx.quadraticCurveTo(fx + 14, height - 54, fx + 28, height - 74);
    ctx.quadraticCurveTo(fx + 22, height - 30, fx + 26, height);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(fx + 24, height);
    ctx.quadraticCurveTo(fx + 42, height - 42, fx + 54, height - 56);
    ctx.quadraticCurveTo(fx + 44, height - 22, fx + 46, height);
    ctx.fill();
  }
  ctx.restore();
}
