'use client';

import React, { useState } from 'react';
import type { PropertyMediaAssetDto } from '@propcrm/types';
import { Layers, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Badge, Button } from './primitives';
import { formatArea } from '../utils';

export interface InteractiveFloorPlanViewerProps {
  plans: PropertyMediaAssetDto[];
}

export function InteractiveFloorPlanViewer({ plans }: InteractiveFloorPlanViewerProps) {
  const [selectedPlanIdx, setSelectedPlanIdx] = useState(0);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const currentPlan = plans[selectedPlanIdx] ?? plans[0];

  if (!currentPlan) {
    return (
      <div
        className="flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-6 text-center"
        data-testid="floorplan-empty"
      >
        <Layers className="h-8 w-8 text-[var(--pc-text-secondary)]" />
        <h3 className="mt-3 text-[15px] font-semibold text-[var(--pc-text)]">
          Floor Plan Layouts Not Uploaded
        </h3>
        <p className="mt-1 max-w-md text-[13px] text-[var(--pc-text-secondary)]">
          Add 2D or 3D dimension sheets in Admin Property Media to inspect room schedules and zone availability.
        </p>
      </div>
    );
  }

  const activeRoom =
    currentPlan.roomSpecs.find((r) => r.id === selectedRoomId) ?? currentPlan.roomSpecs[0];

  return (
    <div className="space-y-3" data-testid="floorplan-viewer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral">Interactive CAD Floor Plan</Badge>
          <span className="text-[13px] font-medium text-[var(--pc-text)]">
            {currentPlan.title}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {plans.length > 1 &&
            plans.map((p, idx) => (
              <Button
                key={p.id}
                size="sm"
                variant={idx === selectedPlanIdx ? 'primary' : 'outline'}
                onClick={() => {
                  setSelectedPlanIdx(idx);
                  setSelectedRoomId(null);
                }}
              >
                {p.floorLabel || `Plan ${idx + 1}`}
              </Button>
            ))}
          <Button
            size="sm"
            variant="outline"
            aria-label="Zoom in floor plan"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            aria-label="Zoom out floor plan"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="outline" onClick={() => setZoom(1)}>
            <Maximize2 className="h-3.5 w-3.5" /> {Math.round(zoom * 100)}%
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="overflow-auto rounded-xl border border-[var(--border)] bg-[var(--surface-sunken)] p-4 lg:col-span-8">
          <img
            src={currentPlan.url}
            alt={currentPlan.title}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
            className="mx-auto max-h-[420px] w-full object-contain transition-transform"
          />
        </div>
        <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[14px] font-semibold text-[var(--foreground)]">
              Room Dimensions Schedule
            </h4>
            {currentPlan.floorLabel && (
              <span className="text-[12px] text-[var(--muted-foreground)]">
                {currentPlan.floorLabel}
              </span>
            )}
          </div>
          {currentPlan.roomSpecs.length === 0 ? (
            <p className="text-[13px] text-[var(--muted-foreground)]">
              Architectural sheet attached. Structured room breakdown optional.
            </p>
          ) : (
            <div className="space-y-2">
              {currentPlan.roomSpecs.map((room) => {
                const isSelected = activeRoom?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoomId(room.id)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                        : 'border-[var(--border)] bg-[var(--surface-sunken)]/40 hover:bg-[var(--surface-sunken)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-[var(--foreground)]">
                        {room.name}
                      </span>
                      <span className="font-mono text-[12px] text-[var(--muted-foreground)] tabular-nums">
                        {formatArea(room.areaSqFt)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
                      {room.dimensions}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
