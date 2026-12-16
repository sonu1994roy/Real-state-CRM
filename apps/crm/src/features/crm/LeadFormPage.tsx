import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
import type { CrmLeadRecord } from '@propcrm/api-client';
import { ArrowLeft } from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function LeadFormPage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const leadsQuery = useQuery({ queryKey: ['leads'], queryFn: () => apiClient.getLeads() });
  const usersQuery = useQuery({ queryKey: ['users'], queryFn: () => apiClient.getUsers() });
  const existing = id ? (leadsQuery.data ?? []).find((l) => l.id === id) : undefined;
  const advisors = (usersQuery.data ?? []).filter((u) => u.active);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('India');
  const [source, setSource] = useState('Website');
  const [pipeline, setPipeline] = useState<CrmLeadRecord['pipeline']>('builder_sale');
  const [projectName, setProjectName] = useState('Horizon Reserve Worli');
  const [unitType, setUnitType] = useState('3 BHK');
  const [budgetMajor, setBudgetMajor] = useState(25000000);
  const [buyingTimeline, setBuyingTimeline] = useState('1-3 months');
  const [ownerName, setOwnerName] = useState('Priya Nair');
  const [consentAccepted, setConsentAccepted] = useState(true);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      setPhone(existing.phone);
      setEmail(existing.email);
      setCountry(existing.country);
      setSource(existing.source);
      setPipeline(existing.pipeline);
      setProjectName(existing.projectName);
      setUnitType(existing.unitType);
      setBudgetMajor(Math.round(existing.budgetMinor / 100));
      setBuyingTimeline(existing.buyingTimeline);
      setOwnerName(existing.ownerName);
    }
  }, [existing]);

  const handleNext = () => {
    setStepError(null);
    if (step === 0) {
      if (name.trim().length < 2 || phone.trim().length < 8) {
        setStepError('Enter full name and valid phone number to continue.');
        return;
      }
      setStep(1);
      return;
    }
    if (step === 1) {
      if (projectName.trim().length < 2 || budgetMajor < 1000) {
        setStepError('Select a target project/property and budget.');
        return;
      }
      setStep(2);
    }
  };

  const handleSave = async () => {
    if (!consentAccepted) {
      setStepError('DPDP contact consent must be confirmed.');
      return;
    }
    const budgetMinor = Math.round(budgetMajor * 100);
    const isNri = country !== 'India' || !phone.startsWith('+91');

    if (existing) {
      await apiClient.updateLead(existing.id, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || existing.email,
        country,
        source,
        pipeline,
        projectName: projectName.trim(),
        unitType,
        budgetMinor,
        buyingTimeline,
        ownerName,
        isNri,
      });
      await queryClient.invalidateQueries({ queryKey: ['leads'] });
      pushToast({ title: `Updated ${name.trim()}`, tone: 'success' });
      navigate(`/crm/leads/${existing.id}`);
      return;
    }

    const created = await apiClient.createLead({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || 'buyer@propcrm.demo',
      source,
      pipeline,
      projectName: projectName.trim(),
      unitType,
      budgetMinor,
      buyingTimeline,
      country,
      isNri,
      ownerName,
    });
    await queryClient.invalidateQueries({ queryKey: ['leads'] });
    pushToast({ title: `Lead ${created.name} created & assigned`, tone: 'success' });
    navigate(`/crm/leads/${created.id}`);
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-4">
      <PageHeader
        breadcrumb={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => navigate('/crm/leads')}
              className="text-[var(--pc-primary)] hover:underline cursor-pointer"
            >
              Leads
            </button>
            <span>/</span>
            <span>{existing ? `Edit ${existing.name}` : 'Multi-Step Intake'}</span>
          </div>
        }
        title={existing ? `Edit Lead — ${existing.name}` : 'New Lead Multi-Step Intake'}
        subtitle="Structured capture with attribution, budget qualification, advisor routing, and DPDP consent."
        actions={
          <Button
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            onClick={() => navigate('/crm/leads')}
          >
            Back to Leads
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <Stepper
            currentStepIndex={step}
            steps={[
              { id: '1', label: 'Contact & Attribution' },
              { id: '2', label: 'Property & Budget' },
              { id: '3', label: 'Assignment & Consent' },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-[15px] leading-5 font-semibold">
            {step === 0
              ? 'Step 1 · Contact Identity & Source'
              : step === 1
                ? 'Step 2 · Property Requirements & Budget'
                : 'Step 3 · Advisor Routing & Compliance'}
          </h2>
        </CardHeader>
        <CardContent className="space-y-4 p-4">
          {stepError ? (
            <p role="alert" className="text-[12px] leading-4 font-medium text-[var(--pc-danger)]">
              {stepError}
            </p>
          ) : null}

          {step === 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Full Name" htmlFor="lf-name" required>
                <Input id="lf-name" value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label="Phone / WhatsApp" htmlFor="lf-phone" required>
                <Input id="lf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </FormField>
              <FormField label="Email Address" htmlFor="lf-email">
                <Input id="lf-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </FormField>
              <FormField label="Country of Residence" htmlFor="lf-country">
                <Select id="lf-country" value={country} onChange={(e) => setCountry(e.target.value)}>
                  <option value="India">India</option>
                  <option value="UAE">UAE (NRI)</option>
                  <option value="Singapore">Singapore (NRI)</option>
                  <option value="United Kingdom">UK (NRI)</option>
                  <option value="USA">USA (NRI)</option>
                </Select>
              </FormField>
              <FormField label="Lead Source" htmlFor="lf-source" required>
                <Select id="lf-source" value={source} onChange={(e) => setSource(e.target.value)}>
                  <option value="Website">Website</option>
                  <option value="Meta Ads">Meta Ads</option>
                  <option value="Google Ads">Google Ads</option>
                  <option value="Channel Partner">Channel Partner</option>
                  <option value="99acres">99acres</option>
                  <option value="Walk-in">Walk-in</option>
                </Select>
              </FormField>
              <FormField label="Pipeline Type" htmlFor="lf-pipe" required>
                <Select
                  id="lf-pipe"
                  value={pipeline}
                  onChange={(e) => setPipeline(e.target.value as CrmLeadRecord['pipeline'])}
                >
                  <option value="builder_sale">Builder New Launch</option>
                  <option value="resale_buyer">Resale Buyer</option>
                  <option value="rental">Rental Tenant</option>
                  <option value="commercial">Commercial Leasing / Sale</option>
                  <option value="seller_owner">Owner Seller</option>
                </Select>
              </FormField>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-4 md:grid-cols-2">
              <FormField label="Preferred Project / Locality" htmlFor="lf-proj" required>
                <Input id="lf-proj" value={projectName} onChange={(e) => setProjectName(e.target.value)} />
              </FormField>
              <FormField label="Configuration / Unit Type" htmlFor="lf-unit" required>
                <Select id="lf-unit" value={unitType} onChange={(e) => setUnitType(e.target.value)}>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="Sky Villa">Sky Villa</option>
                  <option value="Grade-A Office">Grade-A Office</option>
                  <option value="NA Plot">NA Plot</option>
                </Select>
              </FormField>
              <FormField label="Budget (₹ INR)" htmlFor="lf-budget" required>
                <Input
                  id="lf-budget"
                  type="number"
                  value={budgetMajor}
                  onChange={(e) => setBudgetMajor(Number(e.target.value))}
                />
              </FormField>
              <FormField label="Buying Timeline" htmlFor="lf-timeline">
                <Select
                  id="lf-timeline"
                  value={buyingTimeline}
                  onChange={(e) => setBuyingTimeline(e.target.value)}
                >
                  <option value="Immediate">Immediate (&lt; 30 days)</option>
                  <option value="1-3 months">1–3 months</option>
                  <option value="3-6 months">3–6 months</option>
                  <option value="6+ months">6+ months</option>
                </Select>
              </FormField>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <FormField label="Assigned Sales Advisor" htmlFor="lf-owner" required>
                  <Select id="lf-owner" value={ownerName} onChange={(e) => setOwnerName(e.target.value)}>
                    {(advisors.length > 0
                      ? advisors
                      : [{ id: '1', name: 'Priya Nair', role: 'Manager' }]
                    ).map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <label className="flex items-center gap-2 rounded-[6px] border border-[var(--pc-border)] bg-[var(--pc-bg)] p-3 text-[13px] leading-[18px]">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                />
                <span>Confirm buyer DPDP Act communication consent &amp; SLA timer initialization</span>
              </label>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2 border-t border-[var(--pc-border)] pt-4">
            <Button variant="ghost" onClick={() => navigate('/crm/leads')}>
              Cancel
            </Button>
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                Back
              </Button>
            ) : null}
            {step < 2 ? (
              <Button size="lg" onClick={handleNext}>
                Continue
              </Button>
            ) : (
              <Button size="lg" onClick={() => void handleSave()}>
                {existing ? 'Save Changes' : 'Create & Assign Lead'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
