import type { ConversationArchiveQueryConversationAttachmentItemV1 } from '@kt4/contracts';

export interface ConversationAssetRegistrationPreparationInput {
  limit: number;
}

export interface ConversationAssetRegistrationPreparationMaterial {
  assetLocalId: string;
  platform: string;
  instanceId: string;
  accountId: string;
  conversationId: string;
  messageId?: string | null;
  kind: string;
  mimeType?: string | null;
  fileName?: string | null;
  sizeBytes?: number | null;
  sha256?: string | null;
  localStagingPath?: string | null;
  objectKey: string;
}

export interface ConversationAssetRegistrationPreparationItem
  extends ConversationArchiveQueryConversationAttachmentItemV1 {
  registrationReady: boolean;
  registrationBlockingReason: string | null;
  registrationMaterial: ConversationAssetRegistrationPreparationMaterial | null;
}

export interface ConversationAssetRegistrationPreparationResult {
  input: ConversationAssetRegistrationPreparationInput;
  summary: {
    itemCount: number;
    readyCount: number;
    missingObjectKeyCount: number;
    missingIdentityCount: number;
  };
  items: ConversationAssetRegistrationPreparationItem[];
}

function buildRegistrationMaterial(
  item: ConversationArchiveQueryConversationAttachmentItemV1
): ConversationAssetRegistrationPreparationMaterial | null {
  const objectKey = `${item.objectKey ?? ''}`.trim();
  if (!objectKey) {
    return null;
  }

  const platform = `${item.platform ?? ''}`.trim();
  const instanceId = `${item.instanceId ?? ''}`.trim();
  const accountId = `${item.accountId ?? ''}`.trim();
  const conversationId = `${item.conversationId ?? ''}`.trim();
  const kind = `${item.kind ?? ''}`.trim();

  if (!platform || !instanceId || !accountId || !conversationId || !kind) {
    return null;
  }

  return {
    assetLocalId: item.assetLocalId,
    platform,
    instanceId,
    accountId,
    conversationId,
    messageId: item.messageId ?? null,
    kind,
    mimeType: item.mimeType ?? null,
    fileName: item.fileName ?? null,
    sizeBytes: item.sizeBytes ?? null,
    sha256: item.sha256 ?? null,
    localStagingPath: item.localStagingPath ?? null,
    objectKey
  };
}

export function buildConversationAssetRegistrationPreparationResult(
  input: ConversationAssetRegistrationPreparationInput,
  attachmentItems: ConversationArchiveQueryConversationAttachmentItemV1[]
): ConversationAssetRegistrationPreparationResult {
  const normalizedLimit = Math.max(1, Math.min(200, Math.trunc(input.limit || 50)));
  const filtered = attachmentItems
    .filter((item) => item.processingAction === 'register_asset_service')
    .slice(0, normalizedLimit);

  const items: ConversationAssetRegistrationPreparationItem[] = filtered.map((item) => {
    const objectKey = `${item.objectKey ?? ''}`.trim();
    const registrationMaterial = buildRegistrationMaterial(item);
    const registrationReady = Boolean(registrationMaterial);
    let registrationBlockingReason: string | null = null;

    if (!objectKey) {
      registrationBlockingReason = 'missing_object_key';
    } else if (!registrationMaterial) {
      registrationBlockingReason = 'missing_registration_identity';
    }

    return {
      ...item,
      registrationReady,
      registrationBlockingReason,
      registrationMaterial
    };
  });

  return {
    input: {
      limit: normalizedLimit
    },
    summary: {
      itemCount: items.length,
      readyCount: items.filter((item) => item.registrationReady).length,
      missingObjectKeyCount: items.filter((item) => item.registrationBlockingReason === 'missing_object_key').length,
      missingIdentityCount: items.filter((item) => item.registrationBlockingReason === 'missing_registration_identity').length
    },
    items
  };
}
