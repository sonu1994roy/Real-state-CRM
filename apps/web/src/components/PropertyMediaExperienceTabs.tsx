'use client';

import { useState } from 'react';
import type { PublicListingDto } from '@propcrm/types';
import {
  InteractiveFloorPlanViewer,
  PropertyModel3DViewer,
  Tabs,
  VirtualTour360Viewer,
} from '@propcrm/ui';
import { Box, Camera, Compass, Film, Layers } from 'lucide-react';
import { PropertyGallery } from './PropertyGallery';

export function PropertyMediaExperienceTabs({ listing }: { listing: PublicListingDto }) {
  const [activeTab, setActiveTab] = useState<'photos' | '360' | '3d' | 'floorplan' | 'video'>('photos');

  const assets = listing.mediaAssets ?? [];
  const panoramas = assets.filter((a) => a.kind === 'panorama_360');
  const models3d = assets.filter((a) => a.kind === 'model_3d');
  const floorPlans = assets.filter(
    (a) => a.kind === 'floorplan_2d' || a.kind === 'floorplan_3d',
  );
  const videos = assets.filter((a) => a.kind === 'video');

  return (
    <div className="space-y-4">
      <Tabs
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as typeof activeTab)}
        items={[
          {
            id: 'photos',
            label: 'Photos',
            badge: listing.galleryImages.length,
            icon: <Camera className="h-3.5 w-3.5" aria-hidden="true" />,
          },
          {
            id: '360',
            label: '360° Virtual Tour',
            badge: panoramas.length,
            icon: <Compass className="h-3.5 w-3.5" aria-hidden="true" />,
          },
          {
            id: '3d',
            label: '3D Model Viewer',
            badge: models3d.length,
            icon: <Box className="h-3.5 w-3.5" aria-hidden="true" />,
          },
          {
            id: 'floorplan',
            label: 'Floor Plans (2D/3D)',
            badge: floorPlans.length,
            icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" />,
          },
          {
            id: 'video',
            label: 'Video Walkthrough',
            badge: videos.length,
            icon: <Film className="h-3.5 w-3.5" aria-hidden="true" />,
          },
        ]}
      />

      {activeTab === 'photos' && <PropertyGallery listing={listing} />}

      {activeTab === '360' && (
        <VirtualTour360Viewer scenes={panoramas} fallbackImageUrl={listing.heroImageUrl} />
      )}

      {activeTab === '3d' && <PropertyModel3DViewer models={models3d} />}

      {activeTab === 'floorplan' && <InteractiveFloorPlanViewer plans={floorPlans} />}

      {activeTab === 'video' && (
        <div
          className="rounded-xl border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-6 text-center"
          data-testid="video-walkthrough-panel"
        >
          {videos.length > 0 ? (
            <div className="space-y-2">
              <p className="font-semibold text-[var(--pc-text)]">{videos[0]!.title}</p>
              <a
                href={videos[0]!.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-[var(--pc-primary)] hover:underline"
              >
                Open Walkthrough Stream
              </a>
            </div>
          ) : (
            <div className="space-y-1">
              <Film className="mx-auto h-8 w-8 text-[var(--pc-text-secondary)]" />
              <p className="text-sm font-semibold text-[var(--pc-text)]">
                Video Walkthrough On Request
              </p>
              <p className="text-xs text-[var(--pc-text-secondary)]">
                Book a live guided video walkthrough via the inquiry panel or switch to the 360° Tour &amp; 3D Model tabs above.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
