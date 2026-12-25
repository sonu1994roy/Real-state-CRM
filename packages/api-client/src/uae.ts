import type {
  UaeBuyerStage,
  UaeBuyers,
  UaeDiscoveryInput,
  UaeDiscoveryResult,
  UaeEnquiryInput,
  UaeEnquiryReceipt,
  UaeInventory,
  UaeInventoryUpdateResult,
  UaeInvestor,
  UaeInvestorInput,
  UaeInvestors,
  UaeInvestorUpdate,
  UaeSource,
  UaeSourceInput,
  UaeViewing,
  UaeViewingUpdate,
} from '@propcrm/types';

export function uaeRoutes(
  get: <T>(path: string) => Promise<T>,
  post: <T>(path: string, body: unknown) => Promise<T>,
  patch: <T>(path: string, body: unknown) => Promise<T>,
) {
  const staff = '/crm/uae/';
  return {
    discover: (input: UaeDiscoveryInput) =>
      post<UaeDiscoveryResult>('/public/uae/discovery', input),
    enquire: (input: UaeEnquiryInput) => post<UaeEnquiryReceipt>('/public/uae/enquiries', input),
    inventory: (page: number) => get<UaeInventory>(staff + 'inventory?page=' + page),
    registerSource: (source: UaeSourceInput) => post<UaeSource>(staff + 'sources', source),
    setSourceActive: (code: string, active: boolean) =>
      patch<UaeSource>(staff + 'sources/' + encodeURIComponent(code), { active }),
    syncStock: (code: string, items: unknown[]) =>
      post<UaeInventoryUpdateResult>(staff + 'sources/' + encodeURIComponent(code) + '/stock', {
        items,
      }),
    setPublication: (id: string, publish: boolean) =>
      patch<{ publishStatus: string }>(
        staff + 'inventory/' + encodeURIComponent(id) + '/publication',
        { publish },
      ),
    buyers: (page: number) => get<UaeBuyers>(staff + 'buyers?page=' + page),
    setBuyerStage: (id: string, stage: UaeBuyerStage, lostReason?: string) =>
      patch<{ stage: string }>(staff + 'buyers/' + encodeURIComponent(id) + '/stage', {
        stage,
        lostReason,
      }),
    updateViewing: (id: string, input: UaeViewingUpdate) =>
      patch<UaeViewing>(staff + 'viewings/' + encodeURIComponent(id), input),
    sendViewingConfirmation: (id: string) =>
      post<{ status: string }>(staff + 'viewings/' + encodeURIComponent(id) + '/confirmation', {}),
    investors: (page: number) => get<UaeInvestors>(staff + 'investors?page=' + page),
    createInvestor: (input: UaeInvestorInput) => post<UaeInvestor>(staff + 'investors', input),
    investorBrief: (excerpt: string) =>
      post<{ brief: string; evidenceToVerify: string }>(staff + 'investors/brief', { excerpt }),
    updateInvestor: (id: string, input: UaeInvestorUpdate) =>
      patch<UaeInvestor>(staff + 'investors/' + encodeURIComponent(id), input),
  };
}
