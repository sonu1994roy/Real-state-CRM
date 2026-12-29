import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  FormField,
  Input,
  InteractiveFloorPlanViewer,
  PropertyModel3DViewer,
  Select,
  Tabs,
  VirtualTour360Viewer,
  formatMoney,
  useToast,
} from '@propcrm/ui';
import type { PropertyMediaKind } from '@propcrm/types';
import { Plus, Trash2, UploadCloud } from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function PropertyMediaPanel({
  propertyId,
  currency = 'AED',
  currentPriceMinor,
}: {
  propertyId: string;
  currency?: string;
  currentPriceMinor: number;
}) {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const [subTab, setSubTab] = useState<'manage' | 'preview360' | 'preview3d' | 'previewfp' | 'history'>('manage');
  const [kind, setKind] = useState<PropertyMediaKind>('panorama_360');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('/media/sample-panorama.png');
  const [floorLabel, setFloorLabel] = useState('Main Residence Level');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [newPriceMajor, setNewPriceMajor] = useState(String(Math.round(currentPriceMinor / 100)));
  const [priceReason, setPriceReason] = useState('');

  const mediaQ = useQuery({
    queryKey: ['property-media', propertyId],
    queryFn: () => apiClient.getPropertyMedia(propertyId),
  });
  const historyQ = useQuery({
    queryKey: ['property-history', propertyId],
    queryFn: () => apiClient.getPropertyPriceHistory(propertyId),
  });

  const addMediaM = useMutation({
    mutationFn: () =>
      apiClient.upsertPropertyMedia(propertyId, {
        kind,
        title: title.trim() || `${kind} showcase asset`,
        url: url.trim(),
        floorLabel: floorLabel.trim() || null,
        hotspots: [],
        roomSpecs:
          kind === 'floorplan_2d' || kind === 'floorplan_3d'
            ? [
                {
                  id: `rm_${Date.now()}`,
                  name: 'Main Reception Suite',
                  dimensions: '6.8m × 4.4m',
                  areaSqFt: 360,
                  status: 'available',
                },
              ]
            : [],
        displayOrder: (mediaQ.data?.length ?? 0) + 1,
        published: true,
      }),
    onSuccess: () => {
      setTitle('');
      void qc.invalidateQueries({ queryKey: ['property-media', propertyId] });
      pushToast({ title: 'Virtual media asset linked & published', tone: 'success' });
    },
  });

  const deleteMediaM = useMutation({
    mutationFn: (id: string) => apiClient.deletePropertyMedia(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['property-media', propertyId] });
      pushToast({ title: 'Media asset removed', tone: 'info' });
    },
  });

  const priceM = useMutation({
    mutationFn: () =>
      apiClient.recordPropertyPriceChange(propertyId, {
        newPriceMinor: Math.round((Number(newPriceMajor) || 100000) * 100),
        reason: priceReason || 'Approved CRM tariff update',
      }),
    onSuccess: () => {
      setPriceReason('');
      void qc.invalidateQueries({ queryKey: ['property-history', propertyId] });
      void qc.invalidateQueries({ queryKey: ['crm-listings'] });
      pushToast({ title: 'Price revision logged in audit history', tone: 'success' });
    },
  });

  const assets = mediaQ.data ?? [];
  const panoramas = assets.filter((a) => a.kind === 'panorama_360');
  const models3d = assets.filter((a) => a.kind === 'model_3d');
  const floorplans = assets.filter((a) => a.kind === 'floorplan_2d' || a.kind === 'floorplan_3d');

  return (
    <div className="space-y-4">
      <Tabs
        activeId={subTab}
        onChange={(id) => setSubTab(id as typeof subTab)}
        items={[
          { id: 'manage', label: 'Manage Media', badge: assets.length },
          { id: 'preview360', label: '360° Preview', badge: panoramas.length },
          { id: 'preview3d', label: '3D Model', badge: models3d.length },
          { id: 'previewfp', label: 'Floor Plans', badge: floorplans.length },
          { id: 'history', label: 'Price History', badge: historyQ.data?.length ?? 0 },
        ]}
      />

      {subTab === 'manage' && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 rounded-lg border border-[var(--pc-border)] p-3">
            <FormField label="Experience Type (Separate 360° vs 3D Model vs Floor Plan)">
              <Select
                value={kind}
                onChange={(e) => {
                  const next = e.target.value as PropertyMediaKind;
                  setKind(next);
                  if (next === 'panorama_360') setUrl('/media/sample-panorama.png');
                  else if (next === 'model_3d') setUrl('/media/sample-residence.glb');
                  else if (next === 'floorplan_2d' || next === 'floorplan_3d') setUrl('/media/sample-floorplan.svg');
                }}
              >
                <option value="panorama_360">360° Equirectangular Panorama</option>
                <option value="model_3d">Interactive 3D Model (.glb / .gltf)</option>
                <option value="floorplan_2d">2D Architectural Floor Plan</option>
                <option value="floorplan_3d">3D Cutaway Floor Plan</option>
                <option value="video">Walkthrough Video URL</option>
                <option value="image">Gallery Photo</option>
              </Select>
            </FormField>
            <FormField label="Asset Title">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunset Living Panorama"
              />
            </FormField>
            <FormField label="Asset URL (.glb / .png / .svg)">
              <Input value={url} onChange={(e) => setUrl(e.target.value)} />
            </FormField>
            <FormField label="Floor / Zone Label">
              <Input value={floorLabel} onChange={(e) => setFloorLabel(e.target.value)} />
            </FormField>
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pc-border)] pt-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[var(--pc-radius-input)] border border-[var(--pc-border-strong)] bg-[var(--pc-surface)] px-3 py-1.5 text-xs font-medium text-[var(--pc-text)] hover:border-[var(--pc-primary)]">
                <UploadCloud className="h-3.5 w-3.5 text-[var(--pc-primary)]" />
                <span>{uploadingFile ? 'Uploading to S3...' : 'Upload Large File (S3 / MinIO)'}</span>
                <input
                  type="file"
                  className="sr-only"
                  accept="image/*,video/*,.glb,.gltf,.pdf,.svg"
                  disabled={uploadingFile}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingFile(true);
                    try {
                      const uploaded = await apiClient.uploadMediaAssetFile(file, kind, propertyId);
                      setUrl(uploaded.url);
                      if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ''));
                      await apiClient.upsertPropertyMedia(propertyId, {
                        kind,
                        title: title.trim() || file.name.replace(/\.[^.]+$/, ''),
                        url: uploaded.url,
                        floorLabel: floorLabel.trim() || null,
                        hotspots: [],
                        roomSpecs: [],
                        displayOrder: (mediaQ.data?.length ?? 0) + 1,
                        published: true,
                      });
                      await qc.invalidateQueries({ queryKey: ['property-media', propertyId] });
                      pushToast({
                        title: `Uploaded to ${uploaded.provider.toUpperCase()} storage`,
                        description: file.name,
                        tone: 'success',
                      });
                    } catch (err) {
                      pushToast({
                        title: 'Upload failed',
                        description: err instanceof Error ? err.message : 'Storage error',
                        tone: 'error',
                      });
                    } finally {
                      setUploadingFile(false);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
              <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => addMediaM.mutate()}>
                Add Virtual Experience Asset
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--pc-border)] px-3 py-2 text-[13px]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="primary">{asset.kind}</Badge>
                    <span className="truncate font-semibold">{asset.title}</span>
                  </div>
                  <p className="truncate text-[11px] font-mono text-[var(--pc-text-muted)]">{asset.url}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove ${asset.title}`}
                  onClick={() => deleteMediaM.mutate(asset.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'preview360' && <VirtualTour360Viewer scenes={panoramas} />}
      {subTab === 'preview3d' && <PropertyModel3DViewer models={models3d} />}
      {subTab === 'previewfp' && <InteractiveFloorPlanViewer plans={floorplans} />}

      {subTab === 'history' && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3 rounded-lg border border-[var(--pc-border)] p-3">
            <FormField label={`Updated Price (${currency})`}>
              <Input type="number" value={newPriceMajor} onChange={(e) => setNewPriceMajor(e.target.value)} />
            </FormField>
            <FormField label="Revision Reason" className="sm:col-span-2">
              <div className="flex gap-2">
                <Input
                  value={priceReason}
                  onChange={(e) => setPriceReason(e.target.value)}
                  placeholder="e.g. Developer quarterly tier revision"
                />
                <Button size="sm" onClick={() => priceM.mutate()}>
                  Log Change
                </Button>
              </div>
            </FormField>
          </div>
          <div className="space-y-2">
            {(historyQ.data ?? []).map((h) => (
              <div key={h.id} className="rounded-lg border border-[var(--pc-border)] p-3 text-[12px]">
                <div className="flex items-center justify-between font-semibold">
                  <span>
                    {h.previousPriceMinor ? formatMoney(h.previousPriceMinor, currency, { style: 'compact' }) : 'Initial'} →{' '}
                    {formatMoney(h.newPriceMinor, currency, { style: 'compact' })}
                  </span>
                  <Badge tone="neutral">{h.newStatus}</Badge>
                </div>
                <p className="mt-1 text-[var(--pc-text-secondary)]">
                  {h.reason || 'Tariff adjustment'} · By {h.changedBy}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
