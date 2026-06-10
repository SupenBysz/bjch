export type DesktopClientErrorDomain =
  | 'translation'
  | 'quickPhrase'
  | 'validContact'
  | 'plugin'
  | 'network'
  | 'update'
  | 'account'
  | 'unknown';

export type DesktopClientErrorDescriptor = {
  code: string;
  domain: DesktopClientErrorDomain;
  defaultMessage: string;
};

const fallbackError: DesktopClientErrorDescriptor = {
  code: 'desktop_client_unknown_error',
  domain: 'unknown',
  defaultMessage: '操作失败，请稍后重试。'
};

const errorDescriptors: Record<string, DesktopClientErrorDescriptor> = {
  desktop_client_unknown_error: fallbackError,
  desktop_client_network_timeout: {
    code: 'desktop_client_network_timeout',
    domain: 'network',
    defaultMessage: '网络响应超时，请检查网络后重试。'
  },
  desktop_client_plugin_unavailable: {
    code: 'desktop_client_plugin_unavailable',
    domain: 'plugin',
    defaultMessage: '插件能力暂不可用，请刷新后重试。'
  }
};

export function resolveDesktopClientErrorDescriptor(code?: string | null): DesktopClientErrorDescriptor {
  if (!code) return fallbackError;
  return errorDescriptors[code] ?? {
    code,
    domain: 'unknown',
    defaultMessage: fallbackError.defaultMessage
  };
}

export function formatDesktopClientError(code?: string | null): string {
  return resolveDesktopClientErrorDescriptor(code).defaultMessage;
}
