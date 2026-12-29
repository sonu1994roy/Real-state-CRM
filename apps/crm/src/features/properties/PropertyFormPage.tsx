import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  FormField,
  Input,
  PageHeader,
  Select,
  Stepper,
  useToast,
} from '@propcrm/ui';
import type { PropertyListingRecord } from '@propcrm/api-client';
import type { PropertyMediaKind } from '@propcrm/types';
import { Trash2, UploadCloud } from 'lucide-react';
import { apiClient } from '../../state/appStore';

const propertySchema = z.object({
  transaction: z.enum(['Sale', 'Rent']),
  type: z.enum(['builder_unit', 'resale', 'rental', 'commercial', 'land']),
  title: z.string().trim().min(3, 'Property title is required'),
  configuration: z.string().trim().min(2, 'Configuration is required'),
  bedrooms: z.coerce.number().min(0).max(20),
  bathrooms: z.coerce.number().min(0).max(20),
  furnishing: z.string().trim(),
  currency: z.enum(['AED', 'INR', 'USD']),
  city: z.string().trim().min(2, 'City is required'),
  locality: z.string().trim().min(2, 'Locality is required'),
  areaSqFt: z.coerce.number().min(50, 'Minimum 50 sq.ft. required'),
  reraNumber: z.string().trim().optional(),
  priceMajor: z.coerce.number().min(500, 'Enter valid price or monthly rent'),
  depositMonths: z.coerce.number().min(0).max(24).optional(),
  ownerName: z.string().trim().min(2, 'Owner name required'),
  mandateActive: z.boolean(),
  publishStatus: z.enum(['draft', 'approved', 'published']),
});

type PropertyFormValues = z.infer<typeof propertySchema>;

interface StagedMediaItem {
  id: string;
  kind: PropertyMediaKind;
  title: string;
  url: string;
  storageProvider: string;
}

const STEPS = [
  { id: 'category', label: 'Purpose & Specs' },
  { id: 'location', label: 'Location & Registry' },
  { id: 'pricing', label: 'Pricing & Mandate' },
  { id: 'media', label: 'Media & S3 Uploads' },
];

const MEDIA_KIND_LABELS: Record<PropertyMediaKind, string> = {
  image: 'Gallery Photo',
  panorama_360: '360° Virtual Tour',
  model_3d: '3D Model (.glb / .gltf)',
  floorplan_2d: '2D Floor Plan',
  floorplan_3d: '3D Cutaway Plan',
  video: 'Video Walkthrough',
  virtual_tour_url: 'External Virtual Tour',
};

export function PropertyFormPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [step, setStep] = useState(0);
  const [mediaKind, setMediaKind] = useState<PropertyMediaKind>('image');
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [stagedMedia, setStagedMedia] = useState<StagedMediaItem[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      transaction: 'Sale',
      type: 'resale',
      title: '',
      configuration: '2 BR Waterfront',
      bedrooms: 2,
      bathrooms: 3,
      furnishing: 'Architectural Furnished',
      currency: 'AED',
      city: 'Dubai',
      locality: 'Dubai Marina',
      areaSqFt: 1420,
      reraNumber: '71190442',
      priceMajor: 2150000,
      depositMonths: 2,
      ownerName: 'Tariq Al-Mansoor',
      mandateActive: true,
      publishStatus: 'draft',
    },
  });

  const watchedTx = watch('transaction');
  const watchedType = watch('type');
  const watchedCurrency = watch('currency');
  const watchedMandate = watch('mandateActive');

  const handleNext = async () => {
    const fieldsByStep: Record<number, (keyof PropertyFormValues)[]> = {
      0: ['transaction', 'type', 'title', 'configuration', 'bedrooms', 'bathrooms'],
      1: ['currency', 'city', 'locality', 'areaSqFt'],
      2: ['priceMajor', 'ownerName', 'publishStatus'],
    };
    const fields = fieldsByStep[step];
    const ok = fields ? await trigger(fields) : true;
    if (ok) setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleS3Upload = async (file: File) => {
    setUploadingMedia(true);
    try {
      const uploaded = await apiClient.uploadMediaAssetFile(file, mediaKind);
      const nextItem: StagedMediaItem = {
        id: `stg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: mediaKind,
        title: mediaTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        url: uploaded.url,
        storageProvider: uploaded.provider,
      };
      setStagedMedia((prev) => [...prev, nextItem]);
      setMediaTitle('');
      pushToast({
        title: `Uploaded to ${uploaded.provider.toUpperCase()} bucket`,
        description: file.name,
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: 'S3 upload failed',
        description: err instanceof Error ? err.message : 'Check S3 storage configuration',
        tone: 'error',
      });
    } finally {
      setUploadingMedia(false);
    }
  };

  const addMediaUrl = () => {
    if (!mediaUrl.trim()) return;
    setStagedMedia((prev) => [
      ...prev,
      {
        id: `stg_${Date.now()}`,
        kind: mediaKind,
        title: mediaTitle.trim() || `${MEDIA_KIND_LABELS[mediaKind]} Asset`,
        url: mediaUrl.trim(),
        storageProvider: 'url',
      },
    ]);
    setMediaTitle('');
    setMediaUrl('');
  };

  const onSubmit = async (values: PropertyFormValues) => {
    if (
      values.publishStatus === 'published' &&
      (values.type === 'resale' || values.type === 'rental') &&
      !values.mandateActive
    ) {
      pushToast({
        title: 'Active Owner Mandate required before publishing resale or rental listings',
        tone: 'error',
      });
      return;
    }

    const created = await apiClient.createListing({
      title: values.title.trim(),
      type: values.type as PropertyListingRecord['type'],
      transaction: values.transaction,
      city: values.city.trim(),
      locality: values.locality.trim(),
      configuration: values.configuration.trim(),
      bedrooms: values.bedrooms,
      bathrooms: values.bathrooms,
      furnishing: values.furnishing.trim(),
      reraNumber: values.reraNumber?.trim() || undefined,
      areaSqFt: values.areaSqFt,
      priceMinor: Math.round(values.priceMajor * 100),
      currency: values.currency,
      depositMonths: values.transaction === 'Rent' ? values.depositMonths : undefined,
      mandateStatus:
        values.type === 'builder_unit' ? 'not_required' : values.mandateActive ? 'active' : 'expired',
      verified: values.mandateActive,
      publishStatus: values.publishStatus,
      ownerName: values.ownerName.trim(),
    });

    for (let idx = 0; idx < stagedMedia.length; idx += 1) {
      const m = stagedMedia[idx]!;
      await apiClient.upsertPropertyMedia(created.id, {
        kind: m.kind,
        title: m.title,
        url: m.url,
        hotspots: [],
        roomSpecs: [],
        displayOrder: idx + 1,
        published: true,
      });
    }

    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    pushToast({
      title: `${values.transaction} listing saved (${stagedMedia.length} media assets linked)`,
      tone: 'success',
    });
    navigate('/properties/listings');
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-4">
      <PageHeader
        breadcrumb="Properties · Listings / New"
        title="Post Sell / Rent Property"
        actions={
          <Button variant="ghost" onClick={() => navigate('/properties/listings')}>
            Back to Listings
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <Stepper steps={STEPS} currentStepIndex={step} onStepClick={setStep} />
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {step === 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Listing Purpose (Sell / Rent)" htmlFor="prp-tx" required>
                  <Select
                    id="prp-tx"
                    value={watchedTx}
                    onChange={(e) => {
                      const tx = e.target.value as 'Sale' | 'Rent';
                      setValue('transaction', tx);
                      if (tx === 'Rent' && watchedType === 'resale') setValue('type', 'rental');
                      if (tx === 'Sale' && watchedType === 'rental') setValue('type', 'resale');
                    }}
                  >
                    <option value="Sale">For Sale (Sell Property)</option>
                    <option value="Rent">For Rent / Corporate Lease</option>
                  </Select>
                </FormField>
                <FormField label="Property Category" htmlFor="prp-type" required error={errors.type?.message}>
                  <Select id="prp-type" {...register('type')}>
                    <option value="resale">Resale Residence / Villa</option>
                    <option value="rental">Rental Apartment / Suite</option>
                    <option value="builder_unit">Developer / Off-Plan Unit</option>
                    <option value="commercial">Commercial / Office / Retail</option>
                    <option value="land">Land / Plot</option>
                  </Select>
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="Property Headline" htmlFor="prp-title" required error={errors.title?.message}>
                    <Input
                      id="prp-title"
                      placeholder="e.g. Marina Promenade 2BR Waterfront Residence"
                      {...register('title')}
                    />
                  </FormField>
                </div>
                <FormField
                  label="Configuration / Unit Type"
                  htmlFor="prp-config"
                  required
                  error={errors.configuration?.message}
                >
                  <Input id="prp-config" placeholder="e.g. 2 BHK / Grade-A Floor" {...register('configuration')} />
                </FormField>
                <FormField label="Furnishing" htmlFor="prp-furnishing">
                  <Select id="prp-furnishing" {...register('furnishing')}>
                    <option value="Architectural Furnished">Fully Furnished</option>
                    <option value="Semi-Furnished">Semi-Furnished</option>
                    <option value="Unfurnished">Unfurnished</option>
                    <option value="Warm Shell">Warm Shell (Commercial)</option>
                  </Select>
                </FormField>
                <FormField label="Bedrooms" htmlFor="prp-bed">
                  <Input id="prp-bed" type="number" {...register('bedrooms')} />
                </FormField>
                <FormField label="Bathrooms" htmlFor="prp-bath">
                  <Input id="prp-bath" type="number" {...register('bathrooms')} />
                </FormField>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Currency" htmlFor="prp-curr">
                  <Select id="prp-curr" {...register('currency')}>
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="INR">INR (Indian Rupee)</option>
                    <option value="USD">USD (US Dollar)</option>
                  </Select>
                </FormField>
                <FormField label="City" htmlFor="prp-city" required error={errors.city?.message}>
                  <Input id="prp-city" {...register('city')} />
                </FormField>
                <FormField label="Locality / Community" htmlFor="prp-loc" required error={errors.locality?.message}>
                  <Input id="prp-loc" {...register('locality')} />
                </FormField>
                <FormField label="Area (sq.ft.)" htmlFor="prp-area" required error={errors.areaSqFt?.message}>
                  <Input id="prp-area" type="number" {...register('areaSqFt')} />
                </FormField>
                <FormField label="Trakheesi / RERA Permit Number" htmlFor="prp-rera">
                  <Input id="prp-rera" placeholder="e.g. 71190442" {...register('reraNumber')} className="font-mono" />
                </FormField>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  label={watchedTx === 'Rent' ? `Monthly Rent (${watchedCurrency})` : `Asking Sale Price (${watchedCurrency})`}
                  htmlFor="prp-price"
                  required
                  error={errors.priceMajor?.message}
                >
                  <Input id="prp-price" type="number" {...register('priceMajor')} />
                </FormField>
                {watchedTx === 'Rent' ? (
                  <FormField label="Security Deposit (Months)" htmlFor="prp-dep">
                    <Input id="prp-dep" type="number" {...register('depositMonths')} />
                  </FormField>
                ) : null}
                <FormField
                  label="Owner / Seller / Landlord"
                  htmlFor="prp-owner"
                  required
                  error={errors.ownerName?.message}
                >
                  <Input id="prp-owner" {...register('ownerName')} />
                </FormField>
                <FormField label="Initial Visibility Status" htmlFor="prp-pub">
                  <Select id="prp-pub" {...register('publishStatus')}>
                    <option value="draft">Draft (Internal Only)</option>
                    <option value="approved">Approved</option>
                    <option value="published">Published (Live Website)</option>
                  </Select>
                </FormField>
                <div className="md:col-span-2 flex items-center justify-between rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2.5">
                  <div>
                    <p className="text-[13px] font-medium text-[var(--pc-text)]">Owner Mandate Verified Active</p>
                    <p className="text-[12px] text-[var(--pc-text-muted)]">
                      Resale and rental listings require an active mandate before website publication.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={watchedMandate}
                    onChange={(e) => setValue('mandateActive', e.target.checked)}
                    aria-label="Owner Mandate Verified Active"
                  />
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <div className="grid gap-3 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-surface-muted)]/40 p-4 md:grid-cols-2">
                  <FormField label="Media Category" htmlFor="med-kind">
                    <Select
                      id="med-kind"
                      value={mediaKind}
                      onChange={(e) => setMediaKind(e.target.value as PropertyMediaKind)}
                    >
                      <option value="image">Gallery Photo</option>
                      <option value="panorama_360">360° Virtual Tour</option>
                      <option value="model_3d">3D Model (.glb / .gltf)</option>
                      <option value="floorplan_2d">Floor Plan (2D)</option>
                      <option value="floorplan_3d">Floor Plan (3D Cutaway)</option>
                      <option value="video">Video Walkthrough (.mp4)</option>
                    </Select>
                  </FormField>
                  <FormField label="Asset Title" htmlFor="med-title">
                    <Input
                      id="med-title"
                      value={mediaTitle}
                      onChange={(e) => setMediaTitle(e.target.value)}
                      placeholder="e.g. Marina Living 360° Panorama"
                    />
                  </FormField>
                  <FormField label="Attach Direct URL (or upload file to S3)" htmlFor="med-url">
                    <div className="flex gap-2">
                      <Input
                        id="med-url"
                        value={mediaUrl}
                        onChange={(e) => setMediaUrl(e.target.value)}
                        placeholder="/media/sample-panorama.png or https://..."
                      />
                      <Button type="button" variant="outline" onClick={addMediaUrl}>
                        Attach URL
                      </Button>
                    </div>
                  </FormField>
                  <FormField label="Direct S3 / MinIO Large File Upload">
                    <label className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[var(--pc-radius-input)] border border-dashed border-[var(--pc-primary)] bg-[var(--pc-surface)] px-3 text-xs font-medium text-[var(--pc-primary)] hover:bg-[var(--pc-primary-soft)]/30">
                      <UploadCloud className="h-4 w-4" />
                      <span>{uploadingMedia ? 'Uploading to S3...' : 'Choose File (.png, .glb, .pdf, .mp4)'}</span>
                      <input
                        type="file"
                        className="sr-only"
                        accept="image/*,video/*,.glb,.gltf,.pdf,.svg"
                        disabled={uploadingMedia}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleS3Upload(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </FormField>
                </div>

                {stagedMedia.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[var(--pc-text-secondary)]">
                      Staged Media Assets ({stagedMedia.length})
                    </p>
                    {stagedMedia.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-[4px] border border-[var(--pc-border)] px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Badge tone="primary">{MEDIA_KIND_LABELS[item.kind]}</Badge>
                          <span className="truncate font-medium text-[var(--pc-text)]">{item.title}</span>
                          <span className="truncate font-mono text-[11px] text-[var(--pc-text-muted)]">
                            {item.url}
                          </span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => setStagedMedia((prev) => prev.filter((x) => x.id !== item.id))}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--pc-text-muted)]">
                    No media files attached yet. Upload photos, 360° panoramas, 3D models, floor plans, or add them later from the Listings drawer.
                  </p>
                )}
              </div>
            ) : null}

            <div className="flex items-center justify-end gap-2 border-t border-[var(--pc-border)] pt-4">
              <Button variant="ghost" onClick={() => (step === 0 ? navigate('/properties/listings') : setStep(step - 1))}>
                {step === 0 ? 'Cancel' : 'Previous'}
              </Button>
              {step < STEPS.length - 1 ? (
                <Button size="lg" onClick={() => void handleNext()}>
                  Continue
                </Button>
              ) : (
                <Button type="submit" size="lg" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Save Property Listing'}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
