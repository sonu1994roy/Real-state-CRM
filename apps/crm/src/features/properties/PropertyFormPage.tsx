import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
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
import { apiClient } from '../../state/appStore';

const propertySchema = z.object({
  type: z.enum(['builder_unit', 'resale', 'rental', 'commercial', 'land']),
  title: z.string().trim().min(3, 'Property title is required'),
  configuration: z.string().trim().min(2, 'Configuration is required'),
  city: z.string().trim().min(2, 'City is required'),
  locality: z.string().trim().min(2, 'Locality is required'),
  areaSqFt: z.coerce.number().min(100, 'Minimum 100 sq.ft. required'),
  priceMajor: z.coerce.number().min(1000, 'Enter valid price or monthly rent'),
  ownerName: z.string().trim().min(2, 'Owner name required'),
  mandateActive: z.boolean(),
});

type PropertyFormValues = z.infer<typeof propertySchema>;

const STEPS = [
  { id: 'category', label: 'Category & Specs' },
  { id: 'location', label: 'Location & Area' },
  { id: 'pricing', label: 'Pricing & Mandate' },
];

export function PropertyFormPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [step, setStep] = useState(0);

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
      type: 'resale',
      title: '',
      configuration: '3 BHK',
      city: 'Mumbai',
      locality: 'Bandra West',
      areaSqFt: 1450,
      priceMajor: 42000000,
      ownerName: 'Dr. Arvind Ghosh',
      mandateActive: true,
    },
  });

  const watchedType = watch('type');
  const watchedMandate = watch('mandateActive');

  const handleNext = async () => {
    const fieldsByStep: Record<number, (keyof PropertyFormValues)[]> = {
      0: ['type', 'title', 'configuration'],
      1: ['city', 'locality', 'areaSqFt'],
    };
    const ok = await trigger(fieldsByStep[step]);
    if (ok) setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const onSubmit = async (values: PropertyFormValues) => {
    await apiClient.createListing({
      title: values.title.trim(),
      type: values.type as PropertyListingRecord['type'],
      transaction: values.type === 'rental' ? 'Rent' : 'Sale',
      city: values.city.trim(),
      locality: values.locality.trim(),
      configuration: values.configuration.trim(),
      areaSqFt: values.areaSqFt,
      priceMinor: Math.round(values.priceMajor * 100),
      mandateStatus:
        values.type === 'builder_unit' ? 'not_required' : values.mandateActive ? 'active' : 'expired',
      verified: values.mandateActive,
      publishStatus: 'draft',
      ownerName: values.ownerName.trim(),
    });
    await queryClient.invalidateQueries({ queryKey: ['listings'] });
    pushToast({ title: 'Approved property saved to draft inventory', tone: 'success' });
    navigate('/properties/listings');
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-4">
      <PageHeader
        breadcrumb="Properties · Listings / New"
        title="Add Property Listing"
        subtitle="Multi-step property intake enforcing category specifications, mandate status, and RERA compliance."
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
                <FormField label="Listing Type" htmlFor="prp-type" required error={errors.type?.message}>
                  <Select id="prp-type" {...register('type')}>
                    <option value="resale">Resale</option>
                    <option value="rental">Rental</option>
                    <option value="builder_unit">Builder Unit</option>
                    <option value="commercial">Commercial</option>
                    <option value="land">Land / Plot</option>
                  </Select>
                </FormField>
                <FormField
                  label="Configuration / Unit Type"
                  htmlFor="prp-config"
                  required
                  error={errors.configuration?.message}
                >
                  <Input
                    id="prp-config"
                    placeholder="e.g. 3 BHK / Grade-A Floor"
                    {...register('configuration')}
                  />
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="Property Title" htmlFor="prp-title" required error={errors.title?.message}>
                    <Input
                      id="prp-title"
                      placeholder="e.g. Bandra Carter Road Sea-View 3 BHK"
                      {...register('title')}
                    />
                  </FormField>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="City" htmlFor="prp-city" required error={errors.city?.message}>
                  <Input id="prp-city" {...register('city')} />
                </FormField>
                <FormField label="Locality" htmlFor="prp-loc" required error={errors.locality?.message}>
                  <Input id="prp-loc" {...register('locality')} />
                </FormField>
                <FormField
                  label="Carpet / Plot Area (sq.ft.)"
                  htmlFor="prp-area"
                  required
                  error={errors.areaSqFt?.message}
                >
                  <Input id="prp-area" type="number" {...register('areaSqFt')} />
                </FormField>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <FormField
                  label={watchedType === 'rental' ? 'Monthly Rent (INR)' : 'Sale Price (INR)'}
                  htmlFor="prp-price"
                  required
                  error={errors.priceMajor?.message}
                >
                  <Input id="prp-price" type="number" {...register('priceMajor')} />
                </FormField>
                <FormField
                  label="Property Owner / Seller Name"
                  htmlFor="prp-owner"
                  required
                  error={errors.ownerName?.message}
                >
                  <Input id="prp-owner" {...register('ownerName')} />
                </FormField>
                <div className="md:col-span-2 flex items-center justify-between rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-3 py-2.5">
                  <div>
                    <p className="text-[13px] font-medium text-[var(--pc-text)]">Owner Mandate Verified Active</p>
                    <p className="text-[12px] text-[var(--pc-text-muted)]">
                      Resale and rental listings require an active mandate to publish on the public portal.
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
                  {isSubmitting ? 'Saving...' : 'Save Listing'}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
