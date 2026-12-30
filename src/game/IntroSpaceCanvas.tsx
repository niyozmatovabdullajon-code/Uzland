import React, { useEffect, useRef } from 'react';
import {
  drawCanalsAndObstacles,
  drawHidingSpots,
  drawSkyAndBackdrop,
  drawVillageWallsAndGround,
} from './drawWorld';

interface IntroSpaceCanvasProps {
  onComplete: () => void;
}

type LonLat = [number, number];

// Geographic continent polygons (simplified real-world coastlines for 3D Earth)
const CONTINENTS: LonLat[][] = [
  // Eurasia + Arabian Peninsula + India + SE Asia
  [
    [-9, 36], [-9, 43], [-2, 43], [2, 51], [8, 54], [10, 58], [5, 61], [15, 69],
    [28, 71], [42, 68], [60, 70], [75, 73], [105, 77], [135, 71], [170, 66],
    [162, 59], [142, 53], [135, 44], [128, 35], [121, 31], [114, 22], [108, 16],
    [104, 2], [98, 8], [91, 22], [80, 14], [77, 8], [72, 20], [67, 25], [58, 25],
    [55, 22], [59, 21], [52, 15], [44, 13], [39, 21], [34, 28], [33, 31], [36, 36],
    [27, 37], [24, 38], [20, 40], [16, 38], [12, 42], [9, 44], [4, 43], [-5, 36],
  ],
  // Africa
  [
    [-17, 15], [-16, 28], [-6, 36], [10, 37], [12, 33], [24, 32], [32, 31],
    [38, 21], [43, 12], [51, 12], [47, 2], [40, -10], [35, -24], [28, -33],
    [18, -35], [14, -22], [12, -6], [9, 4], [2, 6], [-8, 5], [-15, 11],
  ],
  // Greenland / North Atlantic detail
  [[-44, 60], [-52, 68], [-40, 78], [-20, 81], [-18, 72], [-34, 65]],
];

// Inland Seas (Caspian & Aral)
const CASPIAN_SEA: LonLat[] = [
  [47.2, 45.2], [50.2, 47.0], [53.4, 45.2], [52.6, 42.3], [54.0, 40.0],
  [53.8, 37.0], [50.6, 36.7], [49.0, 38.5], [49.8, 40.5], [48.2, 42.8],
];

const ARAL_SEA: LonLat[] = [
  [58.4, 46.2], [60.8, 46.3], [61.2, 44.5], [59.8, 43.9], [58.3, 44.4],
];

// Accurate geographic silhouette of Uzbekistan (including Karakalpakstan, deserts, & Fergana Valley)
const UZBEKISTAN_POLYGON: LonLat[] = [
  [56.0, 44.95], // NW Ustyurt
  [58.4, 45.55], // Aral Sea west
  [60.2, 45.05], // Aral Sea east
  [61.9, 43.75], // Kyzylkum north
  [63.9, 43.25],
  [65.9, 42.15],
  [67.0, 41.25],
  [68.3, 40.95], // Syrdarya / Jizzakh
  [69.1, 41.45],
  [70.15, 42.05], // Ugam-Chatkal / Tashkent north
  [70.95, 41.6],
  [70.35, 40.92], // Kamchik pass neck
  [71.45, 41.52], // Namangan north
  [72.45, 41.32], // Andijan north
  [73.12, 40.78], // Easternmost Fergana Valley tip
  [72.72, 40.22], // SE Fergana
  [71.65, 39.96], // Southern Fergana range
  [70.52, 40.24], // Kokand / Yaypan / Nursux border
  [69.42, 40.22], // Bekabad neck
  [68.55, 39.92],
  [67.72, 39.5],
  [67.82, 38.4],
  [68.12, 37.28], // Termez SE
  [66.85, 37.22], // Termez SW
  [65.2, 38.35], // Kashkadarya
  [63.55, 39.42], // Bukhara
  [61.75, 40.62],
  [60.25, 41.35], // Khorezm
  [58.55, 41.32], // Southern Karakalpakstan
  [56.95, 41.32],
  [56.0, 41.32], // SW Ustyurt
];

const FERGANA_NURSUX_COORDS: LonLat = [71.15, 40.35];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export const IntroSpaceCanvas: React.FC<IntroSpaceCanvasProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 960;
    const H = 540;

    // Generate deterministic twinkling starfield
    const stars = Array.from({ length: 240 }, (_, i) => {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 19341.123;
      const s3 = Math.sin(i * 45.164) * 91823.412;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      return {
        x: r1 * W,
        y: r2 * H,
        size: 0.6 + r3 * 1.9,
        phase: r1 * Math.PI * 2,
        speed: 1.5 + r2 * 3.5,
        tint: i % 5 === 0 ? '#FDE68A' : i % 3 === 0 ? '#BAE6FD' : '#FFFFFF',
      };
    });

    // Cloud particles for the dramatic fly-through transition
    const flyClouds = Array.from({ length: 26 }, (_, i) => {
      const ang = (i / 26) * Math.PI * 2;
      const dist = 60 + ((i * 37) % 180);
      return { ang, dist, r: 95 + (i % 5) * 38 };
    });

    const TOTAL_DURATION = 7.4; // seconds
    const startTime = performance.now();
    let animId = 0;

    const projectPoint = (
      lon: number,
      lat: number,
      cLon: number,
      cLat: number,
      cx: number,
      cy: number,
      radius: number
    ) => {
      const phi = (lat * Math.PI) / 180;
      const lam = (lon * Math.PI) / 180;
      const phi0 = (cLat * Math.PI) / 180;
      const lam0 = (cLon * Math.PI) / 180;
      const dLam = lam - lam0;
      const cosC =
        Math.sin(phi0) * Math.sin(phi) +
        Math.cos(phi0) * Math.cos(phi) * Math.cos(dLam);

      // Push horizon points smoothly onto limb when on far side
      const xRaw = Math.cos(phi) * Math.sin(dLam);
      const yRaw =
        Math.cos(phi0) * Math.sin(phi) -
        Math.sin(phi0) * Math.cos(phi) * Math.cos(dLam);

      if (cosC < 0) {
        const mag = Math.hypot(xRaw, yRaw) || 1;
        return {
          x: cx + (xRaw / mag) * radius * 1.02,
          y: cy - (yRaw / mag) * radius * 1.02,
          visible: false,
        };
      }

      return {
        x: cx + radius * xRaw,
        y: cy - radius * yRaw,
        visible: true,
      };
    };

    const drawPolygonOnGlobe = (
      pts: LonLat[],
      cLon: number,
      cLat: number,
      cx: number,
      cy: number,
      radius: number,
      offsetY = 0
    ) => {
      let anyVisible = false;
      const projected = pts.map(([lon, lat]) => {
        const p = projectPoint(lon, lat, cLon, cLat, cx, cy, radius);
        if (p.visible) anyVisible = true;
        return { x: p.x, y: p.y + offsetY };
      });
      if (!anyVisible) return null;

      ctx.beginPath();
      projected.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      return projected;
    };

    const render = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const p = clamp01(elapsed / TOTAL_DURATION);

      ctx.clearRect(0, 0, W, H);

      // Phase timings:
      // 0.00 - 0.32: Deep space rotating globe approaching Central Asia
      // 0.32 - 0.72: Dramatic zoom into Uzbekistan with glowing elevated borders & light beam
      // 0.72 - 0.88: Fergana Valley & Nursux beacon pulse
      // 0.86 - 1.00: White clouds parting directly into sunny Nursux village street!

      const rotT = easeInOutCubic(clamp01(p / 0.42));
      const zoomT = easeInOutCubic(clamp01((p - 0.22) / 0.56));
      const ferganaLockT = easeInOutCubic(clamp01((p - 0.64) / 0.24));

      // Camera center smoothly rotates from Atlantic/Europe (18E, 24N) -> Uzbekistan (64.5E, 41.2N) -> Fergana (71.15E, 40.35N)
      let cLon = lerp(18, 64.5, rotT);
      let cLat = lerp(24, 41.2, rotT);
      cLon = lerp(cLon, FERGANA_NURSUX_COORDS[0], ferganaLockT);
      cLat = lerp(cLat, FERGANA_NURSUX_COORDS[1], ferganaLockT);

      // Exponential zoom for natural orbital descent feel
      const earthRadius = 152 * Math.pow(24, zoomT) * Math.pow(1.9, ferganaLockT);
      const globeCX = W / 2;
      const globeCY = H / 2 + lerp(14, 0, zoomT);

      // 1. Deep Outer Space Background + Nebula Glow
      const spaceFade = 1 - clamp01((p - 0.84) / 0.14);
      if (spaceFade > 0.01) {
        const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.75);
        bgGrad.addColorStop(0, '#091B36');
        bgGrad.addColorStop(0.55, '#030816');
        bgGrad.addColorStop(1, '#01030A');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Cosmic Turquoise & Amber Nebula Clouds
        const neb1 = ctx.createRadialGradient(W * 0.22, H * 0.25, 10, W * 0.22, H * 0.25, 290);
        neb1.addColorStop(0, 'rgba(14, 165, 233, 0.14)');
        neb1.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, W, H);

        const neb2 = ctx.createRadialGradient(W * 0.8, H * 0.72, 10, W * 0.8, H * 0.72, 260);
        neb2.addColorStop(0, 'rgba(245, 158, 11, 0.1)');
        neb2.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, W, H);

        // Twinkling Stars (expand outward slightly with zoom)
        const starZoom = 1 + zoomT * 0.55;
        for (const s of stars) {
          const sx = W / 2 + (s.x - W / 2) * starZoom;
          const sy = H / 2 + (s.y - H / 2) * starZoom;
          if (sx < -5 || sx > W + 5 || sy < -5 || sy > H + 5) continue;
          const alpha = (0.35 + 0.65 * Math.abs(Math.sin(elapsed * s.speed + s.phase))) * spaceFade;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = s.tint;
          ctx.beginPath();
          ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 2. Rotating 3D-Shaded Earth Globe
        ctx.save();
        // Atmospheric Outer Blue Halo
        const haloR = earthRadius * 1.18;
        const haloGrad = ctx.createRadialGradient(
          globeCX,
          globeCY,
          earthRadius * 0.92,
          globeCX,
          globeCY,
          haloR
        );
        haloGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        haloGrad.addColorStop(0.45, 'rgba(14, 165, 233, 0.24)');
        haloGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(globeCX, globeCY, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Clip inside Earth Sphere
        ctx.beginPath();
        ctx.arc(globeCX, globeCY, earthRadius, 0, Math.PI * 2);
        ctx.clip();

        // Deep Ocean Gradient
        const oceanGrad = ctx.createRadialGradient(
          globeCX - earthRadius * 0.3,
          globeCY - earthRadius * 0.28,
          earthRadius * 0.08,
          globeCX,
          globeCY,
          earthRadius
        );
        oceanGrad.addColorStop(0, '#1D74A8');
        oceanGrad.addColorStop(0.55, '#0C3D6B');
        oceanGrad.addColorStop(1, '#04142B');
        ctx.fillStyle = oceanGrad;
        ctx.fillRect(0, 0, W, H);

        // Subtle Lat/Lon Grid lines for globe depth
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.1)';
        ctx.lineWidth = 1;
        for (let lat = -60; lat <= 60; lat += 30) {
          ctx.beginPath();
          let started = false;
          for (let lon = -180; lon <= 180; lon += 10) {
            const pt = projectPoint(lon, lat, cLon, cLat, globeCX, globeCY, earthRadius);
            if (!pt.visible) {
              started = false;
              continue;
            }
            if (!started) {
              ctx.moveTo(pt.x, pt.y);
              started = true;
            } else {
              ctx.lineTo(pt.x, pt.y);
            }
          }
          ctx.stroke();
        }

        // Continents (Warm arid Central Asian & lush Eurasian terrain tones)
        for (const poly of CONTINENTS) {
          const drawn = drawPolygonOnGlobe(poly, cLon, cLat, globeCX, globeCY, earthRadius);
          if (drawn) {
            const landGrad = ctx.createLinearGradient(0, 0, W, H);
            landGrad.addColorStop(0, '#4B7F52');
            landGrad.addColorStop(0.55, '#9A8455');
            landGrad.addColorStop(1, '#6C7D47');
            ctx.fillStyle = landGrad;
            ctx.fill();
            ctx.strokeStyle = 'rgba(253, 230, 138, 0.25)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }

        // Caspian & Aral Seas
        for (const sea of [CASPIAN_SEA, ARAL_SEA]) {
          const drawn = drawPolygonOnGlobe(sea, cLon, cLat, globeCX, globeCY, earthRadius);
          if (drawn) {
            ctx.fillStyle = '#0B5380';
            ctx.fill();
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Atmospheric Swirling Cloud Bands across Globe
        ctx.save();
        ctx.globalAlpha = 0.22 * (1 - zoomT * 0.7);
        ctx.fillStyle = '#F8FAFC';
        for (let c = 0; c < 6; c++) {
          const clLon = ((c * 55 + elapsed * 7) % 180) - 40;
          const clLat = -20 + c * 14;
          const cpt = projectPoint(clLon, clLat, cLon, cLat, globeCX, globeCY, earthRadius);
          if (cpt.visible) {
            ctx.beginPath();
            ctx.ellipse(
              cpt.x,
              cpt.y,
              earthRadius * 0.28,
              earthRadius * 0.055,
              0.2,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
        ctx.restore();

        // 3D Spherical Terminator Shadow & Limb Rim Highlight
        const shadeGrad = ctx.createRadialGradient(
          globeCX - earthRadius * 0.32,
          globeCY - earthRadius * 0.3,
          earthRadius * 0.25,
          globeCX + earthRadius * 0.15,
          globeCY + earthRadius * 0.15,
          earthRadius * 1.05
        );
        shadeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
        shadeGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
        shadeGrad.addColorStop(1, 'rgba(2, 6, 23, 0.72)');
        ctx.fillStyle = shadeGrad;
        ctx.fillRect(0, 0, W, H);

        // 3. True Uzbekistan Map Silhouette (Elevated slightly with Glowing Gold & Turquoise Light)
        const uzHighlight = clamp01((p - 0.18) / 0.2);
        if (uzHighlight > 0.01) {
          const lift = 10 * clamp01((p - 0.28) / 0.25);

          // Drop shadow on globe surface beneath elevated Uzbekistan
          if (lift > 0.5) {
            drawPolygonOnGlobe(UZBEKISTAN_POLYGON, cLon, cLat, globeCX, globeCY, earthRadius, 6);
            ctx.fillStyle = `rgba(2, 6, 23, ${0.48 * uzHighlight})`;
            ctx.fill();
          }

          // Radiant upward light beam from the heart of Uzbekistan
          const uzCenter = projectPoint(64.8, 41.2, cLon, cLat, globeCX, globeCY, earthRadius);
          if (uzCenter.visible && lift > 1) {
            const beamGrad = ctx.createLinearGradient(
              uzCenter.x,
              uzCenter.y - lift,
              uzCenter.x,
              uzCenter.y - 260
            );
            beamGrad.addColorStop(0, `rgba(45, 212, 191, ${0.28 * uzHighlight})`);
            beamGrad.addColorStop(0.5, `rgba(251, 191, 36, ${0.14 * uzHighlight})`);
            beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = beamGrad;
            ctx.beginPath();
            ctx.moveTo(uzCenter.x - 95 * (0.4 + zoomT), uzCenter.y - lift);
            ctx.lineTo(uzCenter.x + 95 * (0.4 + zoomT), uzCenter.y - lift);
            ctx.lineTo(uzCenter.x + 185 * (0.4 + zoomT), uzCenter.y - 280);
            ctx.lineTo(uzCenter.x - 185 * (0.4 + zoomT), uzCenter.y - 280);
            ctx.closePath();
            ctx.fill();
          }

          // Elevated Glowing Uzbekistan Territory Polygon
          const uzPts = drawPolygonOnGlobe(
            UZBEKISTAN_POLYGON,
            cLon,
            cLat,
            globeCX,
            globeCY,
            earthRadius,
            -lift
          );
          if (uzPts) {
            ctx.save();
            const uzFill = ctx.createLinearGradient(0, 0, W, H);
            uzFill.addColorStop(0, `rgba(13, 148, 136, ${0.55 * uzHighlight})`);
            uzFill.addColorStop(0.6, `rgba(217, 119, 6, ${0.42 * uzHighlight})`);
            uzFill.addColorStop(1, `rgba(251, 191, 36, ${0.55 * uzHighlight})`);
            ctx.fillStyle = uzFill;
            ctx.fill();

            // Outer Turquoise Glow Border
            ctx.shadowColor = '#2DD4BF';
            ctx.shadowBlur = 18;
            ctx.strokeStyle = `rgba(45, 212, 191, ${0.95 * uzHighlight})`;
            ctx.lineWidth = 4.2;
            ctx.stroke();

            // Inner Crisp Golden Border
            ctx.shadowColor = '#FBBF24';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = `rgba(253, 224, 71, ${uzHighlight})`;
            ctx.lineWidth = 2.0;
            ctx.stroke();
            ctx.restore();
          }

          // Subtle Regional Landmarks as camera zooms closer
          const labelAlpha = clamp01((p - 0.42) / 0.16) * (1 - clamp01((p - 0.82) / 0.1));
          if (labelAlpha > 0.05) {
            ctx.save();
            ctx.globalAlpha = labelAlpha;
            ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            const landmarks: { name: string; pos: LonLat }[] = [
              { name: 'Qoraqalpog‘iston', pos: [59.1, 43.1] },
              { name: 'Buxoro', pos: [64.4, 39.8] },
              { name: 'Samarqand', pos: [66.9, 39.65] },
              { name: 'Toshkent', pos: [69.25, 41.3] },
            ];
            for (const lm of landmarks) {
              const pt = projectPoint(
                lm.pos[0],
                lm.pos[1],
                cLon,
                cLat,
                globeCX,
                globeCY,
                earthRadius
              );
              if (pt.visible) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.7)';
                ctx.beginPath();
                ctx.arc(pt.x, pt.y - lift, 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#E0F2FE';
                ctx.fillText(lm.name, pt.x, pt.y - lift - 8);
              }
            }
            ctx.restore();
          }

          // 4. Fergana Valley & Nursux Pulsing Golden Beacon
          const beaconFade = clamp01((p - 0.48) / 0.14);
          if (beaconFade > 0.02) {
            const bPt = projectPoint(
              FERGANA_NURSUX_COORDS[0],
              FERGANA_NURSUX_COORDS[1],
              cLon,
              cLat,
              globeCX,
              globeCY,
              earthRadius
            );
            if (bPt.visible) {
              const bx = bPt.x;
              const by = bPt.y - lift;

              ctx.save();
              ctx.globalAlpha = beaconFade;

              // Pulsing concentric golden-turquoise radar rings
              for (let r = 0; r < 3; r++) {
                const ringP = (elapsed * 1.15 + r * 0.33) % 1;
                const ringR = 8 + ringP * 44;
                ctx.strokeStyle =
                  r % 2 === 0
                    ? `rgba(251, 191, 36, ${(1 - ringP) * 0.9})`
                    : `rgba(45, 212, 191, ${(1 - ringP) * 0.85})`;
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.arc(bx, by, ringR, 0, Math.PI * 2);
                ctx.stroke();
              }

              // Radiant core pin
              const pinGlow = ctx.createRadialGradient(bx, by, 2, bx, by, 22);
              pinGlow.addColorStop(0, '#FFFFFF');
              pinGlow.addColorStop(0.35, '#FBBF24');
              pinGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
              ctx.fillStyle = pinGlow;
              ctx.beginPath();
              ctx.arc(bx, by, 22, 0, Math.PI * 2);
              ctx.fill();

              // Crisp Callout Label: "Farg'ona vodiysi • Nursux qishlog'i"
              const labelText = 'Farg‘ona vodiysi • Nursux qishlog‘i';
              ctx.font = '800 14px Outfit, sans-serif';
              const tw = ctx.measureText(labelText).width + 28;
              const lx = Math.min(W - tw / 2 - 16, Math.max(tw / 2 + 16, bx));
              const ly = by - 46;

              ctx.strokeStyle = '#FBBF24';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(bx, by - 8);
              ctx.lineTo(lx, ly + 18);
              ctx.stroke();

              ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
              ctx.beginPath();
              ctx.roundRect(lx - tw / 2, ly - 16, tw, 34, 10);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = '#FDE68A';
              ctx.textAlign = 'center';
              ctx.fillText(labelText, lx, ly + 6);

              ctx.restore();
            }
          }
        }

        ctx.restore(); // end Earth sphere clip
      }

      // 5. Sunny Nursux Village Street Reveal Behind Parting White Clouds (p >= 0.84)
      const villageReveal = clamp01((p - 0.84) / 0.14);
      if (villageReveal > 0.01) {
        ctx.save();
        ctx.globalAlpha = villageReveal;
        drawSkyAndBackdrop(ctx, W, H, elapsed * 45, elapsed);
        drawVillageWallsAndGround(ctx, W, H, elapsed * 45, 428);
        drawCanalsAndObstacles(ctx, elapsed * 45, 428, elapsed, [{ x: 520, width: 92, hasBridge: true }], []);
        drawHidingSpots(
          ctx,
          elapsed * 45,
          428,
          elapsed,
          [
            { id: 1, x: 320, kind: 'tree', scale: 0.95 },
            { id: 2, x: 760, kind: 'tree', scale: 1.08 },
          ],
          'back',
          null
        );
        drawHidingSpots(
          ctx,
          elapsed * 45,
          428,
          elapsed,
          [
            { id: 1, x: 320, kind: 'tree', scale: 0.95 },
            { id: 2, x: 760, kind: 'tree', scale: 1.08 },
          ],
          'front',
          null
        );
        ctx.restore();
      }

      // Billowing White Clouds Parting During Descent (0.76 -> 1.0)
      if (p > 0.76) {
        const cloudT = clamp01((p - 0.76) / 0.24);
        // Clouds rush inward then part radially outward!
        const cloudAlpha =
          cloudT < 0.48
            ? easeInOutCubic(cloudT / 0.48)
            : 1 - easeInOutCubic((cloudT - 0.48) / 0.52);
        const radialSpread = 0.2 + cloudT * 2.5;

        ctx.save();
        ctx.globalAlpha = cloudAlpha * 0.94;
        for (const c of flyClouds) {
          const cx = W / 2 + Math.cos(c.ang) * c.dist * radialSpread * 1.4;
          const cy = H / 2 + Math.sin(c.ang) * c.dist * radialSpread;
          const rad = c.r * (0.9 + cloudT * 1.3);
          const cg = ctx.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
          cg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          cg.addColorStop(0.65, 'rgba(241, 245, 249, 0.72)');
          cg.addColorStop(1, 'rgba(241, 245, 249, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Subtle Title Overlay during intro descent
      ctx.save();
      const titleAlpha = p < 0.15 ? clamp01(p / 0.15) : p > 0.9 ? 1 - clamp01((p - 0.9) / 0.1) : 1;
      ctx.globalAlpha = titleAlpha;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
      ctx.beginPath();
      ctx.roundRect(20, 18, 286, 52, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#FBBF24';
      ctx.font = '900 18px Outfit, sans-serif';
      ctx.fillText('UZLAND · NURSUX', 36, 42);
      ctx.fillStyle = '#BAE6FD';
      ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
      const subtitle =
        p < 0.32
          ? 'Koinotdan Yer sayyorasiga nigoh...'
          : p < 0.68
          ? 'O‘zbekiston chegaralari nur sochmoqda...'
          : p < 0.88
          ? 'Farg‘ona vodiysi · Nursux qishlog‘i'
          : 'Nursux ko‘chasiga tushilmoqda...';
      ctx.fillText(subtitle, 36, 59);
      ctx.restore();

      if (p >= 1) {
        if (!completedRef.current) {
          completedRef.current = true;
          onComplete();
        }
        return;
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [onComplete]);

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={540}
      className="w-full h-full object-cover block"
    />
  );
};
