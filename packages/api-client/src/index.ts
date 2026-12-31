// Typed fetch wrapper for the Residual platform backend. Shared by both the platform-admin
// and tenant-admin apps so the request/response shapes are defined in exactly one place.
//
// Auth is an httpOnly session cookie the backend sets on login — this file never holds the
// token itself (unlike the localStorage approach this replaced), so there's nothing here
// for an XSS bug to steal. The one thing still readable client-side is a second, non-secret
// CSRF token cookie, echoed back as a header on every mutating request — see
// backend/src/auth/jwt-auth.guard.ts for why that pairing is needed at all.

const CSRF_COOKIE_NAME = 'residual_csrf';
const SAFE_METHODS = new Set(['GET', 'HEAD', undefined]);

function readCookie(name: string): string | null {
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  baseUrl: string,
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = options.method?.toUpperCase();
  const csrfToken = SAFE_METHODS.has(method) ? null : readCookie(CSRF_COOKIE_NAME);
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    // Sends/receives the session + CSRF cookies even though the admin apps run on a
    // different port than this API in dev (and likely a different subdomain in prod).
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const data = (await res.json()) as { message?: string | string[] };
      message = Array.isArray(data.message)
        ? data.message.join(', ')
        : (data.message ?? message);
    } catch {
      // body wasn't JSON — keep statusText
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// --- shared types, mirroring the backend's DTOs/Prisma models ------------------------------

export type AdminRole = 'platform_admin' | 'tenant_admin';
export type TenantStatus = 'active' | 'suspended';
export type Surface = 'website' | 'app' | 'crm';
export type HandoffUrgency = 'normal' | 'urgent';

export interface AuthenticatedUser {
  userId: string;
  role: AdminRole;
  tenantId: string | null;
}

export interface AssistantType {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  handlerKey: string;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// What a platform admin can pick as `AssistantType.handlerKey`, and what config shape the
// frontend should render for it — mirrors backend/src/bot-types/registry/bot-type-handler.interface.ts.
export interface BotTypeHandlerInfo {
  key: string;
  name: string;
  description: string;
  configSchema: JsonSchema;
}

// Deliberately loose — a handler's configSchema is arbitrary JSON Schema-ish data the
// backend never fully types either (see BotTypeHandler.configSchema). JsonSchemaForm (in
// packages/ui) renders whatever shape actually arrives, falling back to raw JSON for
// anything it doesn't recognize.
export interface JsonSchema {
  type?: string;
  properties?: Record<string, JsonSchemaProperty>;
  required?: string[];
  [key: string]: unknown;
}

export interface JsonSchemaProperty {
  type?: string;
  description?: string;
  minLength?: number;
  maxLength?: number;
  items?: { type?: string };
  [key: string]: unknown;
}

export interface Tenant {
  id: string;
  assistantTypeId: string;
  assistantType?: AssistantType;
  slug: string;
  name: string;
  status: TenantStatus;
  widgetKey: string;
  businessName: string;
  websiteDomain: string;
  industryNoun: string;
  anthropicModel?: string | null;
  hasAnthropicApiKey: boolean;
  hasCrmCredentials: boolean;
  crmSupabaseAnonKey?: string | null;
  testOwnerEmail?: string | null;
  testStaffEmail?: string | null;
  testLeadId?: string | null;
  hasTestOwnerCredentials: boolean;
  hasTestStaffCredentials: boolean;
  monthlySpendLimitUsd?: string | number | null;
  workingHoursTimezone?: string | null;
  workingDays?: string | null;
  workingHoursStart?: string | null;
  workingHoursEnd?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TenantWithRollup extends Tenant {
  conversationCount: number;
  spendThisMonthUsd: number;
}

export interface PlatformMetrics {
  totalTenants: number;
  activeTenants: number;
  suspendedTenants: number;
  totalConversations: number;
  totalSpendThisMonthUsd: number;
  byTenant: {
    id: string;
    name: string;
    status: TenantStatus;
    conversationCount: number;
    spendThisMonthUsd: number;
  }[];
}

export interface Conversation {
  id: string;
  sessionId: string;
  surface: Surface;
  page?: string | null;
  language: string;
  messageCount: number;
  createdAt: string;
  lastMessageAt: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface ConversationWithMessages extends Conversation {
  messages: Message[];
}

export interface Handoff {
  id: string;
  name: string;
  contactMethod: string;
  urgency: HandoffUrgency;
  summary: string;
  createdAt: string;
  conversation?: { sessionId: string; surface: Surface; page?: string | null };
}

export interface KnowledgeDocument {
  id: string;
  slug: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface SpendSummary {
  today: {
    messageCount: number;
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
  };
  month: {
    messageCount: number;
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
    limitUsd: number;
    percentUsed: number;
  };
}

export interface WidgetEmbed {
  widgetKey: string;
  scriptTag: string;
}

// `available` is false for a tenant whose bot type's handler doesn't implement
// `renderPreview` (e.g. fixed-reply has nothing resembling a static system prompt) — every
// other field is absent in that case.
export type PromptPreview =
  | { available: false }
  | {
      available: true;
      staticRules: string;
      openingLine: string;
      humanRouteOffer: string;
      consentWording: string;
      declineLine: string;
      isABotLine: string;
      createHandoffToolDescription: string;
    };

export interface CreateTenantInput {
  slug: string;
  name: string;
  assistantTypeId: string;
  businessName: string;
  websiteDomain: string;
  industryNoun: string;
  anthropicApiKey: string;
  anthropicModel?: string;
  crmSupabaseUrl: string;
  crmSupabaseServiceRoleKey: string;
  crmSupabaseAnonKey?: string;
  testOwnerEmail?: string;
  testOwnerPassword?: string;
  testStaffEmail?: string;
  testStaffPassword?: string;
  testLeadId?: string;
  monthlySpendLimitUsd?: number;
  workingHoursTimezone?: string;
  workingDays?: string;
  workingHoursStart?: string;
  workingHoursEnd?: string;
}

export interface UpdateTestIdentitiesInput {
  testOwnerEmail?: string;
  testOwnerPassword?: string;
  testStaffEmail?: string;
  testStaffPassword?: string;
  testLeadId?: string;
}

export interface TestOfferFiguresInput {
  basePropertyValue?: number;
  projectedSalePrice?: number;
  ownerSharePercent?: number;
  residualSharePercent?: number;
  projectedUplift?: number;
  ownerShareMin?: number;
  ownerShareMax?: number;
}

export interface CreateAssistantTypeInput {
  slug: string;
  name: string;
  description?: string;
  handlerKey: string;
  config: Record<string, unknown>;
}

// --- client -----------------------------------------------------------------------------

export function createApiClient(baseUrl: string) {
  const r = <T>(path: string, options?: { method?: string; body?: unknown }) =>
    request<T>(baseUrl, path, options);

  return {
    // auth — the backend sets the session + CSRF cookies itself on login; there's no token
    // for this client to hold onto.
    login: (email: string, password: string) =>
      r<{ ok: true }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      }),
    logout: () => r<{ ok: true }>('/auth/logout', { method: 'POST' }),
    me: () => r<AuthenticatedUser>('/auth/me'),

    // platform — bot type handlers (what's registered, and what config shape each expects)
    getBotTypeHandlers: () =>
      r<BotTypeHandlerInfo[]>('/platform/bot-type-handlers'),

    // platform — types
    listTypes: () => r<AssistantType[]>('/platform/types'),
    getType: (id: string) => r<AssistantType>(`/platform/types/${id}`),
    createType: (input: CreateAssistantTypeInput) =>
      r<AssistantType>('/platform/types', { method: 'POST', body: input }),
    updateType: (id: string, input: Partial<CreateAssistantTypeInput>) =>
      r<AssistantType>(`/platform/types/${id}`, {
        method: 'PATCH',
        body: input,
      }),

    // platform — tenants
    listTenants: () => r<TenantWithRollup[]>('/platform/tenants'),
    getTenant: (id: string) => r<TenantWithRollup>(`/platform/tenants/${id}`),
    getTenantPromptPreview: (id: string) =>
      r<PromptPreview>(`/platform/tenants/${id}/prompt-preview`),
    createTenant: (input: CreateTenantInput) =>
      r<Tenant>('/platform/tenants', { method: 'POST', body: input }),
    updateTenant: (id: string, input: Partial<CreateTenantInput>) =>
      r<Tenant>(`/platform/tenants/${id}`, { method: 'PATCH', body: input }),
    setTestOfferFigures: (id: string, input: TestOfferFiguresInput) =>
      r<Record<string, unknown>>(`/platform/tenants/${id}/test-lead/offer-figures`, {
        method: 'PATCH',
        body: input,
      }),
    suspendTenant: (id: string) =>
      r<Tenant>(`/platform/tenants/${id}/suspend`, { method: 'POST' }),
    reactivateTenant: (id: string) =>
      r<Tenant>(`/platform/tenants/${id}/reactivate`, { method: 'POST' }),
    createTenantAdminUser: (
      tenantId: string,
      input: { email: string; password: string; role?: AdminRole },
    ) =>
      r<{ id: string; email: string; role: AdminRole; tenantId: string | null }>(
        `/platform/tenants/${tenantId}/admin-users`,
        { method: 'POST', body: input },
      ),
    getPlatformMetrics: () => r<PlatformMetrics>('/platform/metrics'),
    getTestIdentityToken: (tenantId: string, which: 'owner' | 'staff') =>
      r<{ accessToken: string }>(
        `/platform/tenants/${tenantId}/test-identities/${which}/token`,
        { method: 'POST' },
      ),

    // tenant-admin
    listConversations: (params?: { surface?: Surface }) =>
      r<Conversation[]>(
        `/tenant/conversations${params?.surface ? `?surface=${params.surface}` : ''}`,
      ),
    getConversation: (id: string) =>
      r<ConversationWithMessages>(`/tenant/conversations/${id}`),
    deleteConversation: (sessionId: string) =>
      r<{ deleted: boolean }>('/tenant/conversations', {
        method: 'DELETE',
        body: { sessionId },
      }),
    getOwnSettings: () => r<Tenant>('/tenant/settings'),
    listHandoffs: () => r<Handoff[]>('/tenant/handoffs'),
    listKnowledge: () => r<KnowledgeDocument[]>('/tenant/knowledge'),
    upsertKnowledge: (slug: string, title: string, content: string) =>
      r<KnowledgeDocument>(`/tenant/knowledge/${slug}`, {
        method: 'PUT',
        body: { title, content },
      }),
    deleteKnowledge: (slug: string) =>
      r<{ deleted: boolean }>(`/tenant/knowledge/${slug}`, { method: 'DELETE' }),
    getSpend: () => r<SpendSummary>('/tenant/spend'),
    getWidgetEmbed: () => r<WidgetEmbed>('/tenant/widget-embed'),
    rotateWidgetKey: () =>
      r<{ widgetKey: string }>('/tenant/widget-key/rotate', { method: 'POST' }),
    getOwnTestIdentityToken: (which: 'owner' | 'staff') =>
      r<{ accessToken: string }>(`/tenant/test-identities/${which}/token`, {
        method: 'POST',
      }),
    updateOwnTestIdentities: (input: UpdateTestIdentitiesInput) =>
      r<Tenant>('/tenant/test-identities', { method: 'PATCH', body: input }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
