import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CrmTextLink,
  DataTable,
  Drawer,
  FileUploader,
  FormField,
  Input,
  Modal,
  PUBLISH_STATUS_META,
  PageHeader,
  Select,
  StatCard,
  Stepper,
  Switch,
  TruncatedTextCell,
  useToast,
  type UploadedFileItem,
} from '@propcrm/ui';
import type {
  BlogFaqRecord,
  FormSubmissionRecord,
  MediaAssetRecord,
  SeoRedirectRecord,
  WebsiteMenuRecord,
  WebsitePageRecord,
} from '@propcrm/api-client';
import type { PublicHomepageSectionConfigDto, PublishStatus } from '@propcrm/types';
import { ArrowDown, ArrowUp, Download, Eye, Layers, Plus, Sparkles, Star, TrendingUp } from 'lucide-react';
import { apiClient, useAppStore } from '../../state/appStore';
import { exportToCsv } from '../../components/CrmHelpers';

export function WebsiteDashboardPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const pagesQuery = useQuery({ queryKey: ['web-pages'], queryFn: () => apiClient.getWebsitePages() });
  const formsQuery = useQuery({ queryKey: ['web-forms'], queryFn: () => apiClient.getFormSubmissions() });
  const portalQuery = useQuery({
    queryKey: ['public-portal-bundle-cms'],
    queryFn: () => apiClient.getPublicPortalContent(),
  });

  const sections: PublicHomepageSectionConfigDto[] =
    portalQuery.data?.homepageSections ?? [];
  const listings = portalQuery.data?.listings ?? [];

  const moveSection = async (index: number, delta: -1 | 1) => {
    const next = [...sections];
    const swapIdx = index + delta;
    if (swapIdx < 0 || swapIdx >= next.length) return;
    const itemA = next[index]!;
    const itemB = next[swapIdx]!;
    next[index] = { ...itemB, order: index + 1 };
    next[swapIdx] = { ...itemA, order: swapIdx + 1 };
    await apiClient.saveHomepageSections(next);
    await queryClient.invalidateQueries({ queryKey: ['public-portal-bundle-cms'] });
    pushToast({ title: `Reordered "${itemA.title}" on live homepage`, tone: 'success' });
  };

  const toggleSectionVisibility = async (sectionId: string, visible: boolean) => {
    const next = sections.map((s) => (s.id === sectionId ? { ...s, visible } : s));
    await apiClient.saveHomepageSections(next);
    await queryClient.invalidateQueries({ queryKey: ['public-portal-bundle-cms'] });
    pushToast({ title: `Homepage section ${visible ? 'shown' : 'hidden'}`, tone: 'info' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Website CMS Overview & Homepage Control"
        subtitle="Configure homepage section ordering, Featured & Trending listings, and approval-gated ISR publishing."
        actions={
          <Button
            size="lg"
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={async () => {
              await queryClient.invalidateQueries({ queryKey: ['public-portal-bundle-cms'] });
              pushToast({ title: 'Homepage CMS cache synced with Next.js public portal', tone: 'success' });
            }}
          >
            Sync Live Website
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Published Pages"
          value={String((pagesQuery.data ?? []).filter((p) => p.status === 'published').length)}
          delta="Live on Next.js portal"
        />
        <StatCard
          label="Active Sections"
          value={String(sections.filter((s) => s.visible).length)}
          delta="CMS Homepage layout"
        />
        <StatCard
          label="Website Enquiries"
          value={String((formsQuery.data ?? []).length)}
          delta="DPDP consent captured"
        />
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-bold">CMS Lifecycle Workflow</h2>
        </CardHeader>
        <CardContent>
          <Stepper
            currentStepIndex={3}
            steps={[
              { id: 'draft', label: 'Draft' },
              { id: 'preview', label: 'Signed Preview' },
              { id: 'approve', label: 'Approval Gate' },
              { id: 'publish', label: 'Published + ISR' },
            ]}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-base font-bold">Homepage Section Visibility &amp; Ordering</h2>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="flex items-center justify-between gap-2 rounded border border-[var(--pc-border)] px-3 py-2"
              >
                <div>
                  <p className="font-semibold text-[var(--pc-text)]">
                    {idx + 1}. {sec.title}
                  </p>
                  <p className="text-[var(--pc-text-muted)]">Key: {sec.key}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Move ${sec.title} up`}
                    disabled={idx === 0}
                    onClick={() => void moveSection(idx, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Move ${sec.title} down`}
                    disabled={idx === sections.length - 1}
                    onClick={() => void moveSection(idx, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Switch
                    checked={sec.visible}
                    label={`Show ${sec.title}`}
                    onChange={(val) => void toggleSectionVisibility(sec.id, val)}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-bold">Featured &amp; Trending Property Scheduler</h2>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {listings.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--pc-border)] px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--pc-text)]">{item.title}</p>
                  <p className="text-[var(--pc-text-muted)]">
                    {item.locality}, {item.city} · {item.transaction}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant={item.isFeatured ? 'primary' : 'outline'}
                    leftIcon={<Star className="h-3 w-3" />}
                    onClick={async () => {
                      await apiClient.setPublicListingPromotion(item.id, {
                        isFeatured: !item.isFeatured,
                      });
                      await queryClient.invalidateQueries({ queryKey: ['public-portal-bundle-cms'] });
                      pushToast({ title: 'Updated Featured placement', tone: 'success' });
                    }}
                  >
                    Featured
                  </Button>
                  <Button
                    size="sm"
                    variant={item.isTrending ? 'primary' : 'outline'}
                    leftIcon={<TrendingUp className="h-3 w-3" />}
                    onClick={async () => {
                      await apiClient.setPublicListingPromotion(item.id, {
                        isTrending: !item.isTrending,
                      });
                      await queryClient.invalidateQueries({ queryKey: ['public-portal-bundle-cms'] });
                      pushToast({ title: 'Updated Trending flag', tone: 'success' });
                    }}
                  >
                    Trending
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function WebsitePagesBuilderPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const persona = useAppStore((s) => s.demoPersona);
  const query = useQuery({ queryKey: ['web-pages'], queryFn: () => apiClient.getWebsitePages() });
  const [selectedPage, setSelectedPage] = useState<WebsitePageRecord | null>(null);

  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSlug, setNewSlug] = useState('/landing-luxury-2026');

  const handlePublishOrApprove = async (page: WebsitePageRecord) => {
    const canPublishDirect = persona === 'admin' || persona === 'manager';
    const nextStatus: PublishStatus = canPublishDirect ? 'published' : 'in_review';
    await apiClient.saveWebsitePage({
      ...page,
      status: nextStatus,
      version: page.version + 1,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    await queryClient.invalidateQueries({ queryKey: ['web-pages'] });
    setSelectedPage(null);
    pushToast({
      title: canPublishDirect
        ? `Published ${page.title} (v${page.version + 1}) & triggered ISR`
        : 'Submitted for Manager/Admin Approval (editors cannot publish directly)',
      tone: canPublishDirect ? 'success' : 'info',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Page Builder & Typed Sections"
        subtitle="Manage homepage and landing page blocks with signed preview URLs, approval workflow, and version rollback."
        actions={
          <Button size="lg" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>
            New Page
          </Button>
        }
      />

      <DataTable<WebsitePageRecord>
        caption="Website pages"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(p) => p.id}
        rowHeightMode="twoLine"
        onRowClick={(p) => setSelectedPage(p)}
        rowActions={{
          view: (p) => setSelectedPage(p),
        }}
        columns={[
          {
            key: 'title',
            header: 'Page',
            width: 240,
            render: (p) => (
              <div className="min-w-0">
                <CrmTextLink onClick={() => setSelectedPage(p)}>{p.title}</CrmTextLink>
                <p className="truncate font-mono text-[12px] leading-[16px] text-[var(--pc-text-muted)]">{p.slug}</p>
              </div>
            ),
          },
          { key: 'sections', header: 'Sections', width: 95, align: 'right', render: (p) => <span className="tabular-nums">{p.sections.length}</span> },
          { key: 'ver', header: 'Version', width: 90, align: 'right', render: (p) => <span className="tabular-nums">v{p.version}</span> },
          { key: 'by', header: 'Updated By', width: 190, render: (p) => `${p.updatedBy} (${p.updatedAt})` },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (p) => {
              const meta = PUBLISH_STATUS_META[p.status];
              return <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${meta.className}`}>{meta.label}</span>;
            },
          },
        ]}
      />

      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Create CMS Landing Page"
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button
              size="lg"
              onClick={async () => {
                if (newTitle.trim().length < 2) {
                  pushToast({ title: 'Title is required', tone: 'error' });
                  return;
                }
                await apiClient.saveWebsitePage({
                  id: `PG-${Date.now()}`,
                  title: newTitle.trim(),
                  slug: newSlug.trim(),
                  status: 'draft',
                  version: 1,
                  updatedAt: new Date().toISOString().slice(0, 10),
                  updatedBy: 'CMS Editor',
                  sections: [
                    { id: `sec-${Date.now()}`, type: 'hero', heading: newTitle.trim(), summary: 'Editorial campaign header' },
                  ],
                });
                await queryClient.invalidateQueries({ queryKey: ['web-pages'] });
                setNewOpen(false);
                setNewTitle('');
                pushToast({ title: 'Draft page created', tone: 'success' });
              }}
            >
              Create Draft
            </Button>
          </div>
        }
      >
        <div className="grid gap-3">
          <FormField label="Page Title" required>
            <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          </FormField>
          <FormField label="URL Slug" required>
            <Input value={newSlug} onChange={(e) => setNewSlug(e.target.value)} className="font-mono" />
          </FormField>
        </div>
      </Modal>

      <Drawer
        open={Boolean(selectedPage)}
        onClose={() => setSelectedPage(null)}
        title={selectedPage ? `${selectedPage.title} (v${selectedPage.version})` : 'Page Sections'}
        description={selectedPage?.slug}
        footer={
          selectedPage ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Eye className="h-3.5 w-3.5" />}
                onClick={() =>
                  pushToast({
                    title: `Preview link: /preview/tok_${selectedPage.id}`,
                    description: 'Valid for 60 minutes (sandbox preview token).',
                    tone: 'info',
                  })
                }
              >
                Signed Preview
              </Button>
              <Button size="sm" onClick={() => void handlePublishOrApprove(selectedPage)}>
                {persona === 'admin' || persona === 'manager' ? 'Publish Live' : 'Submit for Approval'}
              </Button>
            </div>
          ) : null
        }
      >
        {selectedPage ? (
          <div className="space-y-3">
            {selectedPage.sections.map((sec, idx) => (
              <div
                key={sec.id}
                className="rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] p-3"
              >
                <div className="flex items-center justify-between">
                  <Badge tone="primary">
                    <Layers className="h-3 w-3" /> {idx + 1}. {sec.type}
                  </Badge>
                </div>
                <p className="mt-2 text-sm font-semibold">{sec.heading}</p>
                <p className="mt-0.5 text-xs text-[var(--pc-text-secondary)]">{sec.summary}</p>
              </div>
            ))}
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}

export function PublishingQueuePage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['web-pages'], queryFn: () => apiClient.getWebsitePages() });

  const togglePublish = async (p: WebsitePageRecord) => {
    const nextStatus: PublishStatus = p.status === 'published' ? 'draft' : 'published';
    await apiClient.saveWebsitePage({ ...p, status: nextStatus, version: p.version + 1 });
    await queryClient.invalidateQueries({ queryKey: ['web-pages'] });
    pushToast({
      title: `${p.title} ${nextStatus === 'published' ? 'published via ISR' : 'unpublished cleanly'}`,
      tone: nextStatus === 'published' ? 'success' : 'info',
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Publishing & Approval Queue"
        subtitle="Content editors submit drafts; approvers validate RERA, images, and slugs before publish."
        actions={
          <Button
            size="lg"
            onClick={async () => {
              const firstPending = (query.data ?? []).find((p) => p.status !== 'published');
              if (firstPending) await togglePublish(firstPending);
            }}
          >
            Approve Next Pending
          </Button>
        }
      />

      <DataTable<WebsitePageRecord>
        caption="Publishing queue"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(p) => p.id}
        rowActions={{
          extra: [
            {
              label: 'Toggle Publish',
              onClick: (p) => void togglePublish(p),
            },
          ],
        }}
        columns={[
          { key: 'title', header: 'Entity', width: 260, render: (p) => <TruncatedTextCell text={`${p.title} (${p.slug})`} maxLength={38} titleLabel="Entity" /> },
          { key: 'ver', header: 'Version', width: 100, align: 'right', render: (p) => <span className="tabular-nums">v{p.version}</span> },
          {
            key: 'status',
            header: 'Stage',
            width: 130,
            render: (p) => (
              <span
                className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${PUBLISH_STATUS_META[p.status].className}`}
              >
                {PUBLISH_STATUS_META[p.status].label}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

export function MediaLibraryPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['web-media'], queryFn: () => apiClient.getMediaAssets() });
  const [uploads, setUploads] = useState<UploadedFileItem[]>([]);
  const [editAsset, setEditAsset] = useState<MediaAssetRecord | null>(null);
  const [altText, setAltText] = useState('');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Media Library (S3 / CDN)"
        subtitle="Project galleries, floor plans, and brochures with alt-text governance and usage counts."
        actions={
          <Button
            size="lg"
            onClick={() => {
              const first = (query.data ?? [])[0];
              if (first) {
                setEditAsset(first);
                setAltText(first.altText);
              }
            }}
          >
            Edit Alt Metadata
          </Button>
        }
      />

      <FileUploader
        files={uploads}
        onFilesAdd={(added) => {
          setUploads((prev) => [...prev, ...added]);
          pushToast({ title: `${added.length} asset(s) staged for CDN optimization`, tone: 'success' });
        }}
        onFileRemove={(id) => setUploads((prev) => prev.filter((f) => f.id !== id))}
        label="Upload WebP/PNG images, floor plans, or RERA brochures"
      />

      <DataTable<MediaAssetRecord>
        caption="Media assets"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(m) => m.id}
        rowActions={{
          edit: (m) => {
            setEditAsset(m);
            setAltText(m.altText);
          },
        }}
        columns={[
          { key: 'name', header: 'Asset File', width: 200, render: (m) => <span className="font-mono text-[12px] font-semibold">{m.fileName}</span> },
          { key: 'folder', header: 'Folder', width: 120, render: (m) => <Badge tone="neutral">{m.folder}</Badge> },
          { key: 'alt', header: 'Alt Text', width: 240, render: (m) => <TruncatedTextCell text={m.altText} maxLength={36} titleLabel="Alt Text" /> },
          { key: 'size', header: 'Size', width: 100, render: (m) => <span className="tabular-nums">{m.sizeLabel}</span> },
          { key: 'used', header: 'Used In', width: 110, align: 'right', render: (m) => <span className="tabular-nums">{m.usedInCount} pages</span> },
        ]}
      />

      <Modal open={Boolean(editAsset)} onClose={() => setEditAsset(null)} title="Update Accessible Alt Text">
        {editAsset ? (
          <div className="space-y-3 text-xs">
            <p className="font-mono">{editAsset.fileName}</p>
            <input value={altText} onChange={(e) => setAltText(e.target.value)} className="h-9 w-full rounded border border-[var(--pc-border)] px-3 text-sm" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditAsset(null)}>Cancel</Button>
              <Button
                onClick={async () => {
                  await apiClient.updateMediaAltText(editAsset.id, altText);
                  await queryClient.invalidateQueries({ queryKey: ['web-media'] });
                  setEditAsset(null);
                  pushToast({ title: 'Alt text updated for WCAG AA', tone: 'success' });
                }}
              >
                Save Alt Text
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export function MenusPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['web-menus'], queryFn: () => apiClient.getWebsiteMenus() });
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [targetSlug, setTargetSlug] = useState('/projects');
  const [location, setLocation] = useState<WebsiteMenuRecord['location']>('Header');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Menus & Navigation"
        subtitle="Configure header, footer, and mobile menu trees rendered dynamically on apps/web."
        actions={<Button size="lg" onClick={() => setOpen(true)}>Add Menu Item</Button>}
      />

      <DataTable<WebsiteMenuRecord>
        caption="Website navigation menus"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(m) => m.id}
        columns={[
          { key: 'loc', header: 'Menu Slot', width: 130, render: (m) => <Badge tone="primary">{m.location}</Badge> },
          { key: 'label', header: 'Label', width: 200, render: (m) => <span className="font-medium">{m.label}</span> },
          { key: 'slug', header: 'Target URL', width: 220, render: (m) => <span className="font-mono text-[12px]">{m.targetSlug}</span> },
          { key: 'order', header: 'Order', width: 90, align: 'right', render: (m) => <span className="tabular-nums">{m.order}</span> },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Website Navigation Link"
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              size="lg"
              onClick={async () => {
                const current = query.data ?? [];
                await apiClient.saveWebsiteMenus([
                  ...current,
                  {
                    id: `MNU-${100 + current.length}`,
                    location,
                    label: label.trim() || 'New Link',
                    targetSlug: targetSlug.trim(),
                    order: current.length + 1,
                  },
                ]);
                await queryClient.invalidateQueries({ queryKey: ['web-menus'] });
                setOpen(false);
                setLabel('');
                pushToast({ title: 'Navigation item added', tone: 'success' });
              }}
            >
              Save Menu
            </Button>
          </div>
        }
      >
        <div className="grid gap-3">
          <FormField label="Menu Slot">
            <Select value={location} onChange={(e) => setLocation(e.target.value as WebsiteMenuRecord['location'])}>
              <option value="Header">Header</option>
              <option value="Footer">Footer</option>
              <option value="Mobile">Mobile</option>
            </Select>
          </FormField>
          <FormField label="Label" required>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} />
          </FormField>
          <FormField label="Target Path" required>
            <Input value={targetSlug} onChange={(e) => setTargetSlug(e.target.value)} className="font-mono" />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function BlogContentPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['web-blog'], queryFn: () => apiClient.getBlogFaqs() });
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<BlogFaqRecord['kind']>('Article');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Market Guide');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Blog, FAQs & Testimonials"
        subtitle="SEO market insights, structured FAQ schema items, and approved customer reviews."
        actions={<Button size="lg" onClick={() => setOpen(true)}>New Article / FAQ</Button>}
      />

      <DataTable<BlogFaqRecord>
        caption="Blog and FAQ content"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(b) => b.id}
        columns={[
          { key: 'kind', header: 'Type', width: 120, render: (b) => <Badge tone="info">{b.kind}</Badge> },
          { key: 'title', header: 'Title', width: 280, render: (b) => <TruncatedTextCell text={b.title} maxLength={40} titleLabel="Title" /> },
          { key: 'cat', header: 'Category', width: 150, render: (b) => b.category },
          { key: 'author', header: 'Author', width: 140, render: (b) => b.author },
          {
            key: 'status',
            header: 'Status',
            width: 120,
            render: (b) => (
              <span
                className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-full px-2 text-[12px] font-medium leading-none ${PUBLISH_STATUS_META[b.status].className}`}
              >
                {PUBLISH_STATUS_META[b.status].label}
              </span>
            ),
          },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Publish Blog / FAQ Content"
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              size="lg"
              onClick={async () => {
                await apiClient.saveBlogFaqItem({
                  id: `BLG-${Date.now()}`,
                  kind,
                  title: title.trim() || 'RERA Buyer Checklist 2027',
                  category,
                  status: 'published',
                  author: 'Editorial Desk',
                });
                await queryClient.invalidateQueries({ queryKey: ['web-blog'] });
                setOpen(false);
                setTitle('');
                pushToast({ title: `${kind} saved to content hub`, tone: 'success' });
              }}
            >
              Save Content
            </Button>
          </div>
        }
      >
        <div className="grid gap-3">
          <FormField label="Kind">
            <Select value={kind} onChange={(e) => setKind(e.target.value as BlogFaqRecord['kind'])}>
              <option value="Article">Article</option>
              <option value="FAQ">FAQ</option>
              <option value="Testimonial">Testimonial</option>
            </Select>
          </FormField>
          <FormField label="Headline / Question" required>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="RERA Buyer Checklist 2027" />
          </FormField>
          <FormField label="Category">
            <Input value={category} onChange={(e) => setCategory(e.target.value)} />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function SeoRedirectsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['web-seo'], queryFn: () => apiClient.getSeoRedirects() });
  const [open, setOpen] = useState(false);
  const [fromPath, setFromPath] = useState('/old-project-url');
  const [toPath, setToPath] = useState('/new-projects');

  return (
    <div className="space-y-4">
      <PageHeader
        title="SEO & 301 Redirects"
        subtitle="Canonical URLs, Open Graph metadata, XML sitemap sync, and slug-change redirects."
        actions={<Button size="lg" onClick={() => setOpen(true)}>Add Redirect</Button>}
      />

      <DataTable<SeoRedirectRecord>
        caption="SEO redirects"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(s) => s.id}
        rowActions={{
          delete: async (s) => {
            await apiClient.deleteSeoRedirect(s.id);
            await queryClient.invalidateQueries({ queryKey: ['web-seo'] });
            pushToast({ title: `Deleted redirect ${s.fromPath}`, tone: 'info' });
          },
        }}
        columns={[
          { key: 'from', header: 'From Path', width: 220, render: (s) => <span className="font-mono text-[12px]">{s.fromPath}</span> },
          { key: 'to', header: 'Target Path', width: 220, render: (s) => <span className="font-mono text-[12px]">{s.toPath}</span> },
          { key: 'code', header: 'HTTP', width: 90, render: (s) => <Badge tone="neutral">{s.code}</Badge> },
          { key: 'can', header: 'Canonical', width: 120, render: (s) => <Badge tone={s.canonicalSet ? 'success' : 'warning'}>{s.canonicalSet ? 'Configured' : 'Missing'}</Badge> },
        ]}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add 301 SEO Redirect"
        footer={
          <div className="flex w-full justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              size="lg"
              onClick={async () => {
                await apiClient.saveSeoRedirect({ fromPath, toPath, code: 301, canonicalSet: true });
                await queryClient.invalidateQueries({ queryKey: ['web-seo'] });
                setOpen(false);
                pushToast({ title: '301 redirect activated', tone: 'success' });
              }}
            >
              Add 301 Rule
            </Button>
          </div>
        }
      >
        <div className="grid gap-3">
          <FormField label="From Path" required>
            <Input value={fromPath} onChange={(e) => setFromPath(e.target.value)} className="font-mono" />
          </FormField>
          <FormField label="Target Path" required>
            <Input value={toPath} onChange={(e) => setToPath(e.target.value)} className="font-mono" />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}

export function FormsSubmissionsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const query = useQuery({ queryKey: ['web-forms'], queryFn: () => apiClient.getFormSubmissions() });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Website Forms & Enquiries"
        subtitle="Every form submission logs DPDP consent, UTM parameters, spam check, and routed CRM Lead."
        actions={
          <Button
            size="lg"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => {
              exportToCsv('website-form-submissions.csv', (query.data ?? []).map((f) => ({ ...f })));
              pushToast({ title: 'Form submissions exported', tone: 'success' });
            }}
          >
            Export Submissions
          </Button>
        }
      />

      <DataTable<FormSubmissionRecord>
        caption="Website form submissions"
        data={query.data ?? []}
        loading={query.isLoading}
        rowKey={(f) => f.id}
        rowHeightMode="twoLine"
        rowActions={{
          extra: [
            {
              label: 'Toggle Spam Flag',
              onClick: async (f) => {
                await apiClient.updateFormSubmission(f.id, { spamFlag: !f.spamFlag });
                await queryClient.invalidateQueries({ queryKey: ['web-forms'] });
                pushToast({ title: f.spamFlag ? 'Cleared spam flag' : 'Marked as spam', tone: 'info' });
              },
            },
          ],
        }}
        columns={[
          {
            key: 'visitor',
            header: 'Visitor & Form',
            width: 240,
            render: (f) => (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium leading-[18px]">{f.visitorName}</p>
                <p className="truncate text-[12px] leading-[16px] text-[var(--pc-text-muted)]">
                  {f.formName} · {f.phone}
                </p>
              </div>
            ),
          },
          { key: 'utm', header: 'UTM Campaign', width: 150, render: (f) => f.utmCampaign },
          { key: 'consent', header: 'Consent', width: 100, render: (f) => f.consentVersion },
          { key: 'lead', header: 'CRM Lead', width: 120, render: (f) => <Badge tone={f.spamFlag ? 'danger' : 'success'}>{f.routedLeadId}</Badge> },
          { key: 'at', header: 'Submitted', width: 140, render: (f) => <span className="tabular-nums">{f.submittedAt}</span> },
        ]}
      />
    </div>
  );
}

export function WebsiteSettingsPage() {
  const { pushToast } = useToast();
  const [domain, setDomain] = useState('www.apexhorizon.in');
  const [cookieBanner, setCookieBanner] = useState(true);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Website Settings"
        subtitle="Custom domains, brand colors, RERA footer disclosures, and cookie consent banner."
        actions={
          <Button
            size="lg"
            leftIcon={<Sparkles className="h-4 w-4" />}
            onClick={() => pushToast({ title: `Saved domain ${domain} & DPDP consent policy`, tone: 'success' })}
          >
            Save Settings
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <h2 className="text-[15px] font-semibold leading-[20px]">Domain &amp; Compliance Controls</h2>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <FormField label="Primary Domain" htmlFor="ws-domain">
            <Input id="ws-domain" value={domain} onChange={(e) => setDomain(e.target.value)} />
          </FormField>
          <div className="flex items-center justify-between rounded-[var(--pc-radius-input)] border border-[var(--pc-border)] px-4 py-3">
            <div>
              <p className="text-sm font-semibold">DPDP Cookie &amp; Consent Banner</p>
              <p className="text-xs text-[var(--pc-text-muted)]">Shown to all public visitors</p>
            </div>
            <Switch checked={cookieBanner} onChange={setCookieBanner} label="Cookie banner" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
