import { IconExternalLink, IconLoader2 } from '@tabler/icons-react';
import type { AnnouncementLocaleV1, ClientAnnouncementV1 } from '@kt4/contracts';

export type AnnouncementContentVariant = 'center' | 'modal' | 'detail';

interface AnnouncementContentProps {
  item: ClientAnnouncementV1 | null;
  locale: AnnouncementLocaleV1;
  loading?: boolean;
  variant?: AnnouncementContentVariant;
  emptyTitle?: string;
  emptyDescription?: string;
  dismissLabel?: string;
  brandLogoUrl?: string;
  brandLogoText?: string;
  onDismiss?: (item: ClientAnnouncementV1) => void;
  onAction?: (item: ClientAnnouncementV1) => void;
}

interface AnnouncementBrandIconProps {
  className: string;
  brandLogoUrl?: string;
  brandLogoText?: string;
}

export function AnnouncementBrandIcon({ className, brandLogoUrl, brandLogoText }: AnnouncementBrandIconProps) {
  const displayText = (brandLogoText ?? '').trim().slice(0, 2) || 'KT';
  return (
    <span className={className} aria-hidden="true">
      {brandLogoUrl ? <img src={brandLogoUrl} alt="" /> : <span>{displayText}</span>}
    </span>
  );
}

export function formatAnnouncementDate(value: string | undefined, locale: AnnouncementLocaleV1) {
  if (!value) {
    return '';
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return '';
  }
  return new Intl.DateTimeFormat(locale === 'en-US' ? 'en-US' : 'zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(timestamp));
}

export function announcementSeverityLabel(item: ClientAnnouncementV1, locale: AnnouncementLocaleV1) {
  const zh = locale !== 'en-US';
  if (item.severity === 'critical') {
    return zh ? '重要' : 'Critical';
  }
  if (item.severity === 'warning') {
    return zh ? '提醒' : 'Warning';
  }
  if (item.severity === 'success') {
    return zh ? '更新' : 'Update';
  }
  return zh ? '公告' : 'Info';
}

export function announcementSeverityTitle(item: ClientAnnouncementV1, locale: AnnouncementLocaleV1) {
  const zh = locale !== 'en-US';
  if (item.severity === 'critical') {
    return zh ? '重要公告' : 'Critical announcement';
  }
  if (item.severity === 'warning') {
    return zh ? '提醒公告' : 'Warning announcement';
  }
  if (item.severity === 'success') {
    return zh ? '更新公告' : 'Update announcement';
  }
  return zh ? '平台公告' : 'Announcement';
}

export function isSafeAnnouncementUrl(value: string | undefined) {
  if (!value) {
    return false;
  }
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function resolveActionLabel(item: ClientAnnouncementV1, locale: AnnouncementLocaleV1) {
  return item.action?.label || (locale === 'zh-CN' ? '查看详情' : 'Open');
}

function resolveDismissLabel(locale: AnnouncementLocaleV1, dismissLabel?: string) {
  return dismissLabel || (locale === 'zh-CN' ? '不再显示' : 'Dismiss');
}

export function AnnouncementContent({
  item,
  locale,
  loading = false,
  variant = 'detail',
  emptyTitle,
  emptyDescription,
  dismissLabel,
  brandLogoUrl,
  brandLogoText,
  onDismiss,
  onAction
}: AnnouncementContentProps) {
  if (loading) {
    return (
      <section className="announcement-content announcement-content--state" data-variant={variant}>
        <IconLoader2 size={18} stroke={1.8} />
        <span>{locale === 'zh-CN' ? '正在加载公告...' : 'Loading announcement...'}</span>
      </section>
    );
  }

  if (!item) {
    return (
      <section className="announcement-content announcement-content--empty" data-variant={variant}>
        <AnnouncementBrandIcon className="announcement-content__empty-brand-icon" brandLogoUrl={brandLogoUrl} brandLogoText={brandLogoText} />
        <h2>{emptyTitle || (locale === 'zh-CN' ? '暂无公告' : 'No announcement')}</h2>
        {emptyDescription ? <p>{emptyDescription}</p> : null}
      </section>
    );
  }

  const summaryText = item.summary.trim();
  const bodyText = item.body.trim();
  const displaySummary = summaryText && bodyText && summaryText !== bodyText ? summaryText : '';
  const displayBody = bodyText || summaryText || item.title;
  const hasAction = Boolean(item.action && item.action.type !== 'none' && onAction);
  const dateLabel = formatAnnouncementDate(item.publishedAt, locale);
  const summaryLabel = locale === 'zh-CN' ? '摘要' : 'Summary';
  const bodyLabel = locale === 'zh-CN' ? '正文' : 'Details';

  return (
    <section
      className="announcement-content"
      data-variant={variant}
      data-severity={item.severity}
      data-unread={item.readAt ? 'false' : 'true'}
    >
      <AnnouncementBrandIcon className="announcement-content__watermark announcement-content__watermark--brand" brandLogoUrl={brandLogoUrl} brandLogoText={brandLogoText} />
      <div className="announcement-content__heading">
        <div className="announcement-content__eyebrow">
          <AnnouncementBrandIcon className="announcement-content__title-icon" brandLogoUrl={brandLogoUrl} brandLogoText={brandLogoText} />
          <span>{announcementSeverityTitle(item, locale)}</span>
          {item.pinned ? <span className="announcement-content__pill">{locale === 'zh-CN' ? '置顶' : 'Pinned'}</span> : null}
          {!item.readAt ? <span className="announcement-content__pill announcement-content__pill--unread">{locale === 'zh-CN' ? '未读' : 'Unread'}</span> : null}
        </div>
        <h2>{item.title}</h2>
        <div className="announcement-content__meta">
          {dateLabel ? <span>{dateLabel}</span> : null}
          <span>{announcementSeverityLabel(item, locale)}</span>
        </div>
      </div>

      {displaySummary ? (
        <section className="announcement-content__summary" aria-label={summaryLabel}>
          <span className="announcement-content__section-label">{summaryLabel}</span>
          <p>{displaySummary}</p>
        </section>
      ) : null}

      <article className="announcement-content__body" aria-label={bodyLabel}>
        {displaySummary ? <span className="announcement-content__section-label">{bodyLabel}</span> : null}
        <p>{displayBody}</p>
      </article>

      {onDismiss || hasAction ? (
        <footer className="announcement-content__footer">
          {onDismiss ? (
            <button type="button" className="announcement-content__dismiss" onClick={() => onDismiss(item)}>
              {resolveDismissLabel(locale, dismissLabel)}
            </button>
          ) : null}
          {hasAction ? (
            <button type="button" className="announcement-content__action" onClick={() => onAction?.(item)}>
              <span>{resolveActionLabel(item, locale)}</span>
              <IconExternalLink size={14} stroke={1.8} />
            </button>
          ) : null}
        </footer>
      ) : null}
    </section>
  );
}
