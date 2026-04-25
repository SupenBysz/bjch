export type AnnouncementLocaleV1 = 'zh-CN' | 'en-US';

export type AnnouncementSeverityV1 = 'info' | 'success' | 'warning' | 'critical';

export type AnnouncementPlacementV1 = 'home_card' | 'panel' | 'modal';

export type AnnouncementActionTypeV1 = 'none' | 'internal_route' | 'external_url';

export type AnnouncementOpenSourceV1 = 'home_card' | 'panel' | 'modal' | 'list' | 'detail';

export interface ClientAnnouncementActionV1 {
  type: AnnouncementActionTypeV1;
  label?: string;
  route?: string;
  url?: string;
}

export interface ClientAnnouncementV1 {
  id: string;
  version: number;
  severity: AnnouncementSeverityV1;
  placements: AnnouncementPlacementV1[];
  title: string;
  summary: string;
  body: string;
  locale: AnnouncementLocaleV1;
  priority: number;
  pinned: boolean;
  modalOnFirstSeen: boolean;
  startsAt: string;
  endsAt?: string;
  publishedAt: string;
  updatedAt: string;
  readAt?: string;
  dismissedAt?: string;
  action?: ClientAnnouncementActionV1;
  tags?: string[];
}

export interface ClientAnnouncementListRequestV1 {
  locale: AnnouncementLocaleV1;
  placement?: AnnouncementPlacementV1[];
  limit?: number;
  offset?: number;
}

export interface ClientAnnouncementListResponseV1 {
  items: ClientAnnouncementV1[];
  unreadCount: number;
  total?: number;
  serverTime?: string;
  nextPollAfterSec?: number;
  nextPollAfterSeconds?: number;
}

export interface ClientAnnouncementReadRequestV1 {
  version: number;
  readAt: string;
  source: AnnouncementOpenSourceV1;
}

export interface ClientAnnouncementDismissRequestV1 {
  version: number;
  dismissedAt: string;
  source: AnnouncementOpenSourceV1;
}

export interface ClientAnnouncementUnreadCountResponseV1 {
  unreadCount: number;
  highestSeverity?: AnnouncementSeverityV1;
}

export type ClientAnnouncementSnapshotStatusV1 =
  | 'ready'
  | 'degraded'
  | 'unauthenticated'
  | 'not_configured';

export type ClientAnnouncementSnapshotSourceV1 = 'service' | 'cache' | 'static';

export interface ClientAnnouncementSnapshotV1 {
  status: ClientAnnouncementSnapshotStatusV1;
  source: ClientAnnouncementSnapshotSourceV1;
  locale: AnnouncementLocaleV1;
  items: ClientAnnouncementV1[];
  homeItem: ClientAnnouncementV1 | null;
  panelItems: ClientAnnouncementV1[];
  modalItem: ClientAnnouncementV1 | null;
  unreadCount: number;
  serverTime?: string;
  nextPollAfterSec?: number;
  fetchedAt?: string;
  expiresAt?: string;
  lastError?: string;
}

export interface ClientAnnouncementChangedEventV1 {
  snapshot: ClientAnnouncementSnapshotV1;
}
