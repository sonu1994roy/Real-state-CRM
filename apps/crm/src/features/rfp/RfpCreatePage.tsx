import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  Textarea,
  useToast,
} from '@propcrm/ui';
import type { RfpCategory, RfpCriterionDto, RfpDocumentDto, RfpType } from '@propcrm/types';
import { ArrowLeft, Plus, Save, Trash2, UploadCloud } from 'lucide-react';
import { apiClient } from '../../state/appStore';
import { isLeasingCategory, RFP_CATEGORIES, RFP_TYPES } from './rfpUi';

export function RfpCreatePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushToast } = useToast();

  const templatesQ = useQuery({ queryKey: ['rfp-templates'], queryFn: () => apiClient.getRfpTemplates() });
  const templates = templatesQ.data ?? [];

  const [templateId, setTemplateId] = useState('');
  const [rfpType, setRfpType] = useState<RfpType>('RFP');
  const [category, setCategory] = useState<RfpCategory>('office_space');
  const [title, setTitle] = useState('');
  const [issuingOrg, setIssuingOrg] = useState('The Castle & Nest Properties LLC');
  const [contactName, setContactName] = useState('Vikramaditya Sen');
  const [contactEmail, setContactEmail] = useState('rfp@castlenest.ae');
  const [contactPhone, setContactPhone] = useState('+971 4 489 1100');
  const [summary, setSummary] = useState('');
  const [businessObjective, setBusinessObjective] = useState('');
  const [descriptionHtml, setDescriptionHtml] = useState(
    '<h3>Scope & Requirements</h3><p>Submit compliant options, commercial pricing breakdown, and availability timeline.</p>',
  );

  // Property Requirements
  const [propertyType, setPropertyType] = useState('Office');
  const [transactionType, setTransactionType] = useState('Lease');
  const [communitiesText, setCommunitiesText] = useState('DIFC, Business Bay');
  const [minAreaSqFt, setMinAreaSqFt] = useState('5000');
  const [maxAreaSqFt, setMaxAreaSqFt] = useState('12000');
  const [requiredUnits, setRequiredUnits] = useState('1');
  const [parkingCount, setParkingCount] = useState('12');
  const [leaseDurationMonths, setLeaseDurationMonths] = useState('36');
  const [fitOutAllowance, setFitOutAllowance] = useState('3 months rent-free');
  const [serviceChargePolicy, setServiceChargePolicy] = useState('Cap AED 35/sq.ft');
  const [depositTerms, setDepositTerms] = useState('5% security deposit');
  const [lockInMonths, setLockInMonths] = useState('24');
  const [paymentPlanTerms, setPaymentPlanTerms] = useState('60/40 construction linked');
  const [handoverTimeline, setHandoverTimeline] = useState('Q3 2027');
  const [specsNotes, setSpecsNotes] = useState('');

  // Commercial & Budget
  const [currency, setCurrency] = useState('AED');
  const [budgetCapMajor, setBudgetCapMajor] = useState('1800000');
  const [pricingFormat, setPricingFormat] = useState('AED per sq.ft per annum + itemised service charges');
  const [commissionTerms, setCommissionTerms] = useState('Standard 5% Year-1 Commercial');
  const [depositRequirements, setDepositRequirements] = useState('5% Unfitted / 10% Fitted');
  const [paymentTerms, setPaymentTerms] = useState('4 quarterly cheques');
  const [contractDurationMonths, setContractDurationMonths] = useState('36');

  // Timeline & Deadlines
  const [questionDeadline, setQuestionDeadline] = useState('2027-02-20');
  const [submissionDeadline, setSubmissionDeadline] = useState('2027-03-15');
  const [evaluationStartDate, setEvaluationStartDate] = useState('2027-03-18');
  const [expectedDecisionDate, setExpectedDecisionDate] = useState('2027-04-05');
  const [validityDays, setValidityDays] = useState('90');

  // Evaluation Criteria (must total 100%)
  const [criteria, setCriteria] = useState<RfpCriterionDto[]>([
    { key: 'suitability', label: 'Property Suitability & Specs', weight: 30 },
    { key: 'location', label: 'Location & Connectivity', weight: 20 },
    { key: 'commercials', label: 'Commercial Terms', weight: 25 },
    { key: 'experience', label: 'Landlord / Broker Experience', weight: 15 },
    { key: 'availability', label: 'Delivery / Availability', weight: 10 },
  ]);

  // Scope, Eligibility & S3 Documents
  const [scopeText, setScopeText] = useState(
    'Verified floor plates matching area range\nItemised rent, service charge & fit-out schedule\nRERA / Trakheesi compliance pack',
  );
  const [eligibilityText, setEligibilityText] = useState(
    'Active RERA / DLD Brokerage License or Landlord Title Deed\nMinimum 3 comparable transactions completed',
  );
  const [isPublicVisible, setIsPublicVisible] = useState(true);
  const [approvalRequired, setApprovalRequired] = useState(true);
  const [documents, setDocuments] = useState<RfpDocumentDto[]>([]);
  const [docVisibility, setDocVisibility] = useState<'public' | 'invited' | 'internal'>('public');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weight || 0), 0);
  const weightsValid = criteria.length > 0 && Math.abs(totalWeight - 100) <= 0.01;
  const showLeaseFields = isLeasingCategory(category, transactionType);

  function applyTemplate(tplId: string) {
    setTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    setRfpType(tpl.rfpType);
    setCategory(tpl.category);
    setApprovalRequired(tpl.approvalRequired);
    setValidityDays(String(tpl.defaultValidityDays));
    if (tpl.defaultCriteria.length > 0) {
      setCriteria(tpl.defaultCriteria.map((c) => ({ ...c })));
    }
    if (tpl.defaultSchema.showSaleFields) {
      setTransactionType('Sale');
    } else if (tpl.defaultSchema.showLeaseFields) {
      setTransactionType('Lease');
    } else if (tpl.defaultSchema.showManagementFields) {
      setTransactionType('Property Management');
    }
    pushToast({ title: `Applied template: ${tpl.name}`, tone: 'info' });
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingDoc(true);
    try {
      const added: RfpDocumentDto[] = [];
      for (const file of Array.from(files)) {
        const res = await apiClient.uploadMediaAssetFile(file, 'floorplan_2d');
        added.push({
          id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          category: docVisibility === 'internal' ? 'Internal Rubric' : 'RFP Attachment',
          url: res.url,
          visibility: docVisibility,
        });
      }
      setDocuments((prev) => [...prev, ...added]);
      pushToast({ title: `Uploaded ${added.length} document(s)`, tone: 'success' });
    } catch (err) {
      pushToast({ title: (err as Error).message || 'Upload failed', tone: 'error' });
    } finally {
      setUploadingDoc(false);
    }
  }

  const createM = useMutation({
    mutationFn: () => {
      if (!title.trim() || !summary.trim()) {
        throw new Error('Title and executive summary are required.');
      }
      if (!weightsValid) {
        throw new Error(`Evaluation criteria weights must sum to 100% (currently ${totalWeight}%).`);
      }
      if (questionDeadline && questionDeadline > submissionDeadline) {
        throw new Error('Question deadline must precede submission deadline.');
      }
      if (evaluationStartDate && evaluationStartDate < submissionDeadline) {
        throw new Error('Evaluation start date must be on or after submission deadline.');
      }
      return apiClient.createAdminRfp({
        rfpType,
        category,
        title: title.trim(),
        issuingOrg: issuingOrg.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        summary: summary.trim(),
        businessObjective: businessObjective.trim(),
        descriptionHtml,
        scopeItems: scopeText.split('\n').map((s) => s.trim()).filter(Boolean),
        eligibilityCriteria: eligibilityText.split('\n').map((s) => s.trim()).filter(Boolean),
        evaluationCriteria: criteria,
        propertyRequirements: {
          propertyType,
          transactionType,
          preferredCommunities: communitiesText.split(',').map((s) => s.trim()).filter(Boolean),
          minAreaSqFt: Number(minAreaSqFt) || undefined,
          maxAreaSqFt: Number(maxAreaSqFt) || undefined,
          requiredUnits: Number(requiredUnits) || undefined,
          parkingCount: Number(parkingCount) || undefined,
          leaseDurationMonths: showLeaseFields ? Number(leaseDurationMonths) || undefined : undefined,
          fitOutAllowance: showLeaseFields ? fitOutAllowance : undefined,
          serviceChargePolicy: showLeaseFields ? serviceChargePolicy : undefined,
          depositTerms: showLeaseFields ? depositTerms : undefined,
          lockInMonths: showLeaseFields ? Number(lockInMonths) || undefined : undefined,
          paymentPlanTerms: !showLeaseFields ? paymentPlanTerms : undefined,
          handoverTimeline: !showLeaseFields ? handoverTimeline : undefined,
          specsNotes: specsNotes.trim() || undefined,
        },
        commercialRequirements: {
          pricingFormat,
          commissionTerms,
          depositRequirements,
          paymentTerms,
          contractDurationMonths: Number(contractDurationMonths) || undefined,
        },
        documents,
        isPublicVisible,
        approvalRequired,
        templateId: templateId || null,
        currency,
        budgetCapMinor: budgetCapMajor ? Math.round(Number(budgetCapMajor) * 100) : undefined,
        questionDeadline: questionDeadline || null,
        submissionDeadline,
        evaluationStartDate: evaluationStartDate || null,
        expectedDecisionDate: expectedDecisionDate || null,
        validityDays: Number(validityDays) || 90,
      });
    },
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: ['admin-rfps'] });
      pushToast({ title: `Created ${created.code}`, tone: 'success' });
      navigate(`/rfps/${created.id}`);
    },
    onError: (err: Error) => pushToast({ title: err.message, tone: 'error' }),
  });

  return (
    <div className="mx-auto max-w-[1200px] space-y-4">
      <PageHeader
        title="Create Real Estate RFP"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/rfps')}>
              Cancel
            </Button>
            <Button
              size="lg"
              leftIcon={<Save className="h-4 w-4" />}
              disabled={createM.isPending}
              onClick={() => createM.mutate()}
            >
              {createM.isPending ? 'Saving...' : 'Save RFP Draft'}
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader>1. Template &amp; Basic Information</CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField label="Start from Template">
            <Select value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
              <option value="">Custom Blank RFP</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.rfpType})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Document Type" required>
            <Select value={rfpType} onChange={(e) => setRfpType(e.target.value as RfpType)}>
              {RFP_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Real Estate Category" required>
            <Select value={category} onChange={(e) => setCategory(e.target.value as RfpCategory)}>
              {RFP_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="RFP Title" required className="sm:col-span-2">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Grade-A DIFC Office Space Leasing (10,000 sq.ft.)"
            />
          </FormField>
          <FormField label="Issuing Organization" required>
            <Input value={issuingOrg} onChange={(e) => setIssuingOrg(e.target.value)} />
          </FormField>

          <FormField label="Contact Person">
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </FormField>
          <FormField label="Business Email">
            <Input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </FormField>
          <FormField label="Contact Number">
            <Input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          </FormField>

          <FormField label="Executive Summary" required className="sm:col-span-2">
            <Textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise statement of property need or vendor scope..."
            />
          </FormField>
          <FormField label="Business Objective">
            <Textarea
              rows={2}
              value={businessObjective}
              onChange={(e) => setBusinessObjective(e.target.value)}
              placeholder="Target business outcome..."
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <span>2. Property &amp; Functional Requirements</span>
          <Badge tone="info">{showLeaseFields ? 'Leasing Fields' : 'Sale / Investment Fields'}</Badge>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Property Type">
            <Select value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
              <option value="Office">Office</option>
              <option value="Retail">Retail</option>
              <option value="Warehouse">Warehouse / Industrial</option>
              <option value="Residential">Residential Portfolio</option>
              <option value="Land">Land / Plot</option>
              <option value="Mixed Use">Mixed Use</option>
            </Select>
          </FormField>
          <FormField label="Transaction Type">
            <Select value={transactionType} onChange={(e) => setTransactionType(e.target.value)}>
              <option value="Lease">Lease</option>
              <option value="Rent">Rent</option>
              <option value="Sale">Sale</option>
              <option value="Investment">Investment</option>
              <option value="Property Management">Property Management</option>
            </Select>
          </FormField>
          <FormField label="Preferred Communities" className="lg:col-span-2">
            <Input value={communitiesText} onChange={(e) => setCommunitiesText(e.target.value)} />
          </FormField>

          <FormField label="Min Area (sq.ft)">
            <Input type="number" value={minAreaSqFt} onChange={(e) => setMinAreaSqFt(e.target.value)} />
          </FormField>
          <FormField label="Max Area (sq.ft)">
            <Input type="number" value={maxAreaSqFt} onChange={(e) => setMaxAreaSqFt(e.target.value)} />
          </FormField>
          <FormField label="Required Units">
            <Input type="number" value={requiredUnits} onChange={(e) => setRequiredUnits(e.target.value)} />
          </FormField>
          <FormField label="Parking Bays">
            <Input type="number" value={parkingCount} onChange={(e) => setParkingCount(e.target.value)} />
          </FormField>

          {showLeaseFields ? (
            <>
              <FormField label="Lease Duration (Months)">
                <Input type="number" value={leaseDurationMonths} onChange={(e) => setLeaseDurationMonths(e.target.value)} />
              </FormField>
              <FormField label="Lock-In Period (Months)">
                <Input type="number" value={lockInMonths} onChange={(e) => setLockInMonths(e.target.value)} />
              </FormField>
              <FormField label="Fit-Out Allowance">
                <Input value={fitOutAllowance} onChange={(e) => setFitOutAllowance(e.target.value)} />
              </FormField>
              <FormField label="Service Charge Policy">
                <Input value={serviceChargePolicy} onChange={(e) => setServiceChargePolicy(e.target.value)} />
              </FormField>
              <FormField label="Property Deposit Terms">
                <Input value={depositTerms} onChange={(e) => setDepositTerms(e.target.value)} />
              </FormField>
            </>
          ) : (
            <>
              <FormField label="Payment Plan Expectations" className="sm:col-span-2">
                <Input value={paymentPlanTerms} onChange={(e) => setPaymentPlanTerms(e.target.value)} />
              </FormField>
              <FormField label="Handover / Completion Target" className="sm:col-span-2">
                <Input value={handoverTimeline} onChange={(e) => setHandoverTimeline(e.target.value)} />
              </FormField>
            </>
          )}

          <FormField label="Technical Specifications / MEP / Power" className="sm:col-span-2 lg:col-span-4">
            <Textarea rows={2} value={specsNotes} onChange={(e) => setSpecsNotes(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>3. Commercial Terms &amp; Budget</CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Currency">
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="AED">AED</option>
                <option value="INR">INR</option>
                <option value="USD">USD</option>
              </Select>
            </FormField>
            <FormField label="Budget Cap (Major)">
              <Input type="number" value={budgetCapMajor} onChange={(e) => setBudgetCapMajor(e.target.value)} />
            </FormField>
            <FormField label="Pricing Format" className="sm:col-span-2">
              <Input value={pricingFormat} onChange={(e) => setPricingFormat(e.target.value)} />
            </FormField>
            <FormField label="Commission / Fee Structure">
              <Input value={commissionTerms} onChange={(e) => setCommissionTerms(e.target.value)} />
            </FormField>
            <FormField label="Security Deposit Terms">
              <Input value={depositRequirements} onChange={(e) => setDepositRequirements(e.target.value)} />
            </FormField>
            <FormField label="Payment Terms">
              <Input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} />
            </FormField>
            <FormField label="Contract Duration (Months)">
              <Input type="number" value={contractDurationMonths} onChange={(e) => setContractDurationMonths(e.target.value)} />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>4. Timeline &amp; Governance Controls</CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <FormField label="Vendor Q&A Deadline">
              <Input type="date" value={questionDeadline} onChange={(e) => setQuestionDeadline(e.target.value)} />
            </FormField>
            <FormField label="Proposal Submission Deadline" required>
              <Input type="date" value={submissionDeadline} onChange={(e) => setSubmissionDeadline(e.target.value)} />
            </FormField>
            <FormField label="Evaluation Start Date">
              <Input type="date" value={evaluationStartDate} onChange={(e) => setEvaluationStartDate(e.target.value)} />
            </FormField>
            <FormField label="Expected Decision Date">
              <Input type="date" value={expectedDecisionDate} onChange={(e) => setExpectedDecisionDate(e.target.value)} />
            </FormField>
            <FormField label="Proposal Validity (Days)">
              <Input type="number" value={validityDays} onChange={(e) => setValidityDays(e.target.value)} />
            </FormField>
            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={approvalRequired} onChange={(e) => setApprovalRequired(e.target.checked)} />
                Require manager approval before publishing
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={isPublicVisible} onChange={(e) => setIsPublicVisible(e.target.checked)} />
                List on public portal once published
              </label>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <span>5. Weighted Evaluation Criteria</span>
          <div className="flex items-center gap-2">
            <Badge tone={weightsValid ? 'success' : 'danger'}>
              Total Weight: {totalWeight}% {weightsValid ? '(Valid)' : '(Must equal 100%)'}
            </Badge>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
              onClick={() =>
                setCriteria((prev) => [
                  ...prev,
                  { key: `crit_${Date.now().toString().slice(-4)}`, label: 'Custom Criterion', weight: 0 },
                ])
              }
            >
              Add Criterion
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {criteria.map((c, idx) => (
            <div key={c.key + idx} className="grid items-center gap-2 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <Input
                  value={c.key}
                  onChange={(e) =>
                    setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, key: e.target.value } : x)))
                  }
                  placeholder="criterion_key"
                />
              </div>
              <div className="sm:col-span-5">
                <Input
                  value={c.label}
                  onChange={(e) =>
                    setCriteria((prev) => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                  }
                  placeholder="Criterion Label"
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  type="number"
                  value={String(c.weight)}
                  onChange={(e) =>
                    setCriteria((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, weight: Number(e.target.value) || 0 } : x)),
                    )
                  }
                />
              </div>
              <div className="flex justify-end sm:col-span-1">
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label="Remove criterion"
                  onClick={() => setCriteria((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>6. Scope, Eligibility &amp; S3 Attachments</CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-2">
          <FormField label="Scope Deliverables (1 per line)">
            <Textarea rows={4} value={scopeText} onChange={(e) => setScopeText(e.target.value)} />
          </FormField>
          <FormField label="Eligibility Criteria (1 per line)">
            <Textarea rows={4} value={eligibilityText} onChange={(e) => setEligibilityText(e.target.value)} />
          </FormField>
          <FormField label="Detailed Description HTML" className="lg:col-span-2">
            <Textarea rows={3} value={descriptionHtml} onChange={(e) => setDescriptionHtml(e.target.value)} />
          </FormField>

          <div className="rounded-md border border-[var(--pc-border)] bg-[var(--pc-surface-muted)] p-3 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Document visibility"
                  value={docVisibility}
                  onChange={(e) => setDocVisibility(e.target.value as typeof docVisibility)}
                  className="w-44"
                >
                  <option value="public">Visibility: Public</option>
                  <option value="invited">Visibility: Invited Only</option>
                  <option value="internal">Visibility: Internal Only</option>
                </Select>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--pc-border)] bg-[var(--pc-surface)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--pc-bg)]">
                  <UploadCloud className="h-4 w-4" />
                  {uploadingDoc ? 'Uploading...' : 'Attach RFP Pack / Floor Plan'}
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => void handleFileUpload(e.target.files)}
                  />
                </label>
              </div>
              <span className="text-xs text-[var(--pc-text-muted)]">{documents.length} attachment(s)</span>
            </div>
            {documents.length > 0 && (
              <div className="mt-2 space-y-1">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between rounded border border-[var(--pc-border)] bg-[var(--pc-surface)] px-2.5 py-1.5 text-xs">
                    <span className="truncate font-medium">{doc.name}</span>
                    <div className="flex items-center gap-2">
                      <Badge tone={doc.visibility === 'internal' ? 'warning' : 'neutral'}>{doc.visibility}</Badge>
                      <button
                        type="button"
                        onClick={() => setDocuments((prev) => prev.filter((d) => d.id !== doc.id))}
                        className="text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
