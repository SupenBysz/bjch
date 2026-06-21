import type {
  CreateQuickPhraseCategoryRequestV1,
  CreateQuickPhraseRequestV1,
  DeleteQuickPhraseCategoryResponseV1,
  DeleteQuickPhraseResponseV1,
  QuickPhraseBatchDeleteRequestV1,
  QuickPhraseBatchDeleteResultV1,
  QuickPhraseCategoryListResponseV1,
  QuickPhraseCategoryV1,
  QuickPhraseExportResultV1,
  QuickPhraseImportPreviewFileRequestV1,
  QuickPhraseImportPreviewRequestV1,
  QuickPhraseImportPreviewV1,
  QuickPhraseListRequestV1,
  QuickPhraseListResponseV1,
  MoveQuickPhraseRequestV1,
  MoveQuickPhraseResponseV1,
  SetQuickPhrasePinnedRequestV1,
  SetQuickPhrasePinnedResponseV1,
  QuickPhraseTitleGenerateRequestV1,
  QuickPhraseTitleGenerateResultV1,
  QuickPhraseV1,
  ReorderQuickPhrasesRequestV1,
  ReorderQuickPhrasesResponseV1,
  UpdateQuickPhraseCategoryRequestV1,
  UpdateQuickPhraseRequestV1
} from '@kt4/contracts';
import {
  createKt4ConfiguredGateway,
  type Kt4Gateway,
  type Kt4RequestEnvelope,
  type Kt4ResponseEnvelope
} from './kt4-client';
import {
  createServiceClientInfo,
  type ServiceClient,
  type ServiceClientFactoryOptions
} from './client';

export interface QuickPhraseAuthContext {
  accessToken?: string;
  deviceId?: string;
  userId?: string;
  username?: string;
  orgId?: string;
  teamId?: string;
  employeeId?: string;
  tenantId?: string;
}

export class QuickPhraseClientError extends Error {
  readonly code?: string;
  readonly status?: number;

  constructor(message: string, options?: { code?: string; status?: number }) {
    super(message);
    this.name = 'QuickPhraseClientError';
    this.code = options?.code;
    this.status = options?.status;
  }
}

export interface QuickPhraseClient extends ServiceClient {
  listCategories(
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseCategoryListResponseV1>;
  createCategory(
    payload: CreateQuickPhraseCategoryRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseCategoryV1>;
  updateCategory(
    categoryId: string,
    payload: UpdateQuickPhraseCategoryRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseCategoryV1>;
  deleteCategory(
    categoryId: string,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<DeleteQuickPhraseCategoryResponseV1>;
  listPhrases(
    args: QuickPhraseListRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseListResponseV1>;
  createPhrase(
    payload: CreateQuickPhraseRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseV1>;
  updatePhrase(
    phraseId: string,
    payload: UpdateQuickPhraseRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseV1>;
  deletePhrase(
    phraseId: string,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<DeleteQuickPhraseResponseV1>;
  previewBatchDelete(
    payload: QuickPhraseBatchDeleteRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseBatchDeleteResultV1>;
  batchDelete(
    payload: QuickPhraseBatchDeleteRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseBatchDeleteResultV1>;
  reorderPhrases(
    payload: ReorderQuickPhrasesRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<ReorderQuickPhrasesResponseV1>;
  movePhrase(
    phraseId: string,
    payload: MoveQuickPhraseRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<MoveQuickPhraseResponseV1>;
  setPinned(
    phraseId: string,
    payload: SetQuickPhrasePinnedRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<SetQuickPhrasePinnedResponseV1>;
  markUsage(
    phraseId: string,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseV1>;
  previewImport(
    payload: QuickPhraseImportPreviewRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseImportPreviewV1>;
  previewImportFile(
    payload: QuickPhraseImportPreviewFileRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseImportPreviewV1>;
  commitImport(
    importId: string,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseImportPreviewV1>;
  generateTitle(
    payload: QuickPhraseTitleGenerateRequestV1,
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseTitleGenerateResultV1>;
  exportPhrases(
    auth: QuickPhraseAuthContext,
    correlationId: string
  ): Promise<QuickPhraseExportResultV1>;
}

export interface QuickPhraseClientOptions extends ServiceClientFactoryOptions {}

const QUICK_PHRASE_SERVICE_NAME = 'kt4-quick-phrase-service';
const QUICK_PHRASE_API_PREFIX = '/api/v1/quick-phrases';
const LONG_RUNNING_TIMEOUT_MS = 60_000;

function buildQuickPhraseAuthHeaders(auth: QuickPhraseAuthContext) {
  const headers: Record<string, string> = {};

  if (auth.accessToken) {
    headers.Authorization = `Bearer ${auth.accessToken}`;
  }
  if (auth.deviceId) {
    headers['X-KTC-Device-Id'] = auth.deviceId;
  }
  if (auth.userId) {
    headers['X-KT4-Actor-User-Id'] = auth.userId;
  }
  if (auth.username) {
    headers['X-KT4-Actor-Username'] = auth.username;
  }
  if (auth.orgId ?? auth.tenantId) {
    headers['X-KT4-Actor-Org-Id'] = auth.orgId ?? auth.tenantId ?? '';
  }
  if (auth.teamId) {
    headers['X-KT4-Actor-Team-Id'] = auth.teamId;
  }
  if (auth.employeeId) {
    headers['X-KT4-Actor-Employee-Id'] = auth.employeeId;
  }

  return headers;
}

function normalizeQuickPhraseListQuery(args: QuickPhraseListRequestV1) {
  return {
    q: args.q?.trim() || undefined,
    categoryId: args.categoryId?.trim() || undefined,
    status: args.status,
    platform: args.platform?.trim() || undefined,
    replyType: args.replyType,
    tag: args.tag?.trim() || undefined,
    ownerQuery: args.ownerQuery?.trim() || undefined,
    sortBy: args.sortBy === 'createdAt' || args.sortBy === 'sortOrder' || args.sortBy === 'pinnedSortOrder' ? args.sortBy : undefined,
    sortDirection: args.sortDirection === 'asc' || args.sortDirection === 'desc' ? args.sortDirection : undefined,
    pinnedFirst: typeof args.pinnedFirst === 'boolean' ? args.pinnedFirst : undefined,
    limit: args.limit,
    offset: args.offset
  };
}

function ensureQuickPhraseData<T>(
  response: Kt4ResponseEnvelope<unknown>,
  fallbackMessage: string
): T {
  if (!response.success || response.data === undefined || response.data === null) {
    throw new QuickPhraseClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
  return response.data as T;
}

function ensureQuickPhraseDeleteData<T extends { id: string }>(
  response: Kt4ResponseEnvelope<unknown>,
  id: string,
  fallbackMessage: string
): T {
  if (!response.success) {
    throw new QuickPhraseClientError(response.error ?? response.code ?? fallbackMessage, {
      code: response.code,
      status: response.status
    });
  }
  return (response.data ?? { id }) as T;
}

export function createQuickPhraseClient(options: QuickPhraseClientOptions): QuickPhraseClient {
  const [info, gateway] = createKt4ConfiguredGateway(QUICK_PHRASE_SERVICE_NAME, {
    baseUrl: options.baseUrl,
    defaultHeaders: options.defaultHeaders
  });

  function send<TPayload, TResponse>(request: Omit<Kt4RequestEnvelope<TPayload>, 'headers'> & {
    auth: QuickPhraseAuthContext;
    headers?: Record<string, string>;
  }) {
    const { auth, headers, ...rest } = request;
    return gateway.send<TPayload, TResponse>({
      ...rest,
      headers: {
        ...buildQuickPhraseAuthHeaders(auth),
        ...(headers ?? {})
      }
    });
  }

  return {
    info() {
      return createServiceClientInfo(QUICK_PHRASE_SERVICE_NAME, info.baseUrl);
    },
    async listCategories(auth, correlationId) {
      const response = await send<never, QuickPhraseCategoryListResponseV1>({
        method: 'GET',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/categories`,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseCategoryListResponseV1>(
        response,
        'quick_phrase_list_categories_failed'
      );
    },
    async createCategory(payload, auth, correlationId) {
      const response = await send<CreateQuickPhraseCategoryRequestV1, QuickPhraseCategoryV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/categories`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseCategoryV1>(response, 'quick_phrase_create_category_failed');
    },
    async updateCategory(categoryId, payload, auth, correlationId) {
      const response = await send<UpdateQuickPhraseCategoryRequestV1, QuickPhraseCategoryV1>({
        method: 'PATCH',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/categories/${encodeURIComponent(categoryId)}`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseCategoryV1>(response, 'quick_phrase_update_category_failed');
    },
    async deleteCategory(categoryId, auth, correlationId) {
      const response = await send<never, DeleteQuickPhraseCategoryResponseV1>({
        method: 'DELETE',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/categories/${encodeURIComponent(categoryId)}`,
        auth,
        correlationId
      });
      return ensureQuickPhraseDeleteData<DeleteQuickPhraseCategoryResponseV1>(
        response,
        categoryId,
        'quick_phrase_delete_category_failed'
      );
    },
    async listPhrases(args, auth, correlationId) {
      const response = await send<never, QuickPhraseListResponseV1>({
        method: 'GET',
        endpoint: QUICK_PHRASE_API_PREFIX,
        query: normalizeQuickPhraseListQuery(args),
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseListResponseV1>(response, 'quick_phrase_list_failed');
    },
    async createPhrase(payload, auth, correlationId) {
      const response = await send<CreateQuickPhraseRequestV1, QuickPhraseV1>({
        method: 'POST',
        endpoint: QUICK_PHRASE_API_PREFIX,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseV1>(response, 'quick_phrase_create_failed');
    },
    async updatePhrase(phraseId, payload, auth, correlationId) {
      const response = await send<UpdateQuickPhraseRequestV1, QuickPhraseV1>({
        method: 'PATCH',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/${encodeURIComponent(phraseId)}`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseV1>(response, 'quick_phrase_update_failed');
    },
    async deletePhrase(phraseId, auth, correlationId) {
      const response = await send<never, DeleteQuickPhraseResponseV1>({
        method: 'DELETE',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/${encodeURIComponent(phraseId)}`,
        auth,
        correlationId
      });
      return ensureQuickPhraseDeleteData<DeleteQuickPhraseResponseV1>(
        response,
        phraseId,
        'quick_phrase_delete_failed'
      );
    },
    async previewBatchDelete(payload, auth, correlationId) {
      const response = await send<QuickPhraseBatchDeleteRequestV1, QuickPhraseBatchDeleteResultV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/batch-delete/preview`,
        payload,
        auth,
        correlationId,
        timeoutMs: LONG_RUNNING_TIMEOUT_MS
      });
      return ensureQuickPhraseData<QuickPhraseBatchDeleteResultV1>(
        response,
        'quick_phrase_batch_delete_preview_failed'
      );
    },
    async batchDelete(payload, auth, correlationId) {
      const response = await send<QuickPhraseBatchDeleteRequestV1, QuickPhraseBatchDeleteResultV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/batch-delete`,
        payload,
        auth,
        correlationId,
        timeoutMs: LONG_RUNNING_TIMEOUT_MS
      });
      return ensureQuickPhraseData<QuickPhraseBatchDeleteResultV1>(
        response,
        'quick_phrase_batch_delete_failed'
      );
    },
    async reorderPhrases(payload, auth, correlationId) {
      const response = await send<ReorderQuickPhrasesRequestV1, ReorderQuickPhrasesResponseV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/reorder`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<ReorderQuickPhrasesResponseV1>(response, 'quick_phrase_reorder_failed');
    },
    async movePhrase(phraseId, payload, auth, correlationId) {
      const response = await send<MoveQuickPhraseRequestV1, MoveQuickPhraseResponseV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/${encodeURIComponent(phraseId)}/move`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<MoveQuickPhraseResponseV1>(response, 'quick_phrase_move_failed');
    },
    async setPinned(phraseId, payload, auth, correlationId) {
      const response = await send<SetQuickPhrasePinnedRequestV1, SetQuickPhrasePinnedResponseV1>({
        method: 'PATCH',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/${encodeURIComponent(phraseId)}/pin`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<SetQuickPhrasePinnedResponseV1>(response, 'quick_phrase_pin_failed');
    },
    async markUsage(phraseId, auth, correlationId) {
      const response = await send<never, QuickPhraseV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/${encodeURIComponent(phraseId)}/usage`,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseV1>(response, 'quick_phrase_mark_usage_failed');
    },
    async previewImport(payload, auth, correlationId) {
      const response = await send<QuickPhraseImportPreviewRequestV1, QuickPhraseImportPreviewV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/imports/preview`,
        payload,
        auth,
        correlationId,
        timeoutMs: LONG_RUNNING_TIMEOUT_MS
      });
      return ensureQuickPhraseData<QuickPhraseImportPreviewV1>(response, 'quick_phrase_import_preview_failed');
    },
    async previewImportFile(payload, auth, correlationId) {
      const response = await send<QuickPhraseImportPreviewFileRequestV1, QuickPhraseImportPreviewV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/imports/preview-file`,
        payload,
        auth,
        correlationId,
        timeoutMs: LONG_RUNNING_TIMEOUT_MS
      });
      return ensureQuickPhraseData<QuickPhraseImportPreviewV1>(response, 'quick_phrase_import_preview_failed');
    },
    async commitImport(importId, auth, correlationId) {
      const response = await send<never, QuickPhraseImportPreviewV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/imports/${encodeURIComponent(importId)}/commit`,
        auth,
        correlationId,
        timeoutMs: LONG_RUNNING_TIMEOUT_MS
      });
      return ensureQuickPhraseData<QuickPhraseImportPreviewV1>(response, 'quick_phrase_import_commit_failed');
    },
    async generateTitle(payload, auth, correlationId) {
      const response = await send<QuickPhraseTitleGenerateRequestV1, QuickPhraseTitleGenerateResultV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/title-generate`,
        payload,
        auth,
        correlationId
      });
      return ensureQuickPhraseData<QuickPhraseTitleGenerateResultV1>(response, 'quick_phrase_title_generate_failed');
    },
    async exportPhrases(auth, correlationId) {
      const response = await send<never, QuickPhraseExportResultV1>({
        method: 'POST',
        endpoint: `${QUICK_PHRASE_API_PREFIX}/exports`,
        auth,
        correlationId,
        timeoutMs: LONG_RUNNING_TIMEOUT_MS
      });
      return ensureQuickPhraseData<QuickPhraseExportResultV1>(response, 'quick_phrase_export_failed');
    }
  };
}
