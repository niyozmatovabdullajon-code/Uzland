import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DISTRICTS } from '../data/districtsData';
import { createProceduralTextures } from './textures';
import {
  createSharedMaterialPalette,
  disposeObject3D,
} from '../components/3d/disposal';
import { buildDistrictLandmarkGroup } from '../components/3d/Landmarks';
import {
  buildDistrictEnvironment,
  setupSeasonalLighting,
} from '../components/3d/Environment';

interface DistrictLandmark3DViewProps {
  stageIdx: number; // 0..19
  heightClass?: string;
}

export const DistrictLandmark3DView: React.FC<DistrictLandmark3DViewProps> = ({
  stageIdx,
  heightClass = 'h-56 sm:h-64',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const district = DISTRICTS[Math.max(0, Math.min(DISTRICTS.length - 1, stageIdx))];
    const season = district.season;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 200);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const rendererInfo = gl.getParameter(gl.RENDERER) as string | null;
    const isSoftwareGl = Boolean(
      rendererInfo && /SwiftShader|llvmpipe|Software/i.test(rendererInfo)
    );

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    setupSeasonalLighting(scene, season, isSoftwareGl);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 130);
    camera.position.set(0, 9.5, 22);

    const maxAniso = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      isSoftwareGl ? 1 : 4
    );
    const textures = createProceduralTextures(maxAniso);
    const sharedMats = createSharedMaterialPalette(textures, season);

    const environment = buildDistrictEnvironment(stageIdx, season, textures, sharedMats);
    scene.add(environment.group);

    const landmark = buildDistrictLandmarkGroup(stageIdx, textures, sharedMats, maxAniso);
    scene.add(landmark.group);

    let yaw = 0.28;
    let pitch = 0.42;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastDragAt = 0;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      yaw -= dx * 0.007;
      pitch = Math.max(0.22, Math.min(0.88, pitch + dy * 0.005));
      lastDragAt = performance.now();
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let contextLost = false;
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onRestored = () => {
      contextLost = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let disposed = false;
    const startTime = performance.now();
    let prevTime = startTime;

    const renderFrame = () => {
      if (disposed || contextLost) return;
      const now = performance.now();
      const t = (now - startTime) * 0.001;
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) * 0.001));
      prevTime = now;

      if (!dragging && now - lastDragAt > 1800) {
        yaw += 0.0032;
      }
      const dist = stageIdx === 19 ? 20.5 : 22;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 1.2,
        Math.cos(yaw) * Math.cos(pitch) * dist
      );
      camera.lookAt(0, 1.8, -0.5);

      environment.animate(t, dt);
      landmark.animate?.(t);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(renderFrame);
        }, 60);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    rafId = requestAnimationFrame(renderFrame);

    // Thorough GPU memory disposal on unmount or district switch
    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      window.removeEventListener('resize', onResize);

      disposeObject3D(environment.group);
      disposeObject3D(landmark.group);
      environment.disposableTextures.forEach((tx) => tx.dispose());
      landmark.disposableTextures.forEach((tx) => tx.dispose());
      sharedMats.dispose();
      Object.values(textures).forEach((tx) => tx.dispose());
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [stageIdx]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-sky-400/35 bg-sky-200/40 cursor-grab active:cursor-grabbing`}
    />
  );
};
