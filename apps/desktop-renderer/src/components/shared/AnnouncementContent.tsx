import { DEFAULT_DESKTOP_UI_LOCALE, normalizeDesktopUiLocale, type DesktopUiLocale } from '../../i18n/locales';
import { t } from '../../i18n/t';
import { IconBell, IconExternalLink, IconLoader2 } from '@tabler/icons-react';
import type { AnnouncementLocaleV1, ClientAnnouncementV1 } from '@kt4/contracts';
import announcementIcon from '../../assets/home/home-announcement-icon.png';
import announcementIconFlipped from '../../assets/home/home-announcement-icon-flipped.png';

export type AnnouncementContentVariant = 'center' | 'modal' | 'detail';

interface AnnouncementContentProps {
  item: ClientAnnouncementV1 | null;
  locale: DesktopUiLocale | AnnouncementLocaleV1;
  loading?: boolean;
  variant?: AnnouncementContentVariant;
  emptyTitle?: string;
  emptyDescription?: string;
  dismissLabel?: string;
  onDismiss?: (item: ClientAnnouncementV1) => void;
  onAction?: (item: ClientAnnouncementV1) => void;
}

interface AnnouncementTextWithActionProps {
  as?: 'p' | 'span';
  text: string;
  item: ClientAnnouncementV1 | null;
  locale: DesktopUiLocale | AnnouncementLocaleV1;
  onAction?: (item: ClientAnnouncementV1) => void;
  actionClassName?: string;
}

export function formatAnnouncementDate(value: string | undefined, locale: DesktopUiLocale | AnnouncementLocaleV1) {
  if (!value) {
    return '';
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) {
    return '';
  }
  const uiLocale = normalizeDesktopUiLocale(locale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  return new Intl.DateTimeFormat(uiLocale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(timestamp));
}

export function announcementSeverityLabel(item: ClientAnnouncementV1, locale: DesktopUiLocale | AnnouncementLocaleV1) {
  const uiLocale = normalizeDesktopUiLocale(locale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  if (item.severity === 'critical') {
    return t(uiLocale, 'announcement.severity.critical');
  }
  if (item.severity === 'warning') {
    return t(uiLocale, 'announcement.severity.warning');
  }
  if (item.severity === 'success') {
    return t(uiLocale, 'announcement.severity.success');
  }
  return t(uiLocale, 'announcement.severity.info');
}

export function announcementSeverityTitle(item: ClientAnnouncementV1, locale: DesktopUiLocale | AnnouncementLocaleV1) {
  const uiLocale = normalizeDesktopUiLocale(locale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  if (item.severity === 'critical') {
    return t(uiLocale, 'announcement.severityTitle.critical');
  }
  if (item.severity === 'warning') {
    return t(uiLocale, 'announcement.severityTitle.warning');
  }
  if (item.severity === 'success') {
    return t(uiLocale, 'announcement.severityTitle.success');
  }
  return t(uiLocale, 'announcement.severityTitle.info');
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

function resolveActionLabel(item: ClientAnnouncementV1, locale: DesktopUiLocale | AnnouncementLocaleV1) {
  const uiLocale = normalizeDesktopUiLocale(locale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  return item.action?.label || t(uiLocale, 'announcement.action.open');
}

function resolveDismissLabel(locale: DesktopUiLocale | AnnouncementLocaleV1, dismissLabel?: string) {
  const uiLocale = normalizeDesktopUiLocale(locale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  return dismissLabel || t(uiLocale, 'announcement.dismiss');
}

export function AnnouncementTextWithAction({
  as = 'p',
  text,
  item,
  locale,
  onAction,
  actionClassName
}: AnnouncementTextWithActionProps) {
  const Tag = as;
  const actionLabel = item && onAction && item.action && item.action.type !== 'none'
    ? resolveActionLabel(item, locale).trim()
    : '';
  const firstMatchIndex = actionLabel ? text.indexOf(actionLabel) : -1;

  if (!item || !onAction || !actionLabel || firstMatchIndex < 0) {
    return <Tag>{text}</Tag>;
  }

  const before = text.slice(0, firstMatchIndex);
  const after = text.slice(firstMatchIndex + actionLabel.length);
  return (
    <Tag>
      {before}
      <button
        type="button"
        className={actionClassName ?? 'announcement-content__inline-action'}
        onClick={() => onAction(item)}
      >
        {actionLabel}
      </button>
      {after}
    </Tag>
  );
}

export function AnnouncementContent({
  item,
  locale,
  loading = false,
  variant = 'detail',
  emptyTitle,
  emptyDescription,
  dismissLabel,
  onDismiss,
  onAction
}: AnnouncementContentProps) {
  const uiLocale = normalizeDesktopUiLocale(locale) ?? DEFAULT_DESKTOP_UI_LOCALE;
  if (loading) {
    return (
      <section className="announcement-content announcement-content--state" data-variant={variant}>
        <IconLoader2 size={18} stroke={1.8} />
        <span>{t(uiLocale, 'announcement.loading')}</span>
      </section>
    );
  }

  if (!item) {
    return (
      <section className="announcement-content announcement-content--empty" data-variant={variant}>
        <IconBell size={22} stroke={1.7} />
        <h2>{emptyTitle || t(uiLocale, 'announcement.emptyTitle')}</h2>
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
  const summaryLabel = t(uiLocale, 'announcement.summary');
  const bodyLabel = t(uiLocale, 'announcement.details');

  return (
    <section
      className="announcement-content"
      data-variant={variant}
      data-severity={item.severity}
      data-unread={item.readAt ? 'false' : 'true'}
    >
      <span className="announcement-content__watermark" aria-hidden="true">
        <img src={announcementIconFlipped} alt="" />
      </span>
      <div className="announcement-content__heading">
        <div className="announcement-content__eyebrow">
          <span className="announcement-content__title-icon" aria-hidden="true">
            <img src={announcementIcon} alt="" />
          </span>
          <span>{announcementSeverityTitle(item, locale)}</span>
          {item.pinned ? <span className="announcement-content__pill">{t(uiLocale, 'announcement.pinned')}</span> : null}
          {!item.readAt ? <span className="announcement-content__pill announcement-content__pill--unread">{t(uiLocale, 'announcement.unread')}</span> : null}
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
          <AnnouncementTextWithAction
            text={displaySummary}
            item={item}
            locale={locale}
            onAction={onAction}
          />
        </section>
      ) : null}

      <article className="announcement-content__body" aria-label={bodyLabel}>
        {displaySummary ? <span className="announcement-content__section-label">{bodyLabel}</span> : null}
        <AnnouncementTextWithAction
          text={displayBody}
          item={item}
          locale={locale}
          onAction={onAction}
        />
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
