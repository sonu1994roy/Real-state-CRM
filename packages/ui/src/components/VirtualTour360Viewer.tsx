'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { PropertyMediaAssetDto } from '@propcrm/types';
import { Compass, Expand, Eye, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Badge, Button } from './primitives';

export interface VirtualTour360ViewerProps {
  scenes: PropertyMediaAssetDto[];
  fallbackImageUrl?: string;
}

export function VirtualTour360Viewer({
  scenes,
  fallbackImageUrl,
}: VirtualTour360ViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [lon, setLon] = useState(0);
  const [lat, setLat] = useState(0);
  const [fov, setFov] = useState(72);
  const [webglReady, setWebglReady] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);

  const lonRef = useRef(0);
  const latRef = useRef(0);
  const fovRef = useRef(72);

  useEffect(() => {
    lonRef.current = lon;
    latRef.current = lat;
  }, [lon, lat]);

  useEffect(() => {
    fovRef.current = fov;
  }, [fov]);

  const currentScene = scenes[activeIdx] ?? scenes[0];

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !currentScene?.url) return;

    let disposed = false;
    let animFrame = 0;
    let cleanupFns: (() => void)[] = [];

    void (async () => {
      try {
        const THREE = await import('three');
        if (disposed || !container) return;

        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
        } catch {
          setWebglReady(false);
          return;
        }
        setWebglReady(true);

        const width = Math.max(container.clientWidth, 320);
        const height = Math.max(container.clientHeight, 360);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        container.innerHTML = '';
        container.appendChild(renderer.domElement);
        renderer.domElement.style.display = 'block';
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.cursor = 'grab';

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(fovRef.current, width / height, 1, 1100);
        const geometry = new THREE.SphereGeometry(500, 48, 32);
        geometry.scale(-1, 1, 1);

        const loader = new THREE.TextureLoader();
        const texture = loader.load(currentScene.url, () => {
          renderer.render(scene, camera);
        });
        texture.colorSpace = THREE.SRGBColorSpace;
        const material = new THREE.MeshBasicMaterial({ map: texture });
        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);

        let isDragging = false;
        let startX = 0;
        let startY = 0;
        let startLon = 0;
        let startLat = 0;

        const onPointerDown = (ev: PointerEvent) => {
          isDragging = true;
          startX = ev.clientX;
          startY = ev.clientY;
          startLon = lonRef.current;
          startLat = latRef.current;
          renderer.domElement.style.cursor = 'grabbing';
        };
        const onPointerMove = (ev: PointerEvent) => {
          if (!isDragging) return;
          const nextLon = (startX - ev.clientX) * 0.2 + startLon;
          const nextLat = Math.max(-75, Math.min(75, (ev.clientY - startY) * 0.2 + startLat));
          lonRef.current = nextLon;
          latRef.current = nextLat;
        };
        const onPointerUp = () => {
          isDragging = false;
          renderer.domElement.style.cursor = 'grab';
        };
        const onResize = () => {
          if (!container) return;
          const w = Math.max(container.clientWidth, 320);
          const h = Math.max(container.clientHeight, 360);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };

        renderer.domElement.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('resize', onResize);

        const renderLoop = () => {
          if (disposed) return;
          if (!isDragging) {
            lonRef.current += 0.04;
          }
          camera.fov = fovRef.current;
          camera.updateProjectionMatrix();
          const phi = THREE.MathUtils.degToRad(90 - latRef.current);
          const theta = THREE.MathUtils.degToRad(lonRef.current);
          camera.lookAt(
            500 * Math.sin(phi) * Math.cos(theta),
            500 * Math.cos(phi),
            500 * Math.sin(phi) * Math.sin(theta),
          );
          renderer.render(scene, camera);
          animFrame = requestAnimationFrame(renderLoop);
        };
        animFrame = requestAnimationFrame(renderLoop);

        cleanupFns = [
          () => renderer.domElement.removeEventListener('pointerdown', onPointerDown),
          () => window.removeEventListener('pointermove', onPointerMove),
          () => window.removeEventListener('pointerup', onPointerUp),
          () => window.removeEventListener('resize', onResize),
          () => {
            geometry.dispose();
            material.dispose();
            texture.dispose();
            renderer.dispose();
          },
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
  }, [currentScene?.url]);

  if (!currentScene) {
    return (
      <div
        className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-6 text-center"
        data-testid="tour-360-empty"
      >
        <Compass className="h-8 w-8 text-[var(--pc-text-secondary)]" />
        <h3 className="mt-3 text-[15px] font-semibold text-[var(--pc-text)]">
          360° Panorama Tour Not Uploaded Yet
        </h3>
        <p className="mt-1 max-w-md text-[13px] text-[var(--pc-text-secondary)]">
          Upload an equirectangular 360° scene in the Admin Property Media panel to enable interactive room look-around.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="tour-360-viewer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="primary">360° Equirectangular Panorama</Badge>
          <span className="text-[13px] font-medium text-[var(--pc-text)]">
            {currentScene.title}
          </span>
          {currentScene.floorLabel && (
            <span className="text-[12px] text-[var(--pc-text-secondary)]">
              · {currentScene.floorLabel}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            aria-label="Zoom in 360 view"
            onClick={() => setFov((v) => Math.max(40, v - 10))}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Zoom out 360 view"
            onClick={() => setFov((v) => Math.min(95, v + 10))}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Reset 360 orientation"
            onClick={() => {
              setLon(0);
              setLat(0);
              setFov(72);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Toggle fullscreen 360 tour"
            onClick={() => {
              void mountRef.current?.requestFullscreen?.().catch(() => undefined);
            }}
          >
            <Expand className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="relative h-[380px] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-sunken)]">
        {webglReady ? (
          <div ref={mountRef} className="h-full w-full" aria-label="Interactive 360 degree panorama" />
        ) : (
          <div className="relative flex h-full w-full items-center justify-center">
            <img
              src={currentScene.thumbnailUrl || fallbackImageUrl || currentScene.url}
              alt={currentScene.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-3 left-3 rounded-md bg-[var(--surface)]/95 px-3 py-1.5 text-[12px] text-[var(--foreground)]">
              360° Panorama Preview (WebGL acceleration unavailable in current environment)
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-[var(--border)] bg-[var(--surface)]/90 px-2.5 py-1 text-[11px] font-medium text-[var(--foreground)]">
          Drag to orbit 360° · Scroll or zoom buttons to inspect finishes
        </div>
      </div>

      {(scenes.length > 1 || currentScene.hotspots.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          {scenes.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-semibold text-[var(--muted-foreground)]">
                Scenes:
              </span>
              {scenes.map((scene, idx) => (
                <Button
                  key={scene.id}
                  size="sm"
                  variant={idx === activeIdx ? 'primary' : 'outline'}
                  onClick={() => setActiveIdx(idx)}
                >
                  {scene.sceneGroup || scene.title}
                </Button>
              ))}
            </div>
          )}
          {currentScene.hotspots.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] font-semibold text-[var(--muted-foreground)]">
                Room Hotspots:
              </span>
              {currentScene.hotspots.map((hs) => (
                <Button
                  key={hs.id}
                  size="sm"
                  variant={activeHotspot === hs.id ? 'primary' : 'outline'}
                  onClick={() => {
                    setActiveHotspot(hs.id);
                    if (hs.yaw !== undefined) {
                      lonRef.current = hs.yaw;
                      setLon(hs.yaw);
                    }
                    if (hs.pitch !== undefined) {
                      latRef.current = hs.pitch;
                      setLat(hs.pitch);
                    }
                  }}
                >
                  <Eye className="h-3.5 w-3.5" /> {hs.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
