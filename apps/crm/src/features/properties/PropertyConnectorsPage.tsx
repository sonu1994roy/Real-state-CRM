import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UaeSource } from '@propcrm/types';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  DataTable,
  FormField,
  PageHeader,
  StatCard,
  Textarea,
  useToast,
} from '@propcrm/ui';
import { RefreshCw, Upload } from 'lucide-react';
import { apiClient } from '../../state/appStore';

export function PropertyConnectorsPage() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const [csvText, setCsvText] = useState(
    'title,city,locality,transaction,variant,areaSqFt,priceMajor,currency,reraNumber\nPalm Crescent 3BR Sea Penthouse,Dubai,Palm Jumeirah,Sale,resale,2980,8200000,AED,Trakheesi #71195510',
  );

  const inventoryQ = useQuery({
    queryKey: ['uae-inventory'],
    queryFn: () => (apiClient.uae ? apiClient.uae.inventory(1) : Promise.resolve(null)),
  });

  const syncM = useMutation({
    mutationFn: (code: string) => {
      if (!apiClient.uae) throw new Error('UAE feed service unavailable');
      return apiClient.uae.pullSourceFeed(code, { provider: 'property_finder' });
    },
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['crm-listings'] });
      void qc.invalidateQueries({ queryKey: ['uae-inventory'] });
      pushToast({
        title: `Synced ${res?.processed ?? 0} inventory records (${res?.provider ?? 'feed'})`,
        description: 'Duplicate checks and availability rules executed on backend.',
        tone: 'success',
      });
    },
  });

  const importM = useMutation({
    mutationFn: () => {
      const lines = csvText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const rows = lines.slice(1).map((line) => {
        const [title, city, locality, transaction, variant, areaSqFt, priceMajor, currency, reraNumber] =
          line.split(',').map((s) => s.trim());
        return {
          title: title || 'Imported Unit',
          city: city || 'Dubai',
          locality: locality || 'Dubai Marina',
          transaction: (transaction as 'Sale' | 'Rent' | 'Lease') || 'Sale',
          variant: (variant as 'resale' | 'builder_unit' | 'rental' | 'commercial' | 'land') || 'resale',
          areaSqFt: Number(areaSqFt) || 1200,
          priceMajor: Number(priceMajor) || 1500000,
          currency: currency || 'AED',
          reraNumber: reraNumber || undefined,
        };
      });
      return apiClient.bulkImportProperties(rows);
    },
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['crm-listings'] });
      pushToast({
        title: `Bulk imported ${res.imported} listings into Central Inventory`,
        description: 'Imported items start as draft awaiting verification approval.',
        tone: 'success',
      });
    },
  });

  const sources: UaeSource[] = inventoryQ.data?.sources ?? [
    {
      id: 'src_pf_ae',
      code: 'property-finder-dxb',
      name: 'Property Finder Authorised Feed',
      kind: 'provider',
      termsRef: 'PF-UAE-8812',
      disabledAt: null,
      lastSyncAt: '2026-12-28T08:00:00.000Z',
    },
    {
      id: 'src_emaar_dev',
      code: 'emaar-feed',
      name: 'Master Developer Release Feed',
      kind: 'developer',
      termsRef: 'DLD-DEV-2026-CN01',
      disabledAt: null,
      lastSyncAt: '2026-12-28T07:30:00.000Z',
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory Provider Feeds"
        actions={
          <Button
            size="lg"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            disabled={syncM.isPending || sources.length === 0}
            onClick={() => syncM.mutate(sources[0]!.code)}
          >
            {syncM.isPending ? 'Syncing...' : 'Sync Primary Feed'}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Connected Inventory Feeds" value={String(sources.length)} trend="positive" delta="Developer & portal feeds" />
        <StatCard label="Verification Gate" value="Strict Approval" trend="neutral" delta="Duplicates auto-flagged" />
        <StatCard label="Target Markets" value="AE · IN · Global" trend="positive" delta="Multi-currency sync" />
      </div>

      <DataTable<UaeSource>
        caption="Developer & Commercial Listing Portal Connectors"
        data={sources}
        rowKey={(s) => s.id}
        columns={[
          { key: 'name', header: 'Feed / Provider', width: 240, render: (s) => <span className="font-medium">{s.name}</span> },
          { key: 'kind', header: 'Type', width: 120, render: (s) => <Badge tone="neutral">{s.kind}</Badge> },
          { key: 'terms', header: 'Agreement Ref', width: 150, render: (s) => s.termsRef },
          {
            key: 'status',
            header: 'Status',
            width: 100,
            render: (s) => <Badge tone={s.disabledAt ? 'warning' : 'success'}>{s.disabledAt ? 'Paused' : 'Active'}</Badge>,
          },
          {
            key: 'act',
            header: 'Run Sync',
            width: 120,
            align: 'right',
            render: (s) => (
              <Button size="sm" variant="outline" onClick={() => syncM.mutate(s.code)}>
                Pull Now
              </Button>
            ),
          },
        ]}
      />

      <Card>
        <CardHeader>
          <h2 className="text-[15px] font-semibold">CSV Bulk Property Import (Draft Verification Queue)</h2>
          <Badge tone="neutral">Duplicate & RERA Guarded</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <FormField label="Paste CSV rows (header required)">
            <Textarea rows={4} className="font-mono text-[12px]" value={csvText} onChange={(e) => setCsvText(e.target.value)} />
          </FormField>
          <Button
            leftIcon={<Upload className="h-4 w-4" />}
            disabled={importM.isPending}
            onClick={() => importM.mutate()}
          >
            {importM.isPending ? 'Importing...' : 'Import Into Central Inventory'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
