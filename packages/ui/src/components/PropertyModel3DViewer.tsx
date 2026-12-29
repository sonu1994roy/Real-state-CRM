'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { PropertyMediaAssetDto } from '@propcrm/types';
import { Box, Expand, Pause, Play, RotateCcw } from 'lucide-react';
import { Badge, Button } from './primitives';

export interface PropertyModel3DViewerProps {
  models: PropertyMediaAssetDto[];
}

export function PropertyModel3DViewer({ models }: PropertyModel3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedModelIdx, setSelectedModelIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [webglReady, setWebglReady] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedHotspot, setSelectedHotspot] = useState<string | null>(null);

  const autoRotateRef = useRef(true);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  const currentModel = models[selectedModelIdx] ?? models[0];

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !currentModel?.url) return;

    let disposed = false;
    let animFrame = 0;
    let cleanupFns: (() => void)[] = [];
    setLoadError(null);

    void (async () => {
      try {
        const THREE = await import('three');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        if (disposed || !container) return;

        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true });
        } catch {
          setWebglReady(false);
          return;
        }
        setWebglReady(true);

        const width = Math.max(container.clientWidth, 320);
        const height = Math.max(container.clientHeight, 380);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#EFECE6');

        const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
        camera.position.set(3.6, 2.5, 4.1);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.target.set(0, 0.65, 0);

        const hemi = new THREE.HemisphereLight('#FFFBF5', '#8C857B', 1.4);
        scene.add(hemi);
        const dir = new THREE.DirectionalLight('#FFFFFF', 1.8);
        dir.position.set(5, 8, 6);
        scene.add(dir);

        const grid = new THREE.GridHelper(8, 16, '#C7BFB4', '#E2DDD5');
        scene.add(grid);

        const loader = new GLTFLoader();
        loader.load(
          currentModel.url,
          (gltf) => {
            if (disposed) return;
            scene.add(gltf.scene);
            const box = new THREE.Box3().setFromObject(gltf.scene);
            const center = box.getCenter(new THREE.Vector3());
            controls.target.copy(center);
            controls.update();
          },
          undefined,
          () => {
            if (!disposed) {
              setLoadError('Unable to stream the 3D .glb asset from the configured URL.');
            }
          },
        );

        const onResize = () => {
          if (!container) return;
          const w = Math.max(container.clientWidth, 320);
          const h = Math.max(container.clientHeight, 380);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener('resize', onResize);

        const animate = () => {
          if (disposed) return;
          controls.autoRotate = autoRotateRef.current;
          controls.autoRotateSpeed = 1.2;
          controls.update();
          renderer.render(scene, camera);
          animFrame = requestAnimationFrame(animate);
        };
        animFrame = requestAnimationFrame(animate);

        cleanupFns = [
          () => window.removeEventListener('resize', onResize),
          () => controls.dispose(),
          () => renderer.dispose(),
        ];
      } catch {
        setWebglReady(false);
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(animFrame);
      for (const fn of cleanupFns) fn();
    };
  }, [currentModel?.url, resetTick]);

  if (!currentModel) {
    return (
      <div
        className="flex min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-6 text-center"
        data-testid="model-3d-empty"
      >
        <Box className="h-8 w-8 text-[var(--pc-text-secondary)]" />
        <h3 className="mt-3 text-[15px] font-semibold text-[var(--pc-text)]">
          Interactive 3D Model (.glb / .gltf) Not Linked
        </h3>
        <p className="mt-1 max-w-md text-[13px] text-[var(--pc-text-secondary)]">
          Attach a compiled glTF / GLB architectural massing or interior model in the CRM Property Media manager to enable orbit inspection.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="model-3d-viewer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">WebGL 3D Model (.glb)</Badge>
          <span className="text-[13px] font-medium text-[var(--pc-text)]">
            {currentModel.title}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAutoRotate((v) => !v)}
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {autoRotate ? 'Pause Orbit' : 'Auto Orbit'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setResetTick((n) => n + 1)}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Camera
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Fullscreen 3D viewer"
            onClick={() => {
              void mountRef.current?.requestFullscreen?.().catch(() => undefined);
            }}
          >
            <Expand className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="relative h-[380px] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-sunken)]">
        {loadError ? (
          <div className="flex h-full items-center justify-center p-6 text-center text-[13px] text-[var(--muted-foreground)]">
            {loadError}
          </div>
        ) : webglReady ? (
          <div ref={mountRef} className="h-full w-full" aria-label="Interactive WebGL 3D architectural model" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <Box className="h-10 w-10 text-[var(--accent)]" />
            <p className="mt-2 text-[14px] font-semibold text-[var(--foreground)]">
              3D Architectural Model Ready ({currentModel.title})
            </p>
            <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
              Asset: {currentModel.url} · WebGL context fallback active in headless browser.
            </p>
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-[var(--border)] bg-[var(--surface)]/90 px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)]">
          Orbit: Drag · Pan: Right-drag · Zoom: Scroll
        </div>
      </div>

      {(models.length > 1 || currentModel.hotspots.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          {models.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {models.map((m, idx) => (
                <Button
                  key={m.id}
                  size="sm"
                  variant={idx === selectedModelIdx ? 'primary' : 'outline'}
                  onClick={() => setSelectedModelIdx(idx)}
                >
                  {m.floorLabel || m.title}
                </Button>
              ))}
            </div>
          )}
          {currentModel.hotspots.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-semibold text-[var(--muted-foreground)]">
                3D Annotations:
              </span>
              {currentModel.hotspots.map((hs) => (
                <Button
                  key={hs.id}
                  size="sm"
                  variant={selectedHotspot === hs.id ? 'primary' : 'outline'}
                  onClick={() => setSelectedHotspot(hs.id)}
                >
                  {hs.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
