import type { PluginPreparedArtifacts } from '@kt4/plugin-host';

function createPreparedArtifacts(runtime: string, styles?: string): PluginPreparedArtifacts {
  return {
    preparedAt: new Date().toISOString(),
    runtime,
    runtimeBytes: Buffer.byteLength(runtime, 'utf8'),
    styles,
    stylesBytes: styles ? Buffer.byteLength(styles, 'utf8') : undefined
  };
}

const contactProfileInjectedPanelRuntime = String.raw`
    function createKt4ContactProfileInjectedPanel(options) {
      const bridge = options && options.bridge;
      const document = options && options.document;
      const window = options && options.window;
      const fallbackFocus = options && options.fallbackFocus;
      const locale = options && options.locale === 'en-US' ? 'en-US' : 'zh-CN';
      const panelId = 'kt4-contact-profile-injected-panel-root';
      const styleId = 'kt4-contact-profile-injected-panel-style';
      const labels = locale === 'zh-CN'
        ? {
            title: '客户附加信息',
            createHint: '当前客户还未建档，保存后会自动创建客户档案。',
            loading: '正在加载客户资料...',
            empty: '暂无可编辑字段',
            save: '保存',
            reset: '重置',
            cancel: '取消',
            saved: '已保存',
            failed: '保存失败',
            loadFailed: '加载失败',
            profile: '资料信息',
            tags: '标签信息',
            select: '请选择',
            chooseLanguage: '选择语言',
            fieldColor: '字段颜色',
            valueColor: '值颜色'
          }
        : {
            title: 'Customer Extra Info',
            createHint: 'This customer is not profiled yet. Saving will create a profile.',
            loading: 'Loading customer profile...',
            empty: 'No editable fields',
            save: 'Save',
            reset: 'Reset',
            cancel: 'Cancel',
            saved: 'Saved',
            failed: 'Save failed',
            loadFailed: 'Load failed',
            profile: 'Profile',
            tags: 'Tags',
            select: 'Select',
            chooseLanguage: 'Select language',
            fieldColor: 'Field color',
            valueColor: 'Value color'
          };
      const panelDefaultColor = '#2563eb';
      const panelLanguageOptions = [
        { value: 'zh-CN', zh: '简体中文', en: 'Simplified Chinese' },
        { value: 'zh-TW', zh: '繁體中文', en: 'Traditional Chinese' },
        { value: 'ja-JP', zh: '日语', en: 'Japanese' },
        { value: 'ko-KR', zh: '韩语', en: 'Korean' },
        { value: 'th-TH', zh: '泰语', en: 'Thai' },
        { value: 'vi-VN', zh: '越南语', en: 'Vietnamese' },
        { value: 'id-ID', zh: '印尼语', en: 'Indonesian' },
        { value: 'ms-MY', zh: '马来语', en: 'Malay' },
        { value: 'hi-IN', zh: '印地语', en: 'Hindi' },
        { value: 'bn-BD', zh: '孟加拉语', en: 'Bengali' },
        { value: 'ta-IN', zh: '泰米尔语', en: 'Tamil' },
        { value: 'te-IN', zh: '泰卢固语', en: 'Telugu' },
        { value: 'ur-PK', zh: '乌尔都语', en: 'Urdu' },
        { value: 'en-GB', zh: '英语（英国）', en: 'English (UK)' },
        { value: 'fr-FR', zh: '法语', en: 'French' },
        { value: 'de-DE', zh: '德语', en: 'German' },
        { value: 'es-ES', zh: '西班牙语', en: 'Spanish' },
        { value: 'it-IT', zh: '意大利语', en: 'Italian' },
        { value: 'pt-PT', zh: '葡萄牙语（欧洲）', en: 'Portuguese (EU)' },
        { value: 'nl-NL', zh: '荷兰语', en: 'Dutch' },
        { value: 'pl-PL', zh: '波兰语', en: 'Polish' },
        { value: 'cs-CZ', zh: '捷克语', en: 'Czech' },
        { value: 'sv-SE', zh: '瑞典语', en: 'Swedish' },
        { value: 'fi-FI', zh: '芬兰语', en: 'Finnish' },
        { value: 'da-DK', zh: '丹麦语', en: 'Danish' },
        { value: 'no-NO', zh: '挪威语', en: 'Norwegian' },
        { value: 'el-GR', zh: '希腊语', en: 'Greek' },
        { value: 'uk-UA', zh: '乌克兰语', en: 'Ukrainian' },
        { value: 'ro-RO', zh: '罗马尼亚语', en: 'Romanian' },
        { value: 'hu-HU', zh: '匈牙利语', en: 'Hungarian' },
        { value: 'ru-RU', zh: '俄语', en: 'Russian' },
        { value: 'en-US', zh: '英语（美国）', en: 'English (US)' },
        { value: 'es-MX', zh: '西班牙语（拉美）', en: 'Spanish (LATAM)' },
        { value: 'pt-BR', zh: '葡萄牙语（巴西）', en: 'Portuguese (BR)' },
        { value: 'fr-CA', zh: '法语（加拿大）', en: 'French (Canada)' },
        { value: 'ar-SA', zh: '阿拉伯语', en: 'Arabic' },
        { value: 'he-IL', zh: '希伯来语', en: 'Hebrew' },
        { value: 'fa-IR', zh: '波斯语', en: 'Persian' },
        { value: 'tr-TR', zh: '土耳其语', en: 'Turkish' },
        { value: 'sw-KE', zh: '斯瓦希里语', en: 'Swahili' },
        { value: 'am-ET', zh: '阿姆哈拉语', en: 'Amharic' },
        { value: 'af-ZA', zh: '南非荷兰语', en: 'Afrikaans' },
        { value: 'zu-ZA', zh: '祖鲁语', en: 'Zulu' },
        { value: 'en-AU', zh: '英语（澳大利亚）', en: 'English (AU)' },
        { value: 'en-NZ', zh: '英语（新西兰）', en: 'English (NZ)' },
        { value: 'mi-NZ', zh: '毛利语', en: 'Maori' }
      ];
      let state = null;

      function normalizePanelText(value) {
        if (typeof value === 'string') {
          return value.replace(/\u200e/g, '').replace(/\s+/g, ' ').trim();
        }
        if (typeof value === 'number' || typeof value === 'boolean') {
          return String(value).trim();
        }
        if (Array.isArray(value)) {
          return value.map(normalizePanelText).filter(Boolean).join(' / ');
        }
        return '';
      }

      function escapePanelHtml(value) {
        return String(value == null ? '' : value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function stablePanelSerialize(value) {
        if (value === null || typeof value !== 'object') {
          return JSON.stringify(value);
        }
        if (Array.isArray(value)) {
          return '[' + value.map((entry) => stablePanelSerialize(entry)).join(',') + ']';
        }
        return '{' + Object.keys(value).sort().map((key) => JSON.stringify(key) + ':' + stablePanelSerialize(value[key])).join(',') + '}';
      }

      function normalizePanelDateValue(value) {
        const text = normalizePanelText(value);
        if (!text) {
          return '';
        }
        const parsed = new Date(text);
        if (Number.isNaN(parsed.getTime())) {
          return text;
        }
        return [
          parsed.getFullYear(),
          String(parsed.getMonth() + 1).padStart(2, '0'),
          String(parsed.getDate()).padStart(2, '0')
        ].join('-');
      }

      function normalizePanelDateTimeValue(value) {
        const text = normalizePanelText(value);
        if (!text) {
          return '';
        }
        const parsed = new Date(text);
        if (Number.isNaN(parsed.getTime())) {
          return text;
        }
        return [
          [
            parsed.getFullYear(),
            String(parsed.getMonth() + 1).padStart(2, '0'),
            String(parsed.getDate()).padStart(2, '0')
          ].join('-'),
          [
            String(parsed.getHours()).padStart(2, '0'),
            String(parsed.getMinutes()).padStart(2, '0')
          ].join(':')
        ].join('T');
      }

      function normalizePanelColor(value) {
        const text = normalizePanelText(value);
        if (/^#[0-9a-f]{6}$/i.test(text)) {
          return text;
        }
        if (/^#[0-9a-f]{3}$/i.test(text)) {
          return '#' + text.slice(1).split('').map((char) => char + char).join('');
        }
        return '';
      }

      function resolvePanelColorInputValue(value, fallback) {
        return normalizePanelColor(value) || normalizePanelColor(fallback) || panelDefaultColor;
      }

      function normalizePanelLanguageCode(value) {
        const raw = normalizePanelText(value).replace(/_/g, '-');
        if (!raw) {
          return '';
        }
        const matched = panelLanguageOptions.find((item) => item.value.toLowerCase() === raw.toLowerCase());
        if (matched) {
          return matched.value;
        }
        const normalized = raw.toLowerCase();
        const directMap = {
          zh: 'zh-CN', 'zh-cn': 'zh-CN', 'zh-tw': 'zh-TW', en: 'en-US', 'en-us': 'en-US', 'en-gb': 'en-GB',
          ja: 'ja-JP', 'ja-jp': 'ja-JP', ko: 'ko-KR', 'ko-kr': 'ko-KR', th: 'th-TH', vi: 'vi-VN', id: 'id-ID',
          ms: 'ms-MY', hi: 'hi-IN', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', it: 'it-IT', pt: 'pt-BR', ru: 'ru-RU',
          ar: 'ar-SA', tr: 'tr-TR', fa: 'fa-IR'
        };
        return directMap[normalized] || raw;
      }

      function normalizePanelPositiveFlagValue(value) {
        const normalized = normalizePanelText(value).toLowerCase();
        if (!normalized) {
          return '';
        }
        if (normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'y' || normalized === 'on' || normalized === '已买' || normalized === '已认证') {
          return '1';
        }
        if (normalized === '0' || normalized === 'false' || normalized === 'no' || normalized === 'n' || normalized === 'off' || normalized === '未买' || normalized === '未认证') {
          return '0';
        }
        return normalized;
      }

      function normalizePanelMaritalStatusValue(value) {
        const normalized = normalizePanelText(value);
        const normalizedLower = normalized.toLowerCase();
        const valueMap = {
          '未婚': '0',
          unmarried: '0',
          single: '0',
          '已婚': '1',
          married: '1',
          '离异': '2',
          '离婚': '2',
          divorced: '2'
        };
        return valueMap[normalizedLower] || valueMap[normalized] || normalized;
      }

      function resolvePanelLanguageLabel(value) {
        const normalized = normalizePanelLanguageCode(value);
        if (!normalized) {
          return labels.chooseLanguage;
        }
        const option = panelLanguageOptions.find((item) => item.value.toLowerCase() === normalized.toLowerCase());
        return option ? option[locale === 'zh-CN' ? 'zh' : 'en'] : normalized;
      }

      function normalizePanelLocalizedLabel(value) {
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
          return normalizePanelText(value);
        }
        if (value && typeof value === 'object') {
          const localized = value[locale] ?? value[locale === 'zh-CN' ? 'zh-CN' : 'en-US'] ?? value.zh ?? value.en ?? value.name ?? value.label ?? value.text ?? value.title ?? value.value ?? value.key ?? value.id;
          return normalizePanelText(localized);
        }
        return '';
      }

      function normalizePanelFieldType(field) {
        const rawType = normalizePanelText(
          (field && (field.type || field.fieldType || field.inputType || field.valueType || field.itemType)) || ''
        );
        return rawType.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase().replace(/[\s-]+/g, '_');
      }

      function parsePanelOptionSource(value) {
        if (!value) {
          return [];
        }
        if (Array.isArray(value)) {
          return value;
        }
        if (typeof value === 'string') {
          const text = value.trim();
          if (!text) {
            return [];
          }
          try {
            const parsed = JSON.parse(text);
            return parsePanelOptionSource(parsed);
          } catch (_) {
            return text.split(/[,;|]/).map((entry) => entry.trim()).filter(Boolean);
          }
        }
        if (typeof value === 'object') {
          return Object.keys(value).map((key) => ({ value: key, label: value[key] }));
        }
        return [];
      }

      function normalizePanelFieldOption(option) {
        if (option === null || option === undefined) {
          return null;
        }
        if (typeof option === 'string' || typeof option === 'number' || typeof option === 'boolean') {
          const value = normalizePanelText(option);
          return value ? { value, label: value } : null;
        }
        if (typeof option !== 'object') {
          return null;
        }
        if (option.isEnabled === false) {
          return null;
        }
        const value = normalizePanelText(option.value ?? option.const ?? option.code ?? option.key ?? option.id ?? option.name ?? option.label);
        if (!value) {
          return null;
        }
        const label = normalizePanelLocalizedLabel(option.label ?? option.name ?? option.text ?? option.title) || value;
        return { value, label };
      }

      function normalizePanelFieldOptions(field) {
        if (!field || typeof field !== 'object') {
          return [];
        }
        const rule = typeof field.validationRule === 'string'
          ? (() => {
              try {
                return JSON.parse(field.validationRule);
              } catch (_) {
                return null;
              }
            })()
          : field.validationRule;
        const sources = [
          field.options,
          field.optionList,
          field.enumValues,
          field.allowedValues,
          field.values,
          rule && rule.options,
          rule && rule.optionList,
          rule && rule.enum,
          rule && rule.enums,
          rule && rule.enumValues,
          rule && rule.allowedValues,
          rule && rule.values,
          rule && rule.oneOf
        ];
        const seen = new Set();
        return sources
          .flatMap(parsePanelOptionSource)
          .map(normalizePanelFieldOption)
          .filter((option) => {
            if (!option || seen.has(option.value)) {
              return false;
            }
            seen.add(option.value);
            return true;
          });
      }

      function normalizePanelMultiSelectValue(value) {
        if (Array.isArray(value)) {
          return value.map(normalizePanelText).filter(Boolean);
        }
        if (typeof value === 'string') {
          const text = value.trim();
          if (!text) {
            return [];
          }
          try {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed)) {
              return parsed.map(normalizePanelText).filter(Boolean);
            }
          } catch (_) {}
          if (/[,;|]/.test(text)) {
            return text.split(/[,;|]/).map((entry) => entry.trim()).filter(Boolean);
          }
          return [text];
        }
        return normalizePanelText(value) ? [normalizePanelText(value)] : [];
      }

      function normalizePanelProfileFieldValue(fieldKey, value, meta) {
        if (fieldKey === 'language') {
          return normalizePanelLanguageCode(value);
        }
        if (fieldKey === 'maritalStatus' || fieldKey === 'remarkMaritalStatus') {
          return normalizePanelMaritalStatusValue(value);
        }
        if (fieldKey === 'purchaseStatus' || fieldKey === 'remarkIsCut' || fieldKey === 'certificationStatus' || fieldKey === 'remarkIsCertified') {
          return normalizePanelPositiveFlagValue(value);
        }
        if (meta && meta.type === 'date') {
          return normalizePanelDateValue(value);
        }
        if (meta && meta.type === 'datetime') {
          return normalizePanelDateTimeValue(value);
        }
        if (meta && meta.type === 'multi_select') {
          return normalizePanelMultiSelectValue(value);
        }
        return normalizePanelText(value);
      }

      function getEnabledProfileFields() {
        const fields = state && state.fieldSchemas && Array.isArray(state.fieldSchemas.fields)
          ? state.fieldSchemas.fields
          : [];
        return fields
          .filter((field) => field && field.isEnabled !== false && normalizePanelText(field.fieldKey))
          .sort((a, b) => {
            const leftSectionOrder = getProfileSectionOrder(a && a.position);
            const rightSectionOrder = getProfileSectionOrder(b && b.position);
            if (leftSectionOrder !== rightSectionOrder) {
              return leftSectionOrder - rightSectionOrder;
            }
            const leftOrder = Number.isFinite(a.sortOrder) ? a.sortOrder : 0;
            const rightOrder = Number.isFinite(b.sortOrder) ? b.sortOrder : 0;
            if (leftOrder === rightOrder) {
              return normalizePanelText(a.fieldKey).localeCompare(normalizePanelText(b.fieldKey));
            }
            return leftOrder - rightOrder;
          });
      }

      function getProfileSectionOrder(position) {
        const normalized = normalizePanelText(position || 'profile').toLowerCase();
        if (normalized === 'core' || normalized === 'basic' || normalized === 'basics' || normalized === 'base') {
          return 0;
        }
        if (normalized === 'profile' || normalized === 'profiles') {
          return 1;
        }
        if (normalized === 'extension' || normalized === 'extensions' || normalized === 'extra' || normalized === 'extras') {
          return 2;
        }
        if (normalized === 'system') {
          return 4;
        }
        return 3;
      }

      function getFieldMeta(field) {
        const fieldKey = normalizePanelText(field && field.fieldKey);
        const type = normalizePanelFieldType(field);
        const configuredOptions = normalizePanelFieldOptions(field);
        if (fieldKey === 'language' || type === 'language' || type === 'locale') {
          return { type: 'language' };
        }
        if (fieldKey === 'maritalStatus' || fieldKey === 'remarkMaritalStatus') {
          return {
            type: 'select',
            options: configuredOptions.length > 0 ? configuredOptions : [
              { value: '0', label: locale === 'zh-CN' ? '未婚' : 'Unmarried' },
              { value: '1', label: locale === 'zh-CN' ? '已婚' : 'Married' },
              { value: '2', label: locale === 'zh-CN' ? '离异' : 'Divorced' }
            ]
          };
        }
        if (fieldKey === 'purchaseStatus' || fieldKey === 'remarkIsCut') {
          return {
            type: 'select',
            options: configuredOptions.length > 0 ? configuredOptions : [
              { value: '0', label: locale === 'zh-CN' ? '未买' : 'Not purchased' },
              { value: '1', label: locale === 'zh-CN' ? '已买' : 'Purchased' }
            ]
          };
        }
        if (fieldKey === 'certificationStatus' || fieldKey === 'remarkIsCertified') {
          return {
            type: 'select',
            options: configuredOptions.length > 0 ? configuredOptions : [
              { value: '0', label: locale === 'zh-CN' ? '未认证' : 'Not certified' },
              { value: '1', label: locale === 'zh-CN' ? '已认证' : 'Certified' }
            ]
          };
        }
        if (type === 'select' || type === 'single_select' || type === 'single' || type === 'dropdown' || type === 'radio' || type === 'enum') {
          return { type: 'select', options: configuredOptions };
        }
        if (type === 'multi_select' || type === 'multiple_select' || type === 'multi' || type === 'checkboxes' || type === 'checkbox_group') {
          return { type: 'multi_select', options: configuredOptions };
        }
        if (type === 'boolean' || type === 'bool' || type === 'switch') {
          return {
            type: 'select',
            options: configuredOptions.length > 0 ? configuredOptions : [
              { value: 'true', label: locale === 'zh-CN' ? '是' : 'Yes' },
              { value: 'false', label: locale === 'zh-CN' ? '否' : 'No' }
            ]
          };
        }
        if (type === 'date' || fieldKey === 'beginTime' || fieldKey === 'remarkBirthday') {
          return { type: 'date' };
        }
        if (type === 'datetime' || type === 'date_time' || type === 'timestamp') {
          return { type: 'datetime' };
        }
        if (type === 'integer' || type === 'int') {
          return { type: 'number', step: '1' };
        }
        if (type === 'number' || type === 'decimal' || type === 'float' || type === 'double') {
          return { type: 'number', step: 'any' };
        }
        if (type === 'textarea' || type === 'long_text' || type === 'multiline' || fieldKey === 'notes' || fieldKey === 'otherRemark') {
          return { type: 'textarea' };
        }
        return { type: 'text' };
      }

      let panelThemeListenerInstalled = false;
      let panelMessageTimer = 0;

      function normalizePanelTheme(value) {
        return value === 'light' ? 'light' : 'dark';
      }

      function resolvePanelTheme() {
        const htmlTheme = document && document.documentElement
          ? document.documentElement.getAttribute('data-kt4-desktop-theme')
          : '';
        const bodyTheme = document && document.body
          ? document.body.getAttribute('data-kt4-desktop-theme')
          : '';
        return normalizePanelTheme(
          (window && (window.__kt4DesktopTheme || window.__kt4WorkspaceTheme)) || htmlTheme || bodyTheme
        );
      }

      function applyPanelTheme(value) {
        const theme = normalizePanelTheme(value || resolvePanelTheme());
        if (window) {
          window.__kt4DesktopTheme = theme;
          window.__kt4WorkspaceTheme = theme;
        }
        if (document && document.documentElement) {
          document.documentElement.setAttribute('data-kt4-desktop-theme', theme);
        }
        if (document && document.body) {
          document.body.setAttribute('data-kt4-desktop-theme', theme);
        }
        const root = document && document.getElementById(panelId);
        if (root) {
          root.dataset.kt4Theme = theme;
        }
        return theme;
      }

      function installPanelThemeListener() {
        if (panelThemeListenerInstalled) {
          return;
        }
        panelThemeListenerInstalled = true;
        if (window) {
          window.__kt4SetDesktopTheme = applyPanelTheme;
          window.addEventListener('kt4-desktop-theme-change', function(event) {
            applyPanelTheme(event && event.detail && event.detail.theme);
          });
        }
        if (document) {
          document.addEventListener('kt4-desktop-theme-change', function(event) {
            applyPanelTheme(event && event.detail && event.detail.theme);
          });
        }
      }

      function ensurePanelStyle() {
        if (!document || document.getElementById(styleId)) {
          return;
        }
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = [
          '.kt4-contact-profile-panel-root{position:fixed;inset:0;z-index:2147483646;pointer-events:none;font-family:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;}',
          '.kt4-contact-profile-panel{position:absolute;top:0;right:0;bottom:0;width:min(342px,calc(100vw - 58px));box-sizing:border-box;pointer-events:auto;color:#eef2f7;color-scheme:dark;background:linear-gradient(180deg,rgba(25,29,36,.96),rgba(12,14,18,.94));border-left:1px solid rgba(255,255,255,.13);box-shadow:-22px 0 48px rgba(0,0,0,.36);backdrop-filter:blur(18px);transform:translateX(0);animation:kt4ContactProfilePanelIn 180ms cubic-bezier(.2,.8,.2,1);}',
          '.kt4-contact-profile-panel[data-repaint="true"]{animation:none;}',
          '@keyframes kt4ContactProfilePanelIn{from{transform:translateX(104%);}to{transform:translateX(0);}}',
          '.kt4-contact-profile-panel__rail{position:absolute;left:-46px;top:92px;width:46px;padding:8px 5px;box-sizing:border-box;display:flex;flex-direction:column;gap:7px;align-items:center;border-radius:18px 0 0 18px;background:rgba(20,24,31,.88);border:1px solid rgba(255,255,255,.12);border-right:none;box-shadow:-12px 12px 30px rgba(0,0,0,.24);backdrop-filter:blur(14px);}',
          '.kt4-contact-profile-panel__rail-button{width:32px;height:32px;border:0;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;color:#f7f9fc;background:transparent;cursor:pointer;transition:background-color 140ms ease,color 140ms ease,opacity 140ms ease,transform 140ms ease;}',
          '.kt4-contact-profile-panel__rail-button:hover:not(:disabled){background:rgba(255,255,255,.13);transform:translateX(-1px);}',
          '.kt4-contact-profile-panel__rail-button:disabled{opacity:.32;cursor:not-allowed;}',
          '.kt4-contact-profile-panel__rail-button[data-action="save"]{color:#5ee6a8;}',
          '.kt4-contact-profile-panel__rail-button[data-action="reset"]{color:#f3c86b;}',
          '.kt4-contact-profile-panel__rail-button[data-action="cancel"]{color:#f08f8f;}',
          '.kt4-contact-profile-panel__rail-button svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}',
          '.kt4-contact-profile-panel__shell{height:100%;display:flex;flex-direction:column;min-width:0;}',
          '.kt4-contact-profile-panel__header{padding:20px 18px 13px;border-bottom:1px solid rgba(255,255,255,.09);}',
          '.kt4-contact-profile-panel__eyebrow{font-size:12px;color:rgba(226,232,240,.58);margin-bottom:5px;}',
          '.kt4-contact-profile-panel__title{font-size:18px;line-height:1.25;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
          '.kt4-contact-profile-panel__subtitle{margin-top:5px;font-size:12px;color:rgba(226,232,240,.62);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
          '.kt4-contact-profile-panel__body{flex:1;min-height:0;overflow:auto;padding:14px 14px 22px;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.44) transparent;}',
          '.kt4-contact-profile-panel__body::-webkit-scrollbar{width:8px;}',
          '.kt4-contact-profile-panel__body::-webkit-scrollbar-thumb{background:rgba(148,163,184,.34);border-radius:999px;border:2px solid transparent;background-clip:content-box;}',
          '.kt4-contact-profile-panel__note{font-size:12px;line-height:1.55;color:rgba(226,232,240,.64);padding:10px 12px;border:1px solid rgba(255,255,255,.08);border-radius:14px;background:rgba(255,255,255,.04);margin-bottom:12px;}',
          '.kt4-contact-profile-panel__note[data-tone="error"]{color:#ffc6c6;border-color:rgba(248,113,113,.24);background:rgba(127,29,29,.22);}',
          '.kt4-contact-profile-panel__note[data-tone="success"]{color:#bdf7d8;border-color:rgba(94,230,168,.22);background:rgba(20,83,45,.18);}',
          '.kt4-contact-profile-panel-message-layer{display:block;width:100%;box-sizing:border-box;margin:0 0 12px;pointer-events:none;}',
          '.kt4-contact-profile-panel-message{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;min-height:32px;padding:6px 12px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(25,29,36,.96);box-shadow:none;color:rgba(226,232,240,.9);font-size:13px;font-weight:500;line-height:1.45;text-align:center;}',
          '.kt4-contact-profile-panel-message[data-tone="error"]{border-color:rgba(248,113,113,.24);color:#ffc6c6;}',
          '.kt4-contact-profile-panel-message[data-tone="success"]{border-color:rgba(94,230,168,.22);color:#bdf7d8;}',
          '.kt4-contact-profile-panel__section{margin-top:14px;}',
          '.kt4-contact-profile-panel__section-title{font-size:13px;font-weight:700;color:rgba(255,255,255,.88);margin:0 0 8px;}',
          '.kt4-contact-profile-panel__field{position:relative;display:grid;grid-template-columns:84px minmax(0,1fr) 28px;gap:8px;align-items:center;margin-bottom:8px;padding:8px 9px;border:1px solid rgba(255,255,255,.08);border-radius:13px;background:rgba(255,255,255,.045);}',
          '.kt4-contact-profile-panel__field[data-multiline="true"]{align-items:start;}',
          '.kt4-contact-profile-panel__label{font-size:12px;color:rgba(226,232,240,.62);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
          '.kt4-contact-profile-panel__field-control{min-width:0;}',
          '.kt4-contact-profile-panel__input,.kt4-contact-profile-panel__select,.kt4-contact-profile-panel__textarea,.kt4-contact-profile-panel__picker{width:100%;box-sizing:border-box;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-size:13px;line-height:1.35;min-width:0;text-align:right;}',
          '.kt4-contact-profile-panel__select{text-align:right;padding-right:0;}',
          '.kt4-contact-profile-panel__input[type="date"],.kt4-contact-profile-panel__input[type="datetime-local"]{color-scheme:dark;}',
          '.kt4-contact-profile-panel__input[type="date"]::-webkit-calendar-picker-indicator,.kt4-contact-profile-panel__input[type="datetime-local"]::-webkit-calendar-picker-indicator{opacity:.88;filter:brightness(0) saturate(100%) invert(88%) sepia(35%) saturate(748%) hue-rotate(340deg) brightness(103%) contrast(101%);cursor:pointer;}',
          '.kt4-contact-profile-panel__textarea{text-align:left;}',
          '.kt4-contact-profile-panel__textarea{resize:vertical;min-height:66px;}',
          '.kt4-contact-profile-panel__select option{color:#111827;background:#fff;}',
          '.kt4-contact-profile-panel__picker{padding:0;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
          '.kt4-contact-profile-panel__picker:hover{color:#f3c86b;}',
          '.kt4-contact-profile-panel__color{width:28px;min-width:28px;height:18px;display:block;box-sizing:border-box;padding:0;border:0;border-radius:4px;background:transparent;overflow:hidden;cursor:pointer;appearance:none;-webkit-appearance:none;}',
          '.kt4-contact-profile-panel__color::-webkit-color-swatch-wrapper{padding:0;border:0;border-radius:4px;}',
          '.kt4-contact-profile-panel__color::-webkit-color-swatch{border:1px solid rgba(255,255,255,.2);border-radius:4px;}',
          '.kt4-contact-profile-panel__color:disabled{opacity:.42;cursor:not-allowed;}',
          '.kt4-contact-profile-panel__color-placeholder{display:block;width:28px;min-width:28px;}',
          '.kt4-contact-profile-panel__tag-options{display:flex;flex-wrap:wrap;gap:6px;}',
          '.kt4-contact-profile-panel__tag-option{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.12);font-size:12px;color:rgba(255,255,255,.78);}',
          '.kt4-contact-profile-panel__tag-option input{accent-color:#d5a84f;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel{color:#1f2937;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(246,248,251,.94));border-left-color:rgba(15,23,42,.1);box-shadow:-18px 0 42px rgba(31,41,55,.14);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel{color-scheme:light;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__rail{background:rgba(255,255,255,.9);border-color:rgba(15,23,42,.1);box-shadow:-10px 12px 28px rgba(31,41,55,.12);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__rail-button{color:#334155;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__rail-button[data-action="save"]{color:#35a96f;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__rail-button[data-action="reset"]{color:#b88721;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__rail-button[data-action="cancel"]{color:#c75050;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__rail-button:hover:not(:disabled){background:rgba(15,23,42,.08);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__header{border-bottom-color:rgba(15,23,42,.08);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__title{color:#111827;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__eyebrow,.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__subtitle,.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__label{color:rgba(51,65,85,.62);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__note{color:rgba(51,65,85,.72);background:rgba(255,255,255,.58);border-color:rgba(15,23,42,.08);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel-message{background:rgba(255,255,255,.96);border-color:rgba(15,23,42,.1);box-shadow:0 6px 16px rgba(31,41,55,.12);color:rgba(15,23,42,.86);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel-message[data-tone="error"]{border-color:rgba(199,80,80,.22);color:#c75050;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel-message[data-tone="success"]{border-color:rgba(53,169,111,.22);color:#35a96f;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__section-title{color:rgba(15,23,42,.86);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__field{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.08);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__input,.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__select,.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__textarea,.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__picker{color:#111827;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__picker:hover{color:#b88721;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__color::-webkit-color-swatch{border-color:rgba(15,23,42,.18);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__input[type="date"],.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__input[type="datetime-local"]{color-scheme:light;}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__input[type="date"]::-webkit-calendar-picker-indicator,.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__input[type="datetime-local"]::-webkit-calendar-picker-indicator{opacity:.86;filter:brightness(0) saturate(100%) invert(62%) sepia(24%) saturate(1375%) hue-rotate(359deg) brightness(91%) contrast(88%);}',
          '.kt4-contact-profile-panel-root[data-kt4-theme="light"] .kt4-contact-profile-panel__tag-option{color:rgba(15,23,42,.76);border-color:rgba(15,23,42,.12);}'
        ].join('');
        document.head.appendChild(style);
      }

      function ensurePanelRoot() {
        installPanelThemeListener();
        ensurePanelStyle();
        let root = document.getElementById(panelId);
        if (!root) {
          root = document.createElement('div');
          root.id = panelId;
          root.className = 'kt4-contact-profile-panel-root';
          document.body.appendChild(root);
        }
        root.dataset.kt4Theme = resolvePanelTheme();
        return root;
      }

      function closePanel() {
        if (panelMessageTimer) {
          clearTimeout(panelMessageTimer);
          panelMessageTimer = 0;
        }
        const root = document && document.getElementById(panelId);
        if (root) {
          root.remove();
        }
        state = null;
      }

      function normalizeConversation(input) {
        const conversationId = normalizePanelText(input && input.conversationId);
        const peerId = normalizePanelText((input && (input.peerId || input.chatId)) || conversationId);
        return {
          conversationId,
          peerId,
          title: normalizePanelText(input && input.title) || peerId || conversationId,
          kind: normalizePanelText(input && input.kind) || 'user',
          avatarUrl: normalizePanelText(input && input.avatarUrl) || undefined,
          avatarInitials: normalizePanelText(input && input.avatarInitials) || undefined,
          avatarColor: normalizePanelText(input && input.avatarColor) || undefined,
          firstVisibleMessageDate: normalizePanelText(input && input.firstVisibleMessageDate) || undefined
        };
      }

      function buildDraftProfileData(detail, conversation, fieldSchemas) {
        const profileData = detail && detail.profileData && typeof detail.profileData === 'object' ? detail.profileData : {};
        const draft = {};
        const fields = fieldSchemas && Array.isArray(fieldSchemas.fields) ? fieldSchemas.fields : [];
        fields.forEach((field) => {
          const fieldKey = normalizePanelText(field && field.fieldKey);
          if (!fieldKey || field.isEnabled === false) {
            return;
          }
          const meta = getFieldMeta(field);
          draft[fieldKey] = normalizePanelProfileFieldValue(fieldKey, profileData[fieldKey], meta);
        });
        if (!detail && conversation) {
          draft.name = draft.name || conversation.title || conversation.peerId || conversation.conversationId;
          draft.peerId = conversation.peerId || '';
          draft.conversationId = conversation.conversationId || '';
          draft.kind = conversation.kind || 'user';
        }
        return draft;
      }

      function buildDraftTagValues(tagValues) {
        const draft = {};
        const values = tagValues && Array.isArray(tagValues.values) ? tagValues.values : [];
        values.forEach((entry) => {
          if (!entry || !entry.itemId) {
            return;
          }
          draft[entry.itemId] = {
            itemId: entry.itemId,
            value: normalizePanelText(entry.value),
            values: Array.isArray(entry.values) ? entry.values.map(normalizePanelText).filter(Boolean) : [],
            color: normalizePanelText(entry.color)
          };
        });
        return draft;
      }

      function applyLoadResult(result, statusMessage) {
        const conversation = normalizeConversation((result && result.conversation) || (state && state.conversation) || {});
        state = {
          loading: false,
          saving: false,
          error: '',
          statusMessage: statusMessage || '',
          conversation,
          matchedContactId: result && result.matchedContact ? result.matchedContact.id : '',
          detail: result && result.detail ? result.detail : null,
          fieldSchemas: result && result.fieldSchemas ? result.fieldSchemas : null,
          tagSchema: result && result.tagSchema ? result.tagSchema : null,
          tagValues: result && result.tagValues ? result.tagValues : null,
          profileDraft: buildDraftProfileData(
            result && result.detail ? result.detail : null,
            conversation,
            result && result.fieldSchemas ? result.fieldSchemas : null
          ),
          fieldColorDraft: buildFieldColorDraft(result && result.fieldSchemas ? result.fieldSchemas : null),
          tagDraft: buildDraftTagValues(result && result.tagValues ? result.tagValues : null)
        };
        state.initialSignature = buildCurrentSignature();
      }

      function buildCurrentSignature() {
        return stablePanelSerialize({
          profileDraft: state && state.profileDraft ? state.profileDraft : {},
          fieldColorDraft: state && state.fieldColorDraft ? state.fieldColorDraft : {},
          tagDraft: state && state.tagDraft ? state.tagDraft : {}
        });
      }

      function isDirty() {
        return Boolean(state && !state.loading && state.initialSignature !== buildCurrentSignature());
      }

      function getEnabledTagItems() {
        const schema = state && state.tagSchema;
        return schema && Array.isArray(schema.items)
          ? schema.items.filter((item) => item && item.isEnabled !== false && item.itemType !== 'divider')
          : [];
      }

      function buildFieldColorDraft(fieldSchemas) {
        const draft = {};
        const fields = fieldSchemas && Array.isArray(fieldSchemas.fields) ? fieldSchemas.fields : [];
        fields.forEach((field) => {
          const fieldKey = normalizePanelText(field && field.fieldKey);
          if (fieldKey && field.isEnabled !== false) {
            draft[fieldKey] = normalizePanelColor(field.color);
          }
        });
        return draft;
      }

      function buildFieldColorChanges() {
        const changes = [];
        const fieldColorDraft = state && state.fieldColorDraft ? state.fieldColorDraft : {};
        getEnabledProfileFields().forEach((field) => {
          const fieldKey = normalizePanelText(field && field.fieldKey);
          if (!fieldKey) {
            return;
          }
          const initialColor = normalizePanelColor(field.color);
          const nextColor = normalizePanelColor(fieldColorDraft[fieldKey]);
          if (nextColor && nextColor !== initialColor) {
            changes.push({ fieldKey, color: nextColor });
          }
        });
        return changes;
      }

      function supportsTagValueColor(itemType) {
        return itemType === 'text' || itemType === 'date' || itemType === 'single_select';
      }

      function getEnabledTagOptions(item) {
        return item && Array.isArray(item.options)
          ? item.options.filter((option) => option && option.isEnabled !== false)
          : [];
      }

      function resolveTagOptionColor(option, item) {
        return normalizePanelColor(option && option.color) || normalizePanelColor(item && item.color) || panelDefaultColor;
      }

      function resolveImplicitTagValueColor(item, draft) {
        if (item && item.itemType === 'single_select') {
          const selectedValue = normalizePanelText(draft && draft.value);
          const selectedOption = getEnabledTagOptions(item).find((option) => option.value === selectedValue);
          if (selectedOption) {
            return resolveTagOptionColor(selectedOption, item);
          }
        }
        return normalizePanelColor(item && item.color) || panelDefaultColor;
      }

      function normalizePanelTagMultiValues(values) {
        return Array.isArray(values) ? values.map(normalizePanelText).filter(Boolean) : [];
      }

      function buildTagValueBaselineMap() {
        const baseline = new Map();
        const values = state && state.tagValues && Array.isArray(state.tagValues.values) ? state.tagValues.values : [];
        values.forEach((entry) => {
          const itemId = normalizePanelText(entry && entry.itemId);
          if (itemId) {
            baseline.set(itemId, entry);
          }
        });
        return baseline;
      }

      function buildTagValueChanges() {
        const baseline = buildTagValueBaselineMap();
        return getEnabledTagItems().reduce((changes, item) => {
          const itemId = normalizePanelText(item && item.id);
          if (!itemId) {
            return changes;
          }
          const draft = state.tagDraft[itemId] || { itemId };
          const previous = baseline.get(itemId);
          if (item.itemType === 'multi_select') {
            const values = normalizePanelTagMultiValues(draft.values);
            const previousValues = normalizePanelTagMultiValues(previous && previous.values);
            if (stablePanelSerialize(values) !== stablePanelSerialize(previousValues)) {
              changes.push({ itemId, values });
            }
            return changes;
          }
          const value = normalizePanelText(draft.value);
          const previousValue = normalizePanelText(previous && previous.value);
          const color = supportsTagValueColor(item.itemType) && value ? normalizePanelColor(draft.color) : '';
          const previousColor = supportsTagValueColor(item.itemType) && previous ? normalizePanelColor(previous.color) : '';
          if (value !== previousValue || color !== previousColor) {
            changes.push({
              itemId,
              value,
              color: color || undefined
            });
          }
          return changes;
        }, []);
      }

      function renderIcon(name) {
        if (name === 'save') {
          return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
        }
        if (name === 'reset') {
          return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7v5h5"/><path d="M5.6 12A7 7 0 1 0 8 6.7L4 12"/></svg>';
        }
        return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      }

      function renderProfileField(field) {
        const fieldKey = normalizePanelText(field && field.fieldKey);
        const meta = getFieldMeta(field);
        const value = normalizePanelProfileFieldValue(fieldKey, state.profileDraft[fieldKey], meta);
        const label = normalizePanelText(field && field.label) || fieldKey;
        const common = 'data-profile-field="' + escapePanelHtml(fieldKey) + '"';
        const fieldColorDraft = state && state.fieldColorDraft ? state.fieldColorDraft : {};
        const fieldColor = resolvePanelColorInputValue(fieldColorDraft[fieldKey], field && field.color);
        const colorControl = '<input class="kt4-contact-profile-panel__color" type="color" data-profile-color-field="' + escapePanelHtml(fieldKey) + '" value="' + escapePanelHtml(fieldColor) + '" title="' + escapePanelHtml(labels.fieldColor) + '" aria-label="' + escapePanelHtml(label + ' ' + labels.fieldColor) + '" />';
        if (meta.type === 'textarea') {
          return '<div class="kt4-contact-profile-panel__field" data-multiline="true"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><textarea class="kt4-contact-profile-panel__textarea" rows="3" ' + common + '>' + escapePanelHtml(value) + '</textarea></div>' + colorControl + '</div>';
        }
        if (meta.type === 'language') {
          return '<div class="kt4-contact-profile-panel__field"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><button type="button" class="kt4-contact-profile-panel__picker" data-profile-language-field="' + escapePanelHtml(fieldKey) + '" title="' + escapePanelHtml(labels.chooseLanguage) + '" aria-label="' + escapePanelHtml(label + ' ' + labels.chooseLanguage) + '">' + escapePanelHtml(resolvePanelLanguageLabel(value)) + '</button></div>' + colorControl + '</div>';
        }
        if (meta.type === 'select') {
          const options = Array.isArray(meta.options) ? meta.options : [];
          return '<div class="kt4-contact-profile-panel__field"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><select class="kt4-contact-profile-panel__select" ' + common + '><option value="">' + escapePanelHtml(labels.select) + '</option>' + options.map((option) => '<option value="' + escapePanelHtml(option.value) + '"' + (option.value === value ? ' selected' : '') + '>' + escapePanelHtml(option.label || option.value) + '</option>').join('') + '</select></div>' + colorControl + '</div>';
        }
        if (meta.type === 'multi_select') {
          const selected = new Set(Array.isArray(value) ? value : normalizePanelMultiSelectValue(value));
          const options = Array.isArray(meta.options) ? meta.options : [];
          return '<div class="kt4-contact-profile-panel__field" data-multiline="true"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><div class="kt4-contact-profile-panel__tag-options" data-profile-multi-field="' + escapePanelHtml(fieldKey) + '">' + options.map((option) => '<label class="kt4-contact-profile-panel__tag-option"><input type="checkbox" value="' + escapePanelHtml(option.value) + '"' + (selected.has(option.value) ? ' checked' : '') + ' />' + escapePanelHtml(option.label || option.value) + '</label>').join('') + '</div></div>' + colorControl + '</div>';
        }
        return '<div class="kt4-contact-profile-panel__field"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><input class="kt4-contact-profile-panel__input" type="' + (meta.type === 'date' ? 'date' : meta.type === 'datetime' ? 'datetime-local' : meta.type === 'number' ? 'number' : 'text') + '"' + (meta.step ? ' step="' + escapePanelHtml(meta.step) + '"' : '') + ' value="' + escapePanelHtml(value) + '" ' + common + ' /></div>' + colorControl + '</div>';
      }

      function renderProfileSections() {
        const fields = getEnabledProfileFields();
        if (fields.length <= 0) {
          return '';
        }
        const grouped = new Map();
        fields.forEach((field) => {
          const position = normalizePanelText(field.position) || 'profile';
          if (!grouped.has(position)) {
            grouped.set(position, []);
          }
          grouped.get(position).push(field);
        });
        return Array.from(grouped.entries()).map(([position, sectionFields]) => {
          const sectionLabel = position === 'core'
            ? labels.profile
            : position === 'extension'
              ? (locale === 'zh-CN' ? '扩展信息' : 'Extended Info')
              : labels.profile;
          return '<section class="kt4-contact-profile-panel__section"><h3 class="kt4-contact-profile-panel__section-title">' + escapePanelHtml(sectionLabel) + '</h3>' + sectionFields.map(renderProfileField).join('') + '</section>';
        }).join('');
      }

      function renderTagItem(item) {
        const draft = state.tagDraft[item.id] || { itemId: item.id, value: '', values: [] };
        const common = 'data-tag-field="' + escapePanelHtml(item.id) + '"';
        const label = normalizePanelText(item.label) || item.key || item.id;
        const implicitValueColor = resolveImplicitTagValueColor(item, draft);
        const explicitValueColor = normalizePanelColor(draft.color);
        const resolvedValueColor = explicitValueColor || implicitValueColor;
        const colorInputValue = resolvePanelColorInputValue(explicitValueColor, implicitValueColor);
        const colorAttr = 'data-tag-color-field="' + escapePanelHtml(item.id) + '"';
        const valueColorControl = supportsTagValueColor(item.itemType)
          ? '<input class="kt4-contact-profile-panel__color" type="color" ' + colorAttr + ' value="' + escapePanelHtml(colorInputValue) + '" title="' + escapePanelHtml(labels.valueColor) + '" aria-label="' + escapePanelHtml(label + ' ' + labels.valueColor) + '" />'
          : '<span class="kt4-contact-profile-panel__color-placeholder" aria-hidden="true"></span>';
        if (item.itemType === 'single_select') {
          const options = getEnabledTagOptions(item);
          const selectedValue = normalizePanelText(draft.value);
          const valueStyle = selectedValue ? ' style="color:' + escapePanelHtml(resolvedValueColor) + '"' : '';
          return '<div class="kt4-contact-profile-panel__field"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><select class="kt4-contact-profile-panel__select" ' + common + valueStyle + '><option value="">' + escapePanelHtml(labels.select) + '</option>' + options.map((option) => '<option value="' + escapePanelHtml(option.value) + '"' + (option.value === selectedValue ? ' selected' : '') + '>' + escapePanelHtml(option.label || option.value) + '</option>').join('') + '</select></div>' + valueColorControl + '</div>';
        }
        if (item.itemType === 'multi_select') {
          const selected = new Set(Array.isArray(draft.values) ? draft.values : []);
          const options = getEnabledTagOptions(item);
          return '<div class="kt4-contact-profile-panel__field" data-multiline="true"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><div class="kt4-contact-profile-panel__tag-options" data-tag-multi="' + escapePanelHtml(item.id) + '">' + options.map((option) => '<label class="kt4-contact-profile-panel__tag-option"><input type="checkbox" value="' + escapePanelHtml(option.value) + '"' + (selected.has(option.value) ? ' checked' : '') + ' />' + escapePanelHtml(option.label || option.value) + '</label>').join('') + '</div></div>' + valueColorControl + '</div>';
        }
        const value = normalizePanelText(draft.value);
        const valueStyle = value ? ' style="color:' + escapePanelHtml(resolvedValueColor) + ';caret-color:' + escapePanelHtml(resolvedValueColor) + '"' : '';
        return '<div class="kt4-contact-profile-panel__field"><div class="kt4-contact-profile-panel__label">' + escapePanelHtml(label) + '</div><div class="kt4-contact-profile-panel__field-control"><input class="kt4-contact-profile-panel__input" type="' + (item.itemType === 'date' ? 'date' : 'text') + '" value="' + escapePanelHtml(value) + '" ' + common + valueStyle + ' /></div>' + valueColorControl + '</div>';
      }

      function renderTagSections() {
        const schema = state.tagSchema;
        const items = getEnabledTagItems();
        if (!schema || items.length <= 0) {
          return '';
        }
        const groups = Array.isArray(schema.groups)
          ? schema.groups.filter((group) => group && group.isEnabled !== false).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
          : [];
        const used = new Set();
        let html = '<section class="kt4-contact-profile-panel__section"><h3 class="kt4-contact-profile-panel__section-title">' + escapePanelHtml(labels.tags) + '</h3>';
        groups.forEach((group) => {
          const groupItems = items.filter((item) => item.groupId === group.id).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
          if (groupItems.length <= 0) {
            return;
          }
          html += '<section class="kt4-contact-profile-panel__section"><h3 class="kt4-contact-profile-panel__section-title">' + escapePanelHtml(group.label || group.key || labels.tags) + '</h3>' + groupItems.map((item) => {
            used.add(item.id);
            return renderTagItem(item);
          }).join('') + '</section>';
        });
        const ungrouped = items.filter((item) => !used.has(item.id)).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        html += ungrouped.map(renderTagItem).join('');
        html += '</section>';
        return html;
      }

      function bindPanelEvents(root) {
        const saveButton = root.querySelector('[data-action="save"]');
        const resetButton = root.querySelector('[data-action="reset"]');
        const cancelButton = root.querySelector('[data-action="cancel"]');
        if (saveButton) {
          saveButton.addEventListener('click', () => {
            void savePanel();
          });
        }
        if (resetButton) {
          resetButton.addEventListener('click', () => {
            if (!state || state.loading || state.saving) {
              return;
            }
            const current = state;
            applyLoadResult({
              conversation: current.conversation,
              matchedContact: current.detail ? current.detail.contact : null,
              detail: current.detail,
              fieldSchemas: current.fieldSchemas,
              tagSchema: current.tagSchema,
              tagValues: current.tagValues
            }, '');
            renderPanel();
          });
        }
        if (cancelButton) {
          cancelButton.addEventListener('click', closePanel);
        }
        root.querySelectorAll('[data-profile-field]').forEach((input) => {
          input.addEventListener('input', () => {
            if (!state) {
              return;
            }
            state.profileDraft[input.getAttribute('data-profile-field')] = input.value;
            syncPanelActionState(root);
          });
          input.addEventListener('change', () => {
            if (!state) {
              return;
            }
            state.profileDraft[input.getAttribute('data-profile-field')] = input.value;
            syncPanelActionState(root);
          });
        });
        root.querySelectorAll('[data-profile-multi-field]').forEach((container) => {
          const updateMultiValue = () => {
            if (!state) {
              return;
            }
            const fieldKey = container.getAttribute('data-profile-multi-field');
            state.profileDraft[fieldKey] = Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value).filter(Boolean);
            syncPanelActionState(root);
          };
          container.querySelectorAll('input[type="checkbox"]').forEach((input) => {
            input.addEventListener('change', updateMultiValue);
          });
        });
        root.querySelectorAll('[data-profile-language-field]').forEach((button) => {
          button.addEventListener('click', () => {
            if (!state || state.loading || state.saving) {
              return;
            }
            const fieldKey = button.getAttribute('data-profile-language-field');
            void openPanelLanguagePicker(fieldKey, root);
          });
        });
        root.querySelectorAll('[data-profile-color-field]').forEach((input) => {
          input.addEventListener('input', () => {
            if (!state) {
              return;
            }
            const fieldKey = input.getAttribute('data-profile-color-field');
            state.fieldColorDraft = {
              ...(state.fieldColorDraft || {}),
              [fieldKey]: input.value
            };
            syncPanelActionState(root);
          });
          input.addEventListener('change', () => {
            if (!state) {
              return;
            }
            const fieldKey = input.getAttribute('data-profile-color-field');
            state.fieldColorDraft = {
              ...(state.fieldColorDraft || {}),
              [fieldKey]: input.value
            };
            syncPanelActionState(root);
          });
        });
        root.querySelectorAll('[data-tag-field]').forEach((input) => {
          input.addEventListener('input', () => {
            if (!state) {
              return;
            }
            const itemId = input.getAttribute('data-tag-field');
            state.tagDraft[itemId] = {
              ...(state.tagDraft[itemId] || { itemId }),
              itemId,
              value: input.value
            };
            syncPanelActionState(root);
          });
          input.addEventListener('change', () => {
            if (!state) {
              return;
            }
            const itemId = input.getAttribute('data-tag-field');
            state.tagDraft[itemId] = {
              ...(state.tagDraft[itemId] || { itemId }),
              itemId,
              value: input.value
            };
            syncPanelActionState(root);
            renderPanel();
          });
        });
        root.querySelectorAll('[data-tag-color-field]').forEach((input) => {
          input.addEventListener('input', () => {
            if (!state) {
              return;
            }
            const itemId = input.getAttribute('data-tag-color-field');
            state.tagDraft[itemId] = {
              ...(state.tagDraft[itemId] || { itemId }),
              itemId,
              color: input.value
            };
            syncPanelActionState(root);
          });
          input.addEventListener('change', () => {
            if (!state) {
              return;
            }
            const itemId = input.getAttribute('data-tag-color-field');
            state.tagDraft[itemId] = {
              ...(state.tagDraft[itemId] || { itemId }),
              itemId,
              color: input.value
            };
            syncPanelActionState(root);
          });
        });
        root.querySelectorAll('[data-tag-multi]').forEach((container) => {
          container.addEventListener('change', () => {
            if (!state) {
              return;
            }
            const itemId = container.getAttribute('data-tag-multi');
            const values = Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((input) => input.value).filter(Boolean);
            state.tagDraft[itemId] = {
              ...(state.tagDraft[itemId] || { itemId }),
              itemId,
              values
            };
            syncPanelActionState(root);
          });
        });
      }

      async function openPanelLanguagePicker(fieldKey, root) {
        if (!state || !fieldKey) {
          return;
        }
        if (!bridge || typeof bridge.openLanguagePicker !== 'function') {
          state.error = 'bridge.openLanguagePicker unavailable';
          renderPanel();
          return;
        }
        try {
          const selectedValue = await bridge.openLanguagePicker({
            locale,
            field: 'customer',
            selectedValue: normalizePanelLanguageCode(state.profileDraft[fieldKey]) || undefined,
            theme: resolvePanelTheme()
          });
          if (!state || selectedValue === null) {
            return;
          }
          state.profileDraft[fieldKey] = normalizePanelLanguageCode(selectedValue);
          syncPanelActionState(root);
          renderPanel();
        } catch (error) {
          if (!state) {
            return;
          }
          state.error = labels.failed + ': ' + (error && error.message ? error.message : String(error));
          renderPanel();
        }
      }

      function syncPanelActionState(root) {
        if (!root || !state) {
          return;
        }
        const dirty = isDirty();
        const saveButton = root.querySelector('[data-action="save"]');
        const resetButton = root.querySelector('[data-action="reset"]');
        if (saveButton) {
          saveButton.disabled = !dirty || state.loading || state.saving;
        }
        if (resetButton) {
          resetButton.disabled = !dirty || state.loading || state.saving;
        }
      }

      function showPanelMessage(tone, text) {
        const normalizedText = normalizePanelText(text);
        if (!normalizedText) {
          return;
        }
        const root = ensurePanelRoot();
        const body = root.querySelector('.kt4-contact-profile-panel__body');
        const messageHost = body || root;
        const previous = root.querySelector('[data-kt4-panel-message-layer]');
        if (previous) {
          previous.remove();
        }
        if (panelMessageTimer) {
          clearTimeout(panelMessageTimer);
          panelMessageTimer = 0;
        }
        const layer = document.createElement('div');
        layer.className = 'kt4-contact-profile-panel-message-layer';
        layer.setAttribute('data-kt4-panel-message-layer', 'true');
        layer.setAttribute('role', 'presentation');
        const message = document.createElement('div');
        message.className = 'kt4-contact-profile-panel-message';
        message.dataset.tone = tone === 'success' ? 'success' : 'error';
        message.setAttribute('role', 'alert');
        message.textContent = normalizedText;
        layer.appendChild(message);
        messageHost.insertBefore(layer, messageHost.firstChild);
        panelMessageTimer = setTimeout(() => {
          layer.remove();
          panelMessageTimer = 0;
        }, 2600);
      }

      function renderPanel() {
        if (!state) {
          return;
        }
        const root = ensurePanelRoot();
        const isRepaint = root.dataset.kt4Rendered === 'true';
        const dirty = isDirty();
        const title = state.conversation && state.conversation.title ? state.conversation.title : labels.title;
        const subtitle = state.conversation ? [state.conversation.peerId, state.conversation.conversationId].filter(Boolean).join(' / ') : '';
        const statusNote = state.error
          ? '<div class="kt4-contact-profile-panel__note" data-tone="error">' + escapePanelHtml(state.error) + '</div>'
          : state.statusMessage
            ? '<div class="kt4-contact-profile-panel__note" data-tone="success">' + escapePanelHtml(state.statusMessage) + '</div>'
            : '';
        const createNote = state.loading || state.error || state.detail
          ? ''
          : '<div class="kt4-contact-profile-panel__note">' + escapePanelHtml(labels.createHint) + '</div>';
        const body = state.loading
          ? '<div class="kt4-contact-profile-panel__note">' + escapePanelHtml(labels.loading) + '</div>'
          : state.error
            ? statusNote
            : statusNote + createNote + renderProfileSections() + renderTagSections();
        root.innerHTML =
          '<aside class="kt4-contact-profile-panel" data-repaint="' + (isRepaint ? 'true' : 'false') + '" role="dialog" aria-label="' + escapePanelHtml(labels.title) + '">' +
            '<div class="kt4-contact-profile-panel__rail">' +
              '<button type="button" class="kt4-contact-profile-panel__rail-button" data-action="save" title="' + escapePanelHtml(labels.save) + '" aria-label="' + escapePanelHtml(labels.save) + '"' + (!dirty || state.loading || state.saving ? ' disabled' : '') + '>' + renderIcon('save') + '</button>' +
              '<button type="button" class="kt4-contact-profile-panel__rail-button" data-action="reset" title="' + escapePanelHtml(labels.reset) + '" aria-label="' + escapePanelHtml(labels.reset) + '"' + (!dirty || state.loading || state.saving ? ' disabled' : '') + '>' + renderIcon('reset') + '</button>' +
              '<button type="button" class="kt4-contact-profile-panel__rail-button" data-action="cancel" title="' + escapePanelHtml(labels.cancel) + '" aria-label="' + escapePanelHtml(labels.cancel) + '">' + renderIcon('cancel') + '</button>' +
            '</div>' +
            '<div class="kt4-contact-profile-panel__shell">' +
              '<header class="kt4-contact-profile-panel__header"><div class="kt4-contact-profile-panel__eyebrow">' + escapePanelHtml(labels.title) + '</div><div class="kt4-contact-profile-panel__title">' + escapePanelHtml(title) + '</div><div class="kt4-contact-profile-panel__subtitle">' + escapePanelHtml(subtitle) + '</div></header>' +
              '<div class="kt4-contact-profile-panel__body">' + body + '</div>' +
            '</div>' +
          '</aside>';
        root.dataset.kt4Rendered = 'true';
        bindPanelEvents(root);
      }

      async function savePanel() {
        if (!state || state.loading || state.saving || !isDirty()) {
          return;
        }
        if (!bridge || typeof bridge.saveContactProfilePanel !== 'function') {
          showPanelMessage('error', 'bridge.saveContactProfilePanel unavailable');
          return;
        }
        state.saving = true;
        state.error = '';
        state.statusMessage = '';
        renderPanel();
        try {
          const result = await bridge.saveContactProfilePanel({
            conversation: state.conversation,
            contactId: state.detail && state.detail.contact ? state.detail.contact.id : undefined,
            profileData: state.profileDraft,
            tagChanges: buildTagValueChanges(),
            fieldColorChanges: buildFieldColorChanges()
          });
          applyLoadResult(result, '');
          renderPanel();
          showPanelMessage('success', labels.saved);
          return;
        } catch (error) {
          state.saving = false;
          state.error = '';
          state.statusMessage = '';
          renderPanel();
          showPanelMessage('error', labels.failed + ': ' + (error && error.message ? error.message : String(error)));
          return;
        }
      }

      async function openPanel(input) {
        const conversation = normalizeConversation(input || {});
        const matchedContactId = normalizePanelText(input && input.matchedContactId);
        if (!conversation.conversationId || !conversation.title) {
          if (typeof fallbackFocus === 'function') {
            fallbackFocus(input);
          }
          return;
        }
        state = {
          loading: true,
          saving: false,
          error: '',
          statusMessage: '',
          conversation,
          matchedContactId,
          detail: null,
          fieldSchemas: null,
          tagSchema: null,
          tagValues: null,
          profileDraft: {},
          fieldColorDraft: {},
          tagDraft: {},
          initialSignature: ''
        };
        renderPanel();
        if (!bridge || typeof bridge.loadContactProfilePanel !== 'function') {
          state.loading = false;
          state.error = 'bridge.loadContactProfilePanel unavailable';
          renderPanel();
          if (typeof fallbackFocus === 'function') {
            fallbackFocus(input);
          }
          return;
        }
        try {
          const result = await bridge.loadContactProfilePanel({
            conversation,
            matchedContactId
          });
          applyLoadResult(result, '');
        } catch (error) {
          state.loading = false;
          state.error = labels.loadFailed + ': ' + (error && error.message ? error.message : String(error));
        }
        renderPanel();
      }

      async function refreshPanel(input) {
        if (!state || state.loading || state.saving || isDirty()) {
          return false;
        }
        if (!bridge || typeof bridge.loadContactProfilePanel !== 'function') {
          return false;
        }
        const conversation = state.conversation;
        if (!conversation || !conversation.conversationId || !conversation.title) {
          return false;
        }
        const matchedContactId = normalizePanelText(
          (input && (input.matchedContactId || input.contactId)) ||
          state.matchedContactId ||
          (state.detail && state.detail.contact ? state.detail.contact.id : '')
        );
        try {
          const statusMessage = state.statusMessage || '';
          const result = await bridge.loadContactProfilePanel({
            conversation,
            matchedContactId
          });
          if (!state || state.loading || state.saving || isDirty()) {
            return false;
          }
          applyLoadResult(result, statusMessage);
          renderPanel();
          return true;
        } catch (_error) {
          return false;
        }
      }

      installPanelThemeListener();
      if (window) {
        window.__kt4RefreshContactProfileInjectedPanel = function(input) {
          void refreshPanel(input || {});
        };
      }

      return {
        open: openPanel,
        close: closePanel,
        refresh: refreshPanel
      };
    }
`;

const commonRuntimeCoreRuntime = String.raw`
KT4Runtime.define({
  async bootstrap(args) {
    console.info('[common-runtime-artifact] bootstrap:start', {
      pluginId: args.plugin && args.plugin.pluginId,
      source: args.source
    });
    const activeSession = await args.hostApi.session.getActive();
    const storageKey = 'pilot:common-runtime-artifact:' + activeSession.platform + ':' + activeSession.viewId;
    const now = new Date().toISOString();

    await args.hostApi.storage.set(storageKey, {
      bootstrappedAt: now,
      platform: activeSession.platform,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      workspaceSessionId: activeSession.workspaceSessionId,
      executionPath: 'artifact-runtime'
    });

    await args.hostApi.debug.log('info', 'common runtime artifact bootstrap attached', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
      platform: activeSession.platform,
      viewId: activeSession.viewId
    });

    await args.hostApi.debug.state({
      pluginId: args.plugin.pluginId,
      platform: activeSession.platform,
      version: args.plugin.version,
      viewId: activeSession.viewId,
      sessionId: activeSession.sessionId,
      authState: activeSession.authState,
      currentUrl: activeSession.sourceUrl,
      extra: {
        pilot: true,
        artifactRuntime: true,
        source: args.source,
        runtimeMode: args.context.runtimeMode,
        artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
        artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
        artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
        storageKey: storageKey,
        bootstrappedAt: now
      }
    });

    console.info('[common-runtime-artifact] bootstrap:done', {
      pluginId: args.plugin && args.plugin.pluginId,
      source: args.source,
      platform: activeSession.platform,
      viewId: activeSession.viewId
    });
  }
});
`;

const telegramAdapterRuntime = String.raw`
KT4Runtime.define({
  async bootstrap(args) {
    const bridge = args.bridgeApi;
    const target = args.target;
    if (!bridge || !target || !args.document || !args.window) {
      return;
    }

    const document = args.document;
    const window = args.window;
    window.__kt4TelegramPageRuntimeInstalled = true;
    window.__kt4TelegramArtifactRuntimeInstalled = true;

    if (args.preparedArtifacts && args.preparedArtifacts.styles) {
      const styleId = 'kt4-telegram-artifact-style';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = args.preparedArtifacts.styles;
        document.head.appendChild(style);
      }
    }

    const tapConfig = args.plugin.manifest.transportTap;
    const transportEnabled = !!tapConfig && tapConfig.enabled && tapConfig.whitelist.length > 0;
    const transportQueue = [];
    let transportFlushScheduled = false;
    let lastDerivedAuthFingerprint;
    let lastDerivedIdentityFingerprint;
    let lastSessionSnapshotFingerprint;
    let lastInputReadyFingerprint;
    let sessionCandidateFingerprint;
    let sessionCandidateSeenCount = 0;
    let inputCandidateFingerprint;
    let inputCandidateSeenCount = 0;
    let domProbeScheduled = false;
    let persistentIdentityProbeInFlight = false;
    let conversationListDecorationScheduled = false;
    let conversationListDecorationInFlight = false;
    let conversationListDecorationRerunRequested = false;
    let conversationListDecorationLastFingerprint = '';
    let conversationListDecorationForceRefresh = false;
    const conversationListDecorationRenderCache = new Map();
    let conversationEditButtonScheduled = false;
    let conversationEditButtonLastFingerprint = '';
    let conversationEditButtonOverlayRoot = null;
    let conversationEditButtonOverlayButton = null;
    let conversationEditButtonOverlayBound = false;
    let translationPreviewScheduled = false;
    let translationPreviewBoundInput = null;
    let translationPreviewBoundInputHandler = null;
    let translationPreviewBoundCompositionStartHandler = null;
    let translationPreviewBoundCompositionEndHandler = null;
    let translationPreviewDebounceTimer = 0;
    let translationPreviewMode = 'forward';
    let translationPreviewContextFingerprint = '';
    let translationPreviewContext = null;
    let translationPreviewInFlightToken = 0;
    let translationPreviewLanguageSelectionPending = false;
    let translationPreviewSourceMode = 'auto';
    let translationPreviewActiveProvider = 'local';
    let translationPreviewAIOverride = null;
    let translationPreviewAIReplyDraft = null;
    let translationPreviewProviderSelectionPending = false;
    let translationPreviewComposing = false;
    let translationPreviewLastRenderFingerprint = '';
    let translationPreviewLastRenderState = '';
    let translationPreviewForwardCache = null;
    let outgoingSendBoundInput = null;
    let outgoingSendBoundInputKeydownHandler = null;
    let outgoingSendBoundButton = null;
    let outgoingSendBoundButtonClickHandler = null;
    let outgoingSendGlobalKeydownHandler = null;
    let outgoingSendGlobalBeforeInputHandler = null;
    let outgoingSendStateEmitScheduled = false;
    let outgoingSendStateEmitReason = 'bootstrap';
    let outgoingSendPreparing = false;
    let outgoingSendReplayInProgress = false;
    let outgoingSendReplayGuardToken = '';
    let outgoingSendReplayResetTimer = 0;
    const outgoingSendReplayGuard =
      window.__kt4TelegramOutgoingSendReplayGuard &&
      typeof window.__kt4TelegramOutgoingSendReplayGuard === 'object'
        ? window.__kt4TelegramOutgoingSendReplayGuard
        : {};
    window.__kt4TelegramOutgoingSendReplayGuard = outgoingSendReplayGuard;
    const outgoingSendPendingEchoes = Array.isArray(window.__kt4TelegramOutgoingSendPendingEchoes)
      ? window.__kt4TelegramOutgoingSendPendingEchoes
      : [];
    window.__kt4TelegramOutgoingSendPendingEchoes = outgoingSendPendingEchoes;
    const outgoingSendDiagnostics =
      window.__kt4TelegramOutgoingSendDiagnostics &&
      typeof window.__kt4TelegramOutgoingSendDiagnostics === 'object'
        ? window.__kt4TelegramOutgoingSendDiagnostics
        : {};
    window.__kt4TelegramOutgoingSendDiagnostics = outgoingSendDiagnostics;
    let telegramManagedComposerShell = null;
    let telegramManagedComposerInput = null;
    let telegramManagedComposerNativeInput = null;
    let telegramManagedComposerSendButton = null;
    let telegramManagedComposerLayout = null;
    let telegramManagedComposerLayoutRaf = 0;
    let telegramManagedComposerLayoutObservedHost = null;
    let telegramManagedComposerLayoutObserver = null;
    let telegramManagedComposerResizeHandler = null;
    let telegramManagedComposerConversationId = '';
    let telegramManagedComposerDraftVersion = 0;
    let telegramManagedComposerComposing = false;
    let telegramManagedComposerState = 'idle';
    const telegramManagedComposerDrafts = window.__kt4TelegramManagedComposerDrafts instanceof Map
      ? window.__kt4TelegramManagedComposerDrafts
      : new Map();
    window.__kt4TelegramManagedComposerDrafts = telegramManagedComposerDrafts;
    const telegramManagedComposerDiagnostics =
      window.__kt4TelegramManagedComposerDiagnostics &&
      typeof window.__kt4TelegramManagedComposerDiagnostics === 'object'
        ? window.__kt4TelegramManagedComposerDiagnostics
        : {};
    window.__kt4TelegramManagedComposerDiagnostics = telegramManagedComposerDiagnostics;
    if (!outgoingSendDiagnostics.status) {
      outgoingSendDiagnostics.status = 'early';
    }
    if (typeof outgoingSendDiagnostics.bindCount !== 'number') {
      outgoingSendDiagnostics.bindCount = 0;
    }
    if (typeof outgoingSendDiagnostics.prepareCount !== 'number') {
      outgoingSendDiagnostics.prepareCount = 0;
    }
    if (typeof outgoingSendDiagnostics.blockedCount !== 'number') {
      outgoingSendDiagnostics.blockedCount = 0;
    }
    if (typeof outgoingSendDiagnostics.failedCount !== 'number') {
      outgoingSendDiagnostics.failedCount = 0;
    }
    if (typeof outgoingSendDiagnostics.replayCount !== 'number') {
      outgoingSendDiagnostics.replayCount = 0;
    }
    if (typeof outgoingSendDiagnostics.echoMatchedCount !== 'number') {
      outgoingSendDiagnostics.echoMatchedCount = 0;
    }
    window.__kt4TranslationPreviewDebug = window.__kt4TranslationPreviewDebug || {};
    window.__kt4ForceTranslationPreviewProbe = () => ({
      mountSelector: window.__kt4TranslationPreviewDebug.lastMountSelector || null,
      inputSelector: window.__kt4TranslationPreviewDebug.lastInputSelector || null,
      shellPresent: !!window.__kt4TranslationPreviewDebug.lastShellPresent,
      status: window.__kt4TranslationPreviewDebug.lastRefreshStatus || 'early',
      outgoingSend: snapshotOutgoingSendDiagnostics(),
      messageDisplayTranslation: window.__kt4TelegramMessageDisplayTranslationState || null
    });
    window.__kt4ForceOutgoingSendProbe = () => {
      ensureTelegramManagedComposerForCurrentInput();
      refreshTranslationPreviewShell();
      scheduleLiveMessageObservation();
      schedulePendingOutgoingSentEchoScan(0);
      return publishOutgoingSendDiagnostics('force_probe');
    };
    window.__kt4ForceMessageDisplayTranslationProbe = () => {
      scheduleMessageDisplayTranslationOverlay(0, 'force_probe');
      return window.__kt4TelegramMessageDisplayTranslationState || null;
    };
    const conversationListRowNodeIds = new WeakMap();
    let conversationListRowNodeSeq = 1;
    let telegramWebpackRequire;
    let telegramRuntimeApi;
    let telegramRuntimeApiLastScanAt = 0;
    const liveMessageObservationState = window.__kt4TelegramLiveMessageObservationState || {
      scheduled: false,
      conversationKey: '',
      baselineUntil: 0,
      baselineInitialized: false,
      baselineCount: 0,
      emittedCount: 0,
      fingerprints: new Set(),
      payloads: new Map(),
      deletedKeys: new Set()
    };
    if (!(liveMessageObservationState.fingerprints instanceof Set)) {
      liveMessageObservationState.fingerprints = new Set();
    }
    if (!(liveMessageObservationState.payloads instanceof Map)) {
      liveMessageObservationState.payloads = new Map();
    }
    if (!(liveMessageObservationState.deletedKeys instanceof Set)) {
      liveMessageObservationState.deletedKeys = new Set();
    }
    window.__kt4TelegramLiveMessageObservationState = liveMessageObservationState;
    const messageDisplayTranslationState = window.__kt4TelegramMessageDisplayTranslationState || {
      scheduled: false,
      conversationKey: '',
      requestCount: 0,
      readyCount: 0,
      pendingCount: 0,
      failedCount: 0,
      skippedCount: 0,
      cachedCount: 0,
      queuedCount: 0,
      realtimeTriggerCount: 0,
      conversationOpenReuseTriggerCount: 0,
      lastCandidateCount: 0,
      lastRequestedAt: undefined,
      lastResolvedAt: undefined,
      lastTriggerReason: undefined,
      lastConversationOpenReuseAt: undefined,
      lastConversationOpenReuseKey: undefined,
      lastConversationOpenReuseCandidateCount: 0,
      lastRealtimeTriggerAt: undefined,
      lastRealtimeTriggerMessageId: undefined,
      lastRealtimeTriggerClientMessageId: undefined,
      lastRealtimeTriggerDirection: undefined,
      nextTriggerReason: undefined,
      lastError: undefined
    };
    const messageDisplayTranslationSuppressedFingerprints = new Map();
    if (typeof messageDisplayTranslationState.conversationKey !== 'string') {
      messageDisplayTranslationState.conversationKey = '';
    }
    if (typeof messageDisplayTranslationState.cachedCount !== 'number') {
      messageDisplayTranslationState.cachedCount = 0;
    }
    if (typeof messageDisplayTranslationState.queuedCount !== 'number') {
      messageDisplayTranslationState.queuedCount = 0;
    }
    if (typeof messageDisplayTranslationState.conversationOpenReuseTriggerCount !== 'number') {
      messageDisplayTranslationState.conversationOpenReuseTriggerCount = 0;
    }
    if (typeof messageDisplayTranslationState.lastConversationOpenReuseCandidateCount !== 'number') {
      messageDisplayTranslationState.lastConversationOpenReuseCandidateCount = 0;
    }
    [
      'visibleTranslationCount',
      'hiddenTranslationCount',
      'skippedRemovedCount',
      'emptyReadySuppressedCount',
      'blankVisibleCount'
    ].forEach((key) => {
      if (typeof messageDisplayTranslationState[key] !== 'number') {
        messageDisplayTranslationState[key] = 0;
      }
    });
    window.__kt4TelegramMessageDisplayTranslationState = messageDisplayTranslationState;
    let aiMessageDisplayRetranslateAvailability = null;
    let aiMessageDisplayRetranslateAvailabilityPromise = null;
    let messageDisplayTranslationInFlight = false;
    let messageDisplayTranslationRerunRequested = false;

    function countPendingOutgoingSentEchoes() {
      prunePendingOutgoingSentEchoes(Date.now());
      let count = 0;
      for (const pending of outgoingSendPendingEchoes) {
        if (pending && !pending.consumed) {
          count += 1;
        }
      }
      return count;
    }

    function describeOutgoingSendElement(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      return {
        selector: buildNodeSelector(node) || node.id || node.className || node.tagName.toLowerCase(),
        tagName: node.tagName.toLowerCase(),
        visible: isElementVisible(node),
        textLength: getTranslationPreviewInputText(node).trim().length
      };
    }

    function resolveTelegramManagedComposerTheme() {
      const htmlTheme = document.documentElement instanceof HTMLElement
        ? document.documentElement.getAttribute('data-kt4-desktop-theme')
        : '';
      const bodyTheme = document.body instanceof HTMLElement
        ? document.body.getAttribute('data-kt4-desktop-theme')
        : '';
      const runtimeTheme = window.__kt4DesktopTheme || window.__kt4WorkspaceTheme || htmlTheme || bodyTheme || '';
      return String(runtimeTheme).toLowerCase() === 'light' ? 'light' : 'dark';
    }

    function snapshotTelegramManagedComposerDiagnostics() {
      const managedInput = getTelegramManagedComposerInputNode();
      const nativeInput = getTelegramManagedComposerNativeInput(null);
      const nativeText = nativeInput instanceof HTMLElement
        ? getTelegramNativeComposerText(nativeInput).trim()
        : '';
      const snapshot = {
        mounted: !!managedInput,
        managedComposerPresent: !!managedInput,
        state: telegramManagedComposerState || 'idle',
        conversationId: telegramManagedComposerConversationId || '',
        draftVersion: telegramManagedComposerDraftVersion || 0,
        draftCharCount: managedInput ? normalizeText(managedInput.value).length : 0,
        composerTargetKind: telegramManagedComposerDiagnostics.composerTargetKind || (managedInput ? 'managed' : 'native'),
        lastInjectedSource: telegramManagedComposerDiagnostics.lastInjectedSource || null,
        lastInjectedReplaceExisting:
          typeof telegramManagedComposerDiagnostics.lastInjectedReplaceExisting === 'boolean'
            ? telegramManagedComposerDiagnostics.lastInjectedReplaceExisting
            : undefined,
        nativeComposerMounted: !!(nativeInput instanceof HTMLElement && document.contains(nativeInput)),
        nativeComposerTextCharCount: nativeText.length,
        sendButtonMounted: !!(
          telegramManagedComposerSendButton instanceof HTMLButtonElement &&
          document.contains(telegramManagedComposerSendButton)
        ),
        sendButtonVisible: !!(
          telegramManagedComposerSendButton instanceof HTMLButtonElement &&
          document.contains(telegramManagedComposerSendButton) &&
          !telegramManagedComposerSendButton.hidden
        ),
        sendButtonDisabled: !!(
          telegramManagedComposerSendButton instanceof HTMLButtonElement &&
          telegramManagedComposerSendButton.disabled
        ),
        sourceTextOrigin: managedInput ? 'managed-composer' : 'native-fallback',
        composing: !!telegramManagedComposerComposing,
        theme: resolveTelegramManagedComposerTheme(),
        layout: telegramManagedComposerLayout,
        diagnostics: {
          lastReason: telegramManagedComposerDiagnostics.lastReason,
          lastUpdatedAt: telegramManagedComposerDiagnostics.lastUpdatedAt,
          lastMountReason: telegramManagedComposerDiagnostics.lastMountReason,
          composerTargetKind: telegramManagedComposerDiagnostics.composerTargetKind || (managedInput ? 'managed' : 'native'),
          lastInjectedSource: telegramManagedComposerDiagnostics.lastInjectedSource || null,
          lastInjectedReplaceExisting:
            typeof telegramManagedComposerDiagnostics.lastInjectedReplaceExisting === 'boolean'
              ? telegramManagedComposerDiagnostics.lastInjectedReplaceExisting
              : undefined,
          blockedCount: telegramManagedComposerDiagnostics.blockedCount || 0,
          nativeCleanupCount: telegramManagedComposerDiagnostics.nativeCleanupCount || 0,
          replayCount: outgoingSendDiagnostics.replayCount || 0,
          echoMatchedCount: outgoingSendDiagnostics.echoMatchedCount || 0
        }
      };
      window.__kt4TelegramManagedComposerDebug = snapshot;
      return snapshot;
    }

    function snapshotOutgoingSendDiagnostics() {
      const pendingEchoCount = countPendingOutgoingSentEchoes();
      const managedInput = getTelegramManagedComposerInputNode();
      outgoingSendDiagnostics.pendingEchoCount = pendingEchoCount;
      return {
        status: outgoingSendDiagnostics.status || 'unknown',
        bindCount: outgoingSendDiagnostics.bindCount || 0,
        prepareCount: outgoingSendDiagnostics.prepareCount || 0,
        blockedCount: outgoingSendDiagnostics.blockedCount || 0,
        failedCount: outgoingSendDiagnostics.failedCount || 0,
        replayCount: outgoingSendDiagnostics.replayCount || 0,
        echoMatchedCount: outgoingSendDiagnostics.echoMatchedCount || 0,
        pendingEchoCount,
        preparing: !!outgoingSendPreparing,
        replayInProgress: !!outgoingSendReplayInProgress || !!outgoingSendReplayGuard.active,
        inputMode: outgoingSendDiagnostics.inputMode || 'native',
        composerTargetKind:
          outgoingSendDiagnostics.composerTargetKind ||
          (managedInput instanceof HTMLElement && document.contains(managedInput)
            ? 'managed'
            : 'native'),
        managedComposerPresent: !!(
          managedInput instanceof HTMLElement &&
          document.contains(managedInput)
        ),
        lastInjectedSource: outgoingSendDiagnostics.lastInjectedSource || null,
        lastInjectedReplaceExisting:
          typeof outgoingSendDiagnostics.lastInjectedReplaceExisting === 'boolean'
            ? outgoingSendDiagnostics.lastInjectedReplaceExisting
            : undefined,
        managedComposer: snapshotTelegramManagedComposerDiagnostics(),
        input: describeOutgoingSendElement(outgoingSendBoundInput),
        sendButton: describeOutgoingSendElement(outgoingSendBoundButton),
        lastUpdatedAt: outgoingSendDiagnostics.lastUpdatedAt,
        lastReason: outgoingSendDiagnostics.lastReason,
        lastPrepareAt: outgoingSendDiagnostics.lastPrepareAt,
        lastPrepareAllowed: outgoingSendDiagnostics.lastPrepareAllowed,
        lastPrepareMode: outgoingSendDiagnostics.lastPrepareMode,
        lastPrepareReasonCode: outgoingSendDiagnostics.lastPrepareReasonCode,
        lastPrepareMessage: truncateString(outgoingSendDiagnostics.lastPrepareMessage, 160),
        lastClientMessageId: outgoingSendDiagnostics.lastClientMessageId,
        lastConversationId: outgoingSendDiagnostics.lastConversationId,
        lastSourceMode: outgoingSendDiagnostics.lastSourceMode,
        lastRequestedSourceLang: outgoingSendDiagnostics.lastRequestedSourceLang,
        lastTargetLang: outgoingSendDiagnostics.lastTargetLang,
        lastProvider: outgoingSendDiagnostics.lastProvider,
        lastTranslationId: outgoingSendDiagnostics.lastTranslationId,
        lastTrigger: outgoingSendDiagnostics.lastTrigger,
        lastSourceTextCharCount: outgoingSendDiagnostics.lastSourceTextCharCount,
        lastSendTextCharCount: outgoingSendDiagnostics.lastSendTextCharCount,
        lastNativeReplayAt: outgoingSendDiagnostics.lastNativeReplayAt,
        lastNativeReplaySuccess: outgoingSendDiagnostics.lastNativeReplaySuccess,
        lastPendingEchoAt: outgoingSendDiagnostics.lastPendingEchoAt,
        lastPendingEchoClientMessageId: outgoingSendDiagnostics.lastPendingEchoClientMessageId,
        lastEchoMatchedAt: outgoingSendDiagnostics.lastEchoMatchedAt,
        lastEchoClientMessageId: outgoingSendDiagnostics.lastEchoClientMessageId,
        lastEchoMessageId: outgoingSendDiagnostics.lastEchoMessageId,
        lastEchoConversationId: outgoingSendDiagnostics.lastEchoConversationId,
        lastEchoTextCharCount: outgoingSendDiagnostics.lastEchoTextCharCount,
        lastErrorMessage: truncateString(outgoingSendDiagnostics.lastErrorMessage, 160),
        liveMessageObservation: {
          baselineInitialized: !!liveMessageObservationState.baselineInitialized,
          baselineCount: liveMessageObservationState.baselineCount || 0,
          emittedCount: liveMessageObservationState.emittedCount || 0,
          pendingEchoScanCount: liveMessageObservationState.pendingEchoScanCount || 0,
          lastPendingEchoScanAt: liveMessageObservationState.lastPendingEchoScanAt,
          lastPendingEchoScanCandidates: liveMessageObservationState.lastPendingEchoScanCandidates || 0,
          lastPendingEchoScanMatches: liveMessageObservationState.lastPendingEchoScanMatches || 0,
          lastPendingEchoScanSamples: Array.isArray(liveMessageObservationState.lastPendingEchoScanSamples)
            ? liveMessageObservationState.lastPendingEchoScanSamples
            : [],
          fingerprintCount:
            liveMessageObservationState.fingerprints instanceof Set
              ? liveMessageObservationState.fingerprints.size
              : 0
        }
      };
    }

    function publishOutgoingSendDiagnostics(reason) {
      outgoingSendDiagnostics.lastReason = reason || outgoingSendDiagnostics.lastReason || 'update';
      outgoingSendDiagnostics.lastUpdatedAt = new Date().toISOString();
      const snapshot = snapshotOutgoingSendDiagnostics();
      window.__kt4TelegramOutgoingSendDebug = snapshot;
      scheduleOutgoingSendStateEmit(reason || 'update');
      return snapshot;
    }

    function scheduleOutgoingSendStateEmit(reason) {
      outgoingSendStateEmitReason = reason || outgoingSendStateEmitReason || 'update';
      if (outgoingSendStateEmitScheduled) {
        return;
      }
      outgoingSendStateEmitScheduled = true;
      window.setTimeout(() => {
        outgoingSendStateEmitScheduled = false;
        const payload = snapshotOutgoingSendDiagnostics();
        payload.lastReason = outgoingSendStateEmitReason || payload.lastReason || 'update';
        void emit('outgoing_send_state', payload).catch((error) => {
          void bridge.log('warn', 'telegram outgoing send diagnostics emit failed', {
            reason: outgoingSendStateEmitReason,
            error: error instanceof Error ? error.message : String(error)
          });
        });
      }, 60);
    }

    function updateOutgoingSendDiagnostics(status, extra) {
      if (status) {
        outgoingSendDiagnostics.status = status;
      }
      if (extra && typeof extra === 'object') {
        Object.assign(outgoingSendDiagnostics, extra);
      }
      return publishOutgoingSendDiagnostics(status || 'update');
    }

    function truncateString(value, maxBytes) {
      if (typeof value !== 'string') {
        return undefined;
      }
      if (!maxBytes || maxBytes <= 0 || value.length <= maxBytes) {
        return value;
      }
      return value.slice(0, maxBytes);
    }

    function summarizeBody(value, maxBytes) {
      if (value == null) {
        return undefined;
      }
      if (typeof value === 'string') {
        return truncateString(value, maxBytes);
      }
      if (typeof value === 'object' && typeof value.byteLength === 'number') {
        return '[binary:' + value.byteLength + ']';
      }
      try {
        return truncateString(JSON.stringify(value), maxBytes);
      } catch (_error) {
        return '[unserializable]';
      }
    }

    function createMatcher(pattern) {
      if (!pattern) {
        return null;
      }
      try {
        return new RegExp(pattern, 'i');
      } catch (_error) {
        return new RegExp(String(pattern).replace(/[.*+?^\${}()|[\]\\]/g, '\\$&'), 'i');
      }
    }

    function matchesRule(rule, input) {
      if (rule.channel !== input.channel) {
        return false;
      }
      if (!rule.direction.includes(input.direction)) {
        return false;
      }

      const urlMatcher = createMatcher(rule.match && rule.match.urlPattern);
      if (urlMatcher && !urlMatcher.test(input.url || '')) {
        return false;
      }

      const methodMatcher = createMatcher(rule.match && rule.match.method);
      if (methodMatcher && !methodMatcher.test(input.method || '')) {
        return false;
      }

      const contentTypeMatcher = createMatcher(rule.match && rule.match.contentTypePattern);
      if (contentTypeMatcher && !contentTypeMatcher.test(input.contentType || '')) {
        return false;
      }

      const frameMatcher = createMatcher(rule.match && rule.match.framePattern);
      if (frameMatcher && !frameMatcher.test(input.frameSummary || '')) {
        return false;
      }

      return true;
    }

    function flushTransportQueue() {
      if (transportFlushScheduled) {
        return;
      }
      transportFlushScheduled = true;
      window.queueMicrotask(async () => {
        transportFlushScheduled = false;
        while (transportQueue.length) {
          const event = transportQueue.shift();
          try {
            await bridge.emit('transport_signal', event);
          } catch (_error) {
          }
        }
      });
    }

    function queueMirrorEvent(event) {
      transportQueue.push(event);
    }

    function emitDerivedSignal(signalName, payload, sourceRuleIds, confidence) {
      queueMirrorEvent({
        eventId: 'signal-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
        occurredAt: new Date().toISOString(),
        platform: 'telegram',
        targetViewId: target.viewId,
        sessionId: target.accountId,
        workspaceSessionId: args.context.workspaceSessionId,
        channel: 'signal',
        type: signalName,
        payload: {
          signal: signalName,
          confidence,
          sourceRuleIds,
          payload
        }
      });
      flushTransportQueue();
    }

    async function emitRuntimeSignal(type, payload) {
      try {
        await bridge.emit(type, payload);
      } catch (_error) {
      }
    }

${contactProfileInjectedPanelRuntime}
    const contactProfileInjectedPanel = createKt4ContactProfileInjectedPanel({
      bridge,
      document,
      window,
      locale: 'zh-CN',
      fallbackFocus: (payload) => {
        void emitRuntimeSignal('contact_profile_focus', payload || {});
      }
    });

    function parseConversationChipHexColor(color) {
      const normalized = typeof color === 'string' ? color.trim() : '';
      const hex = normalized.replace('#', '');
      if (!/^[0-9a-f]{6}$/i.test(hex) && !/^[0-9a-f]{3}$/i.test(hex)) {
        return null;
      }
      const expanded = hex.length === 3
        ? hex
            .split('')
            .map((part) => part + part)
            .join('')
        : hex;
      return {
        red: Number.parseInt(expanded.slice(0, 2), 16),
        green: Number.parseInt(expanded.slice(2, 4), 16),
        blue: Number.parseInt(expanded.slice(4, 6), 16)
      };
    }

    function buildConversationChipBackgroundColor(color, alpha) {
      const parsed = parseConversationChipHexColor(color);
      if (!parsed) {
        return 'rgb(70, 78, 92)';
      }
      return 'rgb(' + parsed.red + ', ' + parsed.green + ', ' + parsed.blue + ')';
    }

    function mixConversationChipRgb(left, right, ratio) {
      const resolvedRatio = Math.max(0, Math.min(ratio, 1));
      return {
        red: Math.round(left.red + (right.red - left.red) * resolvedRatio),
        green: Math.round(left.green + (right.green - left.green) * resolvedRatio),
        blue: Math.round(left.blue + (right.blue - left.blue) * resolvedRatio)
      };
    }

    function buildConversationChipTextColor(color) {
      const parsed = parseConversationChipHexColor(color);
      if (!parsed) {
        return 'rgb(148, 163, 184)';
      }

      const chipBackground = parsed;
      const white = { red: 248, green: 250, blue: 252 };
      const black = { red: 15, green: 23, blue: 42 };

      const relativeLuminance = (value) => {
        const normalized = value / 255;
        return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
      };

      const contrastRatio = (foreground, background) => {
        const foregroundLuminance =
          0.2126 * relativeLuminance(foreground.red) +
          0.7152 * relativeLuminance(foreground.green) +
          0.0722 * relativeLuminance(foreground.blue);
        const backgroundLuminance =
          0.2126 * relativeLuminance(background.red) +
          0.7152 * relativeLuminance(background.green) +
          0.0722 * relativeLuminance(background.blue);
        const lighter = Math.max(foregroundLuminance, backgroundLuminance);
        const darker = Math.min(foregroundLuminance, backgroundLuminance);
        return (lighter + 0.05) / (darker + 0.05);
      };

      const candidates = [
        parsed,
        mixConversationChipRgb(parsed, white, 0.16),
        mixConversationChipRgb(parsed, white, 0.32),
        mixConversationChipRgb(parsed, white, 0.48),
        mixConversationChipRgb(parsed, white, 0.64),
        mixConversationChipRgb(parsed, white, 0.78),
        mixConversationChipRgb(parsed, black, 0.12),
        mixConversationChipRgb(parsed, black, 0.24),
        mixConversationChipRgb(parsed, black, 0.36),
        mixConversationChipRgb(parsed, black, 0.48),
        mixConversationChipRgb(parsed, black, 0.6)
      ];

      let bestCandidate = candidates[0];
      let bestContrast = contrastRatio(bestCandidate, chipBackground);
      for (const candidate of candidates.slice(1)) {
        const candidateContrast = contrastRatio(candidate, chipBackground);
        if (candidateContrast > bestContrast) {
          bestCandidate = candidate;
          bestContrast = candidateContrast;
        }
      }

      return 'rgb(' + bestCandidate.red + ', ' + bestCandidate.green + ', ' + bestCandidate.blue + ')';
    }

    function findConversationTitleNode(node) {
      const titleSelectors = [
        '.title h3',
        '.fullName',
        '[class*="fullName"]',
        '.dialog-title',
        '.row-title',
        '.person-name',
        '.chat-info h3',
        '.ChatInfo h3',
        '.ChatInfo [dir="auto"]',
        '[class*="title"] h3',
        '[class*="Title"] h3',
        '[class*="chat-info"] [dir="auto"]',
        '[class*="ChatInfo"] [dir="auto"]',
        '[class*="title"] [dir="auto"]',
        '[class*="Title"] [dir="auto"]',
        '.profile-name',
        '.peer-title',
        'h3',
        'h4'
      ];
      for (const selector of titleSelectors) {
        const candidate = node.querySelector(selector);
        if (
          candidate instanceof HTMLElement &&
          !isKt4InjectedNode(candidate) &&
          normalizeWhitespace(candidate.textContent)
        ) {
          return candidate;
        }
      }
      return null;
    }

    function extractConversationTitleFallback(node) {
      const fallback = normalizeWhitespace(
        node.getAttribute('aria-label') ||
          node.getAttribute('title') ||
          node.dataset.title ||
          node.dataset.name
      );
      if (fallback) {
        return fallback;
      }

      const lines = (node.textContent || '')
        .split(/\n+/)
        .map((line) => normalizeWhitespace(line))
        .filter(Boolean);
      if (lines.length > 0) {
        return lines[0];
      }

      return '';
    }

    function findConversationTagStripHost(node) {
      const titleNode = findConversationTitleNode(node);
      const hostCandidates = [
        node.querySelector('.info.has-tags'),
        node.querySelector('.info'),
        node.querySelector('.chatlist-chat-info'),
        node.querySelector('.chat-info'),
        node.querySelector('[class*="chat-info"]'),
        node.querySelector('[class*="content"]'),
        node.querySelector('.subtitle'),
        node.querySelector('[class*="subtitle"]'),
        titleNode && titleNode.closest('[class*="info"]'),
        titleNode && titleNode.closest('.subtitle'),
        titleNode && titleNode.closest('[class*="subtitle"]'),
        titleNode && titleNode.parentElement && titleNode.parentElement.parentElement,
        titleNode && titleNode.parentElement
      ];

      for (const candidate of hostCandidates) {
        if (!(candidate instanceof HTMLElement) || candidate === node) {
          continue;
        }
        if (!node.contains(candidate)) {
          continue;
        }
        return candidate;
      }
      return null;
    }

    function isConversationSubtitleNode(node) {
      return (
        node instanceof HTMLElement
        && (node.matches('.subtitle') || node.className.toString().toLowerCase().includes('subtitle'))
      );
    }

    function findNativeConversationTagNodes(host) {
      const row = findConversationTagStripRow(host);
      if (!(row instanceof HTMLElement)) {
        return [];
      }

      const nativeTags = Array.from(row.querySelectorAll('.chat-tag')).filter(
        (node) => (
          node instanceof HTMLElement
          && isElementVisible(node)
          && !node.closest('[data-kt4-owned="true"]')
        )
      );
      if (!nativeTags.length) {
        return [];
      }

      const firstTag = nativeTags.find((node) => node.parentElement instanceof HTMLElement);
      if (!(firstTag instanceof HTMLElement) || !(firstTag.parentElement instanceof HTMLElement)) {
        return [];
      }

      const parent = firstTag.parentElement;
      return nativeTags.filter((node) => node.parentElement === parent);
    }

    function resolveConversationSubtitleMount(host) {
      if (!(host instanceof HTMLElement)) {
        return null;
      }

      if (isConversationSubtitleNode(host)) {
        return {
          parent: host.parentElement instanceof HTMLElement ? host.parentElement : host,
          anchor: host
        };
      }

      const directSubtitle = Array.from(host.children).find((child) => isConversationSubtitleNode(child));
      if (directSubtitle instanceof HTMLElement) {
        return {
          parent: host,
          anchor: directSubtitle
        };
      }

      const nestedSubtitle = host.querySelector('.subtitle, [class*="subtitle"]');
      if (nestedSubtitle instanceof HTMLElement && nestedSubtitle.parentElement instanceof HTMLElement) {
        return {
          parent: nestedSubtitle.parentElement,
          anchor: nestedSubtitle
        };
      }

      return null;
    }

    function resolveNativeConversationTagTemplate(host) {
      const localNativeTags = findNativeConversationTagNodes(host);
      const tagNode = localNativeTags[0]
        || document.querySelector('.chat-tag:not([data-kt4-owned="true"])');
      if (!(tagNode instanceof HTMLElement)) {
        return {
          tagClassName: 'chat-tag',
          rowClassName: ''
        };
      }

      return {
        tagClassName: tagNode.className || 'chat-tag',
        rowClassName: tagNode.parentElement instanceof HTMLElement ? tagNode.parentElement.className || '' : ''
      };
    }

    function buildNativeConversationTagClassName(templateClassName, chip) {
      const tokens = String(templateClassName || 'chat-tag')
        .split(/\s+/)
        .map((token) => token.trim())
        .filter(Boolean)
        .filter((token) => !/^peer-color-\d+$/.test(token) && token !== 'kt4-telegram-native-chat-tag');
      if (!tokens.includes('chat-tag')) {
        tokens.push('chat-tag');
      }
      tokens.push('kt4-telegram-native-chat-tag');
      return Array.from(new Set(tokens)).join(' ');
    }

    function ensureOwnedNativeConversationTagRow(host, template) {
      const subtitleMount = resolveConversationSubtitleMount(host);
      if (!subtitleMount || !(subtitleMount.parent instanceof HTMLElement)) {
        return null;
      }

      const existingRows = Array.from(
        subtitleMount.parent.querySelectorAll(
          ':scope > .kt4-telegram-native-chat-tag-row[data-kt4-inline-row-owned="true"], '
          + ':scope > .kt4-telegram-native-chat-tag-row[data-kt4-inline-row-owned="true"]'
        )
      ).filter((node) => node instanceof HTMLElement);
      const existingRow = existingRows[0];
      if (existingRow instanceof HTMLElement) {
        return existingRow;
      }

      const row = document.createElement('div');
      row.className = [template && template.rowClassName ? template.rowClassName : '', 'kt4-telegram-native-chat-tag-row']
        .filter(Boolean)
        .join(' ');
      setElementDatasetValue(row, 'kt4InlineRowOwned', 'true');
      setElementDatasetValue(row, 'kt4InlineRowOwned', 'true');
      setElementDatasetValue(row, 'kt4Owned', 'true');
      setElementDatasetValue(row, 'kt4Owned', 'true');
      if (subtitleMount.anchor instanceof HTMLElement && subtitleMount.anchor.parentElement === subtitleMount.parent) {
        subtitleMount.anchor.insertAdjacentElement('afterend', row);
      } else {
        subtitleMount.parent.appendChild(row);
      }
      return row;
    }

    function resolveNativeConversationTagMount(host, options) {
      const allowCreate = !options || options.allowCreate !== false;
      const template = resolveNativeConversationTagTemplate(host);
      const nativeTags = findNativeConversationTagNodes(host);
      if (!nativeTags.length) {
        if (!allowCreate) {
          return null;
        }
        const createdParent = ensureOwnedNativeConversationTagRow(host, template);
        if (!(createdParent instanceof HTMLElement)) {
          return null;
        }
        return {
          parent: createdParent,
          anchor: null,
          inline: false,
          inlineMode: 'create-native',
          nativeTagTemplateClassName: template.tagClassName,
          nativeTagParentClassName: template.rowClassName
        };
      }

      const parent = nativeTags[0].parentElement;
      if (!(parent instanceof HTMLElement)) {
        return null;
      }

      return {
        parent,
        anchor: nativeTags[nativeTags.length - 1],
        inline: false,
        inlineMode: 'reuse-native',
        nativeTagTemplateClassName: template.tagClassName,
        nativeTagParentClassName: template.rowClassName
      };
    }

    function resolveOwnedTagStripMount(host, stripClassName, options) {
      if (!(host instanceof HTMLElement)) {
        return null;
      }

      if (stripClassName !== 'kt4-telegram-conversation-tags') {
        return resolveConversationSubtitleMount(host) || {
          parent: host,
          anchor: null
        };
      }

      return resolveNativeConversationTagMount(host, options);
    }

    function findConversationTagStripRow(host) {
      if (!(host instanceof HTMLElement)) {
        return null;
      }
      const row = host.closest('.ListItem.Chat');
      return row instanceof HTMLElement ? row : null;
    }

    function findConversationHeaderWrapperNode(host) {
      if (!(host instanceof HTMLElement)) {
        return null;
      }

      const selectors = [
        '.sidebar-header.topbar',
        '.topbar.sidebar-header',
        'div.sidebar-header.topbar',
        '.MiddleHeader',
        '.topbar',
        '.middle-column-header',
        '.chat-info-wrapper',
        '[class*="MiddleHeader"]',
        '[class*="topbar"]',
        '[class*="middle-column-header"]',
        '[class*="Header"]',
        '[class*="header"]'
      ];
      for (const selector of selectors) {
        const wrapper = host.closest(selector);
        if (wrapper instanceof HTMLElement) {
          return wrapper;
        }
      }
      return null;
    }

    function updateConversationTagStripLayout(host, enabled, stripClassName) {
      if (!(host instanceof HTMLElement)) {
        return;
      }

      const isHeaderStrip = stripClassName === 'kt4-telegram-header-tags';
      const headerWrapper = isHeaderStrip ? findConversationHeaderWrapperNode(host) : null;
      host.classList.toggle('kt4-telegram-tag-host', Boolean(enabled));
      host.classList.toggle('kt4-telegram-header-host', Boolean(enabled && isHeaderStrip));
      if (headerWrapper) {
        headerWrapper.classList.toggle('kt4-telegram-header-wrapper-with-tags', Boolean(enabled));
      }
    }

    function clearConversationRowLayoutAdjustments() {
      document.querySelectorAll(
        '.ListItem.Chat.kt4-telegram-row-with-tags, .ListItem.Chat[data-kt4-row-managed], .ListItem.Chat[data-kt4-row-offset], .ListItem.Chat[data-kt4-row-base-top], .ListItem.Chat[data-kt4-row-has-tags], .ListItem.Chat [data-kt4-row-managed], .ListItem.Chat [data-kt4-row-offset], .ListItem.Chat [data-kt4-row-base-top], .ListItem.Chat [data-kt4-row-has-tags]'
      ).forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }
        node.classList.remove('kt4-telegram-row-with-tags');
        if (typeof node.dataset.kt4RowBaseTop === 'string') {
          node.style.top = node.dataset.kt4RowBaseTop;
        }
        node.style.removeProperty('--kt4-row-height');
        node.style.transform = '';
        delete node.dataset.kt4RowManaged;
        delete node.dataset.kt4RowOffset;
        delete node.dataset.kt4RowBaseTop;
        delete node.dataset.kt4RowHasTags;
      });
    }

    function applyConversationRowLayoutAdjustments(_rows, _decorationsByRow) {
      clearConversationRowLayoutAdjustments();
    }

    function findConversationHeaderNode() {
      const selectors = [
        '#MiddleColumn .MiddleHeader',
        '#MiddleColumn [class*="MiddleHeader"]',
        '#MiddleColumn .sidebar-header.topbar',
        '#MiddleColumn .topbar.sidebar-header',
        '#MiddleColumn div.sidebar-header.topbar',
        '#MiddleColumn .MiddleHeader .ChatInfo',
        '#MiddleColumn .chat-info-wrapper .ChatInfo',
        '#MiddleColumn .MiddleHeader',
        '#MiddleColumn .ChatInfo',
        '#MiddleColumn .topbar .chat-info',
        '#MiddleColumn .middle-column-header .chat-info',
        '#MiddleColumn .chat-info-wrapper .chat-info',
        '#MiddleColumn [class*="MiddleHeader"] [class*="ChatInfo"]',
        '#MiddleColumn [class*="MiddleHeader"]',
        '#MiddleColumn [class*="ChatInfo"]',
        '#MiddleColumn [class*="topbar"] [class*="chat-info"]',
        '#MiddleColumn [class*="header"] [class*="chat-info"]',
        '.MiddleHeader',
        '[class*="MiddleHeader"]',
        '.sidebar-header.topbar',
        '.topbar.sidebar-header',
        'div.sidebar-header.topbar',
        '.MiddleHeader .ChatInfo',
        '.chat-info-wrapper .ChatInfo',
        '.MiddleHeader',
        '.ChatInfo',
        '.topbar .chat-info',
        '.middle-column-header .chat-info',
        '.chat-info-wrapper .chat-info',
        '[class*="MiddleHeader"] [class*="ChatInfo"]',
        '[class*="MiddleHeader"]',
        '[class*="ChatInfo"]',
        '[class*="topbar"] [class*="chat-info"]',
        '[class*="header"] [class*="chat-info"]',
        '[class*="Header"] [class*="ChatInfo"]',
        '[class*="Header"]',
        '.topbar',
        '.middle-column-header'
      ];
      for (const selector of selectors) {
        const candidate = document.querySelector(selector);
        if (candidate instanceof HTMLElement && isElementVisible(candidate)) {
          return candidate;
        }
      }
      return null;
    }

    function resolveConversationHeaderStripMount(host) {
      if (!(host instanceof HTMLElement)) {
        return null;
      }

      return {
        parent: host,
        anchor: null
      };
    }

    function findConversationHeaderTagStripHost() {
      const headerNode = findConversationHeaderNode();
      if (!headerNode) {
        return null;
      }
      const middleHeader = headerNode.matches('.MiddleHeader, [class*="MiddleHeader"]')
        ? headerNode
        : headerNode.closest('.MiddleHeader, [class*="MiddleHeader"]');
      return middleHeader instanceof HTMLElement ? middleHeader : headerNode;
    }

    function findConversationHeaderStickyDateSpan() {
      const selectors = [
        '#MiddleColumn .messages-container .message-date-group.first-message-date-group .sticky-date.interactive > span',
        '#MiddleColumn .messages-container .message-date-group.first-message-date-group .sticky-date > span',
        '#MiddleColumn .message-date-group.first-message-date-group .sticky-date.interactive > span',
        '#MiddleColumn .message-date-group.first-message-date-group .sticky-date > span',
        '.messages-container .message-date-group.first-message-date-group .sticky-date.interactive > span',
        '.messages-container .message-date-group.first-message-date-group .sticky-date > span',
        '.message-date-group.first-message-date-group .sticky-date.interactive > span',
        '.message-date-group.first-message-date-group .sticky-date > span'
      ];
      for (const selector of selectors) {
        const candidates = Array.from(document.querySelectorAll(selector));
        for (const candidate of candidates) {
          if (!(candidate instanceof HTMLElement)) {
            continue;
          }
          const stickyNode = candidate.parentElement;
          if (stickyNode instanceof HTMLElement && isElementVisible(stickyNode)) {
            return candidate;
          }
        }
      }
      return null;
    }

    function buildTelegramDateOnly(year, month, day) {
      const normalizedYear = Number.parseInt(String(year), 10);
      const normalizedMonth = Number.parseInt(String(month), 10);
      const normalizedDay = Number.parseInt(String(day), 10);
      if (
        !Number.isFinite(normalizedYear) ||
        !Number.isFinite(normalizedMonth) ||
        !Number.isFinite(normalizedDay) ||
        normalizedYear < 2000 ||
        normalizedYear > 2100 ||
        normalizedMonth < 1 ||
        normalizedMonth > 12 ||
        normalizedDay < 1 ||
        normalizedDay > 31
      ) {
        return '';
      }
      return [
        String(normalizedYear).padStart(4, '0'),
        String(normalizedMonth).padStart(2, '0'),
        String(normalizedDay).padStart(2, '0')
      ].join('-');
    }

    function parseTelegramVisibleDateText(value) {
      const text = normalizeWhitespace(value || '').replace(/\u200e/g, '');
      if (!text) {
        return '';
      }

      const ymdMatch = text.match(/\b((?:19|20)\d{2})\s*(?:年|[./-])\s*(\d{1,2})\s*(?:月|[./-])\s*(\d{1,2})(?:\s*日)?\b/);
      if (ymdMatch) {
        return buildTelegramDateOnly(ymdMatch[1], ymdMatch[2], ymdMatch[3]);
      }

      const dmyMatch = text.match(/\b(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*((?:19|20)\d{2})\b/);
      if (dmyMatch) {
        let first = Number.parseInt(dmyMatch[1], 10);
        let second = Number.parseInt(dmyMatch[2], 10);
        let day = first;
        let month = second;
        if (first <= 12 && second > 12) {
          month = first;
          day = second;
        }
        return buildTelegramDateOnly(dmyMatch[3], month, day);
      }

      const monthNames = {
        jan: 1,
        january: 1,
        feb: 2,
        february: 2,
        mar: 3,
        march: 3,
        apr: 4,
        april: 4,
        may: 5,
        jun: 6,
        june: 6,
        jul: 7,
        july: 7,
        aug: 8,
        august: 8,
        sep: 9,
        sept: 9,
        september: 9,
        oct: 10,
        october: 10,
        nov: 11,
        november: 11,
        dec: 12,
        december: 12
      };
      const monthNameMatch = text.match(/\b([A-Za-z]{3,9})\s+(\d{1,2})(?:,\s*((?:19|20)\d{2}))?\b/);
      if (monthNameMatch) {
        const month = monthNames[monthNameMatch[1].toLowerCase()];
        if (month) {
          const today = new Date();
          const year = monthNameMatch[3] || today.getFullYear();
          return buildTelegramDateOnly(year, month, monthNameMatch[2]);
        }
      }

      const today = new Date();
      const lowerText = text.toLowerCase();
      if (lowerText === 'today' || text === '今天') {
        return buildTelegramDateOnly(today.getFullYear(), today.getMonth() + 1, today.getDate());
      }
      if (lowerText === 'yesterday' || text === '昨天') {
        const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
        return buildTelegramDateOnly(yesterday.getFullYear(), yesterday.getMonth() + 1, yesterday.getDate());
      }

      const weekdays = {
        sun: 0,
        sunday: 0,
        mon: 1,
        monday: 1,
        tue: 2,
        tuesday: 2,
        wed: 3,
        wednesday: 3,
        thu: 4,
        thursday: 4,
        fri: 5,
        friday: 5,
        sat: 6,
        saturday: 6,
        周日: 0,
        星期日: 0,
        周天: 0,
        星期天: 0,
        周一: 1,
        星期一: 1,
        周二: 2,
        星期二: 2,
        周三: 3,
        星期三: 3,
        周四: 4,
        星期四: 4,
        周五: 5,
        星期五: 5,
        周六: 6,
        星期六: 6
      };
      const weekdayIndex = weekdays[lowerText] ?? weekdays[text];
      if (typeof weekdayIndex === 'number') {
        const delta = (today.getDay() - weekdayIndex + 7) % 7;
        const matched = new Date(today.getFullYear(), today.getMonth(), today.getDate() - delta);
        return buildTelegramDateOnly(matched.getFullYear(), matched.getMonth() + 1, matched.getDate());
      }

      return '';
    }

    function resolveVisibleTelegramFirstMessageDate() {
      const dates = [];
      const stickyDate = findConversationHeaderStickyDateSpan();
      if (stickyDate instanceof HTMLElement) {
        const stickyDateOnly = parseTelegramVisibleDateText(stickyDate.textContent || '');
        if (stickyDateOnly) {
          dates.push(stickyDateOnly);
        }
      }
      document.querySelectorAll('#MiddleColumn .message-date-group .sticky-date > span, .messages-container .message-date-group .sticky-date > span').forEach((node) => {
        if (!(node instanceof HTMLElement) || !isElementVisible(node)) {
          return;
        }
        const dateOnly = parseTelegramVisibleDateText(node.textContent || '');
        if (dateOnly) {
          dates.push(dateOnly);
        }
      });
      return dates.reduce((earliest, current) => (!earliest || current < earliest ? current : earliest), '');
    }

    function updateConversationHeaderStickyDateSpacing(enabled) {
      const managedSelector =
        '.message-date-group.first-message-date-group .sticky-date > span[data-kt4-header-tag-spacing=\"true\"]';
      document.querySelectorAll(managedSelector).forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }
        if (!enabled) {
          const originalMarginTop = node.dataset.kt4HeaderTagOriginalMarginTop;
          if (typeof originalMarginTop === 'string' && originalMarginTop) {
            node.style.marginTop = originalMarginTop;
          } else {
            node.style.removeProperty('margin-top');
          }
          delete node.dataset.kt4HeaderTagSpacing;
          delete node.dataset.kt4HeaderTagOriginalMarginTop;
        }
      });

      if (!enabled) {
        return;
      }

      const span = findConversationHeaderStickyDateSpan();
      if (!(span instanceof HTMLElement)) {
        return;
      }
      if (typeof span.dataset.kt4HeaderTagOriginalMarginTop === 'undefined') {
        span.dataset.kt4HeaderTagOriginalMarginTop = span.style.marginTop || '';
      }
      span.dataset.kt4HeaderTagSpacing = 'true';
      span.style.marginTop = '26px';
    }

    function buildConversationDecorationSignature(decoration) {
      if (!decoration || !Array.isArray(decoration.chips)) {
        return '';
      }
      return JSON.stringify({
        conversationId: typeof decoration.conversationId === 'string' ? decoration.conversationId : '',
        matchedContactId: typeof decoration.matchedContactId === 'string' ? decoration.matchedContactId : '',
        chips: decoration.chips
          .filter((chip) => chip && typeof chip.text === 'string' && chip.text.trim())
          .map((chip) => ({
            text: chip.text.trim(),
            color: typeof chip.color === 'string' ? chip.color.trim() : '',
            label: typeof chip.label === 'string' ? chip.label.trim() : ''
          }))
      });
    }

    function parseConversationDecorationSignature(signature) {
      if (typeof signature !== 'string' || !signature.trim()) {
        return undefined;
      }
      try {
        const parsed = JSON.parse(signature);
        if (!parsed || !Array.isArray(parsed.chips) || parsed.chips.length === 0) {
          return undefined;
        }
        return {
          conversationId: typeof parsed.conversationId === 'string' ? parsed.conversationId : '',
          matchedContactId: typeof parsed.matchedContactId === 'string' ? parsed.matchedContactId : undefined,
          chips: parsed.chips
            .filter((chip) => chip && typeof chip.text === 'string' && chip.text.trim())
            .map((chip) => ({
              text: chip.text.trim(),
              color: typeof chip.color === 'string' ? chip.color.trim() : undefined,
              label: typeof chip.label === 'string' && chip.label.trim() ? chip.label.trim() : undefined
            }))
        };
      } catch (_error) {
        return undefined;
      }
    }

    function extractRenderedConversationDecoration(node) {
      if (!(node instanceof HTMLElement)) {
        return undefined;
      }
      const strip = node.querySelector(
        '.kt4-telegram-conversation-tags[data-kt4-owned="true"], .kt4-telegram-conversation-tags[data-kt4-owned="true"]'
      );
      if (!(strip instanceof HTMLElement)) {
        return undefined;
      }
      return parseConversationDecorationSignature(strip.dataset.kt4DecorationSignature || '');
    }

    function removeOwnedTagStrips(selector) {
      document.querySelectorAll(selector).forEach((node) => {
        if (node instanceof HTMLElement) {
          const host = node.parentElement;
          node.remove();
          if (host instanceof HTMLElement && !host.querySelector('[data-kt4-owned="true"], [data-kt4-owned="true"]')) {
            host.classList.remove('kt4-telegram-inline-tag-row');
            host.classList.remove('kt4-telegram-native-chat-tag-row-active');
          }
          if (host instanceof HTMLElement && !host.querySelector('[data-kt4-owned="true"], [data-kt4-owned="true"]')) {
            updateConversationTagStripLayout(
              host,
              false,
              selector.includes('kt4-telegram-header-tags') ? 'kt4-telegram-header-tags' : 'kt4-telegram-conversation-tags'
            );
          }
        }
      });
    }

    function removeOwnedTagStrip(host, selector) {
      if (!(host instanceof HTMLElement)) {
        return;
      }
      const isConversationSelector = selector.includes('kt4-telegram-conversation-tags');
      const row = isConversationSelector ? findConversationTagStripRow(host) : null;
      if (row instanceof HTMLElement) {
        row.querySelectorAll(selector).forEach((node) => {
          if (!(node instanceof HTMLElement)) {
            return;
          }
          const parent = node.parentElement;
          node.remove();
          if (
            parent instanceof HTMLElement
            && (parent.dataset.kt4InlineRowOwned === 'true' || parent.dataset.kt4InlineRowOwned === 'true')
            && !parent.childElementCount
          ) {
            parent.remove();
            return;
          }
            if (parent instanceof HTMLElement && !parent.querySelector('[data-kt4-owned="true"], [data-kt4-owned="true"]')) {
              parent.classList.remove('kt4-telegram-inline-tag-row');
              parent.classList.remove('kt4-telegram-native-chat-tag-row-active');
              updateConversationTagStripLayout(parent, false, 'kt4-telegram-conversation-tags');
            }
          });
        return;
      }
      const mount = resolveOwnedTagStripMount(
        host,
        selector.includes('kt4-telegram-header-tags') ? 'kt4-telegram-header-tags' : 'kt4-telegram-conversation-tags',
        { allowCreate: false }
      );
      const scope = mount && mount.parent instanceof HTMLElement ? mount.parent : host;
      const existing = scope.querySelector(selector);
      if (existing instanceof HTMLElement) {
        const parent = existing.parentElement;
        existing.remove();
        if (
          parent instanceof HTMLElement
          && (parent.dataset.kt4InlineRowOwned === 'true' || parent.dataset.kt4InlineRowOwned === 'true')
          && !parent.childElementCount
        ) {
          parent.remove();
        }
      }
      const hasOwnedStrips = Boolean(scope.querySelector('[data-kt4-owned="true"], [data-kt4-owned="true"]'));
      if (!hasOwnedStrips) {
        scope.classList.remove('kt4-telegram-inline-tag-row');
        scope.classList.remove('kt4-telegram-native-chat-tag-row-active');
      }
      if (!hasOwnedStrips) {
        updateConversationTagStripLayout(
          host,
          false,
          selector.includes('kt4-telegram-header-tags') ? 'kt4-telegram-header-tags' : 'kt4-telegram-conversation-tags'
        );
      }
    }

    function buildConversationAvatarInitials(title) {
      const normalized = normalizeWhitespace(typeof title === 'string' ? title : '');
      if (!normalized) {
        return '';
      }
      return normalized.slice(0, 2).toUpperCase();
    }

    function getConversationListRowNodeId(node) {
      if (!(node instanceof HTMLElement)) {
        return 'row:unknown';
      }
      let existing = conversationListRowNodeIds.get(node);
      if (typeof existing === 'number' && Number.isFinite(existing)) {
        return 'row:' + existing;
      }
      existing = conversationListRowNodeSeq++;
      conversationListRowNodeIds.set(node, existing);
      return 'row:' + existing;
    }

    function buildConversationListRefreshFingerprint(rows, activeConversation) {
      const rowsFingerprint = Array.isArray(rows)
        ? rows
            .map((row) => [
              getConversationListRowNodeId(row && row.node),
              normalizeWhitespace(row && row.conversationId),
              normalizeWhitespace(row && row.peerId),
              normalizeWhitespace(row && row.title)
            ].join('|'))
            .join('||')
        : '';
      const activeFingerprint = activeConversation
        ? [
            normalizeWhitespace(activeConversation.conversationId),
            normalizeWhitespace(activeConversation.peerId),
            normalizeWhitespace(activeConversation.title),
            normalizeWhitespace(activeConversation.firstVisibleMessageDate)
          ].join('|')
        : '';
      return rowsFingerprint + '###' + activeFingerprint;
    }

    function buildConversationRenderCacheKey(conversation) {
      if (!conversation) {
        return '';
      }
      return normalizeWhitespace(conversation.conversationId || conversation.peerId || '');
    }

    function getCachedConversationDecoration(conversation) {
      const cacheKey = buildConversationRenderCacheKey(conversation);
      if (!cacheKey) {
        return null;
      }
      const decoration = conversationListDecorationRenderCache.get(cacheKey);
      return decoration && Array.isArray(decoration.chips) ? decoration : null;
    }

    function cacheConversationDecorations(decorations) {
      if (!Array.isArray(decorations)) {
        return;
      }
      for (const decoration of decorations) {
        if (!decoration || typeof decoration.conversationId !== 'string') {
          continue;
        }
        const cacheKey = buildConversationRenderCacheKey({ conversationId: decoration.conversationId });
        if (!cacheKey) {
          continue;
        }
        conversationListDecorationRenderCache.set(cacheKey, decoration);
      }
    }

    let conversationDecorationFeedbackMessageTimer = 0;

    function ensureConversationDecorationFeedbackStyle() {
      if (document.getElementById('kt4-contact-profile-auto-message-style')) {
        return;
      }
      const style = document.createElement('style');
      style.id = 'kt4-contact-profile-auto-message-style';
      style.textContent = [
        '.kt4-contact-profile-auto-message{position:fixed;top:12px;right:16px;z-index:2147483647;box-sizing:border-box;max-width:340px;min-height:32px;padding:7px 12px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(25,29,36,.96);color:rgba(226,232,240,.92);box-shadow:0 8px 22px rgba(0,0,0,.24);font-size:13px;font-weight:500;line-height:1.45;text-align:center;pointer-events:none;}',
        '.kt4-contact-profile-auto-message[data-tone="success"]{border-color:rgba(94,230,168,.22);color:#bdf7d8;}',
        '.kt4-contact-profile-auto-message[data-tone="error"]{border-color:rgba(248,113,113,.24);color:#ffc6c6;}',
        ':root[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message,body[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message{background:rgba(255,255,255,.96);border-color:rgba(15,23,42,.1);box-shadow:0 6px 16px rgba(31,41,55,.12);color:rgba(15,23,42,.86);}',
        ':root[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="success"],body[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="success"]{border-color:rgba(53,169,111,.22);color:#35a96f;}',
        ':root[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="error"],body[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="error"]{border-color:rgba(199,80,80,.22);color:#c75050;}'
      ].join('');
      (document.head || document.documentElement).appendChild(style);
    }

    function showConversationDecorationFeedback(feedbackItems) {
      const feedbackList = Array.isArray(feedbackItems) ? feedbackItems : [];
      const feedback = feedbackList
        .filter((item) => item && typeof item.message === 'string' && item.message.trim())
        .pop();
      const message = normalizeWhitespace(feedback && feedback.message);
      if (!message) {
        return;
      }
      ensureConversationDecorationFeedbackStyle();
      let messageEl = document.querySelector('.kt4-contact-profile-auto-message');
      if (!(messageEl instanceof HTMLElement)) {
        messageEl = document.createElement('div');
        messageEl.className = 'kt4-contact-profile-auto-message';
        messageEl.setAttribute('role', 'status');
        messageEl.setAttribute('aria-live', 'polite');
        document.documentElement.appendChild(messageEl);
      }
      messageEl.dataset.tone = normalizeWhitespace(feedback && feedback.tone) || 'info';
      messageEl.textContent = message;
      window.clearTimeout(conversationDecorationFeedbackMessageTimer);
      conversationDecorationFeedbackMessageTimer = window.setTimeout(() => {
        messageEl.remove();
      }, 2800);
    }

    function patchConversationDecorationLanguageChip(decoration, nextLanguageText) {
      if (!decoration || !Array.isArray(decoration.chips)) {
        return decoration;
      }
      const normalizedText = normalizeWhitespace(typeof nextLanguageText === 'string' ? nextLanguageText : '');
      if (!normalizedText) {
        return decoration;
      }

      let changed = false;
      let foundLanguageChip = false;
      const nextChips = [];

      for (const chip of decoration.chips) {
        if (!chip || typeof chip.text !== 'string' || !chip.text.trim()) {
          continue;
        }
        const normalizedLabel = normalizeWhitespace(typeof chip.label === 'string' ? chip.label : '');
        if (normalizedLabel === '语种' || normalizedLabel === '语言') {
          if (!foundLanguageChip) {
            nextChips.push({
              ...chip,
              text: normalizedText,
              label: '语种',
              color: typeof chip.color === 'string' && chip.color.trim() ? chip.color.trim() : '#2563eb'
            });
            if (normalizeWhitespace(chip.text) !== normalizedText || normalizedLabel !== '语种') {
              changed = true;
            }
            foundLanguageChip = true;
          } else {
            changed = true;
          }
          continue;
        }
        nextChips.push(chip);
      }

      if (!foundLanguageChip) {
        nextChips.unshift({
          text: normalizedText,
          color: '#2563eb',
          label: '语种'
        });
        changed = true;
      }

      if (!changed) {
        return decoration;
      }

      return {
        ...decoration,
        chips: nextChips
      };
    }

    function patchConversationDecorationLanguage(payload) {
      if (!payload || typeof payload !== 'object') {
        return false;
      }
      const matchedContactId = normalizeWhitespace(payload.matchedContactId);
      const conversationId = normalizeWhitespace(payload.conversationId);
      const nextLanguageText = normalizeWhitespace(payload.languageText);
      if (!nextLanguageText || (!matchedContactId && !conversationId)) {
        return false;
      }

      let changed = false;
      for (const [cacheKey, decoration] of conversationListDecorationRenderCache.entries()) {
        if (!decoration) {
          continue;
        }
        const decorationMatchedContactId = normalizeWhitespace(decoration.matchedContactId);
        const decorationConversationId = normalizeWhitespace(decoration.conversationId);
        if (
          matchedContactId
            ? decorationMatchedContactId !== matchedContactId
            : decorationConversationId !== conversationId
        ) {
          continue;
        }
        const nextDecoration = patchConversationDecorationLanguageChip(decoration, nextLanguageText);
        if (nextDecoration !== decoration) {
          conversationListDecorationRenderCache.set(cacheKey, nextDecoration);
          changed = true;
        }
      }

      if (!changed) {
        return patchRenderedConversationDecorationLanguage(payload);
      }

      renderVisibleConversationDecorationsFromCache();
      const renderedChanged = patchRenderedConversationDecorationLanguage(payload);
      return changed || renderedChanged;
    }

    function patchRenderedConversationDecorationLanguage(payload) {
      if (!payload || typeof payload !== 'object') {
        return false;
      }
      const matchedContactId = normalizeWhitespace(payload.matchedContactId);
      const conversationId = normalizeWhitespace(payload.conversationId);
      const nextLanguageText = normalizeWhitespace(payload.languageText);
      if (!nextLanguageText || (!matchedContactId && !conversationId)) {
        return false;
      }

      let changed = false;
      const strips = Array.from(document.querySelectorAll(
        '.kt4-telegram-conversation-tags[data-kt4-owned="true"], '
        + '.kt4-telegram-conversation-tags[data-kt4-owned="true"], '
        + '.kt4-telegram-header-tags[data-kt4-owned="true"], '
        + '.kt4-telegram-header-tags[data-kt4-owned="true"]'
      )).filter((node) => node instanceof HTMLElement);

      for (const strip of strips) {
        if (!(strip instanceof HTMLElement)) {
          continue;
        }
        const stripMatchedContactId = normalizeWhitespace(strip.dataset.kt4MatchedContactId);
        const stripConversationId = normalizeWhitespace(strip.dataset.kt4ConversationId);
        if (
          matchedContactId
            ? stripMatchedContactId !== matchedContactId
            : stripConversationId !== conversationId
        ) {
          continue;
        }
        const decoration = parseConversationDecorationSignature(strip.dataset.kt4DecorationSignature || '');
        if (!decoration) {
          continue;
        }
        const nextDecoration = patchConversationDecorationLanguageChip(decoration, nextLanguageText);
        if (nextDecoration === decoration) {
          continue;
        }
        if (strip.classList.contains('kt4-telegram-header-tags')) {
          renderConversationHeaderTagStrip(nextDecoration);
          changed = true;
          continue;
        }
        const row = normalizeConversationRowNode(strip);
        const host = findConversationTagStripHost(row);
        if (!(host instanceof HTMLElement)) {
          continue;
        }
        renderOwnedTagStrip(host, 'kt4-telegram-conversation-tags', nextDecoration);
        changed = true;
      }

      return changed;
    }

    function applyConversationDecorationsFromCache(rows, activeConversation) {
      const rowDecorationMap = new Map();
      for (const row of rows) {
        const decoration = getCachedConversationDecoration(row);
        rowDecorationMap.set(row, decoration);
        if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
          clearConversationTagStrip(row.node);
          continue;
        }
        renderConversationTagStrip(row.node, decoration);
      }

      applyConversationRowLayoutAdjustments(rows, rowDecorationMap);

      const headerDecoration = resolveConversationHeaderDecoration(
        activeConversation,
        rows,
        new Map(
          Array.from(conversationListDecorationRenderCache.entries()).map(([key, decoration]) => [key, decoration])
        ),
        rowDecorationMap
      );
      renderConversationHeaderTagStrip(headerDecoration);
    }

    function renderVisibleConversationDecorationsFromCache() {
      const rows = collectVisibleConversationRows();
      const activeConversation =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      if (!rows.length) {
        clearConversationHeaderTagStrip();
        return;
      }
      applyConversationDecorationsFromCache(rows, activeConversation);
    }

    function isKt4InjectedNode(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      if (node.dataset.kt4Owned === 'true' || node.dataset.kt4InlineRowOwned === 'true') {
        return true;
      }
      if (
        typeof node.className === 'string'
        && (node.className.includes('kt4-telegram-') || node.className.includes('kt4-'))
      ) {
        return true;
      }
      const ownedAncestor = node.closest('[data-kt4-owned="true"], [data-kt4-inline-row-owned="true"], [class*="kt4-telegram-"]');
      return ownedAncestor instanceof HTMLElement;
    }

    function findConversationEditButtonMount(node) {
      const rowHost = normalizeConversationRowNode(node);
      if (!(rowHost instanceof HTMLElement)) {
        return null;
      }

      const titleNode = findConversationTitleNode(rowHost);
      if (!(titleNode instanceof HTMLElement)) {
        return null;
      }

      const titleRow =
        titleNode.closest('.info-row')
        || titleNode.closest('.dialog-title')
        || titleNode.closest('.row-title-row')
        || titleNode.parentElement;
      if (!(titleRow instanceof HTMLElement)) {
        return null;
      }

      const titleRect = titleNode.getBoundingClientRect();
      const directChildren = Array.from(titleRow.children).filter(
        (child) => child instanceof HTMLElement && isElementVisible(child)
      );
      const rightContainer = directChildren.find((child) => (
        child instanceof HTMLElement
        && child !== titleNode
        && !child.contains(titleNode)
        && child.getBoundingClientRect().left >= titleRect.right - 4
      ));

      if (rightContainer instanceof HTMLElement) {
        return rightContainer;
      }

      return null;
    }

    function resolveConversationEditButtonRowData(node) {
      const rowHost = normalizeConversationRowNode(node);
      if (!(rowHost instanceof HTMLElement) || !isElementVisible(rowHost)) {
        return null;
      }
      const rowRect = rowHost.getBoundingClientRect();
      if (rowRect.bottom < 0 || rowRect.top > window.innerHeight) {
        return null;
      }
      const title = extractTitleFromNode(rowHost);
      if (!title) {
        return null;
      }
      const conversationId = extractConversationIdentity(rowHost, title);
      if (!conversationId) {
        return null;
      }
      return {
        node: rowHost,
        conversationId,
        peerId: extractConversationPeerId(rowHost) || conversationId,
        title
      };
    }

    function hideConversationEditButtonOverlay() {
      if (conversationEditButtonOverlayRoot instanceof HTMLElement) {
        conversationEditButtonOverlayRoot.classList.remove('is-visible');
      }
    }

    function positionConversationEditButtonOverlay(rowHost, row) {
      const root = ensureConversationEditButtonOverlay();
      if (!(root instanceof HTMLElement) || !(conversationEditButtonOverlayButton instanceof HTMLButtonElement)) {
        return;
      }
      if (!(rowHost instanceof HTMLElement) || !row) {
        hideConversationEditButtonOverlay();
        return;
      }
      const rect = rowHost.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) {
        hideConversationEditButtonOverlay();
        return;
      }

      const button = conversationEditButtonOverlayButton;
      button.dataset.kt4ConversationId = row.conversationId;
      button.dataset.kt4PeerId = row.peerId || row.conversationId;
      button.dataset.kt4Title = row.title;
      button.dataset.kt4Kind = extractConversationKind(rowHost, row.title);
      button.dataset.kt4AvatarInitials = buildConversationAvatarInitials(row.title);
      delete button.dataset.kt4MatchedContactId;

      const x = Math.max(8, Math.min(window.innerWidth - 52, rect.right - 56));
      const y = Math.max(16, Math.min(window.innerHeight - 16, rect.top + rect.height / 2));
      root.style.left = x + 'px';
      root.style.top = y + 'px';
      root.classList.add('is-visible');
    }

    function ensureConversationEditButtonOverlay() {
      if (
        conversationEditButtonOverlayRoot instanceof HTMLElement
        && conversationEditButtonOverlayButton instanceof HTMLButtonElement
        && document.body
        && document.body.contains(conversationEditButtonOverlayRoot)
      ) {
        return conversationEditButtonOverlayRoot;
      }
      if (!document.body) {
        return null;
      }

      const existingRoot = document.querySelector(
        '.kt4-telegram-conversation-edit-overlay-root[data-kt4-owned="true"][data-kt4-overlay-current="true"]'
      );
      const root = existingRoot instanceof HTMLElement ? existingRoot : document.createElement('div');
      root.className = 'kt4-telegram-conversation-edit-overlay-root';
      setElementDatasetValue(root, 'kt4Owned', 'true');
      root.dataset.kt4OverlayCurrent = 'true';

      let button = root.querySelector('.kt4-telegram-conversation-edit-button[data-kt4-owned="true"]');
      if (!(button instanceof HTMLButtonElement)) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'kt4-telegram-conversation-edit-button';
        setElementDatasetValue(button, 'kt4Owned', 'true');
        button.setAttribute('aria-label', '编辑客户附加信息');
        button.title = '编辑客户附加信息';
        button.textContent = '编辑';
        const stopEventPropagation = (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === 'function') {
            event.stopImmediatePropagation();
          }
        };
        const triggerFocusRequest = (event) => {
          event.preventDefault();
          stopEventPropagation(event);
          const now = Date.now();
          const lastTriggeredAt = Number.parseInt(button.dataset.kt4LastTriggeredAt || '0', 10);
          if (Number.isFinite(lastTriggeredAt) && now - lastTriggeredAt < 220) {
            return;
          }
          button.dataset.kt4LastTriggeredAt = String(now);
          const conversationId = normalizeWhitespace(button.dataset.kt4ConversationId || '');
          const peerId = normalizeWhitespace(button.dataset.kt4PeerId || '') || conversationId;
          const title = normalizeWhitespace(button.dataset.kt4Title || '');
          if (!conversationId || !title) {
            return;
          }
          const activeSnapshot = buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
          const isActiveConversation = !!(
            activeSnapshot &&
            activeSnapshot.conversationId === conversationId
          );
          void contactProfileInjectedPanel.open({
            conversationId,
            peerId,
            title,
            kind: normalizeWhitespace(button.dataset.kt4Kind || '') || 'user',
            avatarInitials: normalizeWhitespace(button.dataset.kt4AvatarInitials || '') || undefined,
            firstVisibleMessageDate: isActiveConversation
              ? normalizeWhitespace(activeSnapshot.firstVisibleMessageDate)
              : undefined,
            matchedContactId: normalizeWhitespace(button.dataset.kt4MatchedContactId || '') || undefined,
            source: 'conversation-list-edit-button'
          });
        };
        button.addEventListener('pointerdown', stopEventPropagation, true);
        button.addEventListener('mousedown', stopEventPropagation, true);
        button.addEventListener('pointerup', triggerFocusRequest, true);
        button.addEventListener('click', triggerFocusRequest, true);
        button.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') {
            return;
          }
          triggerFocusRequest(event);
        }, true);
        root.appendChild(button);
      }
      if (!document.body.contains(root)) {
        document.body.appendChild(root);
      }

      conversationEditButtonOverlayRoot = root;
      conversationEditButtonOverlayButton = button;

      if (!conversationEditButtonOverlayBound) {
        conversationEditButtonOverlayBound = true;
        document.addEventListener('pointermove', (event) => {
          const targetNode = event.target;
          if (
            conversationEditButtonOverlayRoot instanceof HTMLElement &&
            targetNode instanceof Node &&
            conversationEditButtonOverlayRoot.contains(targetNode)
          ) {
            return;
          }
          const row = resolveConversationEditButtonRowData(targetNode);
          if (!row) {
            hideConversationEditButtonOverlay();
            return;
          }
          positionConversationEditButtonOverlay(row.node, row);
        }, true);
        document.addEventListener('pointerleave', (event) => {
          if (event.relatedTarget instanceof Node && document.documentElement.contains(event.relatedTarget)) {
            return;
          }
          hideConversationEditButtonOverlay();
        }, true);
        window.addEventListener('scroll', hideConversationEditButtonOverlay, true);
        window.addEventListener('resize', hideConversationEditButtonOverlay, true);
      }

      return root;
    }

    function removeLegacyConversationEditButtons() {
      document.querySelectorAll(
        '.kt4-telegram-conversation-edit-overlay-root[data-kt4-owned="true"], '
        + '.kt4-telegram-conversation-edit-overlay-root[data-kt4-owned="true"]'
      ).forEach((node) => {
        if (node instanceof HTMLElement) {
          if (node.dataset.kt4OverlayCurrent === 'true') {
            return;
          }
          node.remove();
        }
      });
      document.querySelectorAll('.kt4-telegram-subtitle-with-edit-button').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.classList.remove('kt4-telegram-subtitle-with-edit-button');
        }
      });
    }

    function removeConversationEditButton(node) {
      const rowHost =
        (node instanceof HTMLElement && node.matches('.ListItem.Chat') ? node : node && node.closest('.ListItem.Chat'));
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      rowHost.querySelectorAll(
        '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"], '
        + '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"]'
      ).forEach((button) => {
        if (button instanceof HTMLElement) {
          const mount = button.parentElement;
          button.remove();
          if (
            mount instanceof HTMLElement &&
            !mount.querySelector(
              '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"], '
              + '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"]'
            )
          ) {
            mount.classList.remove('kt4-telegram-conversation-edit-button-mount');
          }
        }
      });
      rowHost.classList.remove('kt4-telegram-conversation-edit-row');
    }

    function clearStaleConversationEditButtons(rows) {
      const visibleRowIds = new Set(
        Array.isArray(rows)
          ? rows
              .map((row) => row && row.node)
              .filter((node) => node instanceof HTMLElement)
              .map((node) => getConversationListRowNodeId(node))
          : []
      );
      document.querySelectorAll(
        '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"], '
        + '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"]'
      ).forEach((button) => {
        if (!(button instanceof HTMLElement)) {
          return;
        }
        const rowId = button.dataset.kt4RowId || button.dataset.kt4RowId || '';
        if (!rowId || visibleRowIds.has(rowId)) {
          return;
        }
        const mount = button.parentElement;
        button.remove();
        if (
          mount instanceof HTMLElement &&
          !mount.querySelector(
            '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"], '
            + '.kt4-telegram-conversation-edit-button[data-kt4-owned="true"]'
          )
        ) {
          mount.classList.remove('kt4-telegram-conversation-edit-button-mount');
          const rowHost = mount.closest('.ListItem.Chat');
          if (rowHost instanceof HTMLElement) {
            rowHost.classList.remove('kt4-telegram-conversation-edit-row');
          }
        }
      });
    }

    function renderConversationEditButton(node, row) {
      if (!(node instanceof HTMLElement) || !row) {
        return;
      }

      const rowHost = normalizeConversationRowNode(node);
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      removeConversationEditButton(rowHost);
      ensureConversationEditButtonOverlay();
    }

    function buildConversationEditButtonFingerprint(rows) {
      return Array.isArray(rows)
        ? rows
            .map((row) => [
              getConversationListRowNodeId(row && row.node),
              normalizeWhitespace(row && row.conversationId),
              normalizeWhitespace(row && row.peerId),
              normalizeWhitespace(row && row.title)
            ].join('|'))
            .join('||')
        : '';
    }

    function refreshConversationEditButtons() {
      conversationEditButtonScheduled = false;
      const rows = collectVisibleConversationRows();
      if (!rows.length) {
        conversationEditButtonLastFingerprint = '';
        hideConversationEditButtonOverlay();
        removeLegacyConversationEditButtons();
        return;
      }

      ensureConversationEditButtonOverlay();
      const fingerprint = buildConversationEditButtonFingerprint(rows);
      if (fingerprint === conversationEditButtonLastFingerprint) {
        return;
      }

      for (const row of rows) {
        renderConversationEditButton(row.node, row);
      }
      clearStaleConversationEditButtons(rows);
      conversationEditButtonLastFingerprint = fingerprint;
    }

    function scheduleConversationEditButtonUpdate() {
      if (conversationEditButtonScheduled) {
        return;
      }
      conversationEditButtonScheduled = true;
      window.setTimeout(refreshConversationEditButtons, 80);
    }

    function ensureConversationTagScroller(strip) {
      if (!(strip instanceof HTMLElement)) {
        return null;
      }

      let viewport = strip.querySelector('.kt4-telegram-conversation-tags-viewport');
      if (!(viewport instanceof HTMLElement)) {
        viewport = document.createElement('div');
        viewport.className = 'kt4-telegram-conversation-tags-viewport';
        strip.appendChild(viewport);
      }

      let track = viewport.querySelector('.kt4-telegram-conversation-tags-track');
      if (!(track instanceof HTMLElement)) {
        track = document.createElement('div');
        track.className = 'kt4-telegram-conversation-tags-track';
        viewport.appendChild(track);
      }

      let button = strip.querySelector('.kt4-telegram-conversation-tags-scroll');
      if (!(button instanceof HTMLButtonElement)) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'kt4-telegram-conversation-tags-scroll';
        button.setAttribute('aria-label', 'scroll tags');
        button.textContent = '›';
        const swallowPointerEvent = (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === 'function') {
            event.stopImmediatePropagation();
          }
        };
        button.addEventListener('pointerdown', swallowPointerEvent, true);
        button.addEventListener('mousedown', swallowPointerEvent, true);
        button.addEventListener('mouseup', swallowPointerEvent, true);
        button.addEventListener('click', (event) => {
          swallowPointerEvent(event);
          const currentViewport = strip.querySelector('.kt4-telegram-conversation-tags-viewport');
          if (!(currentViewport instanceof HTMLElement)) {
            return;
          }
          const maxScrollLeft = Math.max(0, currentViewport.scrollWidth - currentViewport.clientWidth);
          if (maxScrollLeft <= 0) {
            return;
          }
          const step = Math.max(96, Math.floor(currentViewport.clientWidth * 0.72));
          const nextLeft = currentViewport.scrollLeft >= maxScrollLeft - 8
            ? 0
            : Math.min(maxScrollLeft, currentViewport.scrollLeft + step);
          animateConversationTagScroll(currentViewport, nextLeft, () => {
            syncConversationTagScroller(strip);
          });
        }, true);
        strip.appendChild(button);
      }

      if (viewport instanceof HTMLElement && !viewport.dataset.kt4ScrollBound) {
        viewport.dataset.kt4ScrollBound = 'true';
        viewport.addEventListener('scroll', () => {
          syncConversationTagScroller(strip);
        }, { passive: true });
      }

      return { viewport, track, button };
    }

    function syncConversationTagScroller(strip) {
      if (!(strip instanceof HTMLElement)) {
        return;
      }
      const viewport = strip.querySelector('.kt4-telegram-conversation-tags-viewport');
      if (!(viewport instanceof HTMLElement)) {
        delete strip.dataset.kt4Scrollable;
        delete strip.dataset.kt4ScrollEnd;
        return;
      }

      const maxScrollLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      const isScrollable = maxScrollLeft > 8;
      strip.dataset.kt4Scrollable = isScrollable ? 'true' : 'false';
      strip.dataset.kt4ScrollEnd = isScrollable && viewport.scrollLeft >= maxScrollLeft - 8 ? 'true' : 'false';
      if (!isScrollable && viewport.scrollLeft !== 0) {
        viewport.scrollLeft = 0;
      }
    }

    function animateConversationTagScroll(viewport, targetLeft, onComplete) {
      if (!(viewport instanceof HTMLElement)) {
        return;
      }

      const currentAnimationFrame = Number.parseInt(viewport.dataset.kt4ScrollAnimationFrame || '', 10);
      if (Number.isFinite(currentAnimationFrame) && currentAnimationFrame > 0) {
        window.cancelAnimationFrame(currentAnimationFrame);
      }

      const startLeft = viewport.scrollLeft;
      const boundedTarget = Math.max(0, Math.min(targetLeft, viewport.scrollWidth - viewport.clientWidth));
      if (Math.abs(boundedTarget - startLeft) <= 1) {
        viewport.scrollLeft = boundedTarget;
        delete viewport.dataset.kt4ScrollAnimationFrame;
        delete viewport.dataset.kt4ScrollAnimating;
        if (typeof onComplete === 'function') {
          onComplete();
        }
        return;
      }

      const duration = 220;
      const startAt = performance.now();
      viewport.dataset.kt4ScrollAnimating = 'true';

      const easeInOutCubic = (value) => (
        value < 0.5
          ? 4 * value * value * value
          : 1 - Math.pow(-2 * value + 2, 3) / 2
      );

      const step = (timestamp) => {
        const elapsed = timestamp - startAt;
        const progress = Math.max(0, Math.min(1, elapsed / duration));
        const eased = easeInOutCubic(progress);
        viewport.scrollLeft = startLeft + (boundedTarget - startLeft) * eased;

        if (progress < 1) {
          const frame = window.requestAnimationFrame(step);
          viewport.dataset.kt4ScrollAnimationFrame = String(frame);
          return;
        }

        viewport.scrollLeft = boundedTarget;
        delete viewport.dataset.kt4ScrollAnimationFrame;
        delete viewport.dataset.kt4ScrollAnimating;
        if (typeof onComplete === 'function') {
          onComplete();
        }
      };

      const frame = window.requestAnimationFrame(step);
      viewport.dataset.kt4ScrollAnimationFrame = String(frame);
    }

    function renderOwnedTagStrip(host, stripClassName, decoration) {
      if (!(host instanceof HTMLElement)) {
        return;
      }

      const isConversationStrip = stripClassName === 'kt4-telegram-conversation-tags';
      const selector = '.' + stripClassName + '[data-kt4-owned="true"], .' + stripClassName + '[data-kt4-owned="true"]';
      const mount = resolveOwnedTagStripMount(host, stripClassName, { allowCreate: true });
      if (isConversationStrip && (!mount || !(mount.parent instanceof HTMLElement))) {
        removeOwnedTagStrip(host, selector);
        return;
      }
      let scope = mount && mount.parent instanceof HTMLElement ? mount.parent : host;
      if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
        removeOwnedTagStrip(host, selector);
        return;
      }

      let strip = null;
      if (isConversationStrip) {
        const row = findConversationTagStripRow(host);
        if (row instanceof HTMLElement) {
          row.querySelectorAll(selector).forEach((node) => {
            if (!(node instanceof HTMLElement)) {
              return;
            }
            if (node.parentElement === scope && !strip) {
              strip = node;
              return;
            }
            const parent = node.parentElement;
            node.remove();
            if (
              parent instanceof HTMLElement
              && parent.dataset.kt4InlineRowOwned === 'true'
              && !parent.childElementCount
            ) {
              parent.remove();
              return;
            }
            if (parent instanceof HTMLElement && !parent.querySelector('[data-kt4-owned="true"], [data-kt4-owned="true"]')) {
              parent.classList.remove('kt4-telegram-inline-tag-row');
              updateConversationTagStripLayout(parent, false, stripClassName);
            }
          });
        }
      }

      if (!(strip instanceof HTMLElement)) {
        strip = scope.querySelector(selector);
      }
      if (!(strip instanceof HTMLElement)) {
        strip = document.createElement('div');
        strip.className = stripClassName;
        setElementDatasetValue(strip, 'kt4Owned', 'true');
        setElementDatasetValue(strip, 'kt4Owned', 'true');
        if (mount && mount.anchor instanceof HTMLElement && mount.anchor.parentElement === scope) {
          mount.anchor.insertAdjacentElement('afterend', strip);
        } else {
          scope.appendChild(strip);
        }
      } else if (strip.parentElement !== scope) {
        if (mount && mount.anchor instanceof HTMLElement && mount.anchor.parentElement === scope) {
          mount.anchor.insertAdjacentElement('afterend', strip);
        } else {
          scope.appendChild(strip);
        }
      }
      setElementDatasetValue(strip, 'kt4Owned', 'true');
      setElementDatasetValue(strip, 'kt4Owned', 'true');
      updateConversationTagStripLayout(host, true, stripClassName);
      if (isConversationStrip && scope instanceof HTMLElement) {
        scope.classList.add('kt4-telegram-native-chat-tag-row-active');
        scope.classList.toggle(
          'kt4-telegram-inline-tag-row',
          Boolean(mount && mount.inline && mount.inlineMode !== 'reuse-native')
        );
      }

      const conversationScroller = isConversationStrip ? ensureConversationTagScroller(strip) : null;
      const signature = buildConversationDecorationSignature(decoration);
      if (strip.dataset.kt4DecorationSignature === signature) {
        if (conversationScroller) {
          syncConversationTagScroller(strip);
        }
        return;
      }

      strip.dataset.kt4DecorationSignature = signature;
      strip.dataset.kt4ConversationId =
        typeof decoration.conversationId === 'string' ? decoration.conversationId : '';
      if (typeof decoration.matchedContactId === 'string' && decoration.matchedContactId.trim()) {
        strip.dataset.kt4MatchedContactId = decoration.matchedContactId.trim();
      } else {
        delete strip.dataset.kt4MatchedContactId;
      }
      const contentRoot = conversationScroller && conversationScroller.track instanceof HTMLElement
        ? conversationScroller.track
        : strip;
      contentRoot.replaceChildren();

      const chipsToRender = decoration.chips;
      for (const chip of chipsToRender) {
        if (!chip || typeof chip.text !== 'string' || !chip.text.trim()) {
          continue;
        }
        const chipEl = document.createElement(isConversationStrip ? 'div' : 'span');
        chipEl.className = isConversationStrip && mount && typeof mount.nativeTagTemplateClassName === 'string'
          ? buildNativeConversationTagClassName(mount.nativeTagTemplateClassName, chip)
          : 'kt4-telegram-conversation-tag-chip';
        chipEl.textContent = chip.text.trim();
        if (!isConversationStrip && typeof chip.label === 'string' && chip.label.trim()) {
          chipEl.title = chip.label.trim();
          chipEl.setAttribute('aria-label', chip.label.trim());
        }
        if (isConversationStrip && typeof chip.color === 'string' && chip.color.trim()) {
          chipEl.style.setProperty('--kt4-chat-tag-fg', buildConversationChipTextColor(chip.color));
          chipEl.style.setProperty('--kt4-chat-tag-bg', buildConversationChipBackgroundColor(chip.color, 0.14));
        }
        if (!isConversationStrip && typeof chip.color === 'string' && chip.color.trim()) {
          chipEl.style.color = chip.color.trim();
          chipEl.style.backgroundColor = buildConversationChipBackgroundColor(chip.color);
        }
        contentRoot.appendChild(chipEl);
      }

      if (!isConversationStrip) {
        const overflowCount = typeof decoration.overflowCount === 'number'
          ? decoration.overflowCount
          : Math.max(0, decoration.chips.length - chipsToRender.length);
        if (overflowCount > 0) {
          const overflowEl = document.createElement('span');
          overflowEl.className = 'kt4-telegram-conversation-tag-chip kt4-telegram-conversation-tag-chip--overflow';
          overflowEl.textContent = '+' + overflowCount;
          contentRoot.appendChild(overflowEl);
        }
      }

      if (!contentRoot.childElementCount) {
        strip.remove();
        return;
      }

      if (conversationScroller) {
        window.requestAnimationFrame(() => {
          syncConversationTagScroller(strip);
        });
      }
    }

    function safeDecodeConversationIdentityValue(value) {
      if (typeof value !== 'string') {
        return '';
      }
      try {
        return decodeURIComponent(value);
      } catch (_error) {
        return value;
      }
    }

    function appendConversationIdentityCandidate(target, value, visited) {
      const normalized = normalizeWhitespace(typeof value === 'string' ? value.replace(/^#/, '') : '');
      if (!normalized) {
        return;
      }

      const seen = visited || new Set();
      if (seen.has(normalized)) {
        return;
      }
      seen.add(normalized);

      const decoded = normalizeWhitespace(safeDecodeConversationIdentityValue(normalized).replace(/^#/, ''));
      const variants = decoded && decoded !== normalized ? [decoded, normalized] : [normalized];
      for (const variant of variants) {
        const routeTokenMatch = variant.match(/(?:^|[?&#])p=([^&#]+)/i);
        if (routeTokenMatch && routeTokenMatch[1]) {
          appendConversationIdentityCandidate(target, routeTokenMatch[1], seen);
        }

        const scopedTokenMatch = variant.match(/^(?:peer|dialog|conversation|chat):(.+)$/i);
        if (scopedTokenMatch && scopedTokenMatch[1]) {
          appendConversationIdentityCandidate(target, scopedTokenMatch[1], seen);
        }

        const userRouteMatch = variant.match(/^u(-?\d{5,})$/i);
        if (userRouteMatch && userRouteMatch[1]) {
          appendConversationIdentityCandidate(target, userRouteMatch[1], seen);
        }

        const channelRouteMatch = variant.match(/^c(\d{5,})(?:_\d+)?$/i);
        if (channelRouteMatch && channelRouteMatch[1]) {
          appendConversationIdentityCandidate(target, '-100' + channelRouteMatch[1], seen);
          appendConversationIdentityCandidate(target, '-' + channelRouteMatch[1], seen);
          appendConversationIdentityCandidate(target, channelRouteMatch[1], seen);
        }

        const usernameMatch = variant.match(/^@?([A-Za-z0-9_]{3,})$/);
        if (usernameMatch && usernameMatch[1]) {
          target.push(usernameMatch[1]);
          target.push('@' + usernameMatch[1]);
        }

        const numericMatches = variant.match(/-100\d{5,}|-\d{5,}|\d{5,}/g) || [];
        for (const numericMatch of numericMatches) {
          target.push(numericMatch);
        }
      }

      target.push(normalized);
      if (decoded) {
        target.push(decoded);
      }
    }

    function collectConversationIdentityCandidates(value) {
      const candidates = [];
      appendConversationIdentityCandidate(candidates, value, new Set());
      return candidates.filter((candidate, index) => candidate && candidates.indexOf(candidate) === index);
    }

    function resolveConversationIdentityCandidate(value) {
      const candidates = collectConversationIdentityCandidates(value);
      return candidates.length ? candidates[0] : '';
    }

    function collectConversationIdentityNodes(node) {
      const candidates = [];
      const seen = new Set();

      function pushCandidate(candidate) {
        if (!(candidate instanceof HTMLElement) || seen.has(candidate)) {
          return;
        }
        seen.add(candidate);
        candidates.push(candidate);
      }

      pushCandidate(node);
      for (const candidate of node.querySelectorAll('[data-peer-id], [data-dialog-id], [data-conversation-id], [data-chat-id], [data-id], a[href], [href]')) {
        pushCandidate(candidate);
      }

      return candidates;
    }

    function extractConversationPeerId(node) {
      const datasetKeys = [
        'peerId',
        'dialogId',
        'conversationId',
        'chatId',
        'id',
        'peer',
        'dialog'
      ];
      const attributeKeys = ['data-peer-id', 'data-dialog-id', 'data-conversation-id', 'data-chat-id', 'data-id'];

      for (const candidate of collectConversationIdentityNodes(node)) {
        for (const key of datasetKeys) {
          const value = candidate.dataset && candidate.dataset[key];
          const resolved = resolveConversationIdentityCandidate(value);
          if (resolved) {
            return resolved;
          }
        }

        for (const key of attributeKeys) {
          const value = candidate.getAttribute(key);
          const resolved = resolveConversationIdentityCandidate(value || '');
          if (resolved) {
            return resolved;
          }
        }

        const hrefIdentity = resolveConversationIdentityCandidate(candidate.getAttribute('href') || '');
        if (hrefIdentity) {
          return hrefIdentity;
        }
      }

      return '';
    }

    function normalizeConversationRowNode(candidate) {
      if (!(candidate instanceof HTMLElement)) {
        return null;
      }

      const outerRow = candidate.closest('.ListItem.Chat');
      if (outerRow instanceof HTMLElement) {
        return outerRow;
      }

      const rowSelector = [
        'a.ListItem-button[href]',
        'a.chatlist-chat[href]',
        'a[href*="im?p="]',
        '[data-peer-id]',
        '[data-dialog-id]',
        '[data-conversation-id]',
        '[data-chat-id]',
        '[data-id]'
      ].join(', ');

      const nearestRow =
        candidate.closest(rowSelector)
        || candidate.closest('[data-chat-id], [data-id]');
      return nearestRow instanceof HTMLElement ? nearestRow : null;
    }

    function findActiveConversationRowNode() {
      const selectors = [
        'a.chatlist-chat[aria-selected="true"]',
        'a.ListItem-button[aria-selected="true"]',
        'a[href*="im?p="][aria-selected="true"]',
        '.ListItem.Chat[aria-selected="true"]',
        '.ListItem.Chat.active',
        '.ListItem.Chat.selected',
        '.ListItem.Chat.is-active',
        '.ListItem.Chat.is-selected',
        '[aria-selected="true"][data-peer-id]',
        '[aria-selected="true"][data-dialog-id]',
        'a.ListItem-button.active',
        'a.ListItem-button.selected',
        'a.ListItem-button.is-active',
        'a.ListItem-button.is-selected',
        'a.chatlist-chat.active',
        'a.chatlist-chat.is-active',
        'a[href*="im?p="].active',
        'a[href*="im?p="].is-active',
        'a[href*="im?p="].selected',
        '[data-peer-id].active',
        '[data-dialog-id].active'
      ];

      for (const selector of selectors) {
        const candidate = normalizeConversationRowNode(document.querySelector(selector));
        if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate)) {
          continue;
        }
        return candidate;
      }

      const routeIdentity = extractConversationRouteIdentity();
      if (routeIdentity) {
        const seen = new Set();
        const candidates = document.querySelectorAll('.ListItem.Chat, a.ListItem-button[href^="#"], a[href*="im?p="], [data-peer-id], [data-dialog-id]');
        for (const candidate of candidates) {
          const row = normalizeConversationRowNode(candidate);
          if (!(row instanceof HTMLElement) || seen.has(row) || !isElementVisible(row)) {
            continue;
          }
          seen.add(row);
          const title = extractTitleFromNode(row);
          const identityCandidates = [
            ...collectConversationIdentityCandidates(extractConversationIdentity(row, title)),
            ...collectConversationIdentityCandidates(extractConversationPeerId(row) || '')
          ];
          if (identityCandidates.includes(routeIdentity)) {
            return row;
          }
        }
      }

      return null;
    }

    function extractConversationRouteIdentity() {
      const routeSources = [
        window.location.hash,
        window.location.search,
        window.location.pathname
      ];
      for (const source of routeSources) {
        const identity = resolveConversationIdentityCandidate(source || '');
        if (identity) {
          return identity;
        }
      }
      return '';
    }

    function collectConversationRows(options) {
      const visibleOnly = Boolean(options && options.visibleOnly);
      const maxRows = Math.max(1, Math.floor((options && options.maxRows) || 32));
      const overscan = Math.max(0, Math.floor((options && options.overscan) || 0));
      const selector = [
        '.ListItem.Chat',
        'a.ListItem-button[href^="#"]',
        'a.chatlist-chat',
        'a[href*="im?p="]',
        '[data-peer-id]',
        '[data-dialog-id]'
      ].join(', ');
      const seen = new Set();
      const rows = [];
      const candidates = Array.from(document.querySelectorAll(selector));
      for (const candidate of candidates) {
        if (!(candidate instanceof HTMLElement)) {
          continue;
        }
        if (
          candidate.closest('.topbar, .middle-column-header, header, [class*="topbar"], [class*="header"]')
        ) {
          continue;
        }
        const row = normalizeConversationRowNode(candidate);
        if (!(row instanceof HTMLElement) || seen.has(row)) {
          continue;
        }
        if (!isElementVisible(row)) {
          continue;
        }
        const rect = row.getBoundingClientRect();
        if (visibleOnly) {
          if (rect.bottom < 0 || rect.top > window.innerHeight) {
            continue;
          }
        } else if (overscan > 0) {
          if (rect.bottom < -overscan || rect.top > window.innerHeight + overscan) {
            continue;
          }
        }
        const title = extractTitleFromNode(row);
        if (!title) {
          continue;
        }
        const identity = extractConversationIdentity(row, title);
        const peerId = extractConversationPeerId(row) || identity;
        if (!identity) {
          continue;
        }
        seen.add(row);
        rows.push({
          node: row,
          conversationId: identity,
          peerId,
          title
        });
      }
      return rows.slice(0, maxRows);
    }

    function collectVisibleConversationRows() {
      return collectConversationRows({
        visibleOnly: true,
        maxRows: 32
      });
    }

    function collectPrefetchConversationRows() {
      return collectConversationRows({
        visibleOnly: false,
        maxRows: 240,
        overscan: 0
      });
    }

    function clearConversationTagStrip(node) {
      const host = findConversationTagStripHost(node);
      if (!host) {
        return;
      }
      removeOwnedTagStrip(
        host,
        '.kt4-telegram-conversation-tags[data-kt4-owned="true"], .kt4-telegram-conversation-tags[data-kt4-owned="true"]'
      );
    }

    function renderConversationTagStrip(node, decoration) {
      const host = findConversationTagStripHost(node);
      renderOwnedTagStrip(host, 'kt4-telegram-conversation-tags', decoration);
    }

    function clearConversationHeaderTagStrip() {
      document.querySelectorAll(
        '.kt4-telegram-header-tags[data-kt4-owned="true"], .kt4-telegram-header-tags[data-kt4-owned="true"]'
      ).forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
      document
        .querySelectorAll('.kt4-telegram-header-host, .kt4-telegram-header-wrapper-with-tags')
        .forEach((node) => {
          if (!(node instanceof HTMLElement)) {
            return;
          }
          node.classList.remove('kt4-telegram-header-host');
          node.classList.remove('kt4-telegram-header-wrapper-with-tags');
      });
      updateConversationHeaderStickyDateSpacing(false);
      hideConversationHeaderTagTooltip();
    }

    function ensureConversationHeaderTagTooltip() {
      const existing = document.querySelector(
        '.kt4-telegram-header-tag-tooltip[data-kt4-owned="true"], .kt4-telegram-header-tag-tooltip[data-kt4-owned="true"]'
      );
      if (existing instanceof HTMLElement) {
        return existing;
      }
      const tooltip = document.createElement('div');
      tooltip.className = 'kt4-telegram-header-tag-tooltip';
      setElementDatasetValue(tooltip, 'kt4Owned', 'true');
      setElementDatasetValue(tooltip, 'kt4Owned', 'true');
      document.body.appendChild(tooltip);
      return tooltip;
    }

    function hideConversationHeaderTagTooltip() {
      const tooltip = document.querySelector(
        '.kt4-telegram-header-tag-tooltip[data-kt4-owned="true"], .kt4-telegram-header-tag-tooltip[data-kt4-owned="true"]'
      );
      if (!(tooltip instanceof HTMLElement)) {
        return;
      }
      tooltip.classList.remove('kt4-telegram-header-tag-tooltip--visible');
      tooltip.textContent = '';
    }

    function showConversationHeaderTagTooltip(target, label) {
      if (!(target instanceof HTMLElement)) {
        hideConversationHeaderTagTooltip();
        return;
      }
      const normalizedLabel = typeof label === 'string' ? label.trim() : '';
      if (!normalizedLabel) {
        hideConversationHeaderTagTooltip();
        return;
      }
      const tooltip = ensureConversationHeaderTagTooltip();
      tooltip.textContent = normalizedLabel;
      tooltip.classList.add('kt4-telegram-header-tag-tooltip--visible');
      tooltip.style.left = '0px';
      tooltip.style.top = '0px';
      requestAnimationFrame(() => {
        if (!tooltip.isConnected) {
          return;
        }
        const rect = target.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();
        const viewportWidth = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
        let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
        left = Math.max(8, Math.min(left, Math.max(8, viewportWidth - tooltipRect.width - 8)));
        const top = Math.max(8, rect.top - tooltipRect.height - 8);
        tooltip.style.left = String(Math.round(left)) + 'px';
        tooltip.style.top = String(Math.round(top)) + 'px';
      });
    }

    function renderConversationHeaderTagStrip(decoration) {
      const host = findConversationHeaderTagStripHost();
      if (!host) {
        clearConversationHeaderTagStrip();
        return;
      }
      if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
        clearConversationHeaderTagStrip();
        return;
      }

      const mount = resolveConversationHeaderStripMount(host);
      if (!mount || !(mount.parent instanceof HTMLElement)) {
        clearConversationHeaderTagStrip();
        return;
      }

      let strip = null;
      const existingStrips = Array.from(
        document.querySelectorAll(
          '.kt4-telegram-header-tags[data-kt4-owned="true"], .kt4-telegram-header-tags[data-kt4-owned="true"]'
        )
      ).filter((node) => node instanceof HTMLElement);
      for (const candidate of existingStrips) {
        if (!(candidate instanceof HTMLElement)) {
          continue;
        }
        if (candidate.parentElement === mount.parent && !strip) {
          strip = candidate;
          continue;
        }
        candidate.remove();
      }

      if (!(strip instanceof HTMLElement)) {
        strip = document.createElement('div');
        strip.className = 'status profile-tags kt4-telegram-header-tags';
        setElementDatasetValue(strip, 'kt4Owned', 'true');
        setElementDatasetValue(strip, 'kt4Owned', 'true');
        mount.parent.appendChild(strip);
      } else if (strip.parentElement !== mount.parent) {
        mount.parent.appendChild(strip);
      }
      setElementDatasetValue(strip, 'kt4Owned', 'true');
      setElementDatasetValue(strip, 'kt4Owned', 'true');

      updateConversationTagStripLayout(host, true, 'kt4-telegram-header-tags');
      updateConversationHeaderStickyDateSpacing(true);
      strip.style.position = 'absolute';
      strip.style.left = '8px';
      strip.style.right = '8px';
      strip.style.bottom = '-28px';
      strip.style.height = '24px';
      strip.style.zIndex = '3';
      strip.style.display = 'flex';
      strip.style.alignItems = 'center';
      strip.style.gap = '4px';
      strip.style.overflow = 'hidden';
      strip.style.textAlign = 'center';
      strip.style.pointerEvents = 'auto';
      strip.style.justifyContent = 'center';
      const signature = buildConversationDecorationSignature(decoration);
      if (strip.dataset.kt4DecorationSignature === signature) {
        return;
      }

      strip.dataset.kt4DecorationSignature = signature;
      strip.dataset.kt4ConversationId =
        typeof decoration.conversationId === 'string' ? decoration.conversationId : '';
      if (typeof decoration.matchedContactId === 'string' && decoration.matchedContactId.trim()) {
        strip.dataset.kt4MatchedContactId = decoration.matchedContactId.trim();
      } else {
        delete strip.dataset.kt4MatchedContactId;
      }

      strip.replaceChildren();
      for (const chip of decoration.chips) {
        if (!chip || typeof chip.text !== 'string' || !chip.text.trim()) {
          continue;
        }
        const chipEl = document.createElement('span');
        chipEl.className = 'kt4-telegram-conversation-tag-chip';
        chipEl.textContent = chip.text.trim();
        if (typeof chip.label === 'string' && chip.label.trim()) {
          chipEl.title = chip.label.trim();
          chipEl.setAttribute('aria-label', chip.label.trim());
          chipEl.tabIndex = 0;
          chipEl.addEventListener('pointerenter', () => {
            showConversationHeaderTagTooltip(chipEl, chip.label);
          });
          chipEl.addEventListener('pointerleave', () => {
            hideConversationHeaderTagTooltip();
          });
          chipEl.addEventListener('focus', () => {
            showConversationHeaderTagTooltip(chipEl, chip.label);
          });
          chipEl.addEventListener('blur', () => {
            hideConversationHeaderTagTooltip();
          });
        }
        if (typeof chip.color === 'string' && chip.color.trim()) {
          chipEl.style.color = buildConversationChipTextColor(chip.color);
          chipEl.style.backgroundColor = buildConversationChipBackgroundColor(chip.color);
        }
        strip.appendChild(chipEl);
      }

      if (!strip.childElementCount) {
        clearConversationHeaderTagStrip();
      }
    }

    function resolveConversationDecorationRecord(decorationMap, rows, conversation) {
      if (!(decorationMap instanceof Map) || !conversation) {
        return undefined;
      }

      const identities = [
        conversation.conversationId,
        conversation.peerId
      ].flatMap((value) => collectConversationIdentityCandidates(typeof value === 'string' ? value : ''));
      for (const identity of identities) {
        const decoration = decorationMap.get(identity);
        if (decoration) {
          return decoration;
        }
      }

      const title = normalizeWhitespace(typeof conversation.title === 'string' ? conversation.title : '').toLowerCase();
      if (!title) {
        return undefined;
      }

      const matchedRow = rows.find((row) => normalizeWhitespace(row && row.title).toLowerCase() === title);
      if (!matchedRow) {
        return undefined;
      }

      const fallbackIdentities = [
        matchedRow.conversationId,
        matchedRow.peerId
      ].flatMap((value) => collectConversationIdentityCandidates(typeof value === 'string' ? value : ''));
      for (const identity of fallbackIdentities) {
        const decoration = decorationMap.get(identity);
        if (decoration) {
          return decoration;
        }
      }

      return undefined;
    }

    function resolveConversationDecoration(decorationMap, rows, conversation) {
      const decoration = resolveConversationDecorationRecord(decorationMap, rows, conversation);
      if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
        return undefined;
      }
      return decoration;
    }

    function resolveConversationHeaderDecoration(activeConversation, rows, decorationMap, rowDecorationMap) {
      const activeRowNode = findActiveConversationRowNode();
      if (activeRowNode instanceof HTMLElement) {
        const renderedDecoration = extractRenderedConversationDecoration(activeRowNode);
        if (renderedDecoration && Array.isArray(renderedDecoration.chips) && renderedDecoration.chips.length > 0) {
          return renderedDecoration;
        }
        const activeRow = rows.find((row) => row && row.node === activeRowNode);
        if (activeRow && rowDecorationMap instanceof Map) {
          const rowDecoration = rowDecorationMap.get(activeRow);
          if (rowDecoration && Array.isArray(rowDecoration.chips) && rowDecoration.chips.length > 0) {
            return rowDecoration;
          }
        }
      }

      return resolveConversationDecoration(decorationMap, rows, activeConversation);
    }

    async function refreshConversationListDecorations() {
      conversationListDecorationScheduled = false;
      if (conversationListDecorationInFlight) {
        conversationListDecorationRerunRequested = true;
        return;
      }
      if (!bridge || typeof bridge.requestConversationListDecorations !== 'function') {
        return;
      }

      const rows = collectVisibleConversationRows();
      const prefetchRows = collectPrefetchConversationRows();
      const activeConversation =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      applyConversationDecorationsFromCache(rows, activeConversation);

      const requestRows = prefetchRows.map((row) => {
        const isActiveRow = !!(
          activeConversation &&
          row.conversationId === activeConversation.conversationId
        );
        return {
          conversationId: row.conversationId,
          peerId: row.peerId,
          title: row.title,
          kind: isActiveRow ? activeConversation.kind : row.kind,
          active: isActiveRow,
          avatarUrl: isActiveRow ? activeConversation.avatarUrl : row.avatarUrl,
          avatarInitials: isActiveRow
            ? activeConversation.avatarInitials || normalizeWhitespace(activeConversation.title).slice(0, 2).toUpperCase()
            : row.avatarInitials,
          avatarColor: isActiveRow ? activeConversation.avatarColor : row.avatarColor,
          firstVisibleMessageDate: isActiveRow ? activeConversation.firstVisibleMessageDate : row.firstVisibleMessageDate
        };
      });
      if (
        activeConversation &&
        !requestRows.some((row) => row.conversationId === activeConversation.conversationId)
      ) {
        requestRows.push({
          conversationId: activeConversation.conversationId,
          peerId: activeConversation.peerId,
          title: activeConversation.title,
          kind: activeConversation.kind,
          active: true,
          avatarUrl: activeConversation.avatarUrl,
          avatarInitials: activeConversation.avatarInitials || normalizeWhitespace(activeConversation.title).slice(0, 2).toUpperCase(),
          avatarColor: activeConversation.avatarColor,
          firstVisibleMessageDate: activeConversation.firstVisibleMessageDate
        });
      }

      if (!requestRows.length) {
        conversationListDecorationLastFingerprint = '';
        removeOwnedTagStrips('.kt4-telegram-conversation-tags[data-kt4-owned="true"]');
        clearConversationRowLayoutAdjustments();
        clearConversationHeaderTagStrip();
        return;
      }

      const refreshFingerprint = buildConversationListRefreshFingerprint(rows, activeConversation);
      const requestFingerprint = buildConversationListRefreshFingerprint(prefetchRows, activeConversation);
      const rowsNeedingPrefetch = requestRows.filter((row) => (
        conversationListDecorationForceRefresh || !getCachedConversationDecoration(row)
      ));
      const activeConversationNeedsRefresh = !!(
        activeConversation &&
        requestFingerprint !== conversationListDecorationLastFingerprint
      );
      if (
        activeConversationNeedsRefresh &&
        !rowsNeedingPrefetch.some((row) => row.conversationId === activeConversation.conversationId)
      ) {
        rowsNeedingPrefetch.push({
          conversationId: activeConversation.conversationId,
          peerId: activeConversation.peerId,
          title: activeConversation.title,
          kind: activeConversation.kind,
          active: true,
          avatarUrl: activeConversation.avatarUrl,
          avatarInitials: activeConversation.avatarInitials || normalizeWhitespace(activeConversation.title).slice(0, 2).toUpperCase(),
          avatarColor: activeConversation.avatarColor,
          firstVisibleMessageDate: activeConversation.firstVisibleMessageDate
        });
      }

      if (
        !conversationListDecorationForceRefresh
        && requestFingerprint === conversationListDecorationLastFingerprint
        && rowsNeedingPrefetch.length === 0
      ) {
        return;
      }

      if (!conversationListDecorationForceRefresh && rowsNeedingPrefetch.length === 0) {
        conversationListDecorationLastFingerprint = requestFingerprint;
        return;
      }

      conversationListDecorationInFlight = true;
      try {
        const response = await bridge.requestConversationListDecorations({
          rows: conversationListDecorationForceRefresh ? requestRows : rowsNeedingPrefetch
        });
        cacheConversationDecorations(response && response.decorations);
        showConversationDecorationFeedback(response && response.feedback);
        const decorationMap = new Map(
          Array.from(conversationListDecorationRenderCache.entries()).map(([key, decoration]) => [key, decoration])
        );
        const rowDecorationMap = new Map();

        for (const row of rows) {
          const decoration = resolveConversationDecoration(decorationMap, rows, row);
          rowDecorationMap.set(row, decoration);
          if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
            clearConversationTagStrip(row.node);
            continue;
          }
          renderConversationTagStrip(row.node, decoration);
        }

        applyConversationRowLayoutAdjustments(rows, rowDecorationMap);

        renderConversationHeaderTagStrip(
          resolveConversationHeaderDecoration(activeConversation, rows, decorationMap, rowDecorationMap)
        );
        conversationListDecorationLastFingerprint = requestFingerprint;
        conversationListDecorationForceRefresh = false;
      } catch (error) {
        clearConversationRowLayoutAdjustments();
        try {
          await bridge.log('debug', 'telegram conversation list tag decoration refresh failed', {
            error: error instanceof Error ? error.message : String(error)
          });
        } catch (_error) {
        }
      } finally {
        conversationListDecorationInFlight = false;
        if (conversationListDecorationRerunRequested) {
          conversationListDecorationRerunRequested = false;
          scheduleConversationListDecorationUpdate();
        }
      }
    }

    function scheduleConversationListDecorationUpdate(force) {
      renderVisibleConversationDecorationsFromCache();
      if (force) {
        conversationListDecorationForceRefresh = true;
      }
      if (conversationListDecorationScheduled) {
        return;
      }
      conversationListDecorationScheduled = true;
      window.setTimeout(refreshConversationListDecorations, 120);
    }

    window.__kt4ForceConversationListDecorationRefresh = () => {
      scheduleConversationListDecorationUpdate(true);
    };

    window.__kt4ResetConversationListDecorationCache = () => {
      conversationListDecorationRenderCache.clear();
      conversationListDecorationLastFingerprint = '';
      conversationListDecorationForceRefresh = true;
      removeOwnedTagStrips('.kt4-telegram-conversation-tags[data-kt4-owned="true"]');
      clearConversationRowLayoutAdjustments();
      clearConversationHeaderTagStrip();
      scheduleConversationListDecorationUpdate(true);
    };

    window.__kt4PatchConversationDecorationLanguage = (payload) => {
      try {
        return patchConversationDecorationLanguage(payload);
      } catch (_error) {
        return false;
      }
    };

    function createTextSample(input) {
      return [input.url, input.bodySummary, input.frameSummary, input.contentType]
        .filter((value) => typeof value === 'string' && value.trim())
        .join('\n');
    }

    function maybeEmitDerivedAuthSignal(input, sourceRuleIds) {
      const sample = createTextSample(input);
      if (!sample) {
        return;
      }

      let authState;
      let confidence = 0.45;
      if (/\b(qr|qrcode|scan[_ -]?code|login[_ -]?token)\b/i.test(sample)) {
        authState = 'qr_required';
        confidence = 0.72;
      } else if (/\b(password|two[- ]step|2fa|passcode|locked)\b/i.test(sample)) {
        authState = 'locked';
        confidence = 0.68;
      } else if (/\b(dialogs|getme|profile|history|messages|updates?)\b/i.test(sample)) {
        authState = 'logged_in';
        confidence = 0.61;
      } else if (/\b(auth|login|signin|sendcode|phone)\b/i.test(sample)) {
        authState = 'logged_out';
        confidence = 0.48;
      }

      if (!authState) {
        return;
      }

      const fingerprint = authState + '::' + sourceRuleIds.join(',');
      if (fingerprint === lastDerivedAuthFingerprint) {
        return;
      }
      lastDerivedAuthFingerprint = fingerprint;

      emitDerivedSignal(
        'auth.signal',
        {
          authState,
          sample: truncateString(sample, 256)
        },
        sourceRuleIds,
        confidence
      );
    }

    function firstMatch(sample, matcher) {
      const match = sample.match(matcher);
      return match && match[1] ? match[1] : undefined;
    }

    function maybeEmitDerivedIdentitySignal(input, sourceRuleIds) {
      const sample = createTextSample(input);
      if (!sample) {
        return;
      }

      const uid =
        firstMatch(sample, /"id"\s*:\s*"?([0-9]{4,}|[A-Za-z0-9_:-]{4,})"?/i) ||
        firstMatch(sample, /\buser[_-]?id\b[^0-9A-Za-z]*"?([0-9]{4,}|[A-Za-z0-9_:-]{4,})"?/i);
      const username =
        firstMatch(sample, /"username"\s*:\s*"([^"]+)"/i) ||
        firstMatch(sample, /\busername\b[^A-Za-z0-9_]*([A-Za-z0-9_]{3,})/i);
      const firstName = firstMatch(sample, /"first_name"\s*:\s*"([^"]+)"/i);
      const lastName = firstMatch(sample, /"last_name"\s*:\s*"([^"]+)"/i);
      const phone = firstMatch(sample, /"phone"\s*:\s*"([^"]+)"/i);
      const avatarUrl = firstMatch(sample, /(https?:\/\/[^"'\\s]+(?:jpg|jpeg|png|webp))/i);
      const displayName = [firstName, lastName].filter(Boolean).join(' ').trim() || username;

      if (!uid && !username && !displayName && !phone && !avatarUrl) {
        return;
      }

      const fingerprint = [uid, username, displayName, phone, avatarUrl].filter(Boolean).join('|');
      if (!fingerprint || fingerprint === lastDerivedIdentityFingerprint) {
        return;
      }
      lastDerivedIdentityFingerprint = fingerprint;

      emitDerivedSignal(
        'identity.signal',
        {
          accountId: target.accountId,
          uid,
          username,
          displayName,
          phone,
          avatarUrl
        },
        sourceRuleIds,
        0.56
      );
    }

    function normalizeWhitespace(value) {
      if (typeof value !== 'string') {
        return '';
      }
      return value.replace(/\s+/g, ' ').trim();
    }

    function normalizeText(value) {
      return normalizeWhitespace(typeof value === 'string' ? value : String(value || ''));
    }

    function isDeletedMessagePlaceholderText(value) {
      const text = normalizeWhitespace(value).toLowerCase();
      if (!text) {
        return false;
      }
      return (
        text === 'this message was deleted' ||
        text === 'you deleted this message' ||
        text === 'message deleted' ||
        text === 'deleted message' ||
        text === '此消息已删除' ||
        text === '你已删除这条消息' ||
        text === '你删除了这条消息' ||
        text === '消息已删除' ||
        text === '已删除消息'
      );
    }

    function hashString(value) {
      let hash = 0;
      for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
      }
      return hash.toString(16);
    }

    function clampConfidence(value) {
      if (typeof value !== 'number' || Number.isNaN(value)) {
        return undefined;
      }
      if (value < 0) {
        return 0;
      }
      if (value > 0.99) {
        return 0.99;
      }
      return Math.round(value * 100) / 100;
    }

    function pushUniqueSignal(targetSignals, signal) {
      if (!Array.isArray(targetSignals) || typeof signal !== 'string' || !signal) {
        return;
      }
      if (!targetSignals.includes(signal)) {
        targetSignals.push(signal);
      }
    }

    function isObjectLike(value) {
      return !!value && (typeof value === 'object' || typeof value === 'function');
    }

    function readNonEmptyString(value) {
      return typeof value === 'string' && value.trim() ? value.trim() : undefined;
    }

    function parseJsonString(value) {
      if (typeof value !== 'string' || !value.trim()) {
        return undefined;
      }
      try {
        return JSON.parse(value);
      } catch (_error) {
        return undefined;
      }
    }

    function safeInvoke(fn, ...invokeArgs) {
      if (typeof fn !== 'function') {
        return undefined;
      }
      try {
        return fn(...invokeArgs);
      } catch (_error) {
        return undefined;
      }
    }

    function getTelegramWebpackRequire() {
      if (telegramWebpackRequire) {
        return telegramWebpackRequire;
      }

      const chunkArray = window.webpackChunktelegram_t;
      if (!Array.isArray(chunkArray) || typeof chunkArray.push !== 'function') {
        return undefined;
      }

      let capturedRequire;
      try {
        chunkArray.push([
          ['kt4-telegram-runtime-probe-' + Date.now()],
          {},
          function(require) {
            capturedRequire = require;
          }
        ]);
      } catch (_error) {
        return undefined;
      }

      if (capturedRequire) {
        telegramWebpackRequire = capturedRequire;
      }
      return telegramWebpackRequire;
    }

    function visitExportCandidates(exportsValue, visit) {
      if (!isObjectLike(exportsValue)) {
        return;
      }

      const candidates = [exportsValue];
      if (isObjectLike(exportsValue.default) && exportsValue.default !== exportsValue) {
        candidates.push(exportsValue.default);
      }

      for (const key of Object.keys(exportsValue)) {
        const value = exportsValue[key];
        if (isObjectLike(value) && value !== exportsValue && value !== exportsValue.default) {
          candidates.push(value);
        }
      }

      const visited = new Set();
      for (const candidate of candidates) {
        if (!isObjectLike(candidate) || visited.has(candidate)) {
          continue;
        }
        visited.add(candidate);
        visit(candidate);
      }
    }

    function getTelegramRuntimeApi() {
      if (
        telegramRuntimeApi
        && telegramRuntimeApi.getGlobal
        && telegramRuntimeApi.selectCurrentMessageList
      ) {
        return telegramRuntimeApi;
      }

      const now = Date.now();
      if (telegramRuntimeApi && now - telegramRuntimeApiLastScanAt < 1500) {
        return telegramRuntimeApi;
      }
      telegramRuntimeApiLastScanAt = now;

      const require = getTelegramWebpackRequire();
      const runtimeApi = telegramRuntimeApi || {
        getGlobal: undefined,
        selectCurrentMessageList: undefined,
        selectCurrentChat: undefined
      };
      if (!require || !require.c) {
        telegramRuntimeApi = runtimeApi;
        return runtimeApi;
      }

      for (const moduleRecord of Object.values(require.c)) {
        if (!moduleRecord || !moduleRecord.exports) {
          continue;
        }

        visitExportCandidates(moduleRecord.exports, (candidate) => {
          if (!runtimeApi.getGlobal && typeof candidate.getGlobal === 'function') {
            runtimeApi.getGlobal = candidate.getGlobal;
          }
          if (
            !runtimeApi.selectCurrentMessageList
            && typeof candidate.selectCurrentMessageList === 'function'
          ) {
            runtimeApi.selectCurrentMessageList = candidate.selectCurrentMessageList;
          }
          if (!runtimeApi.selectCurrentChat && typeof candidate.selectCurrentChat === 'function') {
            runtimeApi.selectCurrentChat = candidate.selectCurrentChat;
          }
        });

        if (runtimeApi.getGlobal && runtimeApi.selectCurrentMessageList) {
          break;
        }
      }

      telegramRuntimeApi = runtimeApi;
      return runtimeApi;
    }

    function getTelegramGlobalState() {
      const runtimeApi = getTelegramRuntimeApi();
      const global = safeInvoke(runtimeApi && runtimeApi.getGlobal);
      return isObjectLike(global) ? global : undefined;
    }

    function readRuntimePath(root, path) {
      if (!isObjectLike(root) || !Array.isArray(path) || !path.length) {
        return undefined;
      }

      let current = root;
      for (const segment of path) {
        if (!isObjectLike(current) || !(segment in current)) {
          return undefined;
        }
        current = current[segment];
      }

      return current;
    }

    function pickTelegramUsername(user) {
      if (!isObjectLike(user)) {
        return undefined;
      }

      const directUsername =
        readNonEmptyString(user.username) ||
        readNonEmptyString(user.user_name) ||
        readNonEmptyString(user.userName);
      if (directUsername) {
        return directUsername;
      }

      if (Array.isArray(user.usernames)) {
        const activeUsername = user.usernames.find((item) => isObjectLike(item) && item.isActive && readNonEmptyString(item.username));
        if (activeUsername && readNonEmptyString(activeUsername.username)) {
          return readNonEmptyString(activeUsername.username);
        }
        const firstUsername = user.usernames.find((item) => isObjectLike(item) && readNonEmptyString(item.username));
        if (firstUsername && readNonEmptyString(firstUsername.username)) {
          return readNonEmptyString(firstUsername.username);
        }
      }

      return undefined;
    }

    function pickTelegramAvatarUrl(input) {
      if (!isObjectLike(input)) {
        return undefined;
      }

      const nextAvatarUrl =
        readNonEmptyString(input.avatarUri) ||
        readNonEmptyString(input.avatarURL) ||
        readNonEmptyString(input.avatarUrl) ||
        readNonEmptyString(input.photoUrl) ||
        readNonEmptyString(input.photo_url);

      if (
        nextAvatarUrl &&
        /https:\/\/web\.telegram\.org\/a\/blank\.[^/?#]+\.(png|webp|jpg|jpeg)$/i.test(nextAvatarUrl)
      ) {
        return undefined;
      }

      return nextAvatarUrl;
    }

    function buildTelegramDisplayName(user) {
      if (!isObjectLike(user)) {
        return undefined;
      }

      const firstName =
        readNonEmptyString(user.firstName) ||
        readNonEmptyString(user.first_name) ||
        readNonEmptyString(user.name);
      const lastName =
        readNonEmptyString(user.lastName) ||
        readNonEmptyString(user.last_name) ||
        readNonEmptyString(user.surname);
      const fullName = normalizeWhitespace([firstName, lastName].filter(Boolean).join(' '));
      if (fullName) {
        return fullName;
      }

      return pickTelegramUsername(user) || readNonEmptyString(user.title);
    }

    function readTelegramStorageAccountNumber() {
      const xtInstance = parseJsonString(window.localStorage.getItem('xt_instance'));
      const explicitAccountNumber =
        xtInstance && typeof xtInstance.accountNumber === 'number'
          ? xtInstance.accountNumber
          : xtInstance && typeof xtInstance.accountNumber === 'string'
            ? Number(xtInstance.accountNumber)
            : undefined;
      if (Number.isFinite(explicitAccountNumber) && explicitAccountNumber > 0) {
        return explicitAccountNumber;
      }

      const accountKeys = Object.keys(window.localStorage).filter((key) => /^account\d+$/.test(key));
      if (!accountKeys.length) {
        return undefined;
      }
      const smallest = accountKeys
        .map((key) => Number(key.replace('account', '')))
        .filter((value) => Number.isFinite(value) && value > 0)
        .sort((left, right) => left - right)[0];
      return Number.isFinite(smallest) ? smallest : undefined;
    }

    function openIndexedDbDatabase(name) {
      return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
          reject(new Error('indexeddb_unavailable'));
          return;
        }
        const request = window.indexedDB.open(name);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('indexeddb_open_failed'));
      });
    }

    function readIndexedDbValue(databaseName, storeName, key) {
      return new Promise(async (resolve, reject) => {
        let db;
        try {
          db = await openIndexedDbDatabase(databaseName);
        } catch (error) {
          reject(error);
          return;
        }

        try {
          const transaction = db.transaction(storeName, 'readonly');
          const store = transaction.objectStore(storeName);
          const request = store.get(key);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error || new Error('indexeddb_get_failed'));
          transaction.oncomplete = () => {
            db.close();
          };
          transaction.onerror = () => {
            db.close();
          };
        } catch (error) {
          db.close();
          reject(error);
        }
      });
    }

    function buildIdentityPayloadFromPersistentSources(storageAccount, userAuth, userRecord, sourceSignals) {
      const uid = readNonEmptyString(
        String(
          (storageAccount && storageAccount.userId) ||
            (userAuth && userAuth.id) ||
            (userRecord && userRecord.id) ||
            ''
        )
      );
      const displayName =
        buildTelegramDisplayName(userRecord) ||
        buildTelegramDisplayName(storageAccount) ||
        readNonEmptyString(storageAccount && storageAccount.firstName);
      const username =
        pickTelegramUsername(userRecord) ||
        pickTelegramUsername(storageAccount);
      const phone =
        readNonEmptyString(userRecord && (userRecord.phone || userRecord.phone_number)) ||
        readNonEmptyString(storageAccount && storageAccount.phone);
      const avatarUrl =
        pickTelegramAvatarUrl(userRecord) ||
        pickTelegramAvatarUrl(storageAccount);

      if (uid) {
        pushUniqueSignal(sourceSignals, 'storage:user-id');
      }
      if (displayName) {
        pushUniqueSignal(sourceSignals, 'storage:display-name');
      }
      if (username) {
        pushUniqueSignal(sourceSignals, 'storage:username');
      }
      if (phone) {
        pushUniqueSignal(sourceSignals, 'storage:phone');
      }
      if (avatarUrl) {
        pushUniqueSignal(sourceSignals, 'storage:avatar');
      }

      if (!uid && !displayName && !username && !phone && !avatarUrl) {
        return undefined;
      }

      return {
        accountId: target.accountId,
        uid,
        username,
        displayName,
        phone,
        avatarUrl
      };
    }

    async function probeTelegramPersistentIdentity() {
      if (persistentIdentityProbeInFlight) {
        return;
      }
      persistentIdentityProbeInFlight = true;

      try {
        const accountNumber = readTelegramStorageAccountNumber();
        const storageAccount = accountNumber
          ? parseJsonString(window.localStorage.getItem('account' + accountNumber))
          : undefined;
        const userAuth = parseJsonString(window.localStorage.getItem('user_auth'));
        let userRecord;

        const userIdCandidate = readNonEmptyString(
          String(
            (storageAccount && storageAccount.userId) ||
              (userAuth && userAuth.id) ||
              ''
          )
        );

        if (accountNumber && userIdCandidate) {
          try {
            userRecord = await readIndexedDbValue(
              'tweb-account-' + accountNumber,
              'users',
              userIdCandidate
            );
          } catch (_error) {
          }
        }

        const sourceSignals = [];
        if (accountNumber) {
          pushUniqueSignal(sourceSignals, 'storage:account-number');
        }
        if (storageAccount) {
          pushUniqueSignal(sourceSignals, 'storage:account');
        }
        if (userAuth) {
          pushUniqueSignal(sourceSignals, 'storage:user-auth');
        }
        if (userRecord) {
          pushUniqueSignal(sourceSignals, 'indexeddb:users');
        }

        if (storageAccount || userAuth || userRecord) {
          emitRuntimeDerivedAuthSignal(
            {
              authState: 'logged_in'
            },
            sourceSignals.length ? sourceSignals : ['storage:session'],
            0.95
          );
        }

        const identityPayload = buildIdentityPayloadFromPersistentSources(
          storageAccount,
          userAuth,
          userRecord,
          sourceSignals
        );
        if (identityPayload) {
          emitRuntimeDerivedIdentitySignal(identityPayload, sourceSignals, userRecord ? 0.97 : 0.9);
        }
      } finally {
        persistentIdentityProbeInFlight = false;
      }
    }

    function mapRuntimeAuthState(rawState) {
      const state = readNonEmptyString(rawState);
      if (!state) {
        return undefined;
      }
      if (state === 'authorizationStateReady') {
        return 'logged_in';
      }
      if (state === 'authorizationStateWaitQrCode') {
        return 'qr_required';
      }
      if (/authorizationStateWaitPassword/i.test(state)) {
        return 'locked';
      }
      if (/authorizationStateWait/i.test(state) || /authorizationStateLoggingOut/i.test(state)) {
        return 'logged_out';
      }
      return undefined;
    }

    function detectTelegramLoggedInDom() {
      const positiveSelectors = [
        'div[contenteditable="true"]',
        '[role="textbox"][contenteditable="true"]',
        'input[placeholder*="Search"]',
        'input[placeholder*="search"]',
        '[aria-label*="Search"]',
        '[aria-label*="search"]',
        '[data-peer-id]',
        '[data-dialog-id]',
        'a.chatlist-chat',
        '[aria-selected="true"]'
      ];

      let matches = 0;
      for (const selector of positiveSelectors) {
        const node = document.querySelector(selector);
        if (node instanceof HTMLElement && isElementVisible(node)) {
          matches += 1;
        }
      }

      return matches >= 2;
    }

    function emitRuntimeDerivedAuthSignal(payload, sourceRuleIds, confidence) {
      if (!payload || !payload.authState) {
        return;
      }

      const fingerprint = payload.authState + '::' + sourceRuleIds.join(',');
      if (fingerprint === lastDerivedAuthFingerprint) {
        return;
      }
      lastDerivedAuthFingerprint = fingerprint;

      emitDerivedSignal('auth.signal', payload, sourceRuleIds, confidence);
    }

    function emitRuntimeDerivedIdentitySignal(payload, sourceRuleIds, confidence) {
      if (!payload) {
        return;
      }

      const fingerprint = [
        payload.uid,
        payload.username,
        payload.displayName,
        payload.phone,
        payload.avatarUrl
      ]
        .filter(Boolean)
        .join('|');
      if (!fingerprint || fingerprint === lastDerivedIdentityFingerprint) {
        return;
      }
      lastDerivedIdentityFingerprint = fingerprint;

      emitDerivedSignal('identity.signal', payload, sourceRuleIds, confidence);
    }

    function probeTelegramRuntimeState() {
      const global = getTelegramGlobalState();
      const authState =
        mapRuntimeAuthState(
          readRuntimePath(global, ['auth', 'state']) ||
            readRuntimePath(global, ['authState']) ||
            readRuntimePath(global, ['auth', 'authorizationState']) ||
            readRuntimePath(global, ['authState', 'state']) ||
            readRuntimePath(global, ['authorizationState']) ||
            readRuntimePath(global, ['auth', 'authorizationState', '@type']) ||
            readRuntimePath(global, ['authState', '@type'])
        ) ||
        (detectTelegramLoggedInDom() ? 'logged_in' : undefined);
      if (authState) {
        emitRuntimeDerivedAuthSignal(
          {
            authState
          },
          authState === 'logged_in' && detectTelegramLoggedInDom()
            ? ['dom:telegram-main-layout']
            : ['runtime:auth-state'],
          authState === 'logged_in'
            ? detectTelegramLoggedInDom()
              ? 0.82
              : 0.94
            : 0.9
        );
      }

      if (!global) {
        return;
      }

      const currentUserId = readNonEmptyString(
        String(
          readRuntimePath(global, ['currentUserId']) ||
            readRuntimePath(global, ['auth', 'userId']) ||
            readRuntimePath(global, ['selfId']) ||
            readRuntimePath(global, ['myId']) ||
            ''
        )
      );
      if (!currentUserId) {
        return;
      }

      const user =
        readRuntimePath(global, ['users', 'byId', currentUserId]) ||
        readRuntimePath(global, ['users', currentUserId]) ||
        readRuntimePath(global, ['entities', 'users', 'byId', currentUserId]) ||
        readRuntimePath(global, ['peerUsers', 'byId', currentUserId]);
      const displayName = buildTelegramDisplayName(user);
      const username = pickTelegramUsername(user);
      const phone =
        readNonEmptyString(user && user.phoneNumber)
        || readNonEmptyString(user && user.phone);
      const sourceSignals = ['runtime:user-id', 'runtime:user-entity'];
      if (displayName) {
        pushUniqueSignal(sourceSignals, 'runtime:user-display-name');
      }
      if (username) {
        pushUniqueSignal(sourceSignals, 'runtime:user-username');
      }
      if (phone) {
        pushUniqueSignal(sourceSignals, 'runtime:user-phone');
      }

      emitRuntimeDerivedIdentitySignal(
        {
          accountId: target.accountId,
          uid: currentUserId,
          username,
          displayName,
          phone,
          avatarUrl: undefined
        },
        sourceSignals,
        displayName || username ? 0.93 : 0.86
      );
    }

    function buildRuntimeConversationId(chatId, threadId) {
      const normalizedChatId = readNonEmptyString(String(chatId || ''));
      if (!normalizedChatId) {
        return undefined;
      }
      const normalizedThreadId = readNonEmptyString(String(threadId || ''));
      return normalizedThreadId ? normalizedChatId + ':' + normalizedThreadId : normalizedChatId;
    }

    function readRuntimeUnreadCount(chat) {
      if (!isObjectLike(chat)) {
        return undefined;
      }
      const candidateKeys = ['unreadCount', 'unreadMessagesCount', 'unreadCounter', 'unreadChatCount'];
      for (const key of candidateKeys) {
        const value = chat[key];
        if (typeof value === 'number' && Number.isFinite(value)) {
          return value;
        }
      }
      return undefined;
    }

    function mapRuntimeConversationKind(chat, user) {
      const chatType = readNonEmptyString(chat && chat.type);
      const userType = readNonEmptyString(user && user.type);

      if (user && (user.isBot || /bot/i.test(String(userType || '')))) {
        return 'bot';
      }
      if (/channel/i.test(String(chatType || '')) || chat && chat.isChannel) {
        return 'channel';
      }
      if (/basicgroup|supergroup|forum/i.test(String(chatType || '')) || chat && chat.isForum) {
        return 'group';
      }
      return 'user';
    }

    function buildRuntimeSessionSnapshot() {
      const runtimeApi = getTelegramRuntimeApi();
      const global = getTelegramGlobalState();
      if (!global || !runtimeApi || typeof runtimeApi.selectCurrentMessageList !== 'function') {
        return undefined;
      }

      const messageList = safeInvoke(runtimeApi.selectCurrentMessageList, global);
      if (!isObjectLike(messageList) || !readNonEmptyString(String(messageList.chatId || ''))) {
        return undefined;
      }

      const chatId = readNonEmptyString(String(messageList.chatId));
      const threadId = readNonEmptyString(String(messageList.threadId || ''));
      const chat =
        safeInvoke(runtimeApi.selectCurrentChat, global)
        || (global.chats && global.chats.byId && chatId ? global.chats.byId[chatId] : undefined);
      const user = global.users && global.users.byId && chatId ? global.users.byId[chatId] : undefined;
      const title =
        buildTelegramDisplayName(chat)
        || buildTelegramDisplayName(user)
        || readNonEmptyString(chat && chat.title);

      if (!chatId || !title) {
        return undefined;
      }

      const sourceSignals = ['runtime:selectCurrentMessageList', 'runtime:global.currentUserId'];
      let confidence = 0.88;
      if (runtimeApi.selectCurrentChat && chat) {
        confidence += 0.04;
        pushUniqueSignal(sourceSignals, 'runtime:selectCurrentChat');
      }
      if (chat) {
        pushUniqueSignal(sourceSignals, 'runtime:global.chats.byId');
      }
      if (user) {
        pushUniqueSignal(sourceSignals, 'runtime:global.users.byId');
      }
      if (threadId) {
        pushUniqueSignal(sourceSignals, 'runtime:messageList.threadId');
      }
      if (title) {
        pushUniqueSignal(sourceSignals, 'runtime:title');
      }

      const conversationId = buildRuntimeConversationId(chatId, threadId);
      if (!conversationId) {
        return undefined;
      }

      return {
        conversationId,
        peerId: chatId,
        title,
        kind: mapRuntimeConversationKind(chat, user),
        unreadCount: readRuntimeUnreadCount(chat),
        firstVisibleMessageDate: resolveVisibleTelegramFirstMessageDate() || undefined,
        pinned: Boolean(messageList.type === 'pinned' || messageList.isPinned),
        confidence: clampConfidence(confidence),
        sourceSignals
      };
    }

    function shouldEmitStableObservation(kind, fingerprint, confidence, sourceSignals) {
      if (!fingerprint) {
        return false;
      }

      const isSession = kind === 'session';
      const lastEmittedFingerprint = isSession
        ? lastSessionSnapshotFingerprint
        : lastInputReadyFingerprint;
      if (fingerprint === lastEmittedFingerprint) {
        return false;
      }

      if (isSession) {
        if (fingerprint === sessionCandidateFingerprint) {
          sessionCandidateSeenCount += 1;
        } else {
          sessionCandidateFingerprint = fingerprint;
          sessionCandidateSeenCount = 1;
        }
      } else if (fingerprint === inputCandidateFingerprint) {
        inputCandidateSeenCount += 1;
      } else {
        inputCandidateFingerprint = fingerprint;
        inputCandidateSeenCount = 1;
      }

      const seenCount = isSession ? sessionCandidateSeenCount : inputCandidateSeenCount;
      if ((confidence || 0) >= 0.95) {
        pushUniqueSignal(sourceSignals, 'stability:high-confidence');
        return true;
      }
      if (seenCount >= 2) {
        pushUniqueSignal(sourceSignals, 'stability:confirmed');
        return true;
      }
      return false;
    }

    function buildNodeSelector(node) {
      if (!(node instanceof HTMLElement)) {
        return undefined;
      }

      if (node.id) {
        return '#' + node.id;
      }

      if (node.getAttribute('data-testid')) {
        return '[data-testid="' + node.getAttribute('data-testid') + '"]';
      }

      if (node.getAttribute('data-peer-id')) {
        return '[data-peer-id="' + node.getAttribute('data-peer-id') + '"]';
      }

      if (node.getAttribute('data-dialog-id')) {
        return '[data-dialog-id="' + node.getAttribute('data-dialog-id') + '"]';
      }

      const classes =
        typeof node.className === 'string'
          ? node.className
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .join('.')
          : '';
      return node.tagName.toLowerCase() + (classes ? '.' + classes : '');
    }

    function isElementVisible(element) {
      if (!(element instanceof HTMLElement)) {
        return false;
      }
      const style = window.getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity || '1') === 0) {
        return false;
      }
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function extractTitleFromNode(node) {
      const titleNode = findConversationTitleNode(node);
      if (titleNode instanceof HTMLElement) {
        const text = normalizeWhitespace(titleNode.textContent);
        if (text) {
          return text;
        }
      }

      return extractConversationTitleFallback(node);
    }

    function extractUnreadCount(node) {
      const unreadSelectors = ['.badge', '.counter', '.unread', '[class*="badge"]', '[class*="counter"]'];
      for (const selector of unreadSelectors) {
        const candidate = node.querySelector(selector);
        if (!(candidate instanceof HTMLElement)) {
          continue;
        }
        const text = normalizeWhitespace(candidate.textContent);
        if (!text) {
          continue;
        }
        const match = text.match(/([0-9]{1,4})/);
        if (match) {
          return Number(match[1]);
        }
      }
      return undefined;
    }

    function extractConversationKind(node, title) {
      const className = (node.className || '').toString().toLowerCase();
      const kindSource = [
        className,
        String(node.dataset.peerType || ''),
        String(node.dataset.dialogType || ''),
        title.toLowerCase()
      ].join(' ');

      if (/\bbot\b/.test(kindSource)) {
        return 'bot';
      }
      if (/\bchannel\b/.test(kindSource)) {
        return 'channel';
      }
      if (/\bgroup\b|\bforum\b/.test(kindSource)) {
        return 'group';
      }
      return 'user';
    }

    function extractConversationIdentity(node, title) {
      const datasetKeys = ['peerId', 'dialogId', 'conversationId', 'chatId', 'id', 'peer', 'dialog'];
      for (const candidate of collectConversationIdentityNodes(node)) {
        for (const key of datasetKeys) {
          const value = candidate.dataset && candidate.dataset[key];
          const resolved = resolveConversationIdentityCandidate(value);
          if (resolved) {
            return resolved;
          }
        }

        const attributeKeys = ['data-peer-id', 'data-dialog-id', 'data-conversation-id', 'data-chat-id', 'data-id'];
        for (const key of attributeKeys) {
          const value = candidate.getAttribute(key);
          const resolved = resolveConversationIdentityCandidate(value || '');
          if (resolved) {
            return resolved;
          }
        }

        const hrefIdentity = resolveConversationIdentityCandidate(candidate.getAttribute('href') || '');
        if (hrefIdentity) {
          return hrefIdentity;
        }
      }

      const peerId = extractConversationPeerId(node);
      if (peerId) {
        return peerId;
      }

      const titleSeed = title || normalizeWhitespace(node.textContent);
      if (titleSeed) {
        return 'tg:' + hashString(titleSeed);
      }

      return 'tg:unknown';
    }

    function resolveActiveConversationPeerId(node) {
      const directPeerId = extractConversationPeerId(node);
      if (directPeerId) {
        return directPeerId;
      }

      const activeRow = findActiveConversationRowNode();
      if (activeRow && activeRow !== node) {
        const rowPeerId = extractConversationPeerId(activeRow);
        if (rowPeerId) {
          return rowPeerId;
        }
      }

      return extractConversationRouteIdentity();
    }

    function isTelegramConversationHeaderNode(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      return Boolean(
        node.closest(
          '.topbar, .middle-column-header, .MiddleHeader, header, .chat-info, .ChatInfo, ' +
          '[class*="topbar"], [class*="Topbar"], [class*="header"], [class*="Header"], ' +
          '[class*="chat-info"], [class*="ChatInfo"], [class*="MiddleHeader"]'
        )
      );
    }

    function isUsableTelegramConversationDocumentTitle(title) {
      const normalized = normalizeWhitespace(title || '');
      if (!normalized || normalized === 'Telegram') {
        return false;
      }
      if (/^\d+\s+notifications?$/i.test(normalized)) {
        return false;
      }
      if (/^\(\d+\)\s*Telegram$/i.test(normalized)) {
        return false;
      }
      return true;
    }

    function resolveActiveConversationIdentity(node, title) {
      const routeIdentity = extractConversationRouteIdentity();
      const isHeaderNode = isTelegramConversationHeaderNode(node);
      const directIdentity = extractConversationIdentity(node, title);
      if (routeIdentity && (isHeaderNode || directIdentity === title)) {
        return routeIdentity;
      }
      if (directIdentity && !/^tg:/i.test(directIdentity)) {
        return directIdentity;
      }

      const activeRow = findActiveConversationRowNode();
      if (activeRow && activeRow !== node) {
        const rowIdentity = extractConversationIdentity(activeRow, title);
        if (rowIdentity && !/^tg:/i.test(rowIdentity)) {
          return rowIdentity;
        }
      }

      if (routeIdentity) {
        return routeIdentity;
      }

      return directIdentity;
    }

    function buildSessionSnapshot(candidate) {
      if (!candidate || !(candidate.node instanceof HTMLElement) || !isElementVisible(candidate.node)) {
        return undefined;
      }

      const node = candidate.node;

      let title = extractTitleFromNode(node);
      const routeIdentity = extractConversationRouteIdentity();
      const documentTitle = normalizeWhitespace(document.title || '');
      const isHeaderNode = isTelegramConversationHeaderNode(node);
      if (isHeaderNode && routeIdentity && isUsableTelegramConversationDocumentTitle(documentTitle)) {
        title = documentTitle;
      }
      if (!title) {
        return undefined;
      }

      const identity = resolveActiveConversationIdentity(node, title) || extractConversationIdentity(node, title);
      const peerId = resolveActiveConversationPeerId(node) || extractConversationPeerId(node) || identity;
      return {
        conversationId: identity,
        peerId,
        title,
        kind: extractConversationKind(node, title),
        unreadCount: extractUnreadCount(node),
        firstVisibleMessageDate: resolveVisibleTelegramFirstMessageDate() || undefined,
        pinned: /\bpinned\b/.test((node.className || '').toString().toLowerCase()),
        confidence: clampConfidence(candidate.confidence),
        sourceSignals: candidate.sourceSignals
      };
    }

    function findActiveConversationCandidate() {
      const selectorRules = [
        { selector: 'a.chatlist-chat[aria-selected="true"]', confidence: 0.94, signal: 'selector:a.chatlist-chat[aria-selected=\"true\"]' },
        { selector: '[aria-selected="true"][data-peer-id]', confidence: 0.92, signal: 'selector:[aria-selected=\"true\"][data-peer-id]' },
        { selector: '[aria-selected="true"][data-dialog-id]', confidence: 0.91, signal: 'selector:[aria-selected=\"true\"][data-dialog-id]' },
        { selector: 'a.chatlist-chat.active', confidence: 0.89, signal: 'selector:a.chatlist-chat.active' },
        { selector: 'a.chatlist-chat.is-active', confidence: 0.88, signal: 'selector:a.chatlist-chat.is-active' },
        { selector: '[data-peer-id].active', confidence: 0.82, signal: 'selector:[data-peer-id].active' },
        { selector: '[data-dialog-id].active', confidence: 0.81, signal: 'selector:[data-dialog-id].active' },
        { selector: '#MiddleColumn .MiddleHeader .ChatInfo', confidence: 0.93, signal: 'selector:#MiddleColumn .MiddleHeader .ChatInfo' },
        { selector: '#MiddleColumn [class*="MiddleHeader"] [class*="ChatInfo"]', confidence: 0.92, signal: 'selector:#MiddleColumn [class*="MiddleHeader"] [class*="ChatInfo"]' },
        { selector: '#MiddleColumn .ChatInfo', confidence: 0.91, signal: 'selector:#MiddleColumn .ChatInfo' },
        { selector: '#MiddleColumn [class*="ChatInfo"]', confidence: 0.9, signal: 'selector:#MiddleColumn [class*="ChatInfo"]' },
        { selector: '#MiddleColumn .MiddleHeader', confidence: 0.9, signal: 'selector:#MiddleColumn .MiddleHeader' },
        { selector: '#MiddleColumn [class*="MiddleHeader"]', confidence: 0.89, signal: 'selector:#MiddleColumn [class*="MiddleHeader"]' },
        { selector: '.MiddleHeader .ChatInfo', confidence: 0.89, signal: 'selector:.MiddleHeader .ChatInfo' },
        { selector: '[class*="MiddleHeader"] [class*="ChatInfo"]', confidence: 0.88, signal: 'selector:[class*="MiddleHeader"] [class*="ChatInfo"]' },
        { selector: '.ChatInfo', confidence: 0.87, signal: 'selector:.ChatInfo' },
        { selector: '[class*="ChatInfo"]', confidence: 0.86, signal: 'selector:[class*="ChatInfo"]' },
        { selector: '.topbar .chat-info', confidence: 0.9, signal: 'selector:.topbar .chat-info' },
        { selector: '.middle-column-header .chat-info', confidence: 0.89, signal: 'selector:.middle-column-header .chat-info' },
        { selector: '.chat-info-wrapper .chat-info', confidence: 0.88, signal: 'selector:.chat-info-wrapper .chat-info' },
        { selector: '[class*="topbar"] [class*="chat-info"]', confidence: 0.86, signal: 'selector:[class*=\"topbar\"] [class*=\"chat-info\"]' },
        { selector: '[class*="header"] [class*="chat-info"]', confidence: 0.84, signal: 'selector:[class*=\"header\"] [class*=\"chat-info\"]' },
        { selector: '[class*="Header"] [class*="ChatInfo"]', confidence: 0.84, signal: 'selector:[class*=\"Header\"] [class*=\"ChatInfo\"]' }
      ];

      let bestCandidate;
      for (const rule of selectorRules) {
        const candidate = document.querySelector(rule.selector);
        if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate)) {
          continue;
        }

        const sourceSignals = [rule.signal, 'visible:true'];
        let confidence = rule.confidence;

        if (candidate.getAttribute('aria-selected') === 'true') {
          confidence += 0.03;
          sourceSignals.push('aria-selected:true');
        }
        if (/\b(active|is-active|selected)\b/i.test((candidate.className || '').toString())) {
          confidence += 0.02;
          sourceSignals.push('class:active');
        }
        if (candidate.getAttribute('data-peer-id') || candidate.dataset.peerId) {
          confidence += 0.02;
          sourceSignals.push('dataset:peer-id');
        }
        if (candidate.getAttribute('data-dialog-id') || candidate.dataset.dialogId) {
          confidence += 0.02;
          sourceSignals.push('dataset:dialog-id');
        }
        if (/\bchat-info\b/i.test((candidate.className || '').toString()) || /\bChatInfo\b/.test((candidate.className || '').toString())) {
          confidence += 0.05;
          sourceSignals.push('class:chat-info');
        }
        if (extractTitleFromNode(candidate)) {
          confidence += 0.02;
          sourceSignals.push('title:present');
        }

        const normalizedCandidate = {
          node: candidate,
          selector: buildNodeSelector(candidate),
          confidence: clampConfidence(confidence),
          sourceSignals
        };

        if (!bestCandidate || (normalizedCandidate.confidence || 0) > (bestCandidate.confidence || 0)) {
          bestCandidate = normalizedCandidate;
        }
      }

      return bestCandidate;
    }

    function emitSessionSnapshotIfChanged(snapshot) {
      if (!snapshot) {
        return;
      }
      const fingerprint = JSON.stringify(snapshot);
      if (
        !shouldEmitStableObservation(
          'session',
          fingerprint,
          snapshot.confidence,
          snapshot.sourceSignals
        )
      ) {
        return;
      }
      lastSessionSnapshotFingerprint = fingerprint;
      translationPreviewContextFingerprint = '';
      scheduleTranslationPreviewUpdate();
      void emitRuntimeSignal('session_snapshot', snapshot);
    }

    function isSearchLikeNode(node) {
      const labelSource = [
        node.getAttribute('aria-label'),
        node.getAttribute('placeholder'),
        node.dataset.placeholder,
        node.getAttribute('data-placeholder')
      ]
        .filter((value) => typeof value === 'string' && value.trim())
        .join(' ')
        .toLowerCase();

      if (/\bsearch\b|搜索|查找/.test(labelSource)) {
        return true;
      }

      const path = (node.closest('[class*="search"], [data-role*="search"], [aria-label*="Search"]') || null);
      return !!path;
    }

    function looksLikeComposerContainer(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      const container = node.closest(
        '[data-role*="composer"], [class*="composer"], [class*="input"], footer, form'
      );
      return !!container;
    }

    function isTelegramComposerCloneNode(node) {
      if (!(node instanceof Element)) {
        return false;
      }
      return !!node.closest('.clone, .input-scroller.clone');
    }

    function isTelegramComposerPlaceholderNode(node) {
      if (!(node instanceof Element)) {
        return false;
      }
      return !!node.closest('.placeholder-text');
    }

    function isTelegramManagedComposerInputNode(node) {
      return !!(
        node instanceof HTMLElement &&
        node.dataset.kt4TelegramManagedComposerInput === 'true'
      );
    }

    function getTelegramManagedComposerInputNode() {
      if (
        telegramManagedComposerInput instanceof HTMLTextAreaElement &&
        document.contains(telegramManagedComposerInput)
      ) {
        return telegramManagedComposerInput;
      }
      const textarea = document.querySelector('textarea[data-kt4-telegram-managed-composer-input="true"]');
      if (!(textarea instanceof HTMLTextAreaElement) || !document.contains(textarea)) {
        return null;
      }
      const shell = textarea.closest('[data-kt4-telegram-managed-composer="true"]');
      if (shell instanceof HTMLElement) {
        telegramManagedComposerShell = shell;
        const sendButton = shell.querySelector('button[data-kt4-telegram-managed-composer-send="true"]');
        if (sendButton instanceof HTMLButtonElement) {
          telegramManagedComposerSendButton = sendButton;
        }
      }
      telegramManagedComposerInput = textarea;
      return telegramManagedComposerInput;
    }

    function isTelegramNativeComposerProxiedNode(node) {
      return !!(
        node instanceof HTMLElement &&
        node.dataset.kt4TelegramNativeComposerProxied === 'true'
      );
    }

    function isTelegramManagedComposerEventTarget(targetNode) {
      return !!(
        targetNode instanceof Element &&
        targetNode.closest('[data-kt4-telegram-managed-composer="true"]')
      );
    }

    function findTelegramEditableComposerNode(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }

      function isWritableComposerNode(candidate) {
        if (
          !(candidate instanceof HTMLElement) ||
          isTelegramManagedComposerInputNode(candidate) ||
          (isKt4InjectedNode(candidate) && !isTelegramNativeComposerProxiedNode(candidate)) ||
          isTelegramComposerCloneNode(candidate) ||
          isTelegramComposerPlaceholderNode(candidate)
        ) {
          return false;
        }
        return candidate instanceof HTMLTextAreaElement ||
          candidate instanceof HTMLInputElement ||
          !!candidate.getAttribute('contenteditable');
      }

      if (isWritableComposerNode(node)) {
        return node;
      }

      const selectors = [
        '#editable-message-text',
        '#message-input-text #editable-message-text',
        '#message-input-text [contenteditable="true"]',
        '#message-input-text [contenteditable="plaintext-only"]',
        '[contenteditable="true"]',
        '[contenteditable="plaintext-only"]',
        '#message-input-text textarea',
        'textarea',
        '#message-input-text input',
        'input'
      ];
      for (const selector of selectors) {
        const candidates = Array.from(node.querySelectorAll(selector));
        for (const candidate of candidates) {
          if (isWritableComposerNode(candidate)) {
            return candidate;
          }
        }
      }
      return null;
    }

    function findTelegramNativeComposerInputCandidate() {
      const selectors = [
        '.message-input-wrapper #editable-message-text',
        '.message-input-wrapper #message-input-text #editable-message-text',
        '.message-input-wrapper #message-input-text [contenteditable="true"]',
        '.message-input-wrapper #message-input-text [contenteditable="plaintext-only"]',
        '.message-input-wrapper #message-input-text textarea',
        '.message-input-wrapper [contenteditable="true"]',
        '.message-input-wrapper [contenteditable="plaintext-only"]',
        '.message-input-wrapper textarea',
        '.message-input-wrapper #message-input-text',
        '.message-input-wrapper #message-input-text .input-scroller-content > div',
        '.message-input-wrapper #message-input-text .input-scroller-content',
        '.message-input-wrapper #message-input-text .custom-scroll.input-scroller',
        '.message-input-wrapper #message-input-text > div'
      ];
      for (const selector of selectors) {
        const candidates = Array.from(document.querySelectorAll(selector));
        for (const candidate of candidates) {
          if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate) || isSearchLikeNode(candidate)) {
            continue;
          }
          const inputNode = findTelegramEditableComposerNode(candidate) || candidate;
          if (
            !(inputNode instanceof HTMLElement) ||
            !isElementVisible(inputNode) ||
            isSearchLikeNode(inputNode) ||
            isTelegramManagedComposerInputNode(inputNode) ||
            (isKt4InjectedNode(inputNode) && !isTelegramNativeComposerProxiedNode(inputNode)) ||
            isTelegramComposerCloneNode(inputNode) ||
            isTelegramComposerPlaceholderNode(inputNode)
          ) {
            continue;
          }
          const disabled =
            inputNode.hasAttribute('disabled') ||
            inputNode.getAttribute('aria-disabled') === 'true' ||
            inputNode.getAttribute('readonly') === 'true';
          if (disabled) {
            continue;
          }
          return {
            node: inputNode,
            selector: buildNodeSelector(inputNode),
            confidence: 0.98,
            sourceSignals: ['selector:telegram-composer', 'visible:true', 'interactive:true', 'search:false']
          };
        }
      }
      return null;
    }

    function findTelegramComposerInputCandidate() {
      const nativeCandidate = findTelegramNativeComposerInputCandidate();
      if (!nativeCandidate || !(nativeCandidate.node instanceof HTMLElement)) {
        updateTelegramManagedComposerDiagnostics('native_candidate_missing', {
          mounted: false,
          lastMountReason: 'native_candidate_missing'
        });
        return null;
      }
      const managedNode = ensureTelegramManagedComposer(nativeCandidate.node);
      if (managedNode instanceof HTMLElement) {
        return {
          node: managedNode,
          selector: buildNodeSelector(managedNode) || '.kt4-telegram-managed-composer-input',
          confidence: 0.99,
          sourceSignals: [
            'selector:kt4-telegram-managed-composer',
            'visible:true',
            'interactive:true',
            'search:false',
            'kt4-managed-composer:true',
            'native-selector:' + (nativeCandidate.selector || 'unknown')
          ]
        };
      }
      updateTelegramManagedComposerDiagnostics('managed_composer_mount_failed', {
        mounted: false,
        lastMountReason: 'managed_composer_mount_failed',
        nativeSelector: nativeCandidate.selector || null
      });
      return nativeCandidate;
    }

    function findInputCandidate() {
      const telegramComposerCandidate = findTelegramComposerInputCandidate();
      if (telegramComposerCandidate) {
        return telegramComposerCandidate;
      }

      const selectorRules = [
        { selector: 'textarea', confidence: 0.83, signal: 'selector:textarea' },
        { selector: '[contenteditable="true"]', confidence: 0.78, signal: 'selector:[contenteditable=\"true\"]' },
        { selector: '[contenteditable="plaintext-only"]', confidence: 0.76, signal: 'selector:[contenteditable=\"plaintext-only\"]' },
        { selector: '[role="textbox"]', confidence: 0.64, signal: 'selector:[role=\"textbox\"]' }
      ];

      let bestCandidate;
      for (const rule of selectorRules) {
        const candidates = Array.from(document.querySelectorAll(rule.selector));
        for (const candidate of candidates) {
          if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate) || isSearchLikeNode(candidate)) {
            continue;
          }
          const disabled =
            candidate.hasAttribute('disabled') ||
            candidate.getAttribute('aria-disabled') === 'true' ||
            candidate.getAttribute('readonly') === 'true';
          if (disabled) {
            continue;
          }

          const sourceSignals = [rule.signal, 'visible:true', 'interactive:true', 'search:false'];
          let confidence = rule.confidence;

          if (candidate.tagName === 'TEXTAREA') {
            confidence += 0.05;
            sourceSignals.push('tag:textarea');
          }
          if (candidate.getAttribute('contenteditable')) {
            confidence += 0.03;
            sourceSignals.push('contenteditable:true');
          }
          if (looksLikeComposerContainer(candidate)) {
            confidence += 0.06;
            sourceSignals.push('container:composer-like');
          }
          if (candidate.getAttribute('placeholder') || candidate.getAttribute('aria-label')) {
            confidence += 0.02;
            sourceSignals.push('label:present');
          }

          const normalizedCandidate = {
            node: candidate,
            selector: buildNodeSelector(candidate),
            confidence: clampConfidence(confidence),
            sourceSignals
          };

          if (!bestCandidate || (normalizedCandidate.confidence || 0) > (bestCandidate.confidence || 0)) {
            bestCandidate = normalizedCandidate;
          }
        }
      }

      return bestCandidate;
    }

    function emitInputReadyIfChanged(payload) {
      if (!payload) {
        return;
      }
      const fingerprint = JSON.stringify(payload);
      if (
        !shouldEmitStableObservation(
          'input',
          fingerprint,
          payload.confidence,
          payload.sourceSignals
        )
      ) {
        return;
      }
      lastInputReadyFingerprint = fingerprint;
      scheduleTranslationPreviewUpdate();
      void emitRuntimeSignal('input_ready', payload);
    }

    function buildInputReadyPayload(candidate) {
      if (!candidate || !(candidate.node instanceof HTMLElement) || !isElementVisible(candidate.node)) {
        return undefined;
      }

      const node = candidate.node;

      let inputKind = 'plaintext';
      if (node.tagName === 'TEXTAREA') {
        inputKind = 'textarea';
      } else if (node.getAttribute('contenteditable')) {
        inputKind = 'contenteditable';
      }

      return {
        selector: candidate.selector || buildNodeSelector(node) || node.tagName.toLowerCase(),
        inputKind,
        confidence: clampConfidence(candidate.confidence),
        sourceSignals: candidate.sourceSignals
      };
    }

    function readTelegramComposerNodeText(node) {
      if (!(node instanceof HTMLElement)) {
        return '';
      }
      if (node instanceof HTMLTextAreaElement || node instanceof HTMLInputElement) {
        return typeof node.value === 'string' ? node.value : '';
      }
      return node.innerText || node.textContent || '';
    }

    function readTelegramComposerContainerText(node) {
      if (!(node instanceof HTMLElement)) {
        return '';
      }
      const clone = node.cloneNode(true);
      if (!(clone instanceof HTMLElement)) {
        return node.innerText || node.textContent || '';
      }
      clone.querySelectorAll('.placeholder-text, .clone, .input-scroller.clone').forEach((child) => {
        if (child instanceof Element) {
          child.remove();
        }
      });
      return clone.innerText || clone.textContent || '';
    }

    function getTranslationPreviewInputText(node) {
      if (!(node instanceof HTMLElement)) {
        return '';
      }
      if (isTelegramManagedComposerInputNode(node)) {
        return readTelegramManagedComposerText();
      }
      const writable = findTelegramEditableComposerNode(node);
      if (writable instanceof HTMLElement) {
        return readTelegramComposerNodeText(writable);
      }
      if (node instanceof HTMLTextAreaElement || node instanceof HTMLInputElement) {
        return typeof node.value === 'string' ? node.value : '';
      }
      if (node.id === 'message-input-text' || node.querySelector('#message-input-text')) {
        return readTelegramComposerContainerText(node);
      }
      return node.innerText || node.textContent || '';
    }

    function getTelegramNativeComposerText(node) {
      if (
        !(node instanceof HTMLElement) ||
        isTelegramManagedComposerInputNode(node) ||
        (isKt4InjectedNode(node) && !isTelegramNativeComposerProxiedNode(node))
      ) {
        return '';
      }
      const writable = findTelegramEditableComposerNode(node);
      if (writable instanceof HTMLElement) {
        return readTelegramComposerNodeText(writable);
      }
      if (node.id === 'message-input-text' || node.querySelector('#message-input-text')) {
        return readTelegramComposerContainerText(node);
      }
      return node.innerText || node.textContent || '';
    }

    function readTelegramManagedComposerText() {
      const inputNode = getTelegramManagedComposerInputNode();
      return inputNode instanceof HTMLTextAreaElement
        ? String(inputNode.value || '')
        : '';
    }

    function buildTelegramManagedComposerInjectedText(currentText, insertedText, replaceExisting) {
      const normalizedCurrentText = typeof currentText === 'string' ? currentText : '';
      const normalizedInsertedText = typeof insertedText === 'string' ? insertedText : '';
      if (replaceExisting) {
        return normalizedInsertedText;
      }
      if (!normalizedCurrentText) {
        return normalizedInsertedText;
      }
      if (!normalizedInsertedText) {
        return normalizedCurrentText;
      }
      return normalizedCurrentText + '\n' + normalizedInsertedText;
    }

    function focusTelegramManagedComposerCaretAtEnd(inputNode) {
      if (!(inputNode instanceof HTMLTextAreaElement)) {
        return false;
      }
      inputNode.focus();
      if (typeof inputNode.setSelectionRange === 'function') {
        const end = inputNode.value.length;
        inputNode.setSelectionRange(end, end);
      }
      return true;
    }

    function applyTelegramManagedComposerText(args) {
      const inputNode = getTelegramManagedComposerInputNode();
      if (!(inputNode instanceof HTMLTextAreaElement)) {
        updateTelegramManagedComposerDiagnostics('managed_composer_external_inject_unavailable', {
          composerTargetKind: 'native',
          managedComposerPresent: false
        });
        return {
          ok: false,
          recoverable: true,
          reason: 'managed_composer_unavailable',
          targetKind: 'managed'
        };
      }
      const replaceExisting = !(args && args.replaceExisting === false);
      const insertedText = String(args && typeof args.text === 'string' ? args.text : '');
      const nextText = buildTelegramManagedComposerInjectedText(
        String(inputNode.value || ''),
        insertedText,
        replaceExisting
      );
      inputNode.value = nextText;
      focusTelegramManagedComposerCaretAtEnd(inputNode);
      dispatchComposerInputEvents(inputNode);
      const finalText = String(inputNode.value || '');
      if (finalText !== nextText) {
        updateTelegramManagedComposerDiagnostics('managed_composer_external_inject_verify_failed', {
          composerTargetKind: 'managed',
          managedComposerPresent: true,
          lastInjectedSource: args && typeof args.source === 'string' ? args.source : 'runtime_bridge',
          lastInjectedReplaceExisting: replaceExisting
        });
        return {
          ok: false,
          recoverable: false,
          reason: 'managed_composer_write_verify_failed',
          targetKind: 'managed'
        };
      }
      updateTelegramManagedComposerDiagnostics('managed_composer_external_inject', {
        composerTargetKind: 'managed',
        managedComposerPresent: true,
        lastInjectedSource: args && typeof args.source === 'string' ? args.source : 'runtime_bridge',
        lastInjectedReplaceExisting: replaceExisting,
        lastInjectedTextCharCount: insertedText.length,
        lastInjectedResultCharCount: finalText.length
      });
      return {
        ok: true,
        targetKind: 'managed'
      };
    }

    window.__kt4ApplyTelegramManagedComposerText = applyTelegramManagedComposerText;

    function updateTelegramManagedComposerDiagnostics(reason, patch) {
      telegramManagedComposerDiagnostics.lastReason = reason || telegramManagedComposerDiagnostics.lastReason || 'update';
      telegramManagedComposerDiagnostics.lastUpdatedAt = new Date().toISOString();
      if (patch && typeof patch === 'object') {
        Object.assign(telegramManagedComposerDiagnostics, patch);
      }
      try {
        window.__kt4TelegramManagedComposerDebug = snapshotTelegramManagedComposerDiagnostics();
      } catch (_error) {
        // Diagnostic refresh is best-effort and must not break composer input.
      }
    }

    function setTelegramManagedComposerState(state, reason, patch) {
      telegramManagedComposerState = state || telegramManagedComposerState || 'idle';
      updateTelegramManagedComposerDiagnostics(reason || state || 'managed_composer_state', {
        state: telegramManagedComposerState,
        ...(patch && typeof patch === 'object' ? patch : {})
      });
      updateTelegramManagedComposerSendButton(getTelegramManagedComposerNativeInput(null), reason || state || 'managed_composer_state');
    }

    function getTelegramManagedComposerNativeInput(preferredNode) {
      if (
        preferredNode instanceof HTMLElement &&
        !isTelegramManagedComposerInputNode(preferredNode) &&
        (!isKt4InjectedNode(preferredNode) || isTelegramNativeComposerProxiedNode(preferredNode)) &&
        document.contains(preferredNode)
      ) {
        const writable = findTelegramEditableComposerNode(preferredNode);
        return writable instanceof HTMLElement ? writable : preferredNode;
      }
      if (
        telegramManagedComposerNativeInput instanceof HTMLElement &&
        document.contains(telegramManagedComposerNativeInput) &&
        (!isKt4InjectedNode(telegramManagedComposerNativeInput) ||
          isTelegramNativeComposerProxiedNode(telegramManagedComposerNativeInput))
      ) {
        return telegramManagedComposerNativeInput;
      }
      const candidate = findTelegramNativeComposerInputCandidate();
      return candidate && candidate.node instanceof HTMLElement ? candidate.node : null;
    }

    function findOutgoingWritableInputNode(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      if (isTelegramManagedComposerInputNode(node)) {
        return getTelegramManagedComposerNativeInput(null);
      }
      const writable = findTelegramEditableComposerNode(node);
      if (writable instanceof HTMLElement) {
        return writable;
      }
      const candidate = node.querySelector(
        'textarea, input, [contenteditable="true"], [contenteditable="plaintext-only"]'
      );
      if (
        candidate instanceof HTMLElement &&
        !isTelegramComposerCloneNode(candidate) &&
        !isTelegramComposerPlaceholderNode(candidate)
      ) {
        return candidate;
      }
      return null;
    }

    function dispatchComposerInputEvents(node) {
      if (!(node instanceof HTMLElement)) {
        return;
      }
      try {
        const inputEvent = typeof InputEvent === 'function'
          ? new InputEvent('input', {
              bubbles: true,
              cancelable: true,
              inputType: 'insertText'
            })
          : new Event('input', { bubbles: true, cancelable: true });
        node.dispatchEvent(inputEvent);
      } catch (_error) {
        node.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      }
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function setTelegramComposerInputText(inputNode, text) {
      const writable = findOutgoingWritableInputNode(inputNode);
      if (!(writable instanceof HTMLElement)) {
        return false;
      }

      const normalizedText = String(text || '');
      writable.focus();
      if (writable instanceof HTMLTextAreaElement || writable instanceof HTMLInputElement) {
        writable.value = normalizedText;
        dispatchComposerInputEvents(writable);
        return true;
      }

      let inserted = false;
      try {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(writable);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        inserted = document.execCommand('insertText', false, normalizedText);
      } catch (_error) {
        inserted = false;
      }

      if (!inserted) {
        writable.textContent = normalizedText;
      }
      dispatchComposerInputEvents(writable);
      scheduleTranslationPreviewRender(0);
      return true;
    }

    function findOutgoingComposerContainer(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return null;
      }
      if (isTelegramManagedComposerInputNode(inputNode)) {
        const nativeInput = getTelegramManagedComposerNativeInput(null);
        if (nativeInput instanceof HTMLElement) {
          return findOutgoingComposerContainer(nativeInput);
        }
      }
      const container = inputNode.closest(
        '.new-message-wrapper, [class*="new-message"], .input-message-container, [class*="input-message-container"], form, footer'
      ) || inputNode.closest(
        '.message-input-wrapper, [class*="message-input-wrapper"], [class*="composer"], [class*="input"]'
      );
      return container instanceof HTMLElement ? container : inputNode.parentElement;
    }

    function isLikelyTelegramSendButton(node, inputNode) {
      if (!(node instanceof HTMLElement) || isKt4InjectedNode(node) || !isElementVisible(node)) {
        return false;
      }
      const disabled =
        node.hasAttribute('disabled') ||
        node.getAttribute('aria-disabled') === 'true' ||
        node.getAttribute('disabled') === 'true';
      if (disabled) {
        return false;
      }
      const container = findOutgoingComposerContainer(inputNode);
      if (container instanceof HTMLElement && !container.contains(node)) {
        const rect = node.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const nearContainer =
          Math.abs(rect.top - containerRect.top) < 160 &&
          Math.abs(rect.left - containerRect.right) < 240;
        if (!nearContainer) {
          return false;
        }
      }
      const source = [
        node.getAttribute('aria-label') || '',
        node.getAttribute('title') || '',
        node.getAttribute('data-testid') || '',
        node.getAttribute('id') || '',
        typeof node.className === 'string' ? node.className : '',
        normalizeWhitespace(node.textContent || '')
      ].join(' ').toLowerCase();
      if (/search|attach|attachment|emoji|voice|record|microphone|mic|schedule|cancel|close|back|edit/.test(source)) {
        return false;
      }
      return /\bsend\b|发送|send-message|btn-send|paper-?plane|submit/.test(source) ||
        (node instanceof HTMLButtonElement && node.type === 'submit');
    }

    function findOutgoingSendButton(inputNode) {
      const containers = [];
      const container = findOutgoingComposerContainer(inputNode);
      if (container instanceof HTMLElement) {
        containers.push(container);
        if (container.parentElement instanceof HTMLElement) {
          containers.push(container.parentElement);
        }
      }
      containers.push(document);

      const selectors = [
        'button[aria-label*="Send" i]',
        '[role="button"][aria-label*="Send" i]',
        'button[title*="Send" i]',
        '[role="button"][title*="Send" i]',
        'button[aria-label*="发送"]',
        '[role="button"][aria-label*="发送"]',
        'button[title*="发送"]',
        '[role="button"][title*="发送"]',
        '.btn-send',
        '[class*="btn-send"]',
        '[class*="send" i]',
        'button[type="submit"]'
      ];

      for (const scope of containers) {
        for (const selector of selectors) {
          let candidates = [];
          try {
            candidates = Array.from(scope.querySelectorAll(selector));
          } catch (_error) {
            candidates = [];
          }
          for (const candidate of candidates) {
            if (isLikelyTelegramSendButton(candidate, inputNode)) {
              return candidate;
            }
          }
        }
      }
      return null;
    }

    function resolveTelegramManagedComposerConversationId() {
      const conversationRequest = buildTranslationPreviewConversationRequest();
      if (conversationRequest && conversationRequest.conversationId) {
        return conversationRequest.conversationId;
      }
      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      return resolveLiveMessageConversationKey(sessionSnapshot) || ('telegram:' + (target.accountId || 'default'));
    }

    function saveTelegramManagedComposerDraft(options) {
      const key = telegramManagedComposerConversationId || resolveTelegramManagedComposerConversationId();
      if (!key) {
        return;
      }
      const text = readTelegramManagedComposerText();
      if (!text && (!options || options.deleteEmpty !== false)) {
        telegramManagedComposerDrafts.delete(key);
        return;
      }
      telegramManagedComposerDrafts.set(key, text);
    }

    function restoreTelegramManagedComposerDraft(conversationId) {
      if (!(telegramManagedComposerInput instanceof HTMLTextAreaElement)) {
        return;
      }
      const key = conversationId || telegramManagedComposerConversationId || resolveTelegramManagedComposerConversationId();
      const draft = key && telegramManagedComposerDrafts.has(key)
        ? telegramManagedComposerDrafts.get(key)
        : '';
      telegramManagedComposerInput.value = typeof draft === 'string' ? draft : '';
      telegramManagedComposerDraftVersion += 1;
      telegramManagedComposerState = telegramManagedComposerInput.value.trim() ? 'typing' : 'idle';
    }

    function clearTelegramManagedComposerDraft(conversationId) {
      const key = conversationId || telegramManagedComposerConversationId || resolveTelegramManagedComposerConversationId();
      if (key) {
        telegramManagedComposerDrafts.delete(key);
      }
      if (telegramManagedComposerInput instanceof HTMLTextAreaElement && document.contains(telegramManagedComposerInput)) {
        telegramManagedComposerInput.value = '';
      }
      telegramManagedComposerDraftVersion += 1;
      clearTelegramPreparedOutgoingTranslation();
      scheduleTranslationPreviewRender(0);
      setTelegramManagedComposerState('sent', 'managed_composer_sent', {
        lastSourceTextCharCount: 0
      });
    }

    function markTelegramNativeComposerProxied(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return;
      }
      inputNode.classList.add('kt4-telegram-native-composer-proxied');
      inputNode.dataset.kt4TelegramNativeComposerProxied = 'true';
      inputNode.setAttribute('data-kt4-telegram-native-composer-proxied', 'true');
      inputNode.setAttribute('tabindex', '-1');
      inputNode.setAttribute('aria-label', inputNode.getAttribute('aria-label') || 'Telegram native composer transport');
    }

    function clearTelegramNativeComposerIfUnauthorized(inputNode, reason) {
      const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
      if (!(nativeInput instanceof HTMLElement)) {
        return false;
      }
      const nativeText = getTelegramNativeComposerText(nativeInput).trim();
      if (!nativeText || isAllowedNativeOutgoingReplayText(nativeText)) {
        return false;
      }
      const cleared = setTelegramComposerInputText(nativeInput, '');
      updateTelegramManagedComposerDiagnostics(reason || 'native_composer_unauthorized_text', {
        nativeCleanupCount: (telegramManagedComposerDiagnostics.nativeCleanupCount || 0) + (cleared ? 1 : 0),
        lastNativeComposerTextCharCount: nativeText.length,
        lastProtectiveBlockReason: reason || 'native_composer_unauthorized_text'
      });
      return cleared;
    }

    function scheduleTelegramNativeComposerCleanup(inputNode, expectedText) {
      const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
      if (!(nativeInput instanceof HTMLElement)) {
        return;
      }
      window.setTimeout(() => {
        const currentText = getTelegramNativeComposerText(nativeInput).trim();
        if (!currentText) {
          return;
        }
        if (expectedText && outgoingEchoTextsMatch(
          { matchTextVariants: buildOutgoingEchoMatchTextVariants(expectedText) },
          currentText
        )) {
          setTelegramComposerInputText(nativeInput, '');
          return;
        }
        if (!isAllowedNativeOutgoingReplayText(currentText)) {
          clearTelegramNativeComposerIfUnauthorized(nativeInput, 'post_send_native_residue');
        }
      }, 1200);
    }

    function findTelegramManagedComposerHost(inputNode) {
      if (inputNode instanceof HTMLElement) {
        const direct = inputNode.closest('.message-input-wrapper');
        if (direct instanceof HTMLElement) {
          return direct;
        }
        const container = findOutgoingComposerContainer(inputNode);
        if (container instanceof HTMLElement) {
          return container;
        }
      }
      const fallback = findVisibleTranslationPreviewHost();
      return fallback instanceof HTMLElement ? fallback : null;
    }

    function updateTelegramManagedComposerLayoutDiagnostics(reason, patch) {
      telegramManagedComposerLayout = {
        ...(telegramManagedComposerLayout && typeof telegramManagedComposerLayout === 'object' ? telegramManagedComposerLayout : {}),
        ...(patch && typeof patch === 'object' ? patch : {}),
        reason: reason || 'managed_composer_layout',
        updatedAt: new Date().toISOString()
      };
      updateTelegramManagedComposerDiagnostics(reason || 'managed_composer_layout', {
        layout: telegramManagedComposerLayout
      });
    }

    function syncTelegramManagedComposerLayout(inputNode, reason) {
      const shell = telegramManagedComposerShell instanceof HTMLElement && document.contains(telegramManagedComposerShell)
        ? telegramManagedComposerShell
        : null;
      const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
      const host = findTelegramManagedComposerHost(nativeInput || inputNode);
      if (!(shell instanceof HTMLElement) || !(host instanceof HTMLElement)) {
        updateTelegramManagedComposerLayoutDiagnostics(reason || 'managed_composer_layout_missing', {
          layoutMode: 'missing-shell-or-host',
          hasShell: !!shell,
          hasHost: !!host
        });
        return;
      }
      host.classList.add('kt4-telegram-managed-composer-host');
      const hostRect = host.getBoundingClientRect();
      const nativeRect = nativeInput instanceof HTMLElement ? nativeInput.getBoundingClientRect() : null;
      let layoutMode = 'host-fallback';
      let left = 52;
      let top = Math.max(4, hostRect.height - 48);
      let width = Math.max(180, hostRect.width - 112);
      let height = 42;
      if (
        nativeRect &&
        Number.isFinite(nativeRect.left) &&
        Number.isFinite(nativeRect.top) &&
        nativeRect.width >= 80 &&
        nativeRect.height >= 8 &&
        hostRect.width > 0
      ) {
        layoutMode = 'native-input';
        left = Math.max(0, nativeRect.left - hostRect.left);
        top = Math.max(0, nativeRect.top - hostRect.top - 6);
        width = Math.max(160, nativeRect.width);
        height = Math.max(40, Math.min(118, nativeRect.height + 12));
      }
      const maxWidth = Math.max(120, hostRect.width - left - 54);
      width = Math.max(120, Math.min(width, maxWidth));
      if (hostRect.height > 0 && top + height > hostRect.height + 8) {
        top = Math.max(0, hostRect.height - height);
      }
      const hasText = !!readTelegramManagedComposerText().trim();
      shell.style.setProperty('left', left.toFixed(1) + 'px', 'important');
      shell.style.setProperty('top', top.toFixed(1) + 'px', 'important');
      shell.style.setProperty('width', width.toFixed(1) + 'px', 'important');
      shell.style.setProperty('min-height', height.toFixed(1) + 'px', 'important');
      shell.style.setProperty('--kt4-telegram-managed-send-left', (width + 8).toFixed(1) + 'px');
      const sendTop = nativeRect && Number.isFinite(nativeRect.top) && Number.isFinite(nativeRect.height)
        ? Math.max(21, nativeRect.top - hostRect.top + nativeRect.height / 2 - top)
        : height / 2;
      shell.style.setProperty('--kt4-telegram-managed-send-top', sendTop.toFixed(1) + 'px');
      shell.dataset.kt4LayoutMode = layoutMode;
      shell.dataset.kt4HasText = hasText ? 'true' : 'false';
      shell.dataset.kt4ComposerState = telegramManagedComposerState || 'idle';
      updateTelegramManagedComposerLayoutDiagnostics(reason || 'managed_composer_layout_sync', {
        layoutMode,
        hasText,
        shell: {
          left: Math.round(left),
          top: Math.round(top),
          width: Math.round(width),
          height: Math.round(height)
        },
        sendButton: {
          top: Math.round(sendTop)
        },
        host: {
          width: Math.round(hostRect.width || 0),
          height: Math.round(hostRect.height || 0)
        },
        nativeInput: nativeRect
          ? {
              left: Math.round(nativeRect.left - hostRect.left),
              top: Math.round(nativeRect.top - hostRect.top),
              width: Math.round(nativeRect.width),
              height: Math.round(nativeRect.height)
            }
          : null
      });
    }

    function scheduleTelegramManagedComposerLayoutSync(inputNode, reason) {
      if (telegramManagedComposerLayoutRaf) {
        window.cancelAnimationFrame(telegramManagedComposerLayoutRaf);
      }
      telegramManagedComposerLayoutRaf = window.requestAnimationFrame(() => {
        telegramManagedComposerLayoutRaf = 0;
        syncTelegramManagedComposerLayout(inputNode, reason || 'managed_composer_layout_scheduled');
      });
    }

    function ensureTelegramManagedComposerLayoutObservers(host, inputNode) {
      if (!(host instanceof HTMLElement)) {
        return;
      }
      if (!telegramManagedComposerResizeHandler) {
        telegramManagedComposerResizeHandler = () => {
          scheduleTelegramManagedComposerLayoutSync(getTelegramManagedComposerNativeInput(inputNode) || inputNode, 'managed_composer_resize');
        };
        window.addEventListener('resize', telegramManagedComposerResizeHandler, true);
      }
      if (
        telegramManagedComposerLayoutObservedHost === host &&
        telegramManagedComposerLayoutObserver instanceof MutationObserver
      ) {
        return;
      }
      if (telegramManagedComposerLayoutObserver instanceof MutationObserver) {
        telegramManagedComposerLayoutObserver.disconnect();
      }
      telegramManagedComposerLayoutObservedHost = host;
      telegramManagedComposerLayoutObserver = new MutationObserver(() => {
        scheduleTelegramManagedComposerLayoutSync(getTelegramManagedComposerNativeInput(inputNode) || inputNode, 'managed_composer_host_mutation');
      });
      telegramManagedComposerLayoutObserver.observe(host, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'aria-label', 'title']
      });
    }

    function updateTelegramManagedComposerSendButton(inputNode, reason) {
      const shell = telegramManagedComposerShell instanceof HTMLElement && document.contains(telegramManagedComposerShell)
        ? telegramManagedComposerShell
        : null;
      const sendButton = telegramManagedComposerSendButton instanceof HTMLButtonElement &&
        document.contains(telegramManagedComposerSendButton)
        ? telegramManagedComposerSendButton
        : null;
      const hasText = !!readTelegramManagedComposerText().trim();
      const busy = !!outgoingSendPreparing ||
        telegramManagedComposerState === 'preparing' ||
        telegramManagedComposerState === 'sending';
      if (shell instanceof HTMLElement) {
        shell.dataset.kt4HasText = hasText ? 'true' : 'false';
        shell.dataset.kt4ComposerState = telegramManagedComposerState || 'idle';
      }
      if (sendButton instanceof HTMLButtonElement) {
        sendButton.hidden = !hasText;
        sendButton.disabled = !hasText || busy;
        sendButton.setAttribute('aria-hidden', hasText ? 'false' : 'true');
        sendButton.setAttribute('aria-disabled', sendButton.disabled ? 'true' : 'false');
        sendButton.dataset.kt4ComposerState = telegramManagedComposerState || 'idle';
        sendButton.title = busy ? '正在处理译文' : '发送译文';
      }
      updateTelegramManagedComposerDiagnostics(reason || 'managed_composer_button_state', {
        sendButtonVisible: !!(sendButton instanceof HTMLButtonElement && !sendButton.hidden),
        sendButtonDisabled: !!(sendButton instanceof HTMLButtonElement && sendButton.disabled),
        hasText,
        state: telegramManagedComposerState || 'idle'
      });
      if (inputNode instanceof HTMLElement) {
        scheduleTelegramManagedComposerLayoutSync(inputNode, reason || 'managed_composer_button_state');
      }
    }

    function handleTelegramManagedComposerInput(inputNode) {
      const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
      telegramManagedComposerDraftVersion += 1;
      saveTelegramManagedComposerDraft();
      const sourceText = readTelegramManagedComposerText().trim();
      translationPreviewActiveProvider = 'local';
      clearTranslationPreviewAIOverride();
      translationPreviewAIReplyDraft = null;
      clearTelegramPreparedOutgoingTranslation();
      clearTelegramNativeComposerIfUnauthorized(nativeInput, 'managed_composer_input');
      setTelegramManagedComposerState(sourceText ? 'typing' : 'idle', 'managed_composer_input', {
        lastSourceTextCharCount: sourceText.length,
        inputMode: 'proxy'
      });
      scheduleTranslationPreviewRender(180);
    }

    function handleTelegramManagedComposerSend(event, inputNode, trigger) {
      stopNativeOutgoingSendEvent(event);
      const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
      const sourceText = readTelegramManagedComposerText().trim();
      if (!sourceText) {
        setTelegramManagedComposerState('idle', 'managed_composer_empty_send', {
          lastInterceptSource: trigger || 'proxy_enter',
          lastSourceTextCharCount: 0
        });
        return true;
      }
      if (!(nativeInput instanceof HTMLElement)) {
        setTelegramManagedComposerState('failed', 'managed_composer_native_missing', {
          blockedCount: (telegramManagedComposerDiagnostics.blockedCount || 0) + 1,
          lastInterceptSource: trigger || 'proxy_enter',
          lastSourceTextCharCount: sourceText.length,
          lastErrorMessage: 'native composer unavailable'
        });
        setOutgoingSendStatus(inputNode, '发送保护未就绪，请稍后重试', 'error');
        return true;
      }
      setTelegramManagedComposerState('preparing', 'managed_composer_send_requested', {
        lastInterceptSource: trigger || 'proxy_enter',
        lastSourceTextCharCount: sourceText.length,
        inputMode: 'proxy'
      });
      clearTelegramNativeComposerIfUnauthorized(nativeInput, 'managed_composer_send_before_prepare');
      void prepareAndReplayOutgoingSend({
        inputNode: nativeInput,
        sendButton: null,
        trigger: trigger || 'proxy_enter',
        sourceText
      });
      return true;
    }

    function ensureTelegramManagedComposer(inputNode) {
      if (
        !(inputNode instanceof HTMLElement) ||
        (isKt4InjectedNode(inputNode) && !isTelegramNativeComposerProxiedNode(inputNode))
      ) {
        return null;
      }
      const host = findTelegramManagedComposerHost(inputNode);
      if (!(host instanceof HTMLElement)) {
        updateTelegramManagedComposerDiagnostics('managed_composer_host_missing', {
          mounted: false,
          lastMountReason: 'managed_composer_host_missing'
        });
        return null;
      }
      telegramManagedComposerNativeInput = inputNode;
      host.classList.add('kt4-telegram-managed-composer-host');
      markTelegramNativeComposerProxied(inputNode);

      let shell = host.querySelector('.kt4-telegram-managed-composer-shell[data-kt4-owned="true"]');
      if (!(shell instanceof HTMLElement)) {
        shell = document.createElement('div');
        shell.className = 'kt4-telegram-managed-composer-shell';
        shell.dataset.kt4Owned = 'true';
        shell.dataset.kt4TelegramManagedComposer = 'true';
        shell.setAttribute('data-kt4-telegram-managed-composer', 'true');
        shell.innerHTML = [
          '<textarea class="kt4-telegram-managed-composer-input" data-kt4-telegram-managed-composer-input="true" rows="1" autocomplete="off" autocorrect="off" spellcheck="true" aria-label="输入原文"></textarea>',
          '<button class="kt4-telegram-managed-composer-send" data-kt4-telegram-managed-composer-send="true" type="button" aria-label="发送译文" title="发送译文" hidden>',
          '<svg class="kt4-telegram-managed-composer-send-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 20L21 12L3 4V10L15 12L3 14V20Z"></path></svg>',
          '</button>'
        ].join('');
        host.appendChild(shell);
      } else if (shell.parentElement !== host) {
        host.appendChild(shell);
      }
      telegramManagedComposerShell = shell;
      const textarea = shell.querySelector('textarea[data-kt4-telegram-managed-composer-input="true"]');
      if (!(textarea instanceof HTMLTextAreaElement)) {
        return null;
      }
      const sendButton = shell.querySelector('button[data-kt4-telegram-managed-composer-send="true"]');
      if (sendButton instanceof HTMLButtonElement && telegramManagedComposerSendButton !== sendButton) {
        telegramManagedComposerSendButton = sendButton;
        sendButton.addEventListener('pointerdown', stopNativeOutgoingSendEvent, true);
        sendButton.addEventListener('click', (event) => {
          stopNativeOutgoingSendEvent(event);
          if (sendButton.hidden || sendButton.disabled) {
            updateTelegramManagedComposerSendButton(inputNode, 'managed_composer_button_ignored');
            return;
          }
          handleTelegramManagedComposerSend(event, inputNode, 'proxy_button');
        }, true);
      }
      if (telegramManagedComposerInput !== textarea) {
        telegramManagedComposerInput = textarea;
        textarea.addEventListener('input', () => {
          if (telegramManagedComposerComposing) {
            saveTelegramManagedComposerDraft();
            return;
          }
          handleTelegramManagedComposerInput(inputNode);
        }, true);
        textarea.addEventListener('compositionstart', () => {
          telegramManagedComposerComposing = true;
          translationPreviewComposing = true;
          setTelegramManagedComposerState('typing', 'managed_composer_composition_start');
        }, true);
        textarea.addEventListener('compositionend', () => {
          telegramManagedComposerComposing = false;
          translationPreviewComposing = false;
          handleTelegramManagedComposerInput(inputNode);
        }, true);
        textarea.addEventListener('keydown', (event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.isComposing ||
            telegramManagedComposerComposing
          ) {
            return;
          }
          handleTelegramManagedComposerSend(event, inputNode, 'proxy_enter');
        }, true);
      }

      const nextConversationId = resolveTelegramManagedComposerConversationId();
      if (nextConversationId !== telegramManagedComposerConversationId) {
        saveTelegramManagedComposerDraft({ deleteEmpty: false });
        telegramManagedComposerConversationId = nextConversationId;
        restoreTelegramManagedComposerDraft(nextConversationId);
      }
      clearTelegramNativeComposerIfUnauthorized(inputNode, 'managed_composer_ensure');
      ensureTelegramManagedComposerLayoutObservers(host, inputNode);
      updateTelegramManagedComposerSendButton(inputNode, 'managed_composer_ready');
      updateOutgoingSendDiagnostics('managed_composer_ready', {
        inputMode: 'proxy',
        lastManagedComposerMode: telegramManagedComposerState,
        lastManagedComposerConversationId: telegramManagedComposerConversationId
      });
      return textarea;
    }

    function ensureTelegramManagedComposerForCurrentInput() {
      const candidate = findTelegramNativeComposerInputCandidate();
      if (!candidate || !(candidate.node instanceof HTMLElement)) {
        updateTelegramManagedComposerDiagnostics('managed_composer_probe_native_missing', {
          mounted: false,
          lastMountReason: 'managed_composer_probe_native_missing'
        });
        return null;
      }
      return ensureTelegramManagedComposer(candidate.node);
    }

    async function resolveOutgoingPrepareContext(inputNode) {
      const mount = findTranslationPreviewMount(inputNode) || findVisibleTranslationPreviewHost();
      const shell = mount instanceof HTMLElement ? ensureTranslationPreviewShell(mount) : null;
      if (shell instanceof HTMLElement) {
        return await resolveTranslationPreviewContext(shell);
      }
      return translationPreviewContext;
    }

    function clearTelegramPreparedOutgoingTranslation() {
      translationPreviewForwardCache = null;
    }

    function normalizeTelegramPreviewCredentialCount(value) {
      return typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? Math.floor(value)
        : undefined;
    }

    function rememberTelegramPreparedOutgoingTranslation(input) {
      const translatedText = normalizeText(input && input.translatedText);
      const sourceText = normalizeText(input && input.sourceText);
      if (!sourceText || !translatedText) {
        translationPreviewForwardCache = null;
        return;
      }
      translationPreviewForwardCache = {
        conversationId: normalizeText(input && input.conversationId),
        sourceText,
        sourceMode: input && input.sourceMode === 'specified' ? 'specified' : 'auto',
        requestedSourceLang: normalizeText(input && input.requestedSourceLang),
        targetLang: normalizeText(input && input.targetLang),
        provider: normalizeText(input && input.provider),
        translatedText,
        detectedSourceLang: normalizeText(input && input.detectedSourceLang),
        translationId: normalizeText(input && input.translationId),
        mode: normalizeText(input && input.mode),
        billingStatus: normalizeText(input && input.billingStatus),
        billingLedgerId: normalizeText(input && input.billingLedgerId),
        reservationId: normalizeText(input && input.reservationId),
        usageVersion: normalizeText(input && input.usageVersion),
        executionSide: normalizeText(input && input.executionSide),
        billableCharCount: normalizeTelegramPreviewCredentialCount(input && input.billableCharCount),
        chargedCharCount: normalizeTelegramPreviewCredentialCount(input && input.chargedCharCount),
        aiSourceKind: normalizeText(input && input.aiSourceKind),
        aiRequestFingerprint: normalizeText(input && input.aiRequestFingerprint),
        cachedAt: Date.now()
      };
    }

    function resolveTelegramAIReplyDraftMatch(input) {
      const draft = translationPreviewAIReplyDraft;
      if (!draft || !input) {
        return null;
      }
      const sourceText = normalizeText(input.sourceText);
      if (!sourceText || sourceText !== normalizeText(draft.draftText)) {
        return null;
      }
      if (normalizeText(input.conversationId) !== normalizeText(draft.conversationId)) {
        return null;
      }
      if (normalizeText(input.targetLang) !== normalizeText(draft.targetLang)) {
        return null;
      }
      if (
        typeof draft.draftVersion === 'number' &&
        typeof telegramManagedComposerDraftVersion === 'number' &&
        draft.draftVersion !== telegramManagedComposerDraftVersion
      ) {
        return null;
      }
      return draft;
    }

    function isTelegramNativeComposerMirrored(inputNode, expectedText) {
      const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
      const expected = normalizeText(expectedText);
      if (!(nativeInput instanceof HTMLElement) || !expected) {
        return false;
      }
      return outgoingEchoTextsMatch(
        { matchTextVariants: buildOutgoingEchoMatchTextVariants(expected) },
        getTelegramNativeComposerText(nativeInput).trim()
      );
    }

    function syncTelegramNativeComposerMirror(input) {
      const nativeInput = getTelegramManagedComposerNativeInput(input && input.inputNode);
      const expectedText = String(input && input.translatedText ? input.translatedText : '').trim();
      if (!(nativeInput instanceof HTMLElement) || !expectedText) {
        updateTelegramManagedComposerDiagnostics('native_mirror_missing_target', {
          nativeMirrorReady: false,
          lastNativeMirrorReason: 'missing_target_or_text'
        });
        return false;
      }
      if (isTelegramNativeComposerMirrored(nativeInput, expectedText)) {
        updateTelegramManagedComposerDiagnostics('native_mirror_ready', {
          nativeMirrorReady: true,
          lastNativeMirrorTextCharCount: expectedText.length
        });
        return true;
      }
      const activeElement = document.activeElement;
      const managedInput = getTelegramManagedComposerInputNode();
      const shouldRefocusManaged =
        managedInput instanceof HTMLTextAreaElement &&
        activeElement === managedInput &&
        document.contains(managedInput);
      const written = setTelegramComposerInputText(nativeInput, expectedText);
      const mirrored = written && isTelegramNativeComposerMirrored(nativeInput, expectedText);
      if (shouldRefocusManaged) {
        focusTelegramManagedComposerCaretAtEnd(managedInput);
      }
      updateTelegramManagedComposerDiagnostics(mirrored ? 'native_mirror_ready' : 'native_mirror_failed', {
        nativeMirrorReady: mirrored,
        lastNativeMirrorTextCharCount: expectedText.length,
        lastNativeMirrorSourceTextCharCount: normalizeText(input && input.sourceText).length
      });
      return mirrored;
    }

    function resolveTelegramPreviewAIActionState(shell, context, sourceText) {
      const pending = !!(shell instanceof HTMLElement && normalizeText(shell.dataset.kt4AIPending || ''));
      if (pending) {
        return {
          state: 'ai_pending',
          sendReady: false,
          pending: true
        };
      }
      const cached = translationPreviewForwardCache;
      const normalizedSourceText = normalizeText(sourceText);
      const targetLang = normalizeText(context && context.targetLang);
      const aiSourceKind = normalizeText(cached && cached.aiSourceKind);
      const canSendAI =
        cached &&
        normalizedSourceText &&
        cached.sourceText === normalizedSourceText &&
        targetLang &&
        cached.targetLang === targetLang &&
        (aiSourceKind === 'refine_translate_result' || aiSourceKind === 'reply_suggest_translated_draft') &&
        isTelegramNativeComposerMirrored(null, cached.translatedText);
      return {
        state: canSendAI ? 'ai_send_ready' : 'ai_ready',
        sendReady: !!canSendAI,
        pending: false,
        aiSourceKind
      };
    }

    function resolveTelegramPreparedOutgoingTranslation(input) {
      const sourceText = normalizeText(input && input.sourceText);
      const conversationId = normalizeText(input && input.conversationId);
      const sourceMode = input && input.sourceMode === 'specified' ? 'specified' : 'auto';
      const requestedSourceLang = normalizeText(input && input.requestedSourceLang);
      const targetLang = normalizeText(input && input.targetLang);
      const provider = normalizeText(input && input.provider);
      const aiOverride = translationPreviewAIOverride;
      if (
        translationPreviewActiveProvider === 'ai-context' &&
        aiOverride &&
        aiOverride.state === 'ready' &&
        sourceText &&
        sourceText === normalizeText(aiOverride.sourceText) &&
        (!conversationId || conversationId === normalizeText(aiOverride.conversationId)) &&
        (!targetLang || targetLang === normalizeText(aiOverride.targetLang)) &&
        normalizeText(aiOverride.displayText)
      ) {
        return {
          sourceText,
        translatedText: normalizeText(aiOverride.displayText),
        detectedSourceLang: undefined,
        targetLang: normalizeText(aiOverride.targetLang) || targetLang || undefined,
        provider: 'ai-context',
        translationId: normalizeText(aiOverride.translationId) || undefined,
        mode: normalizeText(aiOverride.mode) || undefined,
        billingStatus: normalizeText(aiOverride.billingStatus) || undefined,
        billingLedgerId: normalizeText(aiOverride.billingLedgerId) || undefined,
        reservationId: normalizeText(aiOverride.reservationId) || undefined,
        usageVersion: normalizeText(aiOverride.usageVersion) || undefined,
        executionSide: normalizeText(aiOverride.executionSide) || undefined,
        billableCharCount: normalizeTelegramPreviewCredentialCount(aiOverride.billableCharCount),
        chargedCharCount: normalizeTelegramPreviewCredentialCount(aiOverride.chargedCharCount),
        aiSourceKind: normalizeText(aiOverride.aiSourceKind) || 'refine_translate_result',
        aiRequestFingerprint: normalizeText(aiOverride.requestFingerprint)
      };
      }

      const cached = translationPreviewForwardCache;
      if (!cached) {
        return undefined;
      }
      if (!sourceText || sourceText !== cached.sourceText) {
        return undefined;
      }
      if (conversationId && conversationId !== cached.conversationId) {
        return undefined;
      }
      if (sourceMode !== cached.sourceMode) {
        return undefined;
      }
      if (requestedSourceLang && cached.requestedSourceLang && requestedSourceLang !== cached.requestedSourceLang) {
        return undefined;
      }
      if (targetLang && targetLang !== cached.targetLang) {
        return undefined;
      }
      if (provider && provider !== cached.provider) {
        return undefined;
      }
      return {
        sourceText: cached.sourceText,
        translatedText: cached.translatedText,
        detectedSourceLang: cached.detectedSourceLang || undefined,
        targetLang: cached.targetLang || undefined,
        provider: cached.provider || undefined,
        translationId: cached.translationId || undefined,
        mode: cached.mode || undefined,
        billingStatus: cached.billingStatus || undefined,
        billingLedgerId: cached.billingLedgerId || undefined,
        reservationId: cached.reservationId || undefined,
        usageVersion: cached.usageVersion || undefined,
        executionSide: cached.executionSide || undefined,
        billableCharCount: cached.billableCharCount,
        chargedCharCount: cached.chargedCharCount,
        aiSourceKind: cached.aiSourceKind || undefined,
        aiRequestFingerprint: cached.aiRequestFingerprint || undefined
      };
    }

    function buildOutgoingPrepareRequest(input) {
      const context = input.context;
      const sourceMode = translationPreviewSourceMode === 'specified' ? 'specified' : 'auto';
      const conversationRequest = buildTranslationPreviewConversationRequest();
      const fallbackSession =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      const conversationId =
        (conversationRequest && conversationRequest.conversationId) ||
        resolveLiveMessageConversationKey(fallbackSession);
      const requestedSourceLang = context
        ? resolveTranslationPreviewRequestSourceLang(context)
        : sourceMode === 'auto'
          ? 'auto'
          : 'zh-Hans-CN';
      let targetLang = context && typeof context.targetLang === 'string'
        ? context.targetLang
        : undefined;
      let provider = translationPreviewActiveProvider === 'ai-context'
        ? 'ai-context'
        : context && typeof context.selectedProvider === 'string'
          ? context.selectedProvider
          : undefined;
      const preparedTranslation = resolveTelegramPreparedOutgoingTranslation({
        conversationId,
        sourceText: input.sourceText,
        sourceMode,
        requestedSourceLang,
        targetLang,
        provider
      });
      if (preparedTranslation) {
        targetLang = targetLang || preparedTranslation.targetLang;
        provider = provider || preparedTranslation.provider;
      }
      return {
        conversationId,
        clientMessageId: input.clientMessageId,
        sourceText: input.sourceText,
        sourceMode,
        requestedSourceLang,
        targetLang,
        provider,
        preparedTranslation
      };
    }

    function stripTrailingTelegramMessageMetaText(value) {
      const normalized = normalizeWhitespace(String(value || ''));
      if (!normalized) {
        return '';
      }
      return normalized
        .replace(/\s+\d{1,2}:\d{2}(?:\s*(?:AM|PM))?\s*$/i, '')
        .replace(/\s+(?:edited|已编辑)\s*$/i, '')
        .trim();
    }

    function normalizeOutgoingEchoMatchText(value) {
      return stripTrailingTelegramMessageMetaText(value).toLowerCase();
    }

    function buildOutgoingEchoMatchTextVariants(value) {
      const base = normalizeOutgoingEchoMatchText(value);
      if (!base) {
        return [];
      }
      const variants = new Set([base]);
      const compact = base.replace(/\s+/g, '');
      if (compact) {
        variants.add(compact);
      }
      const asciiLetterSInsensitive = base.replace(/s/g, '');
      if (asciiLetterSInsensitive) {
        variants.add(asciiLetterSInsensitive);
        variants.add(asciiLetterSInsensitive.replace(/\s+/g, ''));
      }
      return Array.from(variants);
    }

    function outgoingEchoTextsMatch(pending, observedText) {
      if (!pending) {
        return false;
      }
      const pendingVariants = Array.isArray(pending.matchTextVariants) && pending.matchTextVariants.length
        ? pending.matchTextVariants
        : buildOutgoingEchoMatchTextVariants(pending.matchText || pending.deliveredText || '');
      const observedVariants = buildOutgoingEchoMatchTextVariants(observedText);
      for (const pendingVariant of pendingVariants) {
        for (const observedVariant of observedVariants) {
          if (
            pendingVariant === observedVariant ||
            (pendingVariant.length >= 16 && observedVariant.includes(pendingVariant)) ||
            (observedVariant.length >= 16 && pendingVariant.includes(observedVariant))
          ) {
            return true;
          }
        }
      }
      return false;
    }

    function prunePendingOutgoingSentEchoes(nowMs) {
      const currentMs = typeof nowMs === 'number' ? nowMs : Date.now();
      for (let index = outgoingSendPendingEchoes.length - 1; index >= 0; index -= 1) {
        const pending = outgoingSendPendingEchoes[index];
        if (!pending || pending.consumed || pending.expiresAt <= currentMs) {
          outgoingSendPendingEchoes.splice(index, 1);
        }
      }
    }

    function rememberPendingOutgoingSentEcho(input) {
      const prepareRequest = input && input.prepareRequest;
      const prepareResult = input && input.prepareResult;
      const deliveredText = String(input && input.sendText ? input.sendText : '').trim();
      if (!prepareRequest || !prepareResult || !prepareRequest.conversationId || !prepareRequest.clientMessageId || !deliveredText) {
        return;
      }

      const nowMs = Date.now();
      prunePendingOutgoingSentEchoes(nowMs);
      outgoingSendPendingEchoes.push({
        conversationId: prepareRequest.conversationId,
        clientMessageId: prepareRequest.clientMessageId,
        sourceText: prepareResult.sourceText || prepareRequest.sourceText,
        translatedText: prepareResult.translatedText || deliveredText,
        deliveredText,
        detectedSourceLang: prepareResult.detectedSourceLang,
        targetLang: prepareResult.targetLang || prepareRequest.targetLang,
        deliveredLang: prepareResult.targetLang || prepareRequest.targetLang,
        provider: prepareResult.provider || prepareRequest.provider,
        translationId: prepareResult.translationId,
        translationStatus: 'completed',
        deliveryStatus: 'sent',
        createdAt: nowMs,
        expiresAt: nowMs + 45000,
        consumed: false,
        matchText: normalizeOutgoingEchoMatchText(deliveredText),
        matchTextVariants: buildOutgoingEchoMatchTextVariants(deliveredText)
      });
      while (outgoingSendPendingEchoes.length > 20) {
        outgoingSendPendingEchoes.shift();
      }
      updateOutgoingSendDiagnostics('pending_echo_wait', {
        lastPendingEchoAt: new Date(nowMs).toISOString(),
        lastPendingEchoClientMessageId: prepareRequest.clientMessageId,
        lastConversationId: prepareRequest.conversationId,
        lastTranslationId: prepareResult.translationId,
        pendingEchoCount: countPendingOutgoingSentEchoes()
      });
      scheduleLiveMessageObservation();
      schedulePendingOutgoingSentEchoScan(0);
      window.setTimeout(scheduleLiveMessageObservation, 350);
      window.setTimeout(scheduleLiveMessageObservation, 1000);
      window.setTimeout(scheduleLiveMessageObservation, 2200);
      schedulePendingOutgoingSentEchoScan(800);
      schedulePendingOutgoingSentEchoScan(2000);
      schedulePendingOutgoingSentEchoScan(5000);
      schedulePendingOutgoingSentEchoScan(10000);
      schedulePendingOutgoingSentEchoScan(20000);
      schedulePendingOutgoingSentEchoScan(35000);
    }

    function resolvePendingOutgoingSentEcho(payload, options) {
      const allowUnconfirmedDirection = options && options.allowUnconfirmedDirection;
      const consume = !(options && options.consume === false);
      if (!payload || (!allowUnconfirmedDirection && payload.direction !== 'outgoing')) {
        return null;
      }
      const messageText = normalizeOutgoingEchoMatchText(payload.text);
      if (!payload.conversationId || !messageText) {
        return null;
      }

      prunePendingOutgoingSentEchoes(Date.now());
      for (const pending of outgoingSendPendingEchoes) {
        if (
          pending &&
          !pending.consumed &&
          pending.conversationId === payload.conversationId &&
          outgoingEchoTextsMatch(pending, messageText)
        ) {
          if (consume) {
            pending.consumed = true;
            updateOutgoingSendDiagnostics('echo_matched', {
              echoMatchedCount: (outgoingSendDiagnostics.echoMatchedCount || 0) + 1,
              lastEchoMatchedAt: new Date().toISOString(),
              lastEchoClientMessageId: pending.clientMessageId,
              lastEchoMessageId: payload.messageId,
              lastEchoConversationId: payload.conversationId,
              lastEchoTextCharCount: String(payload.text || '').length,
              lastTranslationId: pending.translationId,
              pendingEchoCount: countPendingOutgoingSentEchoes()
            });
          }
          return pending;
        }
      }
      return null;
    }

    function applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, observedText) {
      if (!payload || !pendingEcho) {
        return payload;
      }
      payload.direction = 'outgoing';
      payload.senderId = target.accountId;
      payload.clientMessageId = pendingEcho.clientMessageId;
      payload.sourceText = pendingEcho.sourceText;
      payload.translatedText = pendingEcho.translatedText;
      payload.deliveredText = pendingEcho.deliveredText || observedText || payload.text;
      payload.detectedSourceLang = pendingEcho.detectedSourceLang;
      payload.targetLang = pendingEcho.targetLang;
      payload.deliveredLang = pendingEcho.deliveredLang || pendingEcho.targetLang;
      payload.translationId = pendingEcho.translationId;
      payload.translationStatus = pendingEcho.translationStatus;
      payload.deliveryStatus = pendingEcho.deliveryStatus;
      payload.sourceSignals = Array.isArray(payload.sourceSignals)
        ? payload.sourceSignals.filter((signal) => signal !== 'outgoing-prepare:pending-echo-match')
        : [];
      payload.sourceSignals.push('outgoing-prepare:pending-echo-match');
      payload.confidence = Math.max(payload.confidence || 0, 0.82);
      return payload;
    }

    function setOutgoingSendStatus(inputNode, message, state) {
      const mount = findTranslationPreviewMount(inputNode) || findVisibleTranslationPreviewHost();
      const shell = mount instanceof HTMLElement ? ensureTranslationPreviewShell(mount) : null;
      if (shell instanceof HTMLElement) {
        setTranslationPreviewMessage(shell, message, {
          state: state || 'idle',
          meta: ''
        });
      }
    }

    function resetOutgoingReplayFlagSoon() {
      if (outgoingSendReplayResetTimer) {
        window.clearTimeout(outgoingSendReplayResetTimer);
      }
      const guardToken = outgoingSendReplayGuardToken || outgoingSendReplayGuard.token || '';
      outgoingSendReplayResetTimer = window.setTimeout(() => {
        if (guardToken && outgoingSendReplayGuard.token && outgoingSendReplayGuard.token !== guardToken) {
          return;
        }
        outgoingSendReplayInProgress = false;
        outgoingSendReplayGuard.active = false;
        outgoingSendReplayGuard.allowedText = '';
        outgoingSendReplayGuard.allowedUntil = 0;
        outgoingSendReplayGuard.token = '';
        outgoingSendReplayGuardToken = '';
        outgoingSendReplayResetTimer = 0;
      }, 5000);
    }

    function setOutgoingReplayGuard(inputNode, allowedTextOverride) {
      const allowedText =
        typeof allowedTextOverride === 'string' && allowedTextOverride.trim()
          ? allowedTextOverride.trim()
          : inputNode instanceof HTMLElement
          ? getTranslationPreviewInputText(inputNode).trim()
          : '';
      const token = 'replay-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      outgoingSendReplayInProgress = true;
      outgoingSendReplayGuardToken = token;
      outgoingSendReplayGuard.active = true;
      outgoingSendReplayGuard.allowedText = allowedText;
      outgoingSendReplayGuard.allowedUntil = Date.now() + 5000;
      outgoingSendReplayGuard.token = token;
    }

    function isAllowedTelegramPreviewMirrorText(sourceText) {
      const cached = translationPreviewForwardCache;
      const mirrorText = normalizeText(cached && cached.translatedText);
      const managedSourceText = normalizeText(readTelegramManagedComposerText());
      if (!cached || !mirrorText || !managedSourceText || managedSourceText !== cached.sourceText) {
        return false;
      }
      return outgoingEchoTextsMatch(
        { matchTextVariants: buildOutgoingEchoMatchTextVariants(mirrorText) },
        sourceText
      );
    }

    function isAllowedNativeOutgoingReplayText(sourceText) {
      if (isAllowedTelegramPreviewMirrorText(sourceText)) {
        return true;
      }
      const guard = outgoingSendReplayGuard || {};
      if (!guard.active || !guard.allowedText) {
        return false;
      }
      if (Date.now() > guard.allowedUntil) {
        outgoingSendReplayInProgress = false;
        outgoingSendReplayGuard.active = false;
        outgoingSendReplayGuard.allowedText = '';
        outgoingSendReplayGuard.allowedUntil = 0;
        outgoingSendReplayGuard.token = '';
        outgoingSendReplayGuardToken = '';
        return false;
      }
      return outgoingEchoTextsMatch(
        { matchTextVariants: buildOutgoingEchoMatchTextVariants(guard.allowedText) },
        sourceText
      );
    }

    function canReplayTelegramNativeText(inputNode, expectedText) {
      if (!(inputNode instanceof HTMLElement)) {
        return false;
      }
      const nativeText = getTelegramNativeComposerText(inputNode).trim();
      if (!nativeText || !expectedText) {
        return false;
      }
      return outgoingEchoTextsMatch(
        { matchTextVariants: buildOutgoingEchoMatchTextVariants(expectedText) },
        nativeText
      );
    }

    async function waitForTelegramNativeSendButton(inputNode, expectedText) {
      let attempts = 0;
      let lastResult = 'missing';
      while (attempts < 10) {
        attempts += 1;
        const candidate = findOutgoingSendButton(inputNode);
        if (candidate instanceof HTMLElement && canReplayTelegramNativeText(inputNode, expectedText)) {
          updateOutgoingSendDiagnostics('native_send_button_ready', {
            lastNativeSendButtonWaitAttempts: attempts,
            lastNativeSendButtonWaitResult: 'ready'
          });
          return candidate;
        }
        lastResult = candidate instanceof HTMLElement ? 'button-without-text-match' : 'button-missing';
        await new Promise((resolve) => window.setTimeout(resolve, 80));
      }
      updateOutgoingSendDiagnostics('native_send_button_wait_failed', {
        lastNativeSendButtonWaitAttempts: attempts,
        lastNativeSendButtonWaitResult: lastResult
      });
      return null;
    }

    function dispatchTelegramNativeSendButtonActivation(sendButton) {
      if (!(sendButton instanceof HTMLElement) || !document.contains(sendButton)) {
        return false;
      }
      const rect = sendButton.getBoundingClientRect();
      const clientX = Number.isFinite(rect.left) ? rect.left + rect.width / 2 : 0;
      const clientY = Number.isFinite(rect.top) ? rect.top + rect.height / 2 : 0;
      const baseEventInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX,
        clientY,
        button: 0
      };
      try {
        sendButton.dispatchEvent(new PointerEvent('pointerdown', {
          ...baseEventInit,
          buttons: 1,
          pointerId: 1,
          pointerType: 'mouse',
          isPrimary: true
        }));
      } catch (_error) {
        // PointerEvent is not guaranteed in every embedded browser version.
      }
      sendButton.dispatchEvent(new MouseEvent('mousedown', {
        ...baseEventInit,
        buttons: 1
      }));
      try {
        sendButton.dispatchEvent(new PointerEvent('pointerup', {
          ...baseEventInit,
          buttons: 0,
          pointerId: 1,
          pointerType: 'mouse',
          isPrimary: true
        }));
      } catch (_error) {
        // PointerEvent is not guaranteed in every embedded browser version.
      }
      sendButton.dispatchEvent(new MouseEvent('mouseup', {
        ...baseEventInit,
        buttons: 0
      }));
      sendButton.dispatchEvent(new MouseEvent('click', {
        ...baseEventInit,
        buttons: 0
      }));
      return true;
    }

    function dispatchTelegramNativeEnterActivation(inputNode) {
      const writable = findOutgoingWritableInputNode(inputNode);
      if (!(writable instanceof HTMLElement)) {
        return false;
      }
      writable.focus();
      writable.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        bubbles: true,
        cancelable: true
      }));
      writable.dispatchEvent(new KeyboardEvent('keyup', {
        key: 'Enter',
        code: 'Enter',
        bubbles: true,
        cancelable: true
      }));
      return true;
    }

    async function waitForTelegramNativeReplayAccepted(inputNode, expectedText, phase) {
      let attempts = 0;
      while (attempts < 12) {
        attempts += 1;
        await new Promise((resolve) => window.setTimeout(resolve, 120));
        if (!canReplayTelegramNativeText(inputNode, expectedText)) {
          updateOutgoingSendDiagnostics('native_replay_accepted', {
            lastNativeReplayAcceptPhase: phase || 'unknown',
            lastNativeReplayAcceptAttempts: attempts,
            lastNativeReplayAccepted: true
          });
          return true;
        }
      }
      updateOutgoingSendDiagnostics('native_replay_unconfirmed', {
        lastNativeReplayAcceptPhase: phase || 'unknown',
        lastNativeReplayAcceptAttempts: attempts,
        lastNativeReplayAccepted: false
      });
      return false;
    }

    async function triggerNativeOutgoingSend(inputNode, sendButton, trigger, allowedTextOverride) {
      const expectedText = allowedTextOverride || getTranslationPreviewInputText(inputNode).trim();
      if (!(inputNode instanceof HTMLElement) || !expectedText) {
        resetOutgoingReplayFlagSoon();
        return false;
      }
      setOutgoingReplayGuard(inputNode, expectedText);
      const resolvedButton =
        sendButton instanceof HTMLElement && document.contains(sendButton)
          ? sendButton
          : await waitForTelegramNativeSendButton(inputNode, expectedText);
      if (resolvedButton instanceof HTMLElement) {
        if (!canReplayTelegramNativeText(inputNode, expectedText)) {
          updateOutgoingSendDiagnostics('native_replay_text_mismatch', {
            lastNativeReplaySuccess: false,
            lastErrorMessage: 'native composer text does not match allowed replay text'
          });
          resetOutgoingReplayFlagSoon();
          return false;
        }
        dispatchTelegramNativeSendButtonActivation(resolvedButton);
        if (await waitForTelegramNativeReplayAccepted(inputNode, expectedText, 'button')) {
          resetOutgoingReplayFlagSoon();
          return true;
        }
      }

      if (canReplayTelegramNativeText(inputNode, expectedText)) {
        dispatchTelegramNativeEnterActivation(inputNode);
        if (await waitForTelegramNativeReplayAccepted(inputNode, expectedText, trigger === 'keyboard' ? 'keyboard' : 'keyboard_fallback')) {
          resetOutgoingReplayFlagSoon();
          return true;
        }
      }

      resetOutgoingReplayFlagSoon();
      return false;
    }

    async function prepareAndReplayOutgoingSend(input) {
      if (outgoingSendPreparing) {
        return;
      }
      if (!bridge || typeof bridge.prepareOutgoing !== 'function') {
        updateOutgoingSendDiagnostics('prepare_unavailable', {
          failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
          lastErrorMessage: 'bridge.prepareOutgoing unavailable',
          lastTrigger: input && input.trigger
        });
        if (bridge && typeof bridge.log === 'function') {
          await bridge.log('warn', 'telegram live outgoing prepare unavailable; native send blocked');
        }
        setOutgoingSendStatus(input.inputNode, '发送能力不可用，已阻止发送', 'error');
        setTelegramManagedComposerState('failed', 'prepare_unavailable', {
          lastErrorMessage: 'bridge.prepareOutgoing unavailable'
        });
        return;
      }

      const sourceText =
        (typeof (input && input.sourceText) === 'string' ? input.sourceText.trim() : '') ||
        getTranslationPreviewInputText(input.inputNode).trim();
      if (!sourceText) {
        setTelegramManagedComposerState('idle', 'prepare_empty_source');
        return;
      }

      outgoingSendPreparing = true;
      setTelegramManagedComposerState('preparing', 'preparing', {
        lastSourceTextCharCount: sourceText.length
      });
      const clientMessageId = 'telegram-live-client-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      updateOutgoingSendDiagnostics('preparing', {
        prepareCount: (outgoingSendDiagnostics.prepareCount || 0) + 1,
        lastPrepareAt: new Date().toISOString(),
        lastClientMessageId: clientMessageId,
        lastTrigger: input.trigger,
        lastSourceTextCharCount: sourceText.length,
        lastSendTextCharCount: undefined,
        lastPrepareAllowed: undefined,
        lastPrepareMode: undefined,
        lastPrepareReasonCode: undefined,
        lastPrepareMessage: undefined,
        lastTranslationId: undefined,
        lastNativeReplaySuccess: undefined,
        lastErrorMessage: undefined
      });
      try {
        const context = await resolveOutgoingPrepareContext(input.inputNode);
        const prepareRequest = buildOutgoingPrepareRequest({
          context,
          clientMessageId,
          sourceText
        });
        updateOutgoingSendDiagnostics('prepare_request_ready', {
          lastConversationId: prepareRequest.conversationId,
          lastSourceMode: prepareRequest.sourceMode,
          lastRequestedSourceLang: prepareRequest.requestedSourceLang,
          lastTargetLang: prepareRequest.targetLang,
          lastProvider: prepareRequest.provider
        });
        if (!prepareRequest.preparedTranslation || !prepareRequest.preparedTranslation.translatedText) {
          updateOutgoingSendDiagnostics('preview_not_ready', {
            blockedCount: (outgoingSendDiagnostics.blockedCount || 0) + 1,
            lastPrepareAllowed: false,
            lastPrepareMode: undefined,
            lastPrepareReasonCode: 'translation_preview_not_ready',
            lastPrepareMessage: 'translation preview is not ready',
            lastSendTextCharCount: 0,
            lastErrorMessage: 'translation preview is not ready'
          });
          await bridge.log('warn', 'telegram live outgoing preview not ready; native send blocked', {
            clientMessageId,
            conversationId: prepareRequest.conversationId
          });
          setOutgoingSendStatus(input.inputNode, '译文未生成，暂不能发送', 'error');
          setTelegramManagedComposerState('failed', 'preview_not_ready', {
            lastErrorMessage: 'translation preview is not ready'
          });
          return;
        }
        setOutgoingSendStatus(input.inputNode, '发送校验中…', 'loading');
        const prepareResult = await bridge.prepareOutgoing(prepareRequest);
        const sendText = String(prepareResult && prepareResult.sendText ? prepareResult.sendText : '').trim();
        if (!prepareResult || !prepareResult.allowed || !sendText) {
          updateOutgoingSendDiagnostics('blocked', {
            blockedCount: (outgoingSendDiagnostics.blockedCount || 0) + 1,
            lastPrepareAllowed: !!(prepareResult && prepareResult.allowed),
            lastPrepareMode: prepareResult && prepareResult.mode,
            lastPrepareReasonCode: prepareResult && prepareResult.reasonCode,
            lastPrepareMessage: prepareResult && prepareResult.message,
            lastTranslationId: prepareResult && prepareResult.translationId,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'outgoing prepare returned blocked or empty sendText'
          });
          await bridge.log('warn', 'telegram live outgoing prepare blocked native send', {
            reasonCode: prepareResult && prepareResult.reasonCode,
            message: prepareResult && prepareResult.message,
            translationId: prepareResult && prepareResult.translationId
          });
          setOutgoingSendStatus(
            input.inputNode,
            (prepareResult && prepareResult.message) || '当前消息不允许发送，已阻止发送',
            'error'
          );
          setTelegramManagedComposerState('failed', 'prepare_blocked', {
            lastErrorMessage: 'outgoing prepare returned blocked or empty sendText'
          });
          return;
        }

        const written = setTelegramComposerInputText(input.inputNode, sendText);
        if (!written) {
          updateOutgoingSendDiagnostics('write_failed', {
            failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
            lastPrepareAllowed: true,
            lastPrepareMode: prepareResult.mode,
            lastTranslationId: prepareResult.translationId,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'translated text write failed'
          });
          await bridge.log('error', 'telegram live outgoing translated text write failed; native send blocked', {
            clientMessageId,
            translationId: prepareResult.translationId
          });
          setOutgoingSendStatus(input.inputNode, '写入译文失败，已阻止发送', 'error');
          setTelegramManagedComposerState('failed', 'write_failed', {
            lastErrorMessage: 'translated text write failed'
          });
          return;
        }
        const nativeText = getTelegramNativeComposerText(input.inputNode).trim();
        if (!outgoingEchoTextsMatch({ matchTextVariants: buildOutgoingEchoMatchTextVariants(sendText) }, nativeText)) {
          updateOutgoingSendDiagnostics('write_verify_failed', {
            failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
            lastPrepareAllowed: true,
            lastPrepareMode: prepareResult.mode,
            lastTranslationId: prepareResult.translationId,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'translated text write verification failed'
          });
          await bridge.log('error', 'telegram live outgoing translated text write verification failed; native send blocked', {
            clientMessageId,
            translationId: prepareResult.translationId,
            nativeTextCharCount: nativeText.length
          });
          setOutgoingSendStatus(input.inputNode, '译文写入校验失败，已阻止发送', 'error');
          setTelegramManagedComposerState('failed', 'write_verify_failed', {
            lastErrorMessage: 'translated text write verification failed',
            lastNativeComposerTextCharCount: nativeText.length
          });
          return;
        }

        updateOutgoingSendDiagnostics('prepared', {
          lastPrepareAllowed: true,
          lastPrepareMode: prepareResult.mode,
          lastTranslationId: prepareResult.translationId,
          lastTargetLang: prepareResult.targetLang || prepareRequest.targetLang,
          lastProvider: prepareResult.provider || prepareRequest.provider,
          lastSendTextCharCount: sendText.length,
          lastErrorMessage: undefined
        });
        rememberPendingOutgoingSentEcho({
          prepareRequest,
          prepareResult,
          sendText
        });
        setOutgoingSendStatus(input.inputNode, '正在发送译文', 'ready');
        setTelegramManagedComposerState('sending', 'native_replay_requested', {
          lastSendTextCharCount: sendText.length
        });
        const sent = await triggerNativeOutgoingSend(input.inputNode, input.sendButton, input.trigger, sendText);
        updateOutgoingSendDiagnostics(sent ? 'native_replayed' : 'native_replay_unavailable', {
          replayCount: sent ? (outgoingSendDiagnostics.replayCount || 0) + 1 : outgoingSendDiagnostics.replayCount || 0,
          lastNativeReplayAt: new Date().toISOString(),
          lastNativeReplaySuccess: sent,
          lastErrorMessage: sent ? undefined : 'native send replay unavailable'
        });
        if (!sent) {
          await bridge.log('warn', 'telegram live outgoing native send replay unavailable', {
            clientMessageId,
            translationId: prepareResult.translationId
          });
          setOutgoingSendStatus(input.inputNode, '译文已写入，请再次发送', 'ready');
          setTelegramManagedComposerState('failed', 'native_replay_unavailable', {
            lastErrorMessage: 'native send replay unavailable'
          });
        } else {
          clearTelegramManagedComposerDraft(prepareRequest.conversationId);
          scheduleTelegramNativeComposerCleanup(input.inputNode, sendText);
        }
      } catch (error) {
        updateOutgoingSendDiagnostics('prepare_failed', {
          failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
          lastErrorMessage: error instanceof Error ? error.message : String(error)
        });
        await bridge.log('error', 'telegram live outgoing prepare failed; native send blocked', {
          error: error instanceof Error ? error.message : String(error)
        });
        setOutgoingSendStatus(input.inputNode, '发送校验失败，已阻止发送', 'error');
        setTelegramManagedComposerState('failed', 'prepare_failed', {
          lastErrorMessage: error instanceof Error ? error.message : String(error)
        });
      } finally {
        outgoingSendPreparing = false;
        updateTelegramManagedComposerSendButton(input && input.inputNode, 'prepare_finished');
      }
    }

    function stopNativeOutgoingSendEvent(event) {
      if (!event) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') {
        event.stopImmediatePropagation();
      }
    }

    function interceptNativeOutgoingSendEvent(event, inputNode, sendButton, trigger) {
      if (event && event.__kt4OutgoingSendIntercepted) {
        return true;
      }
      if (!(inputNode instanceof HTMLElement) || !isElementVisible(inputNode)) {
        return false;
      }
      if (isTelegramManagedComposerEventTarget(event && event.target)) {
        return false;
      }
      const nativeText = getTelegramNativeComposerText(inputNode).trim();
      const sourceText = readTelegramManagedComposerText().trim() || nativeText;
      if (!sourceText) {
        return false;
      }
      if (isAllowedNativeOutgoingReplayText(nativeText || sourceText)) {
        return false;
      }
      if (event) {
        event.__kt4OutgoingSendIntercepted = true;
      }
      stopNativeOutgoingSendEvent(event);
      clearTelegramNativeComposerIfUnauthorized(inputNode, 'native_send_intercept_before_prepare');
      void prepareAndReplayOutgoingSend({
        inputNode,
        sendButton,
        trigger,
        sourceText
      });
      return true;
    }

    function handleOutgoingSendWindowClick(event) {
      const targetNode = event && event.target instanceof Element ? event.target : null;
      if (!(targetNode instanceof Element)) {
        return;
      }
      if (isTelegramManagedComposerEventTarget(targetNode)) {
        return;
      }
      const candidate = targetNode.closest(
        'button, [role="button"], [aria-label*="Send"], [title*="Send"], [aria-label*="发送"], [title*="发送"], [class*="send"]'
      );
      const inputNode =
        outgoingSendBoundInput instanceof HTMLElement
          ? outgoingSendBoundInput
          : findInputCandidate()?.node;
      if (!(candidate instanceof HTMLElement) || !isLikelyTelegramSendButton(candidate, inputNode)) {
        return;
      }
      interceptNativeOutgoingSendEvent(event, inputNode, candidate, 'click');
    }

    function unbindOutgoingSendInterception() {
      if (outgoingSendBoundInput instanceof HTMLElement && outgoingSendBoundInputKeydownHandler) {
        outgoingSendBoundInput.removeEventListener('keydown', outgoingSendBoundInputKeydownHandler, true);
      }
      if (outgoingSendBoundButton instanceof HTMLElement && outgoingSendBoundButtonClickHandler) {
        outgoingSendBoundButton.removeEventListener('click', outgoingSendBoundButtonClickHandler, true);
      }
      outgoingSendBoundInput = null;
      outgoingSendBoundInputKeydownHandler = null;
      outgoingSendBoundButton = null;
      outgoingSendBoundButtonClickHandler = null;
      updateOutgoingSendDiagnostics('unbound', {
        lastInputSelector: null,
        lastSendButtonSelector: null
      });
    }

    function bindOutgoingSendInterception(inputNode) {
      if (!(inputNode instanceof HTMLElement) || isSearchLikeNode(inputNode)) {
        unbindOutgoingSendInterception();
        return;
      }

      const sendButton = findOutgoingSendButton(inputNode);
      if (outgoingSendBoundInput !== inputNode) {
        if (outgoingSendBoundInput instanceof HTMLElement && outgoingSendBoundInputKeydownHandler) {
          outgoingSendBoundInput.removeEventListener('keydown', outgoingSendBoundInputKeydownHandler, true);
        }
        outgoingSendBoundInput = inputNode;
        outgoingSendBoundInputKeydownHandler = (event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            translationPreviewComposing
          ) {
            return;
          }
          interceptNativeOutgoingSendEvent(event, inputNode, findOutgoingSendButton(inputNode), 'keyboard');
        };
        inputNode.addEventListener('keydown', outgoingSendBoundInputKeydownHandler, true);
      }

      if (outgoingSendBoundButton !== sendButton) {
        if (outgoingSendBoundButton instanceof HTMLElement && outgoingSendBoundButtonClickHandler) {
          outgoingSendBoundButton.removeEventListener('click', outgoingSendBoundButtonClickHandler, true);
        }
        outgoingSendBoundButton = sendButton;
        outgoingSendBoundButtonClickHandler = sendButton instanceof HTMLElement
          ? (event) => {
              interceptNativeOutgoingSendEvent(event, inputNode, sendButton, 'click');
            }
          : null;
        if (sendButton instanceof HTMLElement && outgoingSendBoundButtonClickHandler) {
          sendButton.addEventListener('click', outgoingSendBoundButtonClickHandler, true);
        }
      }

      const inputDescription = describeOutgoingSendElement(inputNode);
      const sendButtonDescription = describeOutgoingSendElement(sendButton);
      const bindFingerprint = [
        inputDescription && inputDescription.selector,
        sendButtonDescription && sendButtonDescription.selector
      ].join('|');
      if (outgoingSendDiagnostics.bindFingerprint !== bindFingerprint) {
        updateOutgoingSendDiagnostics('bound', {
          bindCount: (outgoingSendDiagnostics.bindCount || 0) + 1,
          bindFingerprint,
          lastInputSelector: inputDescription && inputDescription.selector,
          lastSendButtonSelector: sendButtonDescription && sendButtonDescription.selector
        });
      } else {
        outgoingSendDiagnostics.pendingEchoCount = countPendingOutgoingSentEchoes();
        window.__kt4TelegramOutgoingSendDebug = snapshotOutgoingSendDiagnostics();
      }

      if (!window.__kt4TelegramOutgoingSendGlobalHandlerInstalled) {
        window.__kt4TelegramOutgoingSendGlobalHandlerInstalled = true;
        window.addEventListener('click', handleOutgoingSendWindowClick, true);
      }
      if (!outgoingSendGlobalKeydownHandler) {
        outgoingSendGlobalKeydownHandler = (event) => {
          if (
            !event ||
            event.key !== 'Enter' ||
            event.shiftKey ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.isComposing ||
            translationPreviewComposing ||
            isTelegramManagedComposerEventTarget(event.target)
          ) {
            return;
          }
          const activeInput =
            getTelegramManagedComposerNativeInput(outgoingSendBoundInput) ||
            (findTelegramNativeComposerInputCandidate() || {}).node;
          if (!(activeInput instanceof HTMLElement) || !activeInput.contains(event.target)) {
            return;
          }
          interceptNativeOutgoingSendEvent(event, activeInput, findOutgoingSendButton(activeInput), 'global_keyboard');
        };
        window.addEventListener('keydown', outgoingSendGlobalKeydownHandler, true);
      }
      if (!outgoingSendGlobalBeforeInputHandler) {
        outgoingSendGlobalBeforeInputHandler = (event) => {
          const inputType = event && typeof event.inputType === 'string' ? event.inputType : '';
          if (
            (inputType !== 'insertParagraph' && inputType !== 'insertLineBreak') ||
            isTelegramManagedComposerEventTarget(event && event.target)
          ) {
            return;
          }
          const activeInput =
            getTelegramManagedComposerNativeInput(outgoingSendBoundInput) ||
            (findTelegramNativeComposerInputCandidate() || {}).node;
          if (!(activeInput instanceof HTMLElement) || !activeInput.contains(event.target)) {
            return;
          }
          interceptNativeOutgoingSendEvent(event, activeInput, findOutgoingSendButton(activeInput), 'global_beforeinput');
        };
        window.addEventListener('beforeinput', outgoingSendGlobalBeforeInputHandler, true);
      }
    }

    function findRenderableTextStartRect(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }

      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const textNode = walker.currentNode;
        const value = textNode && typeof textNode.textContent === 'string' ? textNode.textContent : '';
        if (!value || !value.trim()) {
          continue;
        }
        const firstVisibleIndex = value.search(/\S/);
        if (firstVisibleIndex < 0) {
          continue;
        }
        try {
          const range = document.createRange();
          range.setStart(textNode, firstVisibleIndex);
          range.setEnd(textNode, Math.min(value.length, firstVisibleIndex + 1));
          const rects = range.getClientRects();
          if (rects && rects.length > 0) {
            return rects[0];
          }
          const rect = range.getBoundingClientRect();
          if (rect && rect.width >= 0) {
            return rect;
          }
        } catch (_error) {
          continue;
        }
      }

      return null;
    }

    function findTranslationPreviewMount(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return findVisibleTranslationPreviewHost();
      }
      if (!(inputNode instanceof HTMLElement)) {
        return null;
      }
      const directComposerMount = inputNode.closest('.message-input-wrapper');
      if (
        directComposerMount instanceof HTMLElement &&
        !directComposerMount.classList.contains('kt4-telegram-translation-preview-shell')
      ) {
        return directComposerMount;
      }
      const mount = inputNode.closest(
        '[class*="message-input-wrapper"], .input-message-container, [class*="input-message-container"], .new-message-wrapper, [class*="new-message-wrapper"]'
      ) || inputNode.closest(
        '[class*="new-message"], [class*="input-message"], [class*="composer"], footer, form'
      );
      if (mount instanceof HTMLElement) {
        return mount;
      }
      return inputNode.parentElement instanceof HTMLElement ? inputNode.parentElement : null;
    }

    function findTranslationPreviewInputNode(mount) {
      if (!(mount instanceof HTMLElement)) {
        return null;
      }
      if (
        telegramManagedComposerInput instanceof HTMLTextAreaElement &&
        document.contains(telegramManagedComposerInput) &&
        (mount.contains(telegramManagedComposerInput) ||
          (telegramManagedComposerShell instanceof HTMLElement && mount.contains(telegramManagedComposerShell)))
      ) {
        return telegramManagedComposerInput;
      }
      const writable = findTelegramEditableComposerNode(mount);
      if (writable instanceof HTMLElement && isElementVisible(writable)) {
        return writable;
      }
      const selectors = [
        '#editable-message-text',
        '#message-input-text #editable-message-text',
        '#message-input-text [contenteditable="true"]',
        '#message-input-text [contenteditable="plaintext-only"]',
        '#message-input-text textarea',
        '[contenteditable="true"]',
        '[contenteditable="plaintext-only"]',
        'textarea',
        '#message-input-text .input-scroller-content > div',
        '#message-input-text .input-scroller-content',
        '#message-input-text .custom-scroll.input-scroller',
        '#message-input-text > div',
        '#message-input-text'
      ];
      for (const selector of selectors) {
        const candidate = mount.querySelector(selector);
        const normalized = candidate instanceof HTMLElement
          ? (findTelegramEditableComposerNode(candidate) || candidate)
          : null;
        if (
          normalized instanceof HTMLElement &&
          isElementVisible(normalized) &&
          !isTelegramComposerCloneNode(normalized) &&
          !isTelegramComposerPlaceholderNode(normalized)
        ) {
          return normalized;
        }
      }
      return null;
    }

    function clearTranslationPreviewDebounce() {
      if (translationPreviewDebounceTimer) {
        window.clearTimeout(translationPreviewDebounceTimer);
        translationPreviewDebounceTimer = 0;
      }
    }

    function unbindTranslationPreviewInput() {
      if (!(translationPreviewBoundInput instanceof HTMLElement)) {
        return;
      }
      if (translationPreviewBoundInputHandler) {
        translationPreviewBoundInput.removeEventListener('input', translationPreviewBoundInputHandler, true);
      }
      if (translationPreviewBoundCompositionStartHandler) {
        translationPreviewBoundInput.removeEventListener('compositionstart', translationPreviewBoundCompositionStartHandler, true);
      }
      if (translationPreviewBoundCompositionEndHandler) {
        translationPreviewBoundInput.removeEventListener('compositionend', translationPreviewBoundCompositionEndHandler, true);
      }
      translationPreviewBoundInput = null;
      translationPreviewBoundInputHandler = null;
      translationPreviewBoundCompositionStartHandler = null;
      translationPreviewBoundCompositionEndHandler = null;
    }

    function clearTranslationPreviewShell() {
      clearTranslationPreviewDebounce();
      unbindTranslationPreviewInput();
      translationPreviewContextFingerprint = '';
      translationPreviewContext = null;
      translationPreviewComposing = false;
      translationPreviewActiveProvider = 'local';
      clearTelegramPreparedOutgoingTranslation();
      translationPreviewLastRenderFingerprint = '';
      translationPreviewLastRenderState = '';
      document.querySelectorAll('.kt4-telegram-translation-preview-shell[data-kt4-owned="true"], .kt4-telegram-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
    }

    function findVisibleTranslationPreviewHost() {
      const candidates = Array.from(document.querySelectorAll('.message-input-wrapper'));
      for (const candidate of candidates) {
        if (
          !(candidate instanceof HTMLElement) ||
          !isElementVisible(candidate) ||
          candidate.classList.contains('kt4-telegram-translation-preview-shell')
        ) {
          continue;
        }
        const inputRoot = candidate.querySelector('#message-input-text');
        if (!(inputRoot instanceof HTMLElement) || !isElementVisible(inputRoot)) {
          continue;
        }
        return candidate;
      }
      return null;
    }

    function ensureTranslationPreviewShell(mount) {
      if (!(mount instanceof HTMLElement)) {
        return null;
      }
      let shell = mount.previousElementSibling;
      if (!(shell instanceof HTMLElement) || !shell.classList.contains('kt4-telegram-translation-preview-shell')) {
        shell = null;
      }
      if (!(shell instanceof HTMLElement)) {
        shell = document.createElement('div');
        shell.className = (mount.className || 'message-input-wrapper') + ' kt4-telegram-translation-preview-shell';
        shell.dataset.kt4Owned = 'true';
        shell.dataset.kt4Owned = 'true';
        const inlineStyle = mount.getAttribute('style');
        if (inlineStyle) {
          shell.setAttribute('style', inlineStyle);
        }
        shell.innerHTML = [
          '<div class="kt4-telegram-translation-preview-toolbar">',
          '<button type="button" class="kt4-telegram-translation-preview-tab is-active" data-kt4-preview-mode="forward"><span class="kt4-telegram-translation-preview-tab-provider" data-kt4-preview-role="forward-provider">G</span><span data-kt4-preview-role="forward-label">译文</span></button>',
          '<button type="button" class="kt4-telegram-translation-preview-tab" data-kt4-preview-mode="backward">回译</button>',
          '<div class="kt4-telegram-translation-preview-source-toggle" data-kt4-preview-role="source-mode" role="group" aria-label="原文语言">',
          '<button type="button" class="kt4-telegram-translation-preview-source-option is-active" data-kt4-preview-source-mode="auto">自动检测</button>',
          '<button type="button" class="kt4-telegram-translation-preview-source-option" data-kt4-preview-source-mode="specified">简体中文</button>',
          '</div>',
          '<button type="button" class="kt4-telegram-translation-preview-pill is-disabled" data-kt4-preview-role="language" tabindex="-1">未配置语言</button>',
          '<div class="kt4-telegram-translation-preview-provider-menu" data-kt4-preview-role="provider-menu" hidden></div>',
          '</div>',
          '<div class="kt4-telegram-translation-preview-panel">',
          '<button type="button" class="kt4-telegram-translation-preview-panel-provider is-active" data-kt4-preview-role="panel-provider" data-kt4-provider-kind="google" aria-label="翻译通道" aria-pressed="true">G</button>',
          '<div class="kt4-telegram-translation-preview-content">',
          '<div class="custom-scroll input-scroller">',
          '<div class="input-scroller-content">',
          '<div class="kt4-telegram-translation-preview-text">输入内容后显示译文预览</div>',
          '</div>',
          '</div>',
          '</div>',
          '<button type="button" class="kt4-telegram-translation-preview-panel-ai" data-kt4-preview-role="panel-ai" aria-label="AI 翻译" aria-pressed="false">AI</button>',
          '</div>'
        ].join('');
        const tabs = shell.querySelectorAll('.kt4-telegram-translation-preview-tab');
        tabs.forEach((tab) => {
          if (!(tab instanceof HTMLButtonElement)) {
            return;
          }
          tab.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            translationPreviewMode = (tab.dataset.kt4PreviewMode || tab.dataset.kt4PreviewMode) === 'backward' ? 'backward' : 'forward';
            translationPreviewActiveProvider = 'local';
            clearTranslationPreviewAIOverride();
            clearTelegramPreparedOutgoingTranslation();
            syncTranslationPreviewTabState(shell);
            scheduleTranslationPreviewRender(0);
          });
        });
        const languagePill = shell.querySelector('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="language"]');
        if (languagePill instanceof HTMLButtonElement) {
          languagePill.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleTranslationPreviewLanguageSelection(shell);
          });
        }
        shell.querySelectorAll('.kt4-telegram-translation-preview-source-option[data-kt4-preview-source-mode]').forEach((option) => {
          if (!(option instanceof HTMLButtonElement)) {
            return;
          }
          option.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const nextMode = (option.dataset.kt4PreviewSourceMode || option.dataset.kt4PreviewSourceMode) === 'specified' ? 'specified' : 'auto';
            if (translationPreviewSourceMode !== nextMode) {
              translationPreviewSourceMode = nextMode;
              translationPreviewActiveProvider = 'local';
              clearTranslationPreviewAIOverride();
              clearTelegramPreparedOutgoingTranslation();
              translationPreviewInFlightToken += 1;
              syncTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
              scheduleTranslationPreviewRender(0);
            }
          });
        });
        const providerPill = shell.querySelector('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="provider"]');
        if (providerPill instanceof HTMLButtonElement) {
          providerPill.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleTranslationPreviewProviderPillClick(shell);
          });
        }
        const panelProviderAction = shell.querySelector('.kt4-telegram-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
        if (panelProviderAction instanceof HTMLButtonElement) {
          panelProviderAction.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            translationPreviewActiveProvider = 'local';
            clearTranslationPreviewAIOverride();
            clearTelegramPreparedOutgoingTranslation();
            translationPreviewInFlightToken += 1;
            scheduleTranslationPreviewRender(0);
            void handleTranslationPreviewProviderPillClick(shell);
          });
        }
        const panelAIAction = shell.querySelector('.kt4-telegram-translation-preview-panel-ai[data-kt4-preview-role="panel-ai"]');
        if (panelAIAction instanceof HTMLButtonElement) {
          panelAIAction.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            handleTranslationPreviewPanelAIButtonClick(shell);
          });
        }
        mount.parentElement?.insertBefore(shell, mount);
      }
      shell.querySelectorAll('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="provider"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
      document.querySelectorAll('.kt4-telegram-translation-preview-shell[data-kt4-owned="true"], .kt4-telegram-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement && node !== shell) {
          node.remove();
        }
      });
      syncTranslationPreviewTabState(shell);
      return shell;
    }

    function renderTranslationPreviewShell() {
      const mount = findVisibleTranslationPreviewHost();
      window.__kt4TranslationPreviewDebug.lastMountSelector = mount instanceof HTMLElement
        ? (buildNodeSelector(mount) || mount.className || mount.tagName.toLowerCase())
        : null;
      if (!(mount instanceof HTMLElement)) {
        window.__kt4TranslationPreviewDebug.lastRefreshStatus = 'missing_mount';
        clearTranslationPreviewShell();
        return null;
      }
      const shell = ensureTranslationPreviewShell(mount);
      window.__kt4TranslationPreviewDebug.lastShellPresent = shell instanceof HTMLElement;
      if (!(shell instanceof HTMLElement)) {
        window.__kt4TranslationPreviewDebug.lastRefreshStatus = 'missing_shell';
        clearTranslationPreviewShell();
        return null;
      }
      return { mount, shell };
    }

    function syncTranslationPreviewTabState(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      shell.querySelectorAll('.kt4-telegram-translation-preview-tab').forEach((tab) => {
        if (!(tab instanceof HTMLElement)) {
          return;
        }
        const isActive = ((tab.dataset.kt4PreviewMode || tab.dataset.kt4PreviewMode) || 'forward') === translationPreviewMode;
        tab.classList.toggle('is-active', isActive);
      });
    }

    function resolveTranslationPreviewTargetLanguageSourceLabel(context) {
      const source = context && typeof context.targetLangSource === 'string'
        ? context.targetLangSource
        : '';
      if (source === 'profile') {
        return '客户档案';
      }
      if (source === 'port_default') {
        return '端口默认';
      }
      if (source === 'user_default') {
        return '默认目标语言';
      }
      if (source === 'manual_override') {
        return '手动选择';
      }
      return '';
    }

    function resolveTranslationPreviewTargetLanguageLabel(context) {
      return (context && (context.targetLangLabel || context.targetLang)) || '目标语言';
    }

    function resolveTranslationPreviewLanguageRegionFlag(regionLabel) {
      const key = String(regionLabel || '').trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
      const regionFlags = {
        '美国': '🇺🇸',
        us: '🇺🇸',
        usa: '🇺🇸',
        'u s': '🇺🇸',
        'united states': '🇺🇸',
        '英国': '🇬🇧',
        uk: '🇬🇧',
        gb: '🇬🇧',
        'u k': '🇬🇧',
        britain: '🇬🇧',
        'great britain': '🇬🇧',
        '澳大利亚': '🇦🇺',
        au: '🇦🇺',
        australia: '🇦🇺',
        '新西兰': '🇳🇿',
        nz: '🇳🇿',
        'new zealand': '🇳🇿',
        '巴西': '🇧🇷',
        br: '🇧🇷',
        brazil: '🇧🇷',
        '加拿大': '🇨🇦',
        ca: '🇨🇦',
        canada: '🇨🇦'
      };
      return regionFlags[key] || '';
    }

    function formatTranslationPreviewLanguageDisplay(label) {
      const text = String(label || '').trim() || '目标语言';
      return text.replace(/\s*[（(]([^（）()]+)[）)]\s*$/, (match, regionLabel) => {
        const flag = resolveTranslationPreviewLanguageRegionFlag(regionLabel);
        return flag ? ' ' + flag : match;
      });
    }

    function resolveTranslationPreviewTargetLanguageDisplay(context) {
      return formatTranslationPreviewLanguageDisplay(resolveTranslationPreviewTargetLanguageLabel(context));
    }

    function syncTranslationPreviewLanguagePill(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const pill = shell.querySelector('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="language"]');
      if (!(pill instanceof HTMLElement)) {
        return;
      }
      if (translationPreviewLanguageSelectionPending) {
        pill.textContent = '选择中…';
        pill.title = '正在选择语言';
        pill.classList.add('is-disabled');
        return;
      }
      if (!context || (!context.matchedContactId && context.disabledReason === 'contact_not_matched')) {
        pill.textContent = '选择客户语言';
        pill.title = '点击选择语言，必要时会为当前会话自动建档';
        pill.classList.remove('is-disabled');
        return;
      }
      if (!context.targetLang) {
        pill.textContent = '未设置目标语言';
        pill.title = '当前会话未设置目标语言，点击手动设置';
        pill.classList.remove('is-disabled');
        return;
      }
      const languageDisplay = resolveTranslationPreviewTargetLanguageDisplay(context);
      const sourceLabel = resolveTranslationPreviewTargetLanguageSourceLabel(context);
      pill.textContent = '译成' + languageDisplay;
      pill.title = '目标语言：' + resolveTranslationPreviewTargetLanguageLabel(context) + (sourceLabel ? '；来源：' + sourceLabel : '') + '，点击修改';
      pill.classList.remove('is-disabled');
    }

    function resolveTranslationPreviewSpecifiedSourceLabel(context) {
      if (context && typeof context.sourceLangLabel === 'string' && context.sourceLangLabel.trim()) {
        return context.sourceLangLabel.trim();
      }
      if (context && typeof context.sourceLang === 'string' && context.sourceLang.trim()) {
        return context.sourceLang.trim();
      }
      return '简体中文';
    }

    function syncTranslationPreviewSourceModeToggle(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const specifiedLabel = resolveTranslationPreviewSpecifiedSourceLabel(context);
      shell.querySelectorAll('.kt4-telegram-translation-preview-source-option[data-kt4-preview-source-mode]').forEach((option) => {
        if (!(option instanceof HTMLElement)) {
          return;
        }
        const mode = (option.dataset.kt4PreviewSourceMode || option.dataset.kt4PreviewSourceMode) === 'specified' ? 'specified' : 'auto';
        const isActive = mode === translationPreviewSourceMode;
        option.classList.toggle('is-active', isActive);
        option.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        if (mode === 'specified') {
          option.textContent = specifiedLabel;
          option.title = '按指定原文语言翻译：' + specifiedLabel;
        } else {
          option.textContent = '自动检测';
          option.title = '让 Google 自动检测当前输入原文语言';
        }
      });
    }

    function normalizeTranslationPreviewLanguageCode(value) {
      return String(value || '').trim().replace(/_/g, '-').toLowerCase();
    }

    function resolveTranslationPreviewRequestSourceLang(context) {
      if (translationPreviewSourceMode === 'auto') {
        return 'auto';
      }
      return context && typeof context.sourceLang === 'string' && context.sourceLang.trim()
        ? context.sourceLang.trim()
        : 'zh-Hans-CN';
    }

    function resolveTranslationPreviewUsableDetectedSourceLang(value) {
      const normalized = normalizeTranslationPreviewLanguageCode(value);
      if (!normalized || normalized === 'auto' || normalized === 'und' || normalized === 'unknown') {
        return '';
      }
      return normalized;
    }

    function resolveTranslationPreviewBackwardTargetSourceLang(context, forwardResult) {
      if (translationPreviewSourceMode === 'auto') {
        const detected = resolveTranslationPreviewUsableDetectedSourceLang(
          forwardResult && forwardResult.sourceLangDetected
        );
        if (detected) {
          return detected;
        }
      }
      return context && typeof context.sourceLang === 'string' && context.sourceLang.trim()
        ? context.sourceLang.trim()
        : 'zh-Hans-CN';
    }

    function resolveTranslationPreviewSourceModeMeta(context) {
      if (translationPreviewSourceMode === 'auto') {
        return '原文：自动检测';
      }
      return '原文：' + resolveTranslationPreviewSpecifiedSourceLabel(context);
    }

    function resolveTranslationPreviewForwardMeta(context) {
      return resolveTranslationPreviewSourceModeMeta(context) + '，译成：' + resolveTranslationPreviewTargetLanguageDisplay(context);
    }

    function resolveTranslationPreviewBackwardMeta(context, forwardResult) {
      const detected = translationPreviewSourceMode === 'auto'
        ? resolveTranslationPreviewUsableDetectedSourceLang(forwardResult && forwardResult.sourceLangDetected)
        : '';
      if (detected) {
        return '回译到检测源语言：' + detected;
      }
      return '回译到' + resolveTranslationPreviewSpecifiedSourceLabel(context);
    }

    function syncTranslationPreviewProviderPill(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const pill = shell.querySelector('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="provider"]');
      if (!(pill instanceof HTMLElement)) {
        syncTranslationPreviewPanelActions(shell, context);
        return;
      }
      const providerLabel =
        context && typeof context.selectedProviderLabel === 'string' && context.selectedProviderLabel.trim()
          ? context.selectedProviderLabel
          : 'Google';
      const availableProviders = Array.isArray(context && context.availableLocalProviders)
        ? context.availableLocalProviders
        : [];
      if (translationPreviewProviderSelectionPending) {
        pill.textContent = '切换中…';
        pill.title = '正在切换本地翻译通道';
        pill.classList.add('is-disabled');
        pill.setAttribute('aria-expanded', 'false');
        return;
      }
      pill.textContent = providerLabel;
      pill.title = '当前本地翻译通道：' + providerLabel;
      pill.classList.toggle('is-disabled', availableProviders.length <= 1);
      pill.setAttribute('aria-expanded', 'false');
      syncTranslationPreviewPanelActions(shell, context);
    }

    function closeTranslationPreviewProviderMenu(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const menu = shell.querySelector('.kt4-telegram-translation-preview-provider-menu[data-kt4-preview-role="provider-menu"]');
      const pill = shell.querySelector('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="provider"]');
      const panelProvider = shell.querySelector('.kt4-telegram-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
      if (menu instanceof HTMLElement) {
        menu.hidden = true;
      }
      if (pill instanceof HTMLElement) {
        pill.setAttribute('aria-expanded', 'false');
      }
      if (panelProvider instanceof HTMLElement) {
        panelProvider.setAttribute('aria-expanded', 'false');
      }
    }

    function closeAllTranslationPreviewProviderMenus() {
      document.querySelectorAll('.kt4-telegram-translation-preview-shell[data-kt4-owned="true"], .kt4-telegram-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          closeTranslationPreviewProviderMenu(node);
        }
      });
    }

    function syncTranslationPreviewProviderMenu(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const menu = shell.querySelector('.kt4-telegram-translation-preview-provider-menu[data-kt4-preview-role="provider-menu"]');
      if (!(menu instanceof HTMLElement)) {
        return;
      }
      const availableProviders = Array.isArray(context && context.availableLocalProviders)
        ? context.availableLocalProviders.filter((option) => option && option.enabled !== false)
        : [];
      if (availableProviders.length <= 1) {
        menu.hidden = true;
        menu.replaceChildren();
        return;
      }
      const selectedProvider = context && typeof context.selectedProvider === 'string'
        ? context.selectedProvider
        : '';
      menu.replaceChildren(
        ...availableProviders.map((option) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'kt4-telegram-translation-preview-provider-option';
          button.dataset.kt4ProviderId = option.id;
          button.dataset.kt4ProviderId = option.id;
          button.textContent = option.label;
          button.classList.toggle('is-active', option.id === selectedProvider);
          button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleTranslationPreviewProviderSelection(shell, option.id);
          });
          return button;
        })
      );
    }

    async function handleTranslationPreviewProviderSelection(shell, providerId) {
      if (
        !(shell instanceof HTMLElement) ||
        !bridge ||
        typeof bridge.selectTranslationPreviewProvider !== 'function' ||
        translationPreviewProviderSelectionPending
      ) {
        return;
      }

      const request = buildTranslationPreviewConversationRequest();
      const currentContext = translationPreviewContext || await resolveTranslationPreviewContext(shell);
      const availableProviders = Array.isArray(currentContext && currentContext.availableLocalProviders)
        ? currentContext.availableLocalProviders.filter((option) => option && option.enabled !== false)
        : [];
      if (
        !request ||
        !currentContext ||
        availableProviders.length <= 1 ||
        !availableProviders.some((option) => option.id === providerId)
      ) {
        closeTranslationPreviewProviderMenu(shell);
        syncTranslationPreviewProviderPill(shell, currentContext);
        syncTranslationPreviewSourceModeToggle(shell, currentContext);
        return;
      }

      translationPreviewProviderSelectionPending = true;
      translationPreviewActiveProvider = 'local';
      clearTranslationPreviewAIOverride();
      clearTelegramPreparedOutgoingTranslation();
      shell.dataset.kt4ProviderSelectionPending = 'true';
      try {
        const result = await bridge.selectTranslationPreviewProvider({
          ...request,
          provider: providerId
        });
        if (result && result.context) {
          translationPreviewContext = result.context;
          translationPreviewContextFingerprint = JSON.stringify(request);
          syncTranslationPreviewProviderMenu(shell, result.context);
          syncTranslationPreviewProviderPill(shell, result.context);
          syncTranslationPreviewSourceModeToggle(shell, result.context);
          syncTranslationPreviewLanguagePill(shell, result.context);
          closeTranslationPreviewProviderMenu(shell);
          scheduleTranslationPreviewRender(0);
        }
      } catch (_error) {
        syncTranslationPreviewProviderMenu(shell, translationPreviewContext);
        syncTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
      } finally {
        translationPreviewProviderSelectionPending = false;
        delete shell.dataset.kt4ProviderSelectionPending;
        syncTranslationPreviewProviderMenu(shell, translationPreviewContext);
        syncTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
      }
    }

    async function handleTranslationPreviewProviderPillClick(shell) {
      if (!(shell instanceof HTMLElement) || translationPreviewProviderSelectionPending) {
        return;
      }
      const context = translationPreviewContext || await resolveTranslationPreviewContext(shell);
      syncTranslationPreviewProviderMenu(shell, context);
      syncTranslationPreviewProviderPill(shell, context);
      syncTranslationPreviewSourceModeToggle(shell, context);
      const availableProviders = Array.isArray(context && context.availableLocalProviders)
        ? context.availableLocalProviders.filter((option) => option && option.enabled !== false)
        : [];
      if (availableProviders.length <= 1) {
        closeTranslationPreviewProviderMenu(shell);
        return;
      }
      const menu = shell.querySelector('.kt4-telegram-translation-preview-provider-menu[data-kt4-preview-role="provider-menu"]');
      const pill = shell.querySelector('.kt4-telegram-translation-preview-pill[data-kt4-preview-role="provider"]');
      const panelProvider = shell.querySelector('.kt4-telegram-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
      const anchor = pill instanceof HTMLElement ? pill : panelProvider;
      if (!(menu instanceof HTMLElement) || !(anchor instanceof HTMLElement)) {
        return;
      }
      const willOpen = menu.hidden;
      closeAllTranslationPreviewProviderMenus();
      menu.hidden = !willOpen;
      anchor.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }

    function clearTranslationPreviewAIOverride() {
      translationPreviewAIOverride = null;
    }

    function resolveTelegramAIComposerAssistWorkingLang(context) {
      if (translationPreviewSourceMode === 'specified' && context && typeof context.sourceLang === 'string' && context.sourceLang.trim()) {
        return context.sourceLang.trim();
      }
      const sourceLang = context && typeof context.sourceLang === 'string' ? context.sourceLang.trim() : '';
      return sourceLang && sourceLang !== 'auto' ? sourceLang : 'zh-Hans-CN';
    }

    function buildTelegramAIComposerAssistFingerprint(input) {
      return JSON.stringify({
        kind: 'ai-composer-assist',
        mode: input && input.mode,
        conversationId: input && input.conversationId,
        targetLang: input && input.targetLang,
        workingLang: input && input.workingLang,
        sourceMode: translationPreviewSourceMode,
        sourceText: normalizeWhitespace(input && input.sourceText || '')
      });
    }

    function resolveTelegramAIComposerAssistFailureText(reasonCode) {
      switch (String(reasonCode || '').trim()) {
        case 'gateway_not_configured':
          return 'AI 网关未配置';
        case 'service_not_deployed':
        case 'ai_unavailable':
          return 'AI 服务不可用';
        case 'context_insufficient':
          return '上下文不足';
        case 'target_language_missing':
          return '未设置目标语言';
        case 'source_text_missing':
          return '输入内容为空';
        case 'placeholder_response':
          return 'AI 服务未就绪';
        case 'request_timeout':
          return 'AI 服务超时';
        default:
          return 'AI 处理失败';
      }
    }

    function resolveTelegramAIComposerAssistTitle(availability, hasText, bridgeAvailable, pending) {
      if (pending) {
        return 'AI 正在处理…';
      }
      if (!bridgeAvailable) {
        return 'AI 助手不可用';
      }
      if (!availability) {
        return hasText ? 'AI 润色并翻译' : 'AI 生成回复草稿';
      }
      if (!availability.available) {
        return resolveTelegramAIAvailabilityTitle(availability);
      }
      return hasText ? 'AI 润色并翻译' : 'AI 生成回复草稿';
    }

    function resolveTelegramTranslationPreviewPanelProviderLabel(context) {
      const providerLabel =
        context && typeof context.selectedProviderLabel === 'string' && context.selectedProviderLabel.trim()
          ? context.selectedProviderLabel.trim()
          : 'Google';
      const normalized = providerLabel.toLowerCase();
      if (normalized.includes('google')) {
        return 'G';
      }
      if (normalized.includes('gogopad')) {
        return 'Go';
      }
      return providerLabel.slice(0, 2) || '译';
    }

    function syncTranslationPreviewPanelActions(shell, context, sourceText) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const providerAction = shell.querySelector('.kt4-telegram-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
      const aiAction = shell.querySelector('.kt4-telegram-translation-preview-panel-ai[data-kt4-preview-role="panel-ai"]');
      const providerLabel =
        context && typeof context.selectedProviderLabel === 'string' && context.selectedProviderLabel.trim()
          ? context.selectedProviderLabel.trim()
          : 'Google';
      const providerKey =
        context && typeof context.selectedProvider === 'string' && context.selectedProvider.trim()
          ? context.selectedProvider.trim()
          : providerLabel;
      const descriptor = resolveTelegramMessageDisplayProviderDescriptor(providerKey) ||
        resolveTelegramMessageDisplayProviderDescriptor(providerLabel);
      const providerMarkup = descriptor
        ? buildTelegramMessageDisplayProviderBadgeMarkup(descriptor)
        : escapeTelegramMessageDisplayProviderLabel(resolveTelegramTranslationPreviewPanelProviderLabel(context));
      const forwardTab = shell.querySelector('.kt4-telegram-translation-preview-tab[data-kt4-preview-mode="forward"]');
      if (forwardTab instanceof HTMLElement) {
        let providerIcon = forwardTab.querySelector('[data-kt4-preview-role="forward-provider"]');
        let labelNode = forwardTab.querySelector('[data-kt4-preview-role="forward-label"]');
        if (!(providerIcon instanceof HTMLElement) || !(labelNode instanceof HTMLElement)) {
          providerIcon = document.createElement('span');
          providerIcon.className = 'kt4-telegram-translation-preview-tab-provider';
          providerIcon.dataset.kt4PreviewRole = 'forward-provider';
          labelNode = document.createElement('span');
          labelNode.dataset.kt4PreviewRole = 'forward-label';
          forwardTab.replaceChildren(providerIcon, labelNode);
        }
        if (providerIcon.innerHTML !== providerMarkup) {
          providerIcon.innerHTML = providerMarkup;
        }
        if (descriptor) {
          providerIcon.dataset.kt4ProviderKind = descriptor.kind;
        } else {
          delete providerIcon.dataset.kt4ProviderKind;
        }
        providerIcon.title = '当前翻译通道：' + providerLabel;
        labelNode.textContent = '译文';
      }
      if (providerAction instanceof HTMLElement) {
        if (providerAction.innerHTML !== providerMarkup) {
          providerAction.innerHTML = providerMarkup;
        }
        providerAction.title = '翻译通道：' + providerLabel + '，点击切换';
        providerAction.setAttribute('aria-label', providerAction.title);
        if (descriptor && providerAction.dataset.kt4ProviderKind !== descriptor.kind) {
          providerAction.dataset.kt4ProviderKind = descriptor.kind;
        } else if (!descriptor) {
          delete providerAction.dataset.kt4ProviderKind;
        }
        providerAction.classList.toggle('is-active', translationPreviewActiveProvider !== 'ai-context');
        providerAction.setAttribute('aria-pressed', translationPreviewActiveProvider === 'ai-context' ? 'false' : 'true');
      }
      if (aiAction instanceof HTMLElement) {
        const availability = getTelegramAIMessageDisplayRetranslateAvailability();
        const hasText = normalizeWhitespace(sourceText || '').length > 0;
        const actionState = resolveTelegramPreviewAIActionState(shell, context, sourceText);
        const pending = actionState.pending;
        const sendReady = actionState.sendReady;
        const bridgeAvailable = !!(bridge && typeof bridge.requestAIComposerAssist === 'function');
        const disabled = !sendReady && (pending || !bridgeAvailable || (availability ? availability.available === false : false));
        aiAction.textContent = sendReady ? '发' : 'AI';
        aiAction.dataset.kt4PreviewActionState = actionState.state;
        aiAction.classList.toggle('is-active', sendReady || translationPreviewActiveProvider === 'ai-context');
        aiAction.setAttribute('aria-pressed', sendReady || translationPreviewActiveProvider === 'ai-context' ? 'true' : 'false');
        aiAction.classList.toggle('is-disabled', disabled);
        aiAction.classList.toggle('is-pending', pending);
        aiAction.classList.toggle('is-send-ready', sendReady);
        aiAction.title = sendReady
          ? '发送 AI 生成内容'
          : resolveTelegramAIComposerAssistTitle(availability, hasText, bridgeAvailable, pending);
        aiAction.setAttribute('aria-label', aiAction.title);
      }
      shell.dataset.kt4PreviewProvider = translationPreviewActiveProvider === 'ai-context' ? 'ai-context' : 'local';
    }

    function handleTranslationPreviewPanelAIButtonClick(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const mount = findTranslationPreviewMount() || findVisibleTranslationPreviewHost();
      const inputNode = findTranslationPreviewInputNode(mount);
      const sourceText = getTranslationPreviewInputText(inputNode).trim();
      const actionState = resolveTelegramPreviewAIActionState(shell, translationPreviewContext, sourceText);
      if (actionState.sendReady) {
        const nativeInput = getTelegramManagedComposerNativeInput(inputNode);
        if (!(nativeInput instanceof HTMLElement)) {
          setTranslationPreviewMessage(shell, '发送保护未就绪，请稍后重试', {
            state: 'error',
            meta: ''
          });
          return;
        }
        void prepareAndReplayOutgoingSend({
          inputNode: nativeInput,
          sendButton: null,
          trigger: 'preview_ai_send',
          sourceText
        });
        return;
      }
      void handleTranslationPreviewAIAction(shell);
    }

    async function handleTranslationPreviewAIAction(shell) {
      if (!(shell instanceof HTMLElement) || !bridge || typeof bridge.requestAIComposerAssist !== 'function') {
        return;
      }
      const existingPending = normalizeWhitespace(shell.dataset.kt4AIPending || '');
      if (existingPending) {
        syncTranslationPreviewPanelActions(shell, translationPreviewContext, '');
        return;
      }
      const mount = findTranslationPreviewMount() || findVisibleTranslationPreviewHost();
      const inputNode = findTranslationPreviewInputNode(mount);
      const context = translationPreviewContext || await resolveTranslationPreviewContext(shell);
      const request = buildTranslationPreviewConversationRequest();
      const sourceText = getTranslationPreviewInputText(inputNode).trim();
      const mode = sourceText ? 'refine_translate' : 'reply_suggest';
      if (!(inputNode instanceof HTMLElement) || !context || !context.targetLang || !request || !request.conversationId) {
        const errorText = context && !context.targetLang ? '未设置目标语言' : 'AI 助手不可用';
        setTranslationPreviewMessage(shell, errorText, {
          state: 'error',
          meta: 'AI 助手',
          renderFingerprint: JSON.stringify({
            kind: 'ai-composer-assist-unavailable',
            mode,
            sourceText,
            targetLang: context && context.targetLang || ''
          })
        });
        syncTranslationPreviewPanelActions(shell, context, sourceText);
        return;
      }
      const workingLang = resolveTelegramAIComposerAssistWorkingLang(context);
      const fingerprint = buildTelegramAIComposerAssistFingerprint({
        mode,
        conversationId: request.conversationId,
        targetLang: context.targetLang,
        workingLang,
        sourceText
      });
      shell.dataset.kt4AIPending = fingerprint;
      translationPreviewInFlightToken += 1;
      clearTelegramPreparedOutgoingTranslation();
      if (mode === 'refine_translate') {
        translationPreviewActiveProvider = 'ai-context';
        translationPreviewAIOverride = {
          conversationId: request.conversationId,
          targetLang: context.targetLang,
          sourceText,
          displayText: 'AI 润色翻译中…',
          state: 'loading',
          meta: 'AI 润色翻译',
          requestFingerprint: fingerprint
        };
      } else {
        translationPreviewActiveProvider = 'local';
        clearTranslationPreviewAIOverride();
      }
      syncTranslationPreviewPanelActions(shell, context, sourceText);
      setTranslationPreviewMessage(shell, mode === 'refine_translate' ? 'AI 润色翻译中…' : 'AI 生成回复中…', {
        state: 'loading',
        meta: mode === 'refine_translate' ? 'AI 润色翻译' : 'AI 回复草稿',
        renderFingerprint: fingerprint
      });

      try {
        const availability = await resolveTelegramAIAvailabilityForAction();
        if (availability && availability.available === false) {
          setTranslationPreviewMessage(shell, resolveTelegramAIAvailabilityTitle(availability), {
            state: 'error',
            meta: 'AI 助手',
            renderFingerprint: fingerprint
          });
          return;
        }
        const result = await bridge.requestAIComposerAssist({
          mode,
          conversationId: request.conversationId,
          targetLang: context.targetLang,
          workingLang,
          sourceText: mode === 'refine_translate' ? sourceText : undefined,
          contextMessageLimit: 8,
          requestFingerprint: fingerprint
        });
        if (normalizeWhitespace(shell.dataset.kt4AIPending || '') !== fingerprint) {
          return;
        }
        const latestSourceText = getTranslationPreviewInputText(inputNode).trim();
        if (mode === 'refine_translate') {
          if (latestSourceText !== sourceText) {
            return;
          }
          const translatedText = normalizeWhitespace(result && result.translatedText || '');
          if (result && result.status === 'ready' && translatedText) {
            translationPreviewActiveProvider = 'ai-context';
            translationPreviewAIOverride = {
              conversationId: request.conversationId,
              targetLang: context.targetLang,
              sourceText,
              displayText: translatedText,
              state: 'ready',
              meta: 'AI 润色翻译',
              aiSourceKind: 'refine_translate_result',
              translationId: result.translationId || '',
              mode: mode,
              billingStatus: result.usage && result.usage.billingStatus || '',
              billingLedgerId: result.usage && result.usage.billingLedgerId || '',
              reservationId: result.usage && result.usage.reservationId || '',
              usageVersion: result.usage && result.usage.usageVersion || '',
              executionSide: result.usage && result.usage.executionSide || '',
              billableCharCount: result.usage && result.usage.billableCharCount,
              chargedCharCount: result.usage && result.usage.chargedCharCount,
              requestFingerprint: fingerprint
            };
            rememberTelegramPreparedOutgoingTranslation({
              conversationId: request.conversationId || '',
              sourceText,
              sourceMode: translationPreviewSourceMode,
              requestedSourceLang: resolveTranslationPreviewRequestSourceLang(context),
              targetLang: context.targetLang,
              provider: 'ai-context',
              translatedText,
              detectedSourceLang: undefined,
              translationId: result.translationId || '',
              mode,
              billingStatus: result.usage && result.usage.billingStatus || '',
              billingLedgerId: result.usage && result.usage.billingLedgerId || '',
              reservationId: result.usage && result.usage.reservationId || '',
              usageVersion: result.usage && result.usage.usageVersion || '',
              executionSide: result.usage && result.usage.executionSide || '',
              billableCharCount: result.usage && result.usage.billableCharCount,
              chargedCharCount: result.usage && result.usage.chargedCharCount,
              aiSourceKind: 'refine_translate_result',
              aiRequestFingerprint: fingerprint
            });
            syncTelegramNativeComposerMirror({
              inputNode,
              sourceText,
              translatedText
            });
            setTranslationPreviewMessage(shell, translatedText, {
              state: 'ready',
              meta: 'AI 润色翻译',
              renderFingerprint: fingerprint
            });
            return;
          }
        } else {
          if (latestSourceText) {
            return;
          }
          const draftText = normalizeWhitespace(result && result.draftText || '');
          if (result && result.status === 'ready' && draftText) {
            const injectResult = applyTelegramManagedComposerText({
              text: draftText,
              replaceExisting: true,
              source: 'ai_composer_reply_suggest'
            });
            if (injectResult && injectResult.ok) {
              translationPreviewActiveProvider = 'local';
              clearTranslationPreviewAIOverride();
              clearTelegramPreparedOutgoingTranslation();
              translationPreviewAIReplyDraft = {
                conversationId: request.conversationId,
                targetLang: context.targetLang,
                draftText,
                requestFingerprint: fingerprint,
                draftVersion: telegramManagedComposerDraftVersion
              };
              translationPreviewInFlightToken += 1;
              setTranslationPreviewMessage(shell, 'AI 回复已填入', {
                state: 'ready',
                meta: 'AI 回复草稿',
                renderFingerprint: fingerprint
              });
              scheduleTranslationPreviewRender(0);
              return;
            }
            setTranslationPreviewMessage(shell, '写入输入框失败', {
              state: 'error',
              meta: 'AI 回复草稿',
              renderFingerprint: fingerprint
            });
            return;
          }
        }
        const errorText = resolveTelegramAIComposerAssistFailureText(result && result.reasonCode);
        if (mode === 'refine_translate') {
          translationPreviewAIOverride = {
            conversationId: request.conversationId,
            targetLang: context.targetLang,
            sourceText,
            displayText: errorText,
            state: 'error',
            meta: 'AI 润色翻译',
            requestFingerprint: fingerprint
          };
        }
        setTranslationPreviewMessage(shell, errorText, {
          state: 'error',
          meta: mode === 'refine_translate' ? 'AI 润色翻译' : 'AI 回复草稿',
          renderFingerprint: fingerprint
        });
      } catch (error) {
        const errorText = resolveTelegramAIRetranslateFailureText(error);
        if (mode === 'refine_translate') {
          translationPreviewAIOverride = {
            conversationId: request.conversationId,
            targetLang: context.targetLang,
            sourceText,
            displayText: errorText,
            state: 'error',
            meta: 'AI 润色翻译',
            requestFingerprint: fingerprint
          };
        }
        setTranslationPreviewMessage(shell, errorText, {
          state: 'error',
          meta: mode === 'refine_translate' ? 'AI 润色翻译' : 'AI 回复草稿',
          renderFingerprint: fingerprint
        });
      } finally {
        if (normalizeWhitespace(shell.dataset.kt4AIPending || '') === fingerprint) {
          delete shell.dataset.kt4AIPending;
        }
        syncTranslationPreviewPanelActions(shell, context, getTranslationPreviewInputText(inputNode).trim());
      }
    }

    function setTranslationPreviewMessage(shell, text, options) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const textNode = shell.querySelector('.kt4-telegram-translation-preview-text');
      if (!(textNode instanceof HTMLElement)) {
        return;
      }
      textNode.textContent = typeof text === 'string' ? text : '';
      shell.dataset.kt4State = options && options.state ? options.state : 'idle';
      shell.dataset.kt4State = options && options.state ? options.state : 'idle';
      if (options && options.meta) {
        shell.dataset.kt4Meta = options.meta;
        shell.dataset.kt4Meta = options.meta;
      } else {
        delete shell.dataset.kt4Meta;
        delete shell.dataset.kt4Meta;
      }
      if (options && typeof options.renderFingerprint === 'string') {
        shell.dataset.kt4RenderFingerprint = options.renderFingerprint;
        shell.dataset.kt4RenderFingerprint = options.renderFingerprint;
        translationPreviewLastRenderFingerprint = options.renderFingerprint;
      }
      if (options && typeof options.state === 'string') {
        shell.dataset.kt4RenderState = options.state;
        shell.dataset.kt4RenderState = options.state;
        translationPreviewLastRenderState = options.state;
      }
    }

    function applyTranslationPreviewLineLayout(shell, sourceText, inputNode) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const normalizedSourceText = String(sourceText || '');
      const hasSourceText = normalizedSourceText.trim().length > 0;
      const lines = Math.max(1, normalizedSourceText.split(/\r?\n/).length);
      const visibleLines = Math.min(lines, 4);
      const textHeight = visibleLines * 20;
      let inlineStart = 0;
      if (inputNode instanceof HTMLElement) {
        const shellRect = shell.getBoundingClientRect();
        const shellStyle = window.getComputedStyle(shell);
        const shellPaddingLeft = Number.parseFloat(shellStyle.paddingLeft || '0') || 0;
        const textRect = findRenderableTextStartRect(inputNode);
        const inputRect = textRect || inputNode.getBoundingClientRect();
        if (shellRect.width > 0 && inputRect.width >= 0) {
          inlineStart = Math.max(0, Math.round(inputRect.left - shellRect.left - shellPaddingLeft));
        }
      }
      shell.style.setProperty('--kt4-preview-lines', String(visibleLines));
      shell.style.setProperty('--kt4-preview-text-height', textHeight + 'px');
      shell.style.setProperty('--kt4-preview-inline-start', inlineStart + 'px');
      shell.classList.toggle('kt4-telegram-translation-preview-has-source', hasSourceText);
    }

    function shouldSkipTranslationPreviewRender(shell, fingerprint) {
      if (!(shell instanceof HTMLElement) || typeof fingerprint !== 'string' || !fingerprint) {
        return false;
      }
      const shellFingerprint = shell.dataset.kt4RenderFingerprint || '';
      const shellState = shell.dataset.kt4RenderState || '';
      if (shellFingerprint !== fingerprint) {
        return false;
      }
      return shellState !== 'error';
    }

    function buildTranslationPreviewConversationRequest() {
      const runtimeSessionSnapshot = buildRuntimeSessionSnapshot();
      const activeConversationCandidate = runtimeSessionSnapshot
        ? undefined
        : findActiveConversationCandidate();
      const snapshot = runtimeSessionSnapshot || buildSessionSnapshot(activeConversationCandidate);
      if (snapshot && (snapshot.conversationId || snapshot.peerId || snapshot.title)) {
        return {
          conversationId: snapshot.conversationId || undefined,
          peerId: snapshot.peerId || undefined,
          title: snapshot.title || undefined,
          kind: snapshot.kind || undefined,
          avatarUrl: snapshot.avatarUrl || undefined,
          avatarInitials: snapshot.avatarInitials || undefined,
          avatarColor: snapshot.avatarColor || undefined,
          firstVisibleMessageDate: snapshot.firstVisibleMessageDate || undefined
        };
      }

      const routeIdentity = extractConversationRouteIdentity();
      const routeTitle = normalizeWhitespace(document.title || '');
      if (!routeIdentity && !routeTitle) {
        return null;
      }
      return {
        conversationId: routeIdentity || undefined,
        peerId: routeIdentity || undefined,
        title: routeTitle || undefined,
        kind: 'user',
        firstVisibleMessageDate: resolveVisibleTelegramFirstMessageDate() || undefined
      };
    }

    function resolveTranslationPreviewLocale() {
      const normalized = String(
        document.documentElement.lang ||
        window.navigator.language ||
        ''
      ).trim().toLowerCase();
      return normalized === 'en-us' ? 'en-US' : 'zh-CN';
    }

    async function resolveTranslationPreviewContext(shell) {
      if (!(shell instanceof HTMLElement) || !bridge || typeof bridge.requestTranslationPreviewContext !== 'function') {
        return null;
      }
      const request = buildTranslationPreviewConversationRequest();
      if (!request) {
        return translationPreviewContext;
      }
      const fingerprint = JSON.stringify(request);
      if (fingerprint === translationPreviewContextFingerprint && translationPreviewContext) {
        return translationPreviewContext;
      }
      const previousContext = translationPreviewContext;
      translationPreviewContextFingerprint = fingerprint;
      translationPreviewContext = null;
      try {
        const context = await bridge.requestTranslationPreviewContext(request);
        if (
          previousContext &&
          previousContext.enabled &&
          previousContext.targetLang &&
          (!context || !context.enabled || !context.targetLang)
        ) {
          translationPreviewContext = previousContext;
          return previousContext;
        }
        translationPreviewContext = context;
        return context;
      } catch (_error) {
        translationPreviewContext = previousContext;
        return previousContext;
      }
    }

    async function handleTranslationPreviewLanguageSelection(shell) {
      if (
        !(shell instanceof HTMLElement) ||
        !bridge ||
        typeof bridge.selectTranslationPreviewLanguage !== 'function' ||
        translationPreviewLanguageSelectionPending
      ) {
        return;
      }

      const request = buildTranslationPreviewConversationRequest();
      closeTranslationPreviewProviderMenu(shell);
      translationPreviewLanguageSelectionPending = true;
      translationPreviewActiveProvider = 'local';
      clearTranslationPreviewAIOverride();
      clearTelegramPreparedOutgoingTranslation();
      translationPreviewInFlightToken += 1;
      shell.dataset.kt4LanguageSelectionPending = 'true';
      shell.dataset.kt4LanguageSelectionPending = 'true';
      syncTranslationPreviewLanguagePill(shell, translationPreviewContext);
      if (!request) {
        setTranslationPreviewMessage(shell, '未识别当前会话，无法选择客户语言', {
          state: 'error',
          meta: ''
        });
        translationPreviewLanguageSelectionPending = false;
        delete shell.dataset.kt4LanguageSelectionPending;
        delete shell.dataset.kt4LanguageSelectionPending;
        syncTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
        syncTranslationPreviewLanguagePill(shell, translationPreviewContext);
        return;
      }
      try {
        const result = await bridge.selectTranslationPreviewLanguage({
          ...request,
          locale: resolveTranslationPreviewLocale()
        });
        if (result && result.context) {
          translationPreviewContext = result.context;
          translationPreviewContextFingerprint = JSON.stringify(request);
          syncTranslationPreviewProviderPill(shell, result.context);
          syncTranslationPreviewSourceModeToggle(shell, result.context);
          syncTranslationPreviewLanguagePill(shell, result.context);
          scheduleTranslationPreviewRender(0);
        }
      } catch (_error) {
        syncTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
        syncTranslationPreviewLanguagePill(shell, translationPreviewContext);
      } finally {
        translationPreviewLanguageSelectionPending = false;
        delete shell.dataset.kt4LanguageSelectionPending;
        delete shell.dataset.kt4LanguageSelectionPending;
        syncTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
        syncTranslationPreviewLanguagePill(shell, translationPreviewContext);
      }
    }

    async function renderTranslationPreview(shell, inputNode) {
      if (!(shell instanceof HTMLElement) || !(inputNode instanceof HTMLElement)) {
        return;
      }
      const context = await resolveTranslationPreviewContext(shell);
      syncTranslationPreviewProviderPill(shell, context);
      syncTranslationPreviewProviderMenu(shell, context);
      syncTranslationPreviewSourceModeToggle(shell, context);
      syncTranslationPreviewLanguagePill(shell, context);
      syncTranslationPreviewPanelActions(shell, context);
      const contextFingerprint = JSON.stringify({
        conversationId: context && typeof context.conversationId === 'string' ? context.conversationId : '',
        targetLang: context && typeof context.targetLang === 'string' ? context.targetLang : '',
        selectedProvider: context && typeof context.selectedProvider === 'string' ? context.selectedProvider : '',
        disabledReason: context && typeof context.disabledReason === 'string' ? context.disabledReason : '',
        sourceMode: translationPreviewSourceMode,
        sourceLang: context && typeof context.sourceLang === 'string' ? context.sourceLang : '',
        enabled: !!(context && context.enabled),
        mode: translationPreviewMode
      });
      if (!context || !context.enabled || !context.targetLang) {
        clearTelegramPreparedOutgoingTranslation();
        if (shouldSkipTranslationPreviewRender(shell, contextFingerprint)) {
          return;
        }
        setTranslationPreviewMessage(
          shell,
          context && context.disabledReason === 'missing_customer_language'
            ? '未设置目标语言'
            : '翻译预览不可用',
          {
            state: 'disabled',
            meta: '',
            renderFingerprint: contextFingerprint
          }
        );
        return;
      }

      const sourceText = getTranslationPreviewInputText(inputNode).trim();
      applyTranslationPreviewLineLayout(shell, sourceText, inputNode);
      syncTranslationPreviewPanelActions(shell, context, sourceText);
      if (!sourceText) {
        translationPreviewActiveProvider = 'local';
        clearTranslationPreviewAIOverride();
        clearTelegramPreparedOutgoingTranslation();
        syncTranslationPreviewPanelActions(shell, context, sourceText);
      }
      const aiOverride = translationPreviewAIOverride;
      if (
        translationPreviewActiveProvider === 'ai-context' &&
        aiOverride &&
        aiOverride.conversationId === context.conversationId &&
        aiOverride.targetLang === context.targetLang &&
        normalizeWhitespace(aiOverride.sourceText || '') === normalizeWhitespace(sourceText)
      ) {
        const aiDisplayText = normalizeWhitespace(aiOverride.displayText || '');
        if (aiOverride.state === 'ready' && aiDisplayText) {
          rememberTelegramPreparedOutgoingTranslation({
            conversationId: context.conversationId || '',
            sourceText,
            sourceMode: translationPreviewSourceMode,
            requestedSourceLang: resolveTranslationPreviewRequestSourceLang(context),
            targetLang: context.targetLang,
            provider: 'ai-context',
            translatedText: aiDisplayText,
            detectedSourceLang: undefined,
            aiSourceKind: 'refine_translate_result',
            aiRequestFingerprint: aiOverride.requestFingerprint
          });
          syncTelegramNativeComposerMirror({
            inputNode,
            sourceText,
            translatedText: aiDisplayText
          });
        }
        const aiFingerprint = JSON.stringify({
          kind: 'preview-ai-override',
          conversationId: aiOverride.conversationId,
          sourceText,
          targetLang: aiOverride.targetLang,
          state: aiOverride.state || ''
        });
        if (!shouldSkipTranslationPreviewRender(shell, aiFingerprint)) {
          setTranslationPreviewMessage(shell, aiDisplayText || '', {
            state: aiOverride.state || 'ready',
            meta: aiOverride.meta || 'AI 翻译',
            renderFingerprint: aiFingerprint
          });
        }
        syncTranslationPreviewPanelActions(shell, context, sourceText);
        return;
      }
      const previewFingerprint = JSON.stringify({
        conversationId: context.conversationId || '',
        targetLang: context.targetLang || '',
        sourceMode: translationPreviewSourceMode,
        sourceLang: resolveTranslationPreviewRequestSourceLang(context),
        selectedProvider: context.selectedProvider || '',
        mode: translationPreviewMode,
        sourceText
      });
      if (!sourceText) {
        clearTelegramPreparedOutgoingTranslation();
        if (shouldSkipTranslationPreviewRender(shell, previewFingerprint)) {
          return;
        }
        setTranslationPreviewMessage(
          shell,
          '输入内容后显示' + (translationPreviewMode === 'backward' ? '回译' : '译文') + '预览',
          {
            state: 'idle',
            meta: translationPreviewMode === 'backward'
              ? resolveTranslationPreviewBackwardMeta(context, null)
              : resolveTranslationPreviewForwardMeta(context),
            renderFingerprint: previewFingerprint
          }
        );
        return;
      }

      if (shouldSkipTranslationPreviewRender(shell, previewFingerprint)) {
        const cached = translationPreviewForwardCache;
        if (
          cached &&
          normalizeText(cached.sourceText) === normalizeText(sourceText) &&
          normalizeText(cached.targetLang) === normalizeText(context.targetLang) &&
          normalizeText(cached.translatedText)
        ) {
          syncTelegramNativeComposerMirror({
            inputNode,
            sourceText,
            translatedText: cached.translatedText
          });
          syncTranslationPreviewPanelActions(shell, context, sourceText);
        }
        return;
      }

      const requestToken = ++translationPreviewInFlightToken;
      setTranslationPreviewMessage(shell, '翻译中…', {
        state: 'loading',
        meta: translationPreviewMode === 'backward'
          ? resolveTranslationPreviewBackwardMeta(context, null)
          : resolveTranslationPreviewForwardMeta(context),
        renderFingerprint: previewFingerprint
      });

      try {
        const requestSourceLang = resolveTranslationPreviewRequestSourceLang(context);
        const forward = await bridge.requestLocalTranslationPreview({
          conversationId: context.conversationId || undefined,
          sourceText,
          sourceLang: requestSourceLang,
          targetLang: context.targetLang,
          mode: 'forward'
        });
        if (requestToken !== translationPreviewInFlightToken) {
          return;
        }
        rememberTelegramPreparedOutgoingTranslation({
          conversationId: context.conversationId || '',
          sourceText,
          sourceMode: translationPreviewSourceMode,
          requestedSourceLang: requestSourceLang,
          targetLang: context.targetLang,
          provider: context.selectedProvider,
          translatedText: forward.translatedText,
          detectedSourceLang: forward.sourceLangDetected,
          translationId: forward.translationId || '',
          mode: forward.usage && forward.usage.mode || 'translate',
          billingStatus: forward.usage && forward.usage.billingStatus || '',
          billingLedgerId: forward.usage && forward.usage.billingLedgerId || '',
          reservationId: forward.usage && forward.usage.reservationId || '',
          usageVersion: forward.usage && forward.usage.usageVersion || '',
          executionSide: forward.usage && forward.usage.executionSide || '',
          billableCharCount: forward.usage && forward.usage.billableCharCount,
          chargedCharCount: forward.usage && forward.usage.chargedCharCount,
          aiSourceKind: resolveTelegramAIReplyDraftMatch({
            conversationId: context.conversationId || '',
            sourceText,
            targetLang: context.targetLang
          })
            ? 'reply_suggest_translated_draft'
            : '',
          aiRequestFingerprint: (resolveTelegramAIReplyDraftMatch({
            conversationId: context.conversationId || '',
            sourceText,
            targetLang: context.targetLang
          }) || {}).requestFingerprint
        });
        syncTelegramNativeComposerMirror({
          inputNode,
          sourceText,
          translatedText: forward.translatedText
        });

        if (translationPreviewMode === 'forward') {
          setTranslationPreviewMessage(shell, forward.translatedText, {
            state: 'ready',
            meta: resolveTranslationPreviewForwardMeta(context),
            renderFingerprint: previewFingerprint
          });
          syncTranslationPreviewPanelActions(shell, context, sourceText);
          return;
        }

        const backwardTargetSourceLang = resolveTranslationPreviewBackwardTargetSourceLang(context, forward);
        const backward = await bridge.requestLocalTranslationPreview({
          conversationId: context.conversationId || undefined,
          sourceText: forward.translatedText,
          sourceLang: backwardTargetSourceLang,
          targetLang: context.targetLang,
          mode: 'backward'
        });
        if (requestToken !== translationPreviewInFlightToken) {
          return;
        }
        setTranslationPreviewMessage(shell, backward.translatedText, {
          state: 'ready',
          meta: resolveTranslationPreviewBackwardMeta(context, forward),
          renderFingerprint: previewFingerprint
        });
        syncTranslationPreviewPanelActions(shell, context, sourceText);
      } catch (_error) {
        clearTelegramPreparedOutgoingTranslation();
        if (requestToken !== translationPreviewInFlightToken) {
          return;
        }
        setTranslationPreviewMessage(shell, '翻译预览失败', {
          state: 'error',
          meta: '',
          renderFingerprint: previewFingerprint
        });
      }
    }

    function scheduleTranslationPreviewRender(delay) {
      clearTranslationPreviewDebounce();
      translationPreviewDebounceTimer = window.setTimeout(() => {
        translationPreviewDebounceTimer = 0;
        const mount = findTranslationPreviewMount();
        if (!(mount instanceof HTMLElement)) {
          clearTranslationPreviewShell();
          return;
        }
        const shell = ensureTranslationPreviewShell(mount);
        if (!(shell instanceof HTMLElement)) {
          return;
        }
        const inputNode = findTranslationPreviewInputNode(mount);
        if (!(inputNode instanceof HTMLElement)) {
          setTranslationPreviewMessage(shell, '等待输入框就绪', {
            state: 'disabled',
            meta: ''
          });
          return;
        }
        void renderTranslationPreview(shell, inputNode);
      }, typeof delay === 'number' ? delay : 180);
    }

    function bindTranslationPreviewInput(inputNode) {
      if (!(inputNode instanceof HTMLElement) || translationPreviewBoundInput === inputNode) {
        return;
      }
      unbindTranslationPreviewInput();
      translationPreviewBoundInput = inputNode;
      translationPreviewBoundInputHandler = () => {
        if (translationPreviewComposing) {
          return;
        }
        translationPreviewActiveProvider = 'local';
        clearTranslationPreviewAIOverride();
        clearTelegramPreparedOutgoingTranslation();
        scheduleTranslationPreviewRender(180);
      };
      translationPreviewBoundCompositionStartHandler = () => {
        translationPreviewComposing = true;
      };
      translationPreviewBoundCompositionEndHandler = () => {
        translationPreviewComposing = false;
        translationPreviewActiveProvider = 'local';
        clearTranslationPreviewAIOverride();
        clearTelegramPreparedOutgoingTranslation();
        scheduleTranslationPreviewRender(80);
      };
      inputNode.addEventListener('input', translationPreviewBoundInputHandler, true);
      inputNode.addEventListener('compositionstart', translationPreviewBoundCompositionStartHandler, true);
      inputNode.addEventListener('compositionend', translationPreviewBoundCompositionEndHandler, true);
    }

    function refreshTranslationPreviewShell() {
      translationPreviewScheduled = false;
      const rendered = renderTranslationPreviewShell();
      if (!rendered) {
        return;
      }
      const { mount, shell } = rendered;
      const inputNode = findTranslationPreviewInputNode(mount);
      window.__kt4TranslationPreviewDebug.lastInputSelector = inputNode instanceof HTMLElement
        ? (buildNodeSelector(inputNode) || inputNode.id || inputNode.className || inputNode.tagName.toLowerCase())
        : null;
      if (!(inputNode instanceof HTMLElement)) {
        window.__kt4TranslationPreviewDebug.lastRefreshStatus = 'missing_input';
        setTranslationPreviewMessage(shell, '等待输入框就绪', {
          state: 'disabled',
          meta: ''
        });
        return;
      }
      window.__kt4TranslationPreviewDebug.lastRefreshStatus = 'ready';
      bindTranslationPreviewInput(inputNode);
      bindOutgoingSendInterception(inputNode);
      void renderTranslationPreview(shell, inputNode);
    }

    function scheduleTranslationPreviewUpdate() {
      if (translationPreviewScheduled) {
        return;
      }
      translationPreviewScheduled = true;
      window.setTimeout(refreshTranslationPreviewShell, 80);
    }

    window.__kt4ResetTranslationPreviewContext = () => {
      translationPreviewContextFingerprint = '';
      translationPreviewContext = null;
      scheduleTranslationPreviewUpdate();
    };

    window.__kt4ForceTranslationPreviewProbe = () => {
      refreshTranslationPreviewShell();
      return {
        mountSelector: window.__kt4TranslationPreviewDebug.lastMountSelector || null,
        inputSelector: window.__kt4TranslationPreviewDebug.lastInputSelector || null,
        shellPresent: !!window.__kt4TranslationPreviewDebug.lastShellPresent,
        status: window.__kt4TranslationPreviewDebug.lastRefreshStatus || 'unknown',
        outgoingSend: snapshotOutgoingSendDiagnostics(),
        messageDisplayTranslation: window.__kt4TelegramMessageDisplayTranslationState || null
      };
    };

    function readDatasetValue(node, keys) {
      if (!(node instanceof HTMLElement) || !node.dataset) {
        return undefined;
      }
      for (const key of keys) {
        const value = node.dataset[key];
        if (typeof value === 'string' && value.trim()) {
          return value.trim();
        }
      }
      return undefined;
    }

    function findClosestDatasetValue(node, keys) {
      let current = node instanceof HTMLElement ? node : null;
      while (current instanceof HTMLElement) {
        const value = readDatasetValue(current, keys);
        if (value) {
          return value;
        }
        current = current.parentElement;
      }
      return undefined;
    }

    function readNativeMessageId(node) {
      const datasetValue = findClosestDatasetValue(node, [
        'messageId',
        'messageid',
        'mid',
        'msgId',
        'msgid',
        'id'
      ]);
      if (datasetValue) {
        return datasetValue;
      }

      let current = node instanceof HTMLElement ? node : null;
      while (current instanceof HTMLElement) {
        const id = current.getAttribute('id') || '';
        const classSource = [
          current.className || '',
          current.getAttribute('role') || '',
          current.getAttribute('aria-label') || ''
        ].join(' ');
        if (/^message-group[-_:]/i.test(id.trim())) {
          current = current.parentElement;
          continue;
        }
        if (/^\d+(?:\.\d+)*$/.test(id.trim()) && /message|bubble|msg/i.test(classSource)) {
          return id.trim();
        }
        const match = id.match(/^(?:message|msg|mid)[-_:]?([A-Za-z0-9:_-]{3,})$/i);
        if (match) {
          return match[1];
        }
        current = current.parentElement;
      }

      return undefined;
    }

    function normalizeObservedMessageTimestamp(value) {
      if (typeof value !== 'string') {
        return undefined;
      }
      const trimmed = value.trim();
      if (!trimmed || /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
        return undefined;
      }
      if (/^\d{10}$/.test(trimmed)) {
        const parsedSeconds = Number(trimmed);
        if (Number.isFinite(parsedSeconds)) {
          return new Date(parsedSeconds * 1000).toISOString();
        }
      }
      if (/^\d{13}$/.test(trimmed)) {
        const parsedMillis = Number(trimmed);
        if (Number.isFinite(parsedMillis)) {
          return new Date(parsedMillis).toISOString();
        }
      }
      const hasDateSignal =
        /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) ||
        /\d{1,2}:\d{2}/.test(trimmed) ||
        /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i.test(trimmed) ||
        /\b(?:gmt|utc)\b/i.test(trimmed);
      if (!hasDateSignal) {
        return undefined;
      }
      const parsed = Date.parse(trimmed);
      if (!Number.isNaN(parsed)) {
        return new Date(parsed).toISOString();
      }
      return undefined;
    }

    function readMessageSentAt(node) {
      if (!(node instanceof HTMLElement)) {
        return undefined;
      }
      const datasetValue = findClosestDatasetValue(node, ['sentAt', 'date', 'timestamp', 'time']);
      const normalizedDatasetValue = normalizeObservedMessageTimestamp(datasetValue);
      if (normalizedDatasetValue) {
        return normalizedDatasetValue;
      }
      const timeNode = node.querySelector('time[datetime], [datetime]');
      if (timeNode instanceof HTMLElement) {
        const normalizedDatetime = normalizeObservedMessageTimestamp(timeNode.getAttribute('datetime') || '');
        if (normalizedDatetime) {
          return normalizedDatetime;
        }
      }
      const titleNode = node.querySelector('[title]');
      if (titleNode instanceof HTMLElement) {
        const normalizedTitle = normalizeObservedMessageTimestamp(titleNode.getAttribute('title') || '');
        if (normalizedTitle) {
          return normalizedTitle;
        }
      }
      return undefined;
    }

    function removeLiveMessageIgnoredNodes(root) {
      if (!(root instanceof HTMLElement)) {
        return;
      }
      root.querySelectorAll([
        'time',
        '[datetime]',
        'button',
        'svg',
        '[role="button"]',
        '[aria-label*="view" i]',
        '[aria-label*="edited" i]',
        '[aria-label*="reaction" i]',
        '[class*="time" i]',
        '[class*="reaction" i]',
        '[class*="reply" i]',
        '[class*="forward" i]',
        '[class*="MessageMeta" i]',
        '[class*="quick-reaction" i]',
        '[data-kt4-message-display-translation]',
        '.kt4-telegram-message-display-translation'
      ].join(',')).forEach((child) => {
        if (child instanceof Element) {
          child.remove();
        }
      });
    }

    function collectLiveMessageTextContentNodes(node) {
      if (!(node instanceof HTMLElement)) {
        return [];
      }
      const nodes = [];
      const seen = new Set();
      const push = (candidate) => {
        if (
          candidate instanceof HTMLElement &&
          !seen.has(candidate) &&
          !isKt4InjectedNode(candidate) &&
          candidate.closest('.content-inner')
        ) {
          seen.add(candidate);
          nodes.push(candidate);
        }
      };
      if (node.matches('.content-inner .text-content')) {
        push(node);
      }
      Array.from(node.querySelectorAll('.content-inner .text-content')).forEach(push);
      return nodes;
    }

    function readLiveMessageTextContentValue(textContentNode) {
      if (!(textContentNode instanceof HTMLElement)) {
        return '';
      }
      const clone = textContentNode.cloneNode(true);
      if (!(clone instanceof HTMLElement)) {
        return stripTrailingTelegramMessageMetaText(textContentNode.textContent || '');
      }
      removeLiveMessageIgnoredNodes(clone);
      return stripTrailingTelegramMessageMetaText(clone.textContent || '');
    }

    function readLiveMessageText(node) {
      if (!(node instanceof HTMLElement)) {
        return '';
      }
      const textContentNodes = collectLiveMessageTextContentNodes(node);
      return normalizeWhitespace(
        textContentNodes
          .map((textContentNode) => readLiveMessageTextContentValue(textContentNode))
          .filter(Boolean)
          .join('\n')
      );
    }

    function readLiveMessageHtml(node) {
      if (!(node instanceof HTMLElement)) {
        return '';
      }
      const textContentNodes = collectLiveMessageTextContentNodes(node);
      return textContentNodes
        .map((textContentNode) => {
          const clone = textContentNode.cloneNode(true);
          if (!(clone instanceof HTMLElement)) {
            return textContentNode.innerHTML || '';
          }
          removeLiveMessageIgnoredNodes(clone);
          return clone.innerHTML || '';
        })
        .filter(Boolean)
        .join('\n');
    }

    function looksLikeMessageControlText(text) {
      if (!text) {
        return true;
      }
      const normalized = text.toLowerCase();
      if (normalized.length > 5000) {
        return true;
      }
      return /^(send|reply|forward|edit|delete|copy|select|more|搜索|发送|回复|转发|编辑|删除)$/.test(normalized);
    }

    function isLikelyLiveMessageNode(node) {
      if (!(node instanceof HTMLElement) || isKt4InjectedNode(node) || !isElementVisible(node)) {
        return false;
      }
      if (/^message-group[-_:]/i.test((node.getAttribute('id') || '').trim())) {
        return false;
      }
      if (
        node.closest(
          '.kt4-telegram-translation-preview-shell, [data-kt4-message-display-translation], [data-kt4-conversation-decoration], [data-kt4-edit-conversation-button]'
        )
      ) {
        return false;
      }
      if (
        node.matches('input, textarea, button, select, option, [contenteditable="true"], [contenteditable="plaintext-only"]')
      ) {
        return false;
      }
      const closestMessageItem = node.closest(
        '.Message.message-list-item, .message-list-item, [data-message-id], [data-mid], [data-msg-id]'
      );
      if (closestMessageItem instanceof HTMLElement && closestMessageItem !== node) {
        return false;
      }
      const nativeMessageId = readNativeMessageId(node);
      const nestedMessageItem = node.querySelector(
        '.Message.message-list-item, .message-list-item, [data-message-id], [data-mid], [data-msg-id]'
      );
      if (nestedMessageItem instanceof HTMLElement && nestedMessageItem !== node && !nativeMessageId) {
        return false;
      }
      const classSource = [
        node.className || '',
        node.getAttribute('role') || '',
        node.getAttribute('aria-label') || '',
        node.getAttribute('data-testid') || '',
        node.getAttribute('id') || ''
      ]
        .join(' ')
        .toLowerCase();
      if (!/message|bubble|msg|history/.test(classSource) && !nativeMessageId) {
        return false;
      }
      if (/composer|input|search|menu|header|footer|chatlist|sidebar|button|badge|reaction/.test(classSource)) {
        return false;
      }
      const text = readLiveMessageText(node);
      if (looksLikeMessageControlText(text)) {
        return false;
      }
      const rect = node.getBoundingClientRect();
      return rect.width >= 24 && rect.height >= 10;
    }

    function isLiveMessageMutationTarget(targetNode) {
      const node = targetNode instanceof HTMLElement
        ? targetNode
        : targetNode && targetNode.parentElement instanceof HTMLElement
          ? targetNode.parentElement
          : null;
      if (!(node instanceof HTMLElement) || isKt4InjectedNode(node)) {
        return false;
      }
      if (
        node.closest(
          '.kt4-telegram-translation-preview-shell, [data-kt4-message-display-translation], [data-kt4-conversation-decoration], [data-kt4-edit-conversation-button]'
        )
      ) {
        return false;
      }
      const messageNode = node.closest(
        '.Message, .message, .message-list-item, [data-message-id], [data-mid], [data-msg-id], [class*="message" i], [class*="bubble" i], [class*="msg" i]'
      );
      if (!(messageNode instanceof HTMLElement)) {
        return false;
      }
      return isLikelyLiveMessageNode(messageNode);
    }

    function collectLiveMessageCandidateNodes() {
      const selectors = [
        '[data-message-id]',
        '[data-mid]',
        '[data-msg-id]',
        '[id*="message"]',
        '.Message.message-list-item',
        '.message-list-item',
        '.Message',
        '.message',
        '.message-content',
        '.bubble',
        '[id][class*="Message"]',
        '[id][class*="message" i]',
        '[class*="message"][class*="own"]',
        '[class*="message"][class*="incoming"]',
        '[class*="message"][class*="outgoing"]'
      ];
      const candidates = [];
      const seen = new Set();
      for (const selector of selectors) {
        for (const candidate of Array.from(document.querySelectorAll(selector))) {
          if (!(candidate instanceof HTMLElement) || seen.has(candidate)) {
            continue;
          }
          seen.add(candidate);
          if (isLikelyLiveMessageNode(candidate)) {
            candidates.push(candidate);
          }
        }
      }
      return candidates.slice(-80);
    }

    function collectPendingOutgoingEchoCandidateNodes() {
      const selectors = [
        '.Message.message-list-item',
        '.message-list-item',
        '[id^="message-"].Message',
        '[id^="message-"][class*="message" i]',
        '[class*="message"][class*="own"]'
      ];
      const candidates = [];
      const seen = new Set();
      for (const selector of selectors) {
        for (const candidate of Array.from(document.querySelectorAll(selector))) {
          if (!(candidate instanceof HTMLElement) || seen.has(candidate)) {
            continue;
          }
          seen.add(candidate);
          const id = (candidate.getAttribute('id') || '').trim();
          if (/^message-group[-_:]/i.test(id) || /message-input|editable-message/i.test(id)) {
            continue;
          }
          if (!isElementVisible(candidate) || isKt4InjectedNode(candidate)) {
            continue;
          }
          if (
            candidate.closest(
              '.kt4-telegram-translation-preview-shell, [data-kt4-message-display-translation], [data-kt4-conversation-decoration], [data-kt4-edit-conversation-button]'
            )
          ) {
            continue;
          }
          const text = readLiveMessageText(candidate);
          if (looksLikeMessageControlText(text)) {
            continue;
          }
          const direction = inferLiveMessageDirection(candidate);
          const classSource = [
            candidate.className || '',
            candidate.getAttribute('aria-label') || '',
            candidate.getAttribute('data-testid') || ''
          ].join(' ');
          if (direction !== 'outgoing' && !/\bown\b|outgoing|sent|self|is-out|is-own|message-out/i.test(classSource)) {
            continue;
          }
          candidates.push(candidate);
        }
      }
      return candidates.slice(-120);
    }

    function resolveLiveMessageConversationKey(sessionSnapshot) {
      if (sessionSnapshot && sessionSnapshot.conversationId) {
        return sessionSnapshot.conversationId;
      }
      return 'telegram-live:' + hashString(window.location.href || document.title || 'unknown');
    }

    function markMessageDisplayConversationOpenReuse(sessionSnapshot, options) {
      const conversationKey = resolveLiveMessageConversationKey(sessionSnapshot);
      if (!conversationKey || messageDisplayTranslationState.conversationKey === conversationKey) {
        return conversationKey;
      }
      messageDisplayTranslationState.conversationKey = conversationKey;
      messageDisplayTranslationState.conversationOpenReuseTriggerCount =
        (messageDisplayTranslationState.conversationOpenReuseTriggerCount || 0) + 1;
      messageDisplayTranslationState.lastConversationOpenReuseAt = new Date().toISOString();
      messageDisplayTranslationState.lastConversationOpenReuseKey = conversationKey;
      messageDisplayTranslationState.lastTriggerReason = 'conversation_open_reuse';
      messageDisplayTranslationState.lastConversationOpenReuseCandidateCount = 0;
      if (!(options && options.skipSchedule)) {
        scheduleMessageDisplayTranslationOverlay(120, 'conversation_open_reuse');
      }
      return conversationKey;
    }

    function resetLiveMessageObservationBaseline(conversationKey) {
      liveMessageObservationState.conversationKey = conversationKey;
      liveMessageObservationState.baselineUntil = Date.now() + 1800;
      liveMessageObservationState.baselineInitialized = false;
      liveMessageObservationState.baselineCount = 0;
      liveMessageObservationState.emittedCount = 0;
      liveMessageObservationState.fingerprints.clear();
      liveMessageObservationState.payloads.clear();
      liveMessageObservationState.deletedKeys.clear();
    }

    function inferLiveMessageDirection(node) {
      if (!(node instanceof HTMLElement)) {
        return 'incoming';
      }
      const datasetDirection = findClosestDatasetValue(node, ['direction']);
      if (datasetDirection === 'outgoing' || datasetDirection === 'incoming') {
        return datasetDirection;
      }
      const source = [
        node.className || '',
        node.getAttribute('aria-label') || '',
        node.getAttribute('data-testid') || ''
      ]
        .join(' ')
        .toLowerCase();
      if (/\bown\b|\bout\b|outgoing|sent|self|is-out|is-own|message-out/.test(source)) {
        return 'outgoing';
      }
      if (/incoming|message-in|\bin\b|peer/.test(source)) {
        return 'incoming';
      }
      const rect = node.getBoundingClientRect();
      if (rect.left > window.innerWidth * 0.42 && rect.right > window.innerWidth * 0.68) {
        return 'outgoing';
      }
      return 'incoming';
    }

    function isLikelyTemporaryTelegramMessageId(value) {
      const text = String(value || '').trim();
      return /\d+[.-]0{3,}\d+$/.test(text);
    }

    function shouldDeferTemporaryOutgoingMessagePayload(payload) {
      return !!(
        payload &&
        payload.direction === 'outgoing' &&
        isLikelyTemporaryTelegramMessageId(payload.messageId)
      );
    }

    function buildLiveMessagePayload(node, sessionSnapshot, options) {
      const text = readLiveMessageText(node);
      if (looksLikeMessageControlText(text)) {
        return undefined;
      }
      const deleted = isDeletedMessagePlaceholderText(text);
      const conversationId = resolveLiveMessageConversationKey(sessionSnapshot);
      const nativeMessageId = readNativeMessageId(node);
      const observedSentAt = readMessageSentAt(node);
      const sentAt = observedSentAt || new Date().toISOString();
      const direction = inferLiveMessageDirection(node);
      const sourceSignals = [
        'dom:message-candidate',
        nativeMessageId ? 'message-id:native' : 'message-id:fallback-hash',
        observedSentAt ? 'sent-at:observed' : 'sent-at:observed-now',
        'direction:' + direction
      ];
      if (deleted) {
        sourceSignals.push('message-state:deleted-placeholder');
      }
      const messageId = nativeMessageId || 'telegram-dom-' + hashString([
        conversationId,
        direction,
        observedSentAt || '',
        text
      ].join('|'));
      const conversationTitle =
        sessionSnapshot && sessionSnapshot.title
          ? sessionSnapshot.title
          : normalizeWhitespace(document.title || 'Telegram Conversation');
      const payload = {
        conversationId,
        messageId,
        direction,
        text,
        html: readLiveMessageHtml(node),
        sentAt,
        conversationTitle,
        confidence: nativeMessageId ? 0.72 : 0.58,
        sourceSignals,
        observedAt: new Date().toISOString(),
        deleted,
        deletedAt: deleted ? new Date().toISOString() : undefined,
        senderId: direction === 'outgoing'
          ? target.accountId
          : sessionSnapshot && sessionSnapshot.peerId
            ? sessionSnapshot.peerId
            : undefined
      };

      const pendingEcho =
        (options && options.skipPendingEchoResolution) || shouldDeferTemporaryOutgoingMessagePayload(payload)
          ? null
          : resolvePendingOutgoingSentEcho(payload, {
              allowUnconfirmedDirection: options && options.allowUnconfirmedPendingEchoDirection,
              consume: !(options && options.peekPendingEchoResolution)
            });
      if (pendingEcho) {
        applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, text);
      }

      return payload;
    }

    function buildLiveMessageFingerprint(payload) {
      return [
        payload.conversationId,
        payload.messageId,
        payload.direction,
        hashString(payload.text || '')
      ].join(':');
    }

    function buildLiveMessageRecordKey(payload) {
      if (!payload || !payload.conversationId || !payload.messageId) {
        return '';
      }
      return payload.conversationId + ':' + payload.messageId;
    }

    function isPendingOutgoingEchoPayload(payload) {
      return !!(
        payload &&
        payload.direction === 'outgoing' &&
        payload.clientMessageId &&
        Array.isArray(payload.sourceSignals) &&
        payload.sourceSignals.includes('outgoing-prepare:pending-echo-match')
      );
    }

    function rememberLiveMessageFingerprint(fingerprint) {
      if (!fingerprint) {
        return;
      }
      liveMessageObservationState.fingerprints.add(fingerprint);
      if (liveMessageObservationState.fingerprints.size > 1000) {
        liveMessageObservationState.fingerprints.clear();
        liveMessageObservationState.fingerprints.add(fingerprint);
      }
    }

    function rememberLiveMessagePayload(payload) {
      const key = buildLiveMessageRecordKey(payload);
      if (!key || payload.deleted === true) {
        return;
      }
      liveMessageObservationState.payloads.set(key, {
        conversationId: payload.conversationId,
        messageId: payload.messageId,
        direction: payload.direction,
        text: payload.text,
        html: payload.html,
        sentAt: payload.sentAt,
        conversationTitle: payload.conversationTitle,
        senderId: payload.senderId,
        clientMessageId: payload.clientMessageId,
        sourceSignals: Array.isArray(payload.sourceSignals) ? payload.sourceSignals.slice(0, 12) : []
      });
      if (liveMessageObservationState.payloads.size > 1000) {
        const firstKey = liveMessageObservationState.payloads.keys().next().value;
        if (firstKey) {
          liveMessageObservationState.payloads.delete(firstKey);
        }
      }
    }

    function hasLiveMessageRecordInDom(key) {
      if (!key) {
        return false;
      }
      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      for (const node of collectLiveMessageCandidateNodes()) {
        const payload = buildLiveMessagePayload(node, sessionSnapshot);
        if (payload && buildLiveMessageRecordKey(payload) === key) {
          return true;
        }
      }
      return false;
    }

    function emitLiveMessageObservationPayload(payload, options) {
      if (!payload) {
        return false;
      }
      const fingerprint = buildLiveMessageFingerprint(payload);
      const hasFingerprint = liveMessageObservationState.fingerprints.has(fingerprint);
      const allowExistingFingerprint =
        options && options.allowExistingFingerprint && (isPendingOutgoingEchoPayload(payload) || payload.deleted === true);
      if (hasFingerprint && !allowExistingFingerprint) {
        return false;
      }
      rememberLiveMessageFingerprint(fingerprint);
      rememberLiveMessagePayload(payload);
      liveMessageObservationState.emittedCount += 1;
      void emitRuntimeSignal('message_observed', payload).then(() => {
        if (payload.deleted !== true) {
          scheduleMessageDisplayTranslationAfterObservation(payload);
        }
      });
      return true;
    }

    function scheduleLiveMessageDeletedObservation(payload) {
      if (!payload || !liveMessageObservationState.baselineInitialized) {
        return;
      }
      const key = buildLiveMessageRecordKey(payload);
      const recorded = key ? liveMessageObservationState.payloads.get(key) : null;
      if (!key || !recorded || liveMessageObservationState.deletedKeys.has(key)) {
        return;
      }
      if (recorded.direction !== 'outgoing' && payload.direction !== 'outgoing') {
        return;
      }
      liveMessageObservationState.deletedKeys.add(key);
      window.setTimeout(() => {
        if (hasLiveMessageRecordInDom(key)) {
          liveMessageObservationState.deletedKeys.delete(key);
          return;
        }
        const deletedAt = new Date().toISOString();
        const sourceSignals = Array.isArray(recorded.sourceSignals) ? recorded.sourceSignals.slice(0, 12) : [];
        pushUniqueSignal(sourceSignals, 'message-state:deleted-dom-removal');
        emitLiveMessageObservationPayload({
          ...recorded,
          text: recorded.text || payload.text || 'message deleted',
          html: recorded.html || payload.html,
          sentAt: recorded.sentAt || payload.sentAt || deletedAt,
          deleted: true,
          deletedAt,
          sourceSignals
        }, { allowExistingFingerprint: true });
      }, 650);
    }

    function collectRemovedLiveMessageCandidateNodes(node) {
      if (!(node instanceof HTMLElement) || isKt4InjectedNode(node)) {
        return [];
      }
      const candidates = [];
      const seen = new Set();
      const push = (candidate) => {
        if (!(candidate instanceof HTMLElement) || seen.has(candidate) || isKt4InjectedNode(candidate)) {
          return;
        }
        const text = readLiveMessageText(candidate);
        if (looksLikeMessageControlText(text)) {
          return;
        }
        if (
          readNativeMessageId(candidate) ||
          candidate.matches('.Message.message-list-item, .message-list-item, [data-message-id], [data-mid], [data-msg-id]') ||
          candidate.querySelector('[data-message-id], [data-mid], [data-msg-id], .content-inner .text-content')
        ) {
          seen.add(candidate);
          candidates.push(candidate);
        }
      };
      push(node);
      Array.from(node.querySelectorAll('.Message.message-list-item, .message-list-item, [data-message-id], [data-mid], [data-msg-id]')).forEach(push);
      return candidates.slice(-12);
    }

    function scheduleRemovedLiveMessageDeletedObservations(removedNode) {
      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      for (const node of collectRemovedLiveMessageCandidateNodes(removedNode)) {
        const payload = buildLiveMessagePayload(node, sessionSnapshot, {
          skipPendingEchoResolution: true
        });
        if (!payload) {
          continue;
        }
        scheduleLiveMessageDeletedObservation(payload);
      }
    }

    function runPendingOutgoingSentEchoScan() {
      if (!countPendingOutgoingSentEchoes()) {
        return;
      }
      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      const conversationKey = resolveLiveMessageConversationKey(sessionSnapshot);
      if (liveMessageObservationState.conversationKey !== conversationKey) {
        resetLiveMessageObservationBaseline(conversationKey);
        markMessageDisplayConversationOpenReuse(sessionSnapshot);
      }

      const candidates = collectPendingOutgoingEchoCandidateNodes();
      let matchedCount = 0;
      const scanSamples = [];
      for (const node of candidates) {
        const payload = buildLiveMessagePayload(node, sessionSnapshot, {
          skipPendingEchoResolution: true
        });
        if (!payload) {
          continue;
        }
        if (shouldDeferTemporaryOutgoingMessagePayload(payload)) {
          continue;
        }
        if (scanSamples.length < 6) {
          scanSamples.push({
            messageId: payload.messageId,
            direction: payload.direction,
            text: truncateString(payload.text || '', 120)
          });
        }
        const pendingEcho = resolvePendingOutgoingSentEcho(payload, {
          allowUnconfirmedDirection: true
        });
        if (!pendingEcho) {
          continue;
        }
        applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, payload.text);
        if (emitLiveMessageObservationPayload(payload, { allowExistingFingerprint: true })) {
          matchedCount += 1;
        }
      }

      liveMessageObservationState.pendingEchoScanCount =
        (liveMessageObservationState.pendingEchoScanCount || 0) + 1;
      liveMessageObservationState.lastPendingEchoScanAt = new Date().toISOString();
      liveMessageObservationState.lastPendingEchoScanCandidates = candidates.length;
      liveMessageObservationState.lastPendingEchoScanMatches = matchedCount;
      liveMessageObservationState.lastPendingEchoScanSamples = scanSamples;
      publishOutgoingSendDiagnostics(matchedCount ? 'pending_echo_scan_matched' : 'pending_echo_scan');
    }

    function schedulePendingOutgoingSentEchoScan(delayMs) {
      const delay = typeof delayMs === 'number' && delayMs > 0 ? delayMs : 0;
      window.setTimeout(runPendingOutgoingSentEchoScan, delay);
    }

    function runLiveMessageObservation() {
      liveMessageObservationState.scheduled = false;
      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      const conversationKey = resolveLiveMessageConversationKey(sessionSnapshot);
      if (liveMessageObservationState.conversationKey !== conversationKey) {
        resetLiveMessageObservationBaseline(conversationKey);
        markMessageDisplayConversationOpenReuse(sessionSnapshot);
      }

      const candidates = collectLiveMessageCandidateNodes();
      const nowMs = Date.now();
      const shouldSeedLateInitialBatch =
        !liveMessageObservationState.baselineInitialized &&
        liveMessageObservationState.baselineCount === 0 &&
        nowMs >= liveMessageObservationState.baselineUntil &&
        candidates.length > 4;
      const shouldSeedBaseline =
        !liveMessageObservationState.baselineInitialized &&
        (nowMs < liveMessageObservationState.baselineUntil || shouldSeedLateInitialBatch);
      for (const node of candidates) {
        const payload = buildLiveMessagePayload(node, sessionSnapshot);
        if (!payload) {
          continue;
        }
        if (shouldDeferTemporaryOutgoingMessagePayload(payload)) {
          continue;
        }
        const fingerprint = buildLiveMessageFingerprint(payload);
        const isPendingOutgoingEcho = isPendingOutgoingEchoPayload(payload);
        const hasFingerprint = liveMessageObservationState.fingerprints.has(fingerprint);
        if (hasFingerprint && !isPendingOutgoingEcho) {
          continue;
        }
        if (shouldSeedBaseline && !isPendingOutgoingEcho) {
          rememberLiveMessageFingerprint(fingerprint);
          rememberLiveMessagePayload(payload);
          liveMessageObservationState.baselineCount += 1;
          continue;
        }
        emitLiveMessageObservationPayload(payload, { allowExistingFingerprint: true });
      }
      if (
        !liveMessageObservationState.baselineInitialized &&
        (nowMs >= liveMessageObservationState.baselineUntil || shouldSeedLateInitialBatch)
      ) {
        liveMessageObservationState.baselineInitialized = true;
      }
    }

    function scheduleLiveMessageObservation() {
      if (liveMessageObservationState.scheduled) {
        return;
      }
      liveMessageObservationState.scheduled = true;
      window.setTimeout(runLiveMessageObservation, 120);
    }

    function isMessageNodeNearViewport(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      const rect = node.getBoundingClientRect();
      const viewportHeight = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
      const viewportWidth = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
      if (rect.width < 24 || rect.height < 10) {
        return false;
      }
      return rect.bottom >= -160 && rect.top <= viewportHeight + 160 && rect.right >= 0 && rect.left <= viewportWidth;
    }

    function findMessageDisplayTranslationSlot(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      const bubbleContent = findTelegramBubbleContentForMessage(node);
      const scope = bubbleContent instanceof HTMLElement ? bubbleContent : node;
      const children = Array.from(scope.children);
      for (const child of children) {
        if (
          child instanceof HTMLElement &&
          child.dataset.kt4MessageDisplayTranslation === 'true'
        ) {
          return child;
        }
      }
      const nested = scope.querySelector(':scope > .kt4-telegram-message-display-translation[data-kt4-message-display-translation="true"]');
      return nested instanceof HTMLElement ? nested : null;
    }

    function findTelegramBubbleContentForMessage(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      if (
        node.classList.contains('bubble-content') &&
        !node.matches('[data-kt4-message-display-translation="true"]')
      ) {
        return node;
      }
      const closestBubbleContent = node.closest('.bubble-content');
      if (closestBubbleContent instanceof HTMLElement) {
        return closestBubbleContent;
      }
      const closestMessageContentWrapper = node.closest('.message-content-wrapper');
      if (closestMessageContentWrapper instanceof HTMLElement) {
        return closestMessageContentWrapper;
      }
      const nestedBubbleContent = node.querySelector(':scope .bubble-content');
      if (nestedBubbleContent instanceof HTMLElement) {
        return nestedBubbleContent;
      }
      const nestedMessageContentWrapper = node.querySelector(':scope .message-content-wrapper');
      if (nestedMessageContentWrapper instanceof HTMLElement) {
        return nestedMessageContentWrapper;
      }
      const wrapper = node.closest('.bubble-content-wrapper');
      const wrapperBubbleContent = wrapper && wrapper.querySelector(':scope > .bubble-content');
      return wrapperBubbleContent instanceof HTMLElement ? wrapperBubbleContent : null;
    }

    function findTelegramMessageContentWrapperForMessage(node, bubbleContent) {
      if (bubbleContent instanceof HTMLElement && bubbleContent.classList.contains('message-content-wrapper')) {
        return bubbleContent;
      }
      if (node instanceof HTMLElement) {
        const closestWrapper = node.closest('.message-content-wrapper');
        if (closestWrapper instanceof HTMLElement) {
          return closestWrapper;
        }
      }
      if (bubbleContent instanceof HTMLElement) {
        const bubbleWrapper = bubbleContent.closest('.message-content-wrapper');
        if (bubbleWrapper instanceof HTMLElement) {
          return bubbleWrapper;
        }
        const nestedWrapper = bubbleContent.querySelector(':scope .message-content-wrapper');
        if (nestedWrapper instanceof HTMLElement) {
          return nestedWrapper;
        }
      }
      return null;
    }

    function isKt4MessageDisplaySlot(node) {
      return !!(
        node instanceof HTMLElement &&
        node.dataset.kt4MessageDisplayTranslation === 'true'
      );
    }

    function findTelegramNativeMessageNode(node, bubbleContent) {
      const scope = bubbleContent instanceof HTMLElement ? bubbleContent : findTelegramBubbleContentForMessage(node);
      if (!(scope instanceof HTMLElement)) {
        return node instanceof HTMLElement && node.classList.contains('message') && !isKt4MessageDisplaySlot(node)
          ? node
          : null;
      }
      if (
        node instanceof HTMLElement &&
        (node.classList.contains('message') || node.classList.contains('message-content')) &&
        !isKt4MessageDisplaySlot(node) &&
        (node.closest('.bubble-content') === scope || node.closest('.message-content-wrapper') === scope)
      ) {
        return node;
      }
      const directMessages = Array.from(scope.children).filter((child) => (
        child instanceof HTMLElement &&
        (child.classList.contains('message') || child.classList.contains('message-content')) &&
        !isKt4MessageDisplaySlot(child)
      ));
      const containingMessage = directMessages.find((child) => child.contains(node) || node.contains(child));
      return containingMessage || directMessages[0] || null;
    }

    function findTelegramBubbleTailForMessage(node, bubbleContent) {
      const scope = bubbleContent instanceof HTMLElement ? bubbleContent : findTelegramBubbleContentForMessage(node);
      if (!(scope instanceof HTMLElement)) {
        return null;
      }
      const isOriginalTail = (candidate) => (
        candidate instanceof SVGElement &&
        candidate.dataset.kt4MessageDisplayTail !== 'true' &&
        !candidate.closest('.kt4-telegram-message-display-translation') &&
        (
          candidate.classList.contains('svg-appendix') ||
          candidate.classList.contains('bubble-tail')
        )
      );
      const directTail = Array.from(scope.children).find(isOriginalTail);
      if (directTail instanceof SVGElement) {
        return directTail;
      }
      const nativeMessage = findTelegramNativeMessageNode(node, scope);
      if (nativeMessage instanceof HTMLElement) {
        const nativeTail = Array.from(nativeMessage.querySelectorAll('svg.svg-appendix, svg.bubble-tail')).find(isOriginalTail);
        if (nativeTail instanceof SVGElement) {
          return nativeTail;
        }
      }
      const scopedTail = Array.from(scope.querySelectorAll('svg.svg-appendix, svg.bubble-tail')).find(isOriginalTail);
      return scopedTail instanceof SVGElement ? scopedTail : null;
    }

    function hideTelegramOriginalBubbleTail(tail) {
      if (!(tail instanceof SVGElement)) {
        return;
      }
      if (tail.dataset.kt4OriginalDisplay === undefined) {
        tail.dataset.kt4OriginalDisplay = tail.style.display || '';
      }
      tail.dataset.kt4MessageDisplayOriginalTailHidden = 'true';
      tail.style.display = 'none';
    }

    function restoreTelegramOriginalBubbleTail(tail) {
      if (!(tail instanceof SVGElement)) {
        return;
      }
      if (tail.dataset.kt4OriginalDisplay !== undefined) {
        if (tail.dataset.kt4OriginalDisplay) {
          tail.style.display = tail.dataset.kt4OriginalDisplay;
        } else {
          tail.style.removeProperty('display');
        }
        delete tail.dataset.kt4OriginalDisplay;
      } else if (tail.dataset.kt4MessageDisplayOriginalTailHidden === 'true') {
        tail.style.removeProperty('display');
      }
      delete tail.dataset.kt4MessageDisplayOriginalTailHidden;
    }

    function createFallbackTelegramMessageDisplayTail(direction) {
      const tail = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      tail.setAttribute('width', '9');
      tail.setAttribute('height', '20');
      tail.setAttribute('viewBox', '0 0 9 20');
      const path = direction === 'incoming'
        ? 'M6 17H0V0c.193 2.84.876 5.767 2.05 8.782.904 2.325 2.446 4.485 4.625 6.48A1 1 0 016 17z'
        : 'M3 17h6V0c-.193 2.84-.876 5.767-2.05 8.782-.904 2.325-2.446 4.485-4.625 6.48A1 1 0 003 17z';
      tail.innerHTML = '<defs><filter x="-50%" y="-14.7%" width="200%" height="141.2%" filterUnits="objectBoundingBox" id="kt4MessageAppendix"><feOffset dy="1" in="SourceAlpha" result="shadowOffsetOuter1"></feOffset><feGaussianBlur stdDeviation="1" in="shadowOffsetOuter1" result="shadowBlurOuter1"></feGaussianBlur><feColorMatrix values="0 0 0 0 0.0621962482 0 0 0 0 0.138574144 0 0 0 0 0.185037364 0 0 0 0.15 0" in="shadowBlurOuter1"></feColorMatrix></filter></defs><g fill="none" fill-rule="evenodd"><path d="' + path + '" fill="#000" filter="url(#kt4MessageAppendix)"></path><path d="' + path + '" fill="#00CC5E" class="corner"></path></g>';
      tail.classList.add('svg-appendix');
      return tail;
    }

    function paintTelegramMessageDisplayTail(tail) {
      if (!(tail instanceof SVGElement)) {
        return;
      }
      const cornerNodes = Array.from(tail.querySelectorAll('.corner'));
      const paintTargets = cornerNodes.length > 0
        ? cornerNodes
        : Array.from(tail.querySelectorAll('path, polygon, rect, g'));
      paintTargets.forEach((child) => {
        if (child instanceof SVGElement) {
          child.style.fill = 'rgb(0, 204, 94)';
          child.setAttribute('fill', 'rgb(0, 204, 94)');
        }
      });
    }

    function syncTelegramMessageDisplayTailMetrics(slot, originalTail) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const rect = originalTail instanceof SVGElement ? originalTail.getBoundingClientRect() : null;
      const attrWidth = originalTail instanceof SVGElement ? Number.parseFloat(originalTail.getAttribute('width') || '') : Number.NaN;
      const attrHeight = originalTail instanceof SVGElement ? Number.parseFloat(originalTail.getAttribute('height') || '') : Number.NaN;
      const width = rect && rect.width >= 4 ? rect.width : attrWidth;
      const height = rect && rect.height >= 8 ? rect.height : attrHeight;
      if (Number.isFinite(width) && width >= 4) {
        const roundedWidth = Math.ceil(width);
        const visibleOverhang = Math.min(3, Math.max(1, Math.floor(roundedWidth / 2)));
        slot.style.setProperty('--kt4-message-display-tail-width', roundedWidth + 'px');
        slot.style.setProperty('--kt4-message-display-tail-offset', '-' + Math.max(1, roundedWidth - visibleOverhang) + 'px');
      }
      if (Number.isFinite(height) && height >= 8) {
        slot.style.setProperty('--kt4-message-display-tail-height', Math.ceil(height) + 'px');
      }
    }

    function removeTelegramMessageDisplayTail(slot, bubbleContent) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const wrapper = findTelegramMessageContentWrapperForMessage(slot, bubbleContent);
      const containers = [wrapper, slot, slot.parentElement]
        .filter((candidate, index, list) => (
          candidate instanceof HTMLElement &&
          list.indexOf(candidate) === index
        ));
      containers.forEach((container) => {
        Array.from(container.querySelectorAll(':scope > [data-kt4-message-display-tail="true"]')).forEach((injectedTail) => {
          if (injectedTail instanceof Element) {
            injectedTail.remove();
          }
        });
      });
      if (wrapper instanceof HTMLElement) {
        deleteElementDatasetValue(wrapper, 'kt4MessageDisplayActive');
        deleteElementDatasetValue(wrapper, 'kt4MessageDisplayDirection');
      }
    }

    function ensureTelegramMessageDisplayTail(slot, originalTail, active, bubbleContent) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      const wrapper = findTelegramMessageContentWrapperForMessage(slot, bubbleContent);
      if (!active) {
        removeTelegramMessageDisplayTail(slot, bubbleContent);
        restoreTelegramOriginalBubbleTail(originalTail);
        return null;
      }
      const container = wrapper instanceof HTMLElement ? wrapper : slot;
      syncTelegramMessageDisplayTailMetrics(container, originalTail);
      if (originalTail instanceof SVGElement) {
        hideTelegramOriginalBubbleTail(originalTail);
      }
      let injectedTail = container.querySelector(':scope > [data-kt4-message-display-tail="true"]');
      if (!(injectedTail instanceof SVGElement)) {
        removeTelegramMessageDisplayTail(slot, bubbleContent);
        const direction = slot.dataset.kt4Direction === 'incoming' ? 'incoming' : 'outgoing';
        injectedTail = originalTail instanceof SVGElement
          ? originalTail.cloneNode(true)
          : createFallbackTelegramMessageDisplayTail(direction);
        container.appendChild(injectedTail);
      }
      if (wrapper instanceof HTMLElement) {
        setElementDatasetValue(wrapper, 'kt4MessageDisplayActive', 'true');
        if (slot.dataset.kt4Direction === 'incoming' || slot.dataset.kt4Direction === 'outgoing') {
          setElementDatasetValue(wrapper, 'kt4MessageDisplayDirection', slot.dataset.kt4Direction);
        }
      }
      injectedTail.removeAttribute('id');
      injectedTail.removeAttribute('style');
      delete injectedTail.dataset.kt4OriginalDisplay;
      delete injectedTail.dataset.kt4MessageDisplayOriginalTailHidden;
      injectedTail.dataset.kt4MessageDisplayTail = 'true';
      injectedTail.dataset.kt4Direction = slot.dataset.kt4Direction === 'incoming' ? 'incoming' : 'outgoing';
      injectedTail.setAttribute('aria-hidden', 'true');
      injectedTail.setAttribute('focusable', 'false');
      injectedTail.classList.add('kt4-message-display-tail');
      paintTelegramMessageDisplayTail(injectedTail);
      return injectedTail;
    }

    function setMessageDisplayBubbleActive(slot, active) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const bubbleContent = slot.parentElement instanceof HTMLElement &&
        (
          slot.parentElement.classList.contains('bubble-content') ||
          slot.parentElement.classList.contains('message-content-wrapper')
        )
        ? slot.parentElement
        : null;
      if (!(bubbleContent instanceof HTMLElement)) {
        return;
      }
      const tail = findTelegramBubbleTailForMessage(slot, bubbleContent);
      if (active) {
        setElementDatasetValue(bubbleContent, 'kt4MessageDisplayActive', 'true');
        if (slot.dataset.kt4Direction === 'incoming' || slot.dataset.kt4Direction === 'outgoing') {
          setElementDatasetValue(bubbleContent, 'kt4MessageDisplayDirection', slot.dataset.kt4Direction);
        }
        ensureTelegramMessageDisplayTail(slot, tail, true, bubbleContent);
        return;
      }

      deleteElementDatasetValue(bubbleContent, 'kt4MessageDisplayActive');
      deleteElementDatasetValue(bubbleContent, 'kt4MessageDisplayDirection');
      ensureTelegramMessageDisplayTail(slot, tail, false, bubbleContent);
    }

    function normalizeMessageDisplayText(value) {
      return normalizeWhitespace(
        String(value == null ? '' : value)
          .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
          .replace(/\u00a0/g, ' ')
      );
    }

    function hasEffectiveMessageDisplayText(value) {
      return Boolean(normalizeMessageDisplayText(value));
    }

    function pruneMessageDisplayTranslationSuppressedFingerprints(nowMs) {
      const now = Number.isFinite(nowMs) ? nowMs : Date.now();
      for (const [fingerprint, entry] of messageDisplayTranslationSuppressedFingerprints.entries()) {
        const recordedAt = entry && typeof entry.recordedAt === 'number' ? entry.recordedAt : 0;
        if (!recordedAt || now - recordedAt > 5 * 60 * 1000) {
          messageDisplayTranslationSuppressedFingerprints.delete(fingerprint);
        }
      }
    }

    function rememberMessageDisplayTranslationSuppressed(fingerprint, reasonCode, nowMs) {
      if (!fingerprint) {
        return;
      }
      const now = Number.isFinite(nowMs) ? nowMs : Date.now();
      pruneMessageDisplayTranslationSuppressedFingerprints(now);
      messageDisplayTranslationSuppressedFingerprints.set(fingerprint, {
        recordedAt: now,
        reasonCode: normalizeMessageDisplayText(reasonCode || 'skipped')
      });
    }

    function isMessageDisplayTranslationSuppressed(fingerprint, nowMs) {
      if (!fingerprint) {
        return false;
      }
      pruneMessageDisplayTranslationSuppressedFingerprints(nowMs);
      return messageDisplayTranslationSuppressedFingerprints.has(fingerprint);
    }

    function removeMessageDisplayTranslationSlot(slot, reasonCode) {
      if (!(slot instanceof HTMLElement)) {
        return false;
      }
      setMessageDisplayBubbleActive(slot, false);
      slot.remove();
      if (reasonCode === 'empty_ready') {
        messageDisplayTranslationState.emptyReadySuppressedCount =
          (messageDisplayTranslationState.emptyReadySuppressedCount || 0) + 1;
      } else if (reasonCode === 'skipped') {
        messageDisplayTranslationState.skippedRemovedCount =
          (messageDisplayTranslationState.skippedRemovedCount || 0) + 1;
      }
      return true;
    }

    function updateMessageDisplayTranslationDiagnostics() {
      let visibleCount = 0;
      let hiddenCount = 0;
      let blankVisibleCount = 0;
      document.querySelectorAll('.kt4-telegram-message-display-translation[data-kt4-message-display-translation="true"]').forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }
        const rect = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        const textNode = node.querySelector('[data-kt4-message-display-text="true"]');
        const text = normalizeMessageDisplayText(textNode ? textNode.textContent : node.textContent);
        const visible = !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
        if (visible) {
          visibleCount += 1;
          if (!text) {
            blankVisibleCount += 1;
          }
        } else {
          hiddenCount += 1;
        }
      });
      messageDisplayTranslationState.visibleTranslationCount = visibleCount;
      messageDisplayTranslationState.hiddenTranslationCount = hiddenCount;
      messageDisplayTranslationState.blankVisibleCount = blankVisibleCount;
    }

    function setElementDatasetValue(element, key, value) {
      if (!(element instanceof HTMLElement) || !key) {
        return false;
      }
      const nextValue = String(value);
      if (element.dataset[key] === nextValue) {
        return false;
      }
      element.dataset[key] = nextValue;
      return true;
    }

    function deleteElementDatasetValue(element, key) {
      if (!(element instanceof HTMLElement) || !key || element.dataset[key] === undefined) {
        return false;
      }
      delete element.dataset[key];
      return true;
    }

    function setElementTextContent(element, value) {
      if (!(element instanceof HTMLElement)) {
        return false;
      }
      const nextValue = typeof value === 'string' ? value : '';
      if (element.textContent === nextValue) {
        return false;
      }
      element.textContent = nextValue;
      return true;
    }

    function normalizeTelegramMessageDisplayProviderKey(provider) {
      return normalizeWhitespace(provider).toLocaleLowerCase();
    }

    function escapeTelegramMessageDisplayProviderLabel(value) {
      return normalizeWhitespace(value).replace(/[&<>"']/g, (char) => {
        if (char === '&') {
          return '&amp;';
        }
        if (char === '<') {
          return '&lt;';
        }
        if (char === '>') {
          return '&gt;';
        }
        if (char === '"') {
          return '&quot;';
        }
        return '&#39;';
      });
    }

    function buildTelegramMessageDisplayProviderBadgeMarkup(descriptor) {
      if (!descriptor || !descriptor.kind) {
        return '';
      }
      if (descriptor.kind === 'google') {
        return '<svg viewBox="0 0 1024 1024" aria-hidden="true" focusable="false"><path d="M853.333333 213.333333h-389.12L426.666667 85.333333H170.666667a85.589333 85.589333 0 0 0-85.333334 85.333334v554.666666a85.589333 85.589333 0 0 0 85.333334 85.333334h298.666666l42.666667 128h341.333333a85.589333 85.589333 0 0 0 85.333334-85.333334V298.666667a85.589333 85.589333 0 0 0-85.333334-85.333334zM305.92 622.506667a174.506667 174.506667 0 0 1 0-349.013334 168.490667 168.490667 0 0 1 116.906667 45.653334l2.986666 2.56-52.48 50.346666-2.56-2.133333a92.672 92.672 0 0 0-64.853333-25.173333 103.253333 103.253333 0 0 0 0 206.506666 87.424 87.424 0 0 0 90.453333-62.293333H302.08V422.826667h168.533333l0.426667 2.986666a133.973333 133.973333 0 0 1 2.133333 26.026667 161.749333 161.749333 0 0 1-167.253333 170.666667z m257.28-72.96a425.898667 425.898667 0 0 0 50.773333 72.533333l-23.04 22.613333-27.733333-95.146666z m32.853333-32.426667h-42.24l-13.226666-44.373333h170.24a327.722667 327.722667 0 0 1-66.56 116.906666 391.722667 391.722667 0 0 1-48.213334-72.533333zM896 853.333333a42.666667 42.666667 0 0 1-42.666667 42.666667h-298.666666l85.333333-85.333333-34.56-118.186667 39.253333-39.253333L759.04 768l31.146667-31.146667-115.626667-114.346666a372.522667 372.522667 0 0 0 81.92-149.76H810.666667v-44.373334h-155.306667V384h-44.373333v44.373333h-83.626667L477.013333 256H853.333333a42.666667 42.666667 0 0 1 42.666667 42.666667z"></path></svg>';
      }
      if (descriptor.kind === 'ai') {
        return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="15" ry="15"></rect><text x="32" y="45" font-family="Arial" font-size="38" text-anchor="middle">AI</text></svg>';
      }
      return '<span data-kt4-message-display-provider-text="true">' + escapeTelegramMessageDisplayProviderLabel(descriptor.label) + '</span>';
    }

    function buildTelegramMessageDisplayAIMarkup() {
      return '<svg width="18" height="18" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" rx="15" ry="15" fill="transparent"></rect><text x="32" y="45" font-family="Arial" font-size="34" text-anchor="middle" fill="currentColor">AI</text></svg>';
    }

    function resolveTelegramMessageDisplayProviderDescriptor(provider) {
      const normalized = normalizeTelegramMessageDisplayProviderKey(provider);
      if (!normalized || normalized === 'archive-source') {
        return null;
      }
      if (normalized.includes('google')) {
        return {
          key: normalized,
          kind: 'google',
          title: 'Google',
          label: 'G'
        };
      }
      if (
        normalized === 'ai' ||
        normalized === 'ai-context' ||
        normalized.includes('ai-context') ||
        normalized.includes('openrouter') ||
        normalized.includes('grok') ||
        normalized.includes('openai') ||
        normalized.includes('gpt') ||
        normalized.includes('claude') ||
        normalized.includes('deepseek') ||
        normalized.includes('gemini') ||
        normalized.includes('qwen') ||
        normalized.includes('kimi') ||
        normalized.includes('doubao') ||
        normalized.includes('llm')
      ) {
        return {
          key: normalized,
          kind: 'ai',
          title: 'AI',
          label: 'AI'
        };
      }
      const compactLabel = normalizeWhitespace(provider).replace(/\s+/g, '');
      return {
        key: normalized,
        kind: 'generic',
        title: compactLabel || '翻译',
        label: (compactLabel || 'T').slice(0, 2).toLocaleUpperCase()
      };
    }

    function resolveTelegramAIAvailabilityTitle(availability) {
      if (!availability) {
        return '检测 AI 服务中…';
      }
      if (availability.available) {
        return 'AI 上下文重翻，点击使用上下文重新翻译';
      }
      if (availability.reasonCode === 'service_not_deployed') {
        return 'AI 服务未部署';
      }
      if (availability.reasonCode === 'placeholder_response') {
        return 'AI 服务仍是占位实现，暂不可用';
      }
      if (availability.reasonCode === 'timeout') {
        return 'AI 服务超时';
      }
      if (availability.reasonCode === 'network_error') {
        return 'AI 服务不可用';
      }
      if (availability.reasonCode === 'gateway_not_configured') {
        return 'AI 网关未配置';
      }
      return 'AI 上下文重翻不可用';
    }

    function getTelegramAIMessageDisplayRetranslateAvailability(force) {
      if (
        force &&
        !aiMessageDisplayRetranslateAvailabilityPromise &&
        bridge &&
        typeof bridge.requestAIMessageDisplayRetranslateAvailability === 'function'
      ) {
        aiMessageDisplayRetranslateAvailability = null;
      }
      if (
        !aiMessageDisplayRetranslateAvailability &&
        !aiMessageDisplayRetranslateAvailabilityPromise &&
        bridge &&
        typeof bridge.requestAIMessageDisplayRetranslateAvailability === 'function'
      ) {
        aiMessageDisplayRetranslateAvailabilityPromise = bridge.requestAIMessageDisplayRetranslateAvailability({
          force: force === true
        }).then((result) => {
          aiMessageDisplayRetranslateAvailability = result || {
            available: false,
            reasonCode: 'unknown',
            checkedAt: new Date().toISOString()
          };
          return aiMessageDisplayRetranslateAvailability;
        }).catch(() => {
          aiMessageDisplayRetranslateAvailability = {
            available: false,
            reasonCode: 'network_error',
            checkedAt: new Date().toISOString()
          };
          return aiMessageDisplayRetranslateAvailability;
        }).finally(() => {
          aiMessageDisplayRetranslateAvailabilityPromise = null;
          scheduleMessageDisplayTranslationOverlay(0, 'ai_availability_refresh');
        });
      }
      return aiMessageDisplayRetranslateAvailability;
    }

    async function resolveTelegramAIAvailabilityForAction() {
      const availability = getTelegramAIMessageDisplayRetranslateAvailability(true);
      if (availability) {
        return availability;
      }
      if (aiMessageDisplayRetranslateAvailabilityPromise) {
        return await aiMessageDisplayRetranslateAvailabilityPromise.catch(() => aiMessageDisplayRetranslateAvailability);
      }
      return aiMessageDisplayRetranslateAvailability;
    }

    function resolveTelegramAIRetranslateFailureText(error) {
      const message = normalizeWhitespace(error instanceof Error ? error.message : String(error || ''));
      if (!message) {
        return 'AI 重翻失败';
      }
      if (message.includes('runtime_controller_not_found')) {
        return '运行时桥接不可用';
      }
      if (message.includes('gateway_not_configured')) {
        return 'AI 网关未配置';
      }
      if (message.includes('translation_ai_context_timeout') || message.includes('translation_gateway_upstream_timeout') || message.includes('timeout')) {
        return 'AI 服务超时';
      }
      if (message.includes('translation_ai_context_unavailable') || message.includes('translation_gateway_upstream_unavailable')) {
        return 'AI 服务不可用';
      }
      if (message.includes('translation_ai_context_placeholder_response')) {
        return 'AI 服务仍是占位实现';
      }
      return 'AI 重翻失败';
    }

    function ensureTelegramMessageDisplayProviderBadge(slot, provider) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      const descriptor = resolveTelegramMessageDisplayProviderDescriptor(provider);
      let badge = slot.querySelector(':scope > [data-kt4-message-display-provider="true"]');
      if (!descriptor) {
        if (badge instanceof HTMLElement) {
          badge.remove();
        }
        return null;
      }
      if (!(badge instanceof HTMLElement)) {
        badge = document.createElement('div');
        badge.dataset.kt4MessageDisplayProvider = 'true';
        badge.setAttribute('role', 'button');
        badge.tabIndex = 0;
        badge.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          void requestTelegramMessageDisplayProviderRetranslate(slot);
        });
        badge.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          void requestTelegramMessageDisplayProviderRetranslate(slot);
        });
        slot.appendChild(badge);
      }
      badge.dataset.kt4ProviderKind = descriptor.kind;
      badge.dataset.kt4ProviderKey = descriptor.key;
      badge.title = '翻译通道：' + descriptor.title + '，点击重新翻译';
      badge.setAttribute('aria-label', '翻译通道：' + descriptor.title + '，点击重新翻译');
      const nextMarkup = buildTelegramMessageDisplayProviderBadgeMarkup(descriptor);
      if (badge.innerHTML !== nextMarkup) {
        badge.innerHTML = nextMarkup;
      }
      return badge;
    }

    async function requestTelegramMessageDisplayProviderRetranslate(slot) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      if (!bridge || typeof bridge.resolveMessageDisplayTranslations !== 'function') {
        return;
      }
      if (slot.dataset.kt4RetranslatePending === 'true') {
        return;
      }
      const root = resolveTelegramMessageDisplayRootNode(slot);
      if (!(root instanceof HTMLElement)) {
        return;
      }
      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      const payload = buildLiveMessagePayload(root, sessionSnapshot, {
        peekPendingEchoResolution: true,
        allowUnconfirmedPendingEchoDirection: true
      });
      if (!payload || !normalizeWhitespace(payload.conversationId || '')) {
        return;
      }
      const fingerprint = buildMessageDisplayTranslationFingerprint(payload, 'zh-CN');
      const badge = slot.querySelector(':scope > [data-kt4-message-display-provider="true"]');
      setTelegramMessageDisplayRetranslatePending(slot, true);
      if (badge instanceof HTMLElement) {
        badge.dataset.kt4RetranslatePending = 'true';
        badge.title = '重新翻译中…';
        badge.setAttribute('aria-label', '重新翻译中…');
      }
      try {
        const result = await bridge.resolveMessageDisplayTranslations({
          conversationId: payload.conversationId,
          targetLang: 'zh-CN',
          mode: 'translate',
          items: [{
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt,
            forceRefresh: true
          }]
        });
        applyMessageDisplayTranslationResults([{
          node: root,
          slot,
          payload,
          fingerprint,
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt,
            forceRefresh: true
          }
        }], result);
      } catch (error) {
        renderMessageDisplayTranslationSlot(slot, 'failed', '翻译失败', {
          fingerprint,
          requestedAt: Date.now(),
          reasonCode: 'request_failed',
          targetLang: 'zh-CN',
          direction: payload.direction,
          provider: normalizeWhitespace(slot.dataset.kt4Provider || '') || undefined
        });
        messageDisplayTranslationState.lastError = error instanceof Error ? error.message : String(error);
      } finally {
        setTelegramMessageDisplayRetranslatePending(slot, false);
        if (badge instanceof HTMLElement) {
          delete badge.dataset.kt4RetranslatePending;
        }
      }
    }

    function ensureMessageDisplayAiButton(slot, visible) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      let button = slot.querySelector(':scope > [data-kt4-message-display-ai-action="true"]');
      if (visible === false) {
        if (button instanceof HTMLElement) {
          button.remove();
        }
        return null;
      }
      if (!(button instanceof HTMLElement)) {
        button = document.createElement('div');
        button.dataset.kt4MessageDisplayAiAction = 'true';
        button.setAttribute('role', 'button');
        button.tabIndex = 0;
        button.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          void requestTelegramMessageDisplayRetranslate(slot);
        });
        button.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          void requestTelegramMessageDisplayRetranslate(slot);
        });
        slot.appendChild(button);
      }
      const availability = getTelegramAIMessageDisplayRetranslateAvailability();
      const serviceUnavailable = availability ? availability.available === false : false;
      if (serviceUnavailable) {
        button.dataset.kt4Disabled = 'true';
        button.tabIndex = -1;
        button.setAttribute('aria-disabled', 'true');
      } else {
        delete button.dataset.kt4Disabled;
        button.tabIndex = 0;
        button.setAttribute('aria-disabled', 'false');
      }
      const title = resolveTelegramAIAvailabilityTitle(availability);
      button.title = title;
      button.setAttribute('aria-label', title);
      const nextMarkup = buildTelegramMessageDisplayAIMarkup();
      if (button.innerHTML !== nextMarkup) {
        button.innerHTML = nextMarkup;
      }
      return button;
    }

    function ensureMessageDisplayTextNode(slot) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      let textNode = slot.querySelector(':scope > [data-kt4-message-display-text="true"]');
      if (!(textNode instanceof HTMLElement)) {
        textNode = document.createElement('span');
        textNode.dataset.kt4MessageDisplayText = 'true';
        textNode.dataset.kt4MessageDisplayText = 'true';
        slot.insertBefore(textNode, slot.firstChild);
      }
      ensureMessageDisplayAiButton(slot);
      return textNode;
    }

    function setTelegramMessageDisplayRetranslatePending(slot, pending) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const textNode = ensureMessageDisplayTextNode(slot);
      if (!(textNode instanceof HTMLElement)) {
        return;
      }
      if (pending) {
        setElementDatasetValue(slot, 'kt4RetranslatePending', 'true');
        setElementDatasetValue(slot, 'kt4State', 'retranslate-pending');
        const currentText = normalizeWhitespace(textNode.textContent || '');
        if (currentText && !slot.dataset.kt4RetranslateOriginalText) {
          setElementDatasetValue(slot, 'kt4RetranslateOriginalText', currentText);
        }
        setElementTextContent(textNode, '重新翻译中…');
        return;
      }
      const originalText = normalizeWhitespace(slot.dataset.kt4RetranslateOriginalText || '');
      if (originalText && normalizeWhitespace(textNode.textContent || '') === '重新翻译中…') {
        setElementTextContent(textNode, originalText);
      }
      deleteElementDatasetValue(slot, 'kt4RetranslatePending');
      deleteElementDatasetValue(slot, 'kt4RetranslateOriginalText');
      if (slot.dataset.kt4State === 'retranslate-pending') {
        deleteElementDatasetValue(slot, 'kt4State');
      }
    }

    function showTelegramMessageDisplayActionNotice(slot, message) {
      const text = normalizeWhitespace(message) || 'AI 上下文重翻不可用';
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      let notice = slot.querySelector(':scope > [data-kt4-message-display-notice="true"]');
      if (!(notice instanceof HTMLElement)) {
        notice = document.createElement('div');
        notice.dataset.kt4MessageDisplayNotice = 'true';
        notice.setAttribute('role', 'status');
        notice.setAttribute('aria-live', 'polite');
        slot.appendChild(notice);
      }
      setElementTextContent(notice, text);
      setElementDatasetValue(notice, 'kt4Visible', 'true');
      if (notice.__kt4NoticeTimer) {
        window.clearTimeout(notice.__kt4NoticeTimer);
      }
      notice.__kt4NoticeTimer = window.setTimeout(() => {
        if (notice instanceof HTMLElement) {
          deleteElementDatasetValue(notice, 'kt4Visible');
        }
      }, 1800);
    }

    async function requestTelegramMessageDisplayRetranslate(slot) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      if (!bridge || typeof bridge.requestAIMessageDisplayRetranslate !== 'function') {
        showTelegramMessageDisplayActionNotice(slot, '运行时桥接不可用');
        return;
      }
      if (slot.dataset.kt4RetranslatePending === 'true') {
        showTelegramMessageDisplayActionNotice(slot, '正在重新翻译…');
        return;
      }
      const badge = ensureMessageDisplayAiButton(slot, true);
      setTelegramMessageDisplayRetranslatePending(slot, true);
      showTelegramMessageDisplayActionNotice(slot, 'AI 正在重新翻译…');
      if (badge instanceof HTMLElement) {
        badge.dataset.kt4RetranslatePending = 'true';
        badge.title = 'AI 正在重新翻译…';
        badge.setAttribute('aria-label', 'AI 正在重新翻译…');
      }
      let root = null;
      let payload = null;
      let fingerprint = '';
      try {
        root = resolveTelegramMessageDisplayRootNode(slot);
        if (!(root instanceof HTMLElement)) {
          showTelegramMessageDisplayActionNotice(slot, '当前消息暂不可重翻');
          return;
        }
        const sessionSnapshot =
          buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
        payload = buildLiveMessagePayload(root, sessionSnapshot, {
          peekPendingEchoResolution: true,
          allowUnconfirmedPendingEchoDirection: true
        });
        if (!payload || !normalizeWhitespace(payload.conversationId || '')) {
          showTelegramMessageDisplayActionNotice(slot, '当前会话暂不可重翻');
          return;
        }
        const availability = await resolveTelegramAIAvailabilityForAction();
        if (availability && availability.available === false) {
          showTelegramMessageDisplayActionNotice(slot, resolveTelegramAIAvailabilityTitle(availability));
          return;
        }
        fingerprint = buildMessageDisplayTranslationFingerprint(payload, 'zh-CN');
        const result = await bridge.requestAIMessageDisplayRetranslate({
          conversationId: payload.conversationId,
          targetLang: 'zh-CN',
          mode: 'translate_with_context',
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt
          }
        });
        const currentProvider = normalizeWhitespace(slot.dataset.kt4Provider || '') || undefined;
        const normalizedItems = Array.isArray(result && result.items)
          ? result.items.map((item) => {
              if (!item) {
                return item;
              }
              if (item.status === 'ready') {
                return {
                  ...item,
                  provider: 'ai-context',
                  reasonCode: item.reasonCode || 'ai_message_display_retranslated'
                };
              }
              if (item.status === 'failed') {
                return {
                  ...item,
                  provider: currentProvider || item.provider
                };
              }
              return item;
            })
          : result && result.items;
        const hasAIReadyResult = Array.isArray(normalizedItems)
          ? normalizedItems.some((item) => item && item.status === 'ready')
          : false;
        applyMessageDisplayTranslationResults([{
          node: root,
          slot,
          payload,
          fingerprint,
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt,
            forceRefresh: true
          }
        }], {
          ...result,
          items: normalizedItems
        });
        if (hasAIReadyResult) {
          showTelegramMessageDisplayActionNotice(slot, 'AI 重翻完成');
        }
      } catch (error) {
        if (payload && fingerprint) {
          renderMessageDisplayTranslationSlot(slot, 'failed', resolveTelegramAIRetranslateFailureText(error), {
            fingerprint,
            requestedAt: Date.now(),
            reasonCode: 'request_failed',
            targetLang: 'zh-CN',
            direction: payload.direction,
            provider: normalizeWhitespace(slot.dataset.kt4Provider || '') || undefined
          });
        }
        showTelegramMessageDisplayActionNotice(slot, resolveTelegramAIRetranslateFailureText(error));
        messageDisplayTranslationState.lastError = error instanceof Error ? error.message : String(error);
      } finally {
        setTelegramMessageDisplayRetranslatePending(slot, false);
        if (badge instanceof HTMLElement) {
          delete badge.dataset.kt4RetranslatePending;
        }
      }
    }

    function syncMessageDisplaySlotWidth(slot, nativeMessage, bubbleContent) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const widthCandidates = [];
      if (bubbleContent instanceof HTMLElement) {
        const bubbleRect = bubbleContent.getBoundingClientRect();
        const bubbleComputedWidth = Number.parseFloat(window.getComputedStyle(bubbleContent).width || '');
        widthCandidates.push(bubbleRect.width, bubbleComputedWidth);
      }
      if (nativeMessage instanceof HTMLElement) {
        const nativeRect = nativeMessage.getBoundingClientRect();
        const nativeComputedWidth = Number.parseFloat(window.getComputedStyle(nativeMessage).width || '');
        widthCandidates.push(nativeRect.width, nativeComputedWidth);
      }
      const width = Math.max(...widthCandidates.filter((value) => Number.isFinite(value) && value >= 24));
      if (Number.isFinite(width) && width >= 24) {
        const nextWidth = Math.ceil(width) + 'px';
        if (slot.style.getPropertyValue('--kt4-message-display-width') !== nextWidth) {
          slot.style.setProperty('--kt4-message-display-width', nextWidth);
        }
      }
    }

    function syncMessageDisplaySlotWidthFromCurrentBubble(slot) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const bubbleContent = findTelegramBubbleContentForMessage(slot);
      const nativeMessage = findTelegramNativeMessageNode(slot, bubbleContent);
      syncMessageDisplaySlotWidth(slot, nativeMessage, bubbleContent);
    }

    function ensureMessageDisplayTranslationSlot(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      const bubbleContent = findTelegramBubbleContentForMessage(node);
      const nativeMessage = findTelegramNativeMessageNode(node, bubbleContent);
      const tail = findTelegramBubbleTailForMessage(node, bubbleContent);
      let slot = findMessageDisplayTranslationSlot(node);
      if (!(slot instanceof HTMLElement)) {
        slot = document.createElement('div');
        slot.className = 'message kt4-telegram-message-display-translation kt4-message-display';
        slot.dataset.kt4Owned = 'true';
        slot.dataset.kt4MessageDisplayTranslation = 'true';
        slot.setAttribute('aria-live', 'polite');
      }
      setElementDatasetValue(slot, 'kt4Owned', 'true');
      setElementDatasetValue(slot, 'kt4MessageDisplayTranslation', 'true');
      slot.classList.add('message', 'kt4-telegram-message-display-translation', 'kt4-message-display');
      ensureMessageDisplayTextNode(slot);

      const scope = bubbleContent instanceof HTMLElement ? bubbleContent : node;
      const cleanupScopes = [scope, node.closest('.Message.message-list-item'), node]
        .filter((candidate, index, list) => (
          candidate instanceof HTMLElement &&
          list.indexOf(candidate) === index
        ));
      cleanupScopes.forEach((cleanupScope) => {
        Array.from(cleanupScope.querySelectorAll('.kt4-telegram-message-display-translation[data-kt4-message-display-translation="true"]')).forEach((candidate) => {
          if (candidate instanceof HTMLElement && candidate !== slot) {
            candidate.remove();
          }
        });
      });

      if (bubbleContent instanceof HTMLElement) {
        setElementDatasetValue(bubbleContent, 'kt4MessageDisplayBubble', 'true');
        if (nativeMessage instanceof HTMLElement) {
          setElementDatasetValue(nativeMessage, 'kt4MessageDisplayNative', 'true');
        }
        if (tail instanceof SVGElement && tail.parentElement === bubbleContent) {
          bubbleContent.insertBefore(slot, tail);
        } else if (nativeMessage instanceof HTMLElement && nativeMessage.parentElement === bubbleContent) {
          bubbleContent.insertBefore(slot, nativeMessage.nextSibling);
        } else if (slot.parentElement !== bubbleContent) {
          bubbleContent.appendChild(slot);
        }
        syncMessageDisplaySlotWidth(slot, nativeMessage, bubbleContent);
        window.requestAnimationFrame(() => syncMessageDisplaySlotWidth(slot, nativeMessage, bubbleContent));
      } else if (slot.parentElement !== node) {
        node.appendChild(slot);
      }
      return slot;
    }

    function renderMessageDisplayTranslationSlot(slot, state, text, metadata) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const nextState = state || 'pending';
      const displayText = normalizeMessageDisplayText(text);
      const reasonCode = metadata && typeof metadata.reasonCode === 'string' ? metadata.reasonCode : '';
      const fingerprint = metadata && typeof metadata.fingerprint === 'string' ? metadata.fingerprint : '';
      if (nextState === 'ready' && !hasEffectiveMessageDisplayText(displayText)) {
        rememberMessageDisplayTranslationSuppressed(fingerprint, 'no_effective_translation', Date.now());
        removeMessageDisplayTranslationSlot(slot, 'empty_ready');
        updateMessageDisplayTranslationDiagnostics();
        return;
      }
      if (nextState === 'skipped') {
        if (reasonCode !== 'stale_fingerprint') {
          rememberMessageDisplayTranslationSuppressed(fingerprint, reasonCode || 'skipped', Date.now());
        }
        removeMessageDisplayTranslationSlot(slot, 'skipped');
        updateMessageDisplayTranslationDiagnostics();
        return;
      }
      if (nextState === 'pending' && !hasEffectiveMessageDisplayText(displayText)) {
        removeMessageDisplayTranslationSlot(slot, 'pending_empty');
        updateMessageDisplayTranslationDiagnostics();
        return;
      }
      setElementDatasetValue(slot, 'kt4State', nextState);
      if (metadata && (metadata.direction === 'incoming' || metadata.direction === 'outgoing')) {
        setElementDatasetValue(slot, 'kt4Direction', metadata.direction);
      }
      const textNode = ensureMessageDisplayTextNode(slot);
      if (textNode instanceof HTMLElement) {
        setElementTextContent(textNode, displayText);
      }
      setMessageDisplayBubbleActive(slot, true);
      syncMessageDisplaySlotWidthFromCurrentBubble(slot);
      window.requestAnimationFrame(() => syncMessageDisplaySlotWidthFromCurrentBubble(slot));
      if (metadata && typeof metadata.fingerprint === 'string') {
        setElementDatasetValue(slot, 'kt4DisplayFingerprint', metadata.fingerprint);
      }
      if (metadata && typeof metadata.requestedAt === 'number') {
        setElementDatasetValue(slot, 'kt4RequestedAt', String(metadata.requestedAt));
      }
      if (metadata && typeof metadata.reasonCode === 'string') {
        setElementDatasetValue(slot, 'kt4ReasonCode', metadata.reasonCode);
      } else {
        deleteElementDatasetValue(slot, 'kt4ReasonCode');
      }
      if (metadata && typeof metadata.translationId === 'string' && metadata.translationId) {
        setElementDatasetValue(slot, 'kt4TranslationId', metadata.translationId);
      } else if (nextState !== 'ready') {
        deleteElementDatasetValue(slot, 'kt4TranslationId');
      }
      if (metadata && typeof metadata.provider === 'string' && metadata.provider) {
        setElementDatasetValue(slot, 'kt4Provider', metadata.provider);
      } else if (nextState !== 'ready') {
        deleteElementDatasetValue(slot, 'kt4Provider');
      }
      if (metadata && typeof metadata.targetLang === 'string' && metadata.targetLang) {
        setElementDatasetValue(slot, 'kt4TargetLang', metadata.targetLang);
      }
      const providerValue = normalizeWhitespace(
        (metadata && typeof metadata.provider === 'string' ? metadata.provider : '') ||
        slot.dataset.kt4Provider ||
        ''
      );
      ensureTelegramMessageDisplayProviderBadge(slot, providerValue);
      ensureMessageDisplayAiButton(slot, true);
      updateMessageDisplayTranslationDiagnostics();
    }

    function shouldRequestMessageDisplayTranslation(slot, fingerprint, nowMs) {
      if (isMessageDisplayTranslationSuppressed(fingerprint, nowMs)) {
        return false;
      }
      if (!(slot instanceof HTMLElement)) {
        return true;
      }
      const currentFingerprint = slot.dataset.kt4DisplayFingerprint || '';
      const currentState = slot.dataset.kt4State || '';
      if (currentFingerprint !== fingerprint) {
        return true;
      }
      if (currentState === 'ready') {
        return false;
      }
      if (currentState === 'skipped') {
        return false;
      }
      const requestedAt = Number.parseInt(slot.dataset.kt4RequestedAt || '0', 10);
      const elapsed = Number.isFinite(requestedAt) ? nowMs - requestedAt : Number.POSITIVE_INFINITY;
      if (currentState === 'pending' && elapsed < 1200) {
        return false;
      }
      if (currentState === 'failed' && elapsed < 10000) {
        return false;
      }
      return true;
    }

    function buildMessageDisplayTranslationFingerprint(payload, targetLang) {
      return [
        payload.conversationId,
        payload.messageId,
        payload.clientMessageId || '',
        payload.direction,
        hashString(payload.text || ''),
        targetLang || 'zh-CN'
      ].join(':');
    }

    function buildMessageDisplayTranslationResultKey(messageId, clientMessageId) {
      return [
        normalizeWhitespace(messageId || ''),
        normalizeWhitespace(clientMessageId || '')
      ].join('|');
    }

    function normalizeMessageDisplayLanguageFamily(value) {
      const normalized = normalizeWhitespace(value || '').toLowerCase().replace(/_/g, '-');
      if (!normalized || normalized === 'auto' || normalized === 'und' || normalized === 'unknown') {
        return '';
      }
      if (normalized === 'zh' || normalized.startsWith('zh-') || normalized.startsWith('cmn')) {
        return 'zh';
      }
      return normalized.split('-')[0] || '';
    }

    function isLikelyChineseMessageDisplayText(text) {
      const normalized = normalizeWhitespace(text || '');
      if (!normalized) {
        return false;
      }
      return /\p{Script=Han}/u.test(normalized);
    }

    function shouldSkipMessageDisplayTranslationForText(text, targetLang, sourceLang) {
      const targetFamily = normalizeMessageDisplayLanguageFamily(targetLang);
      const sourceFamily = normalizeMessageDisplayLanguageFamily(sourceLang);
      if (sourceFamily && sourceFamily === targetFamily) {
        return true;
      }
      return targetFamily === 'zh' && !sourceFamily && isLikelyChineseMessageDisplayText(text);
    }

    function addMessageDisplayTranslationRecordKey(map, messageId, clientMessageId, record) {
      const key = buildMessageDisplayTranslationResultKey(messageId, clientMessageId);
      if (key !== '|') {
        map.set(key, record);
      }
    }

    function collectMessageDisplayTranslationCandidates(sessionSnapshot) {
      const resolvedSessionSnapshot =
        sessionSnapshot || buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      const targetLang = 'zh-CN';
      const nowMs = Date.now();
      const records = [];
      const seen = new Set();
      for (const node of collectLiveMessageCandidateNodes()) {
        if (!(node instanceof HTMLElement) || !isMessageNodeNearViewport(node)) {
          continue;
        }
        const payload = buildLiveMessagePayload(node, resolvedSessionSnapshot, {
          peekPendingEchoResolution: true,
          allowUnconfirmedPendingEchoDirection: true
        });
        if (!payload || shouldDeferTemporaryOutgoingMessagePayload(payload)) {
          continue;
        }
        const text = normalizeWhitespace(payload.text || '');
        if (!text) {
          continue;
        }
        const key = buildMessageDisplayTranslationResultKey(payload.messageId, payload.clientMessageId);
        if (!key || seen.has(key)) {
          continue;
        }
        seen.add(key);
        const fingerprint = buildMessageDisplayTranslationFingerprint(payload, targetLang);
        if (isMessageDisplayTranslationSuppressed(fingerprint, nowMs)) {
          continue;
        }
        const existingSlot = findMessageDisplayTranslationSlot(node);
        if (shouldSkipMessageDisplayTranslationForText(text, targetLang, payload.detectedSourceLang || payload.sourceLang)) {
          if (
            existingSlot instanceof HTMLElement &&
            shouldRequestMessageDisplayTranslation(existingSlot, fingerprint, nowMs)
          ) {
            renderMessageDisplayTranslationSlot(existingSlot, 'skipped', '', {
              fingerprint,
              requestedAt: nowMs,
              targetLang,
              reasonCode: 'same_language_or_same_text',
              direction: payload.direction
            });
          }
          continue;
        }
        if (
          existingSlot instanceof HTMLElement &&
          !shouldRequestMessageDisplayTranslation(existingSlot, fingerprint, nowMs)
        ) {
          continue;
        }
        if (existingSlot instanceof HTMLElement && existingSlot.dataset.kt4DisplayFingerprint !== fingerprint) {
          renderMessageDisplayTranslationSlot(existingSlot, 'skipped', '', {
            fingerprint,
            requestedAt: nowMs,
            targetLang,
            reasonCode: 'stale_fingerprint',
            direction: payload.direction
          });
        }
        records.push({
          node,
          slot: existingSlot instanceof HTMLElement ? existingSlot : null,
          payload,
          fingerprint,
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: text,
            sentAt: payload.sentAt
          }
        });
      }
      return records;
    }

    function resolveMessageDisplayTranslationRecordSlot(record) {
      if (!record) {
        return null;
      }
      if (record.slot instanceof HTMLElement && record.slot.isConnected) {
        return record.slot;
      }
      const slot = ensureMessageDisplayTranslationSlot(record.node);
      if (slot instanceof HTMLElement) {
        record.slot = slot;
        return slot;
      }
      return null;
    }

    function applyMessageDisplayTranslationResults(records, result) {
      const recordsByKey = new Map();
      for (const record of records) {
        addMessageDisplayTranslationRecordKey(recordsByKey, record.item.messageId, record.item.clientMessageId, record);
        addMessageDisplayTranslationRecordKey(recordsByKey, record.item.messageId, '', record);
        addMessageDisplayTranslationRecordKey(recordsByKey, '', record.item.clientMessageId, record);
      }

      let readyCount = 0;
      let pendingCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      const resultItems = result && Array.isArray(result.items) ? result.items : [];
      for (const item of resultItems) {
        const record =
          recordsByKey.get(buildMessageDisplayTranslationResultKey(item.messageId, item.clientMessageId)) ||
          recordsByKey.get(buildMessageDisplayTranslationResultKey(item.messageId, '')) ||
          recordsByKey.get(buildMessageDisplayTranslationResultKey('', item.clientMessageId));
        if (!record) {
          continue;
        }
        if (item.status === 'ready') {
          const displayText = normalizeMessageDisplayText(item.displayText);
          if (!displayText) {
            const slot = resolveMessageDisplayTranslationRecordSlot(record);
            if (slot instanceof HTMLElement) {
              renderMessageDisplayTranslationSlot(slot, 'skipped', '', {
                fingerprint: record.fingerprint,
                requestedAt: Date.now(),
                reasonCode: item.reasonCode || 'no_effective_translation',
                targetLang: item.targetLang,
                direction: record.payload && record.payload.direction
              });
            } else {
              rememberMessageDisplayTranslationSuppressed(
                record.fingerprint,
                item.reasonCode || 'no_effective_translation',
                Date.now()
              );
              messageDisplayTranslationState.emptyReadySuppressedCount =
                (messageDisplayTranslationState.emptyReadySuppressedCount || 0) + 1;
            }
            skippedCount += 1;
            continue;
          }
          const slot = resolveMessageDisplayTranslationRecordSlot(record);
          if (!(slot instanceof HTMLElement)) {
            continue;
          }
          renderMessageDisplayTranslationSlot(slot, 'ready', displayText, {
            fingerprint: record.fingerprint,
            reasonCode: item.reasonCode || 'ready',
            provider: item.provider,
            targetLang: item.targetLang,
            translationId: item.translationId,
            direction: record.payload && record.payload.direction
          });
          readyCount += 1;
          continue;
        }
        if (item.status === 'failed') {
          const slot = resolveMessageDisplayTranslationRecordSlot(record);
          if (!(slot instanceof HTMLElement)) {
            continue;
          }
          renderMessageDisplayTranslationSlot(slot, 'failed', '翻译失败', {
            fingerprint: record.fingerprint,
            requestedAt: Date.now(),
            reasonCode: item.reasonCode || 'failed',
            provider: item.provider,
            targetLang: item.targetLang,
            direction: record.payload && record.payload.direction
          });
          failedCount += 1;
          continue;
        }
        if (item.status === 'skipped') {
          const slot = resolveMessageDisplayTranslationRecordSlot(record);
          if (slot instanceof HTMLElement) {
            renderMessageDisplayTranslationSlot(slot, 'skipped', '', {
              fingerprint: record.fingerprint,
              requestedAt: Date.now(),
              reasonCode: item.reasonCode || 'skipped',
              targetLang: item.targetLang,
              direction: record.payload && record.payload.direction
            });
          }
          skippedCount += 1;
          continue;
        }
        if (record.slot instanceof HTMLElement) {
          renderMessageDisplayTranslationSlot(record.slot, 'pending', '', {
            fingerprint: record.fingerprint,
            requestedAt: Date.now(),
            reasonCode: item.reasonCode || 'pending',
            provider: item.provider,
            targetLang: item.targetLang,
            direction: record.payload && record.payload.direction
          });
        }
        pendingCount += 1;
      }

      messageDisplayTranslationState.readyCount = readyCount;
      messageDisplayTranslationState.pendingCount = pendingCount;
      messageDisplayTranslationState.failedCount = failedCount;
      messageDisplayTranslationState.skippedCount = skippedCount;
      messageDisplayTranslationState.lastResolvedAt = new Date().toISOString();
      updateMessageDisplayTranslationDiagnostics();
      if (pendingCount > 0) {
        scheduleMessageDisplayTranslationOverlay(1400, 'pending_retry');
      }
    }

    async function refreshMessageDisplayTranslationOverlay() {
      messageDisplayTranslationState.scheduled = false;
      const triggerReason = messageDisplayTranslationState.nextTriggerReason || 'scheduled';
      messageDisplayTranslationState.nextTriggerReason = undefined;
      messageDisplayTranslationState.lastTriggerReason = triggerReason;
      if (!bridge || typeof bridge.resolveMessageDisplayTranslations !== 'function') {
        messageDisplayTranslationState.lastError = 'bridge.resolveMessageDisplayTranslations unavailable';
        return;
      }
      if (messageDisplayTranslationInFlight) {
        messageDisplayTranslationState.nextTriggerReason = triggerReason;
        messageDisplayTranslationRerunRequested = true;
        return;
      }

      const sessionSnapshot =
        buildRuntimeSessionSnapshot() || buildSessionSnapshot(findActiveConversationCandidate());
      markMessageDisplayConversationOpenReuse(sessionSnapshot, { skipSchedule: true });
      const records = collectMessageDisplayTranslationCandidates(sessionSnapshot);
      messageDisplayTranslationState.lastCandidateCount = records.length;
      if (triggerReason === 'conversation_open_reuse') {
        messageDisplayTranslationState.lastConversationOpenReuseCandidateCount = records.length;
      }
      if (!records.length) {
        return;
      }

      messageDisplayTranslationInFlight = true;
      messageDisplayTranslationState.requestCount = (messageDisplayTranslationState.requestCount || 0) + 1;
      messageDisplayTranslationState.lastRequestedAt = new Date().toISOString();
      messageDisplayTranslationState.lastError = undefined;
      try {
        const firstPayload = records[0].payload;
        const result = await bridge.resolveMessageDisplayTranslations({
          conversationId: firstPayload.conversationId,
          targetLang: 'zh-CN',
          mode: 'translate',
          items: records.map((record) => record.item)
        });
        messageDisplayTranslationState.cachedCount = result && result.summary
          ? result.summary.cachedCount || 0
          : 0;
        messageDisplayTranslationState.queuedCount = result && result.summary
          ? result.summary.queuedCount || 0
          : 0;
        applyMessageDisplayTranslationResults(records, result);
      } catch (error) {
        messageDisplayTranslationState.cachedCount = 0;
        messageDisplayTranslationState.queuedCount = 0;
        messageDisplayTranslationState.failedCount = records.length;
        messageDisplayTranslationState.lastError = error instanceof Error ? error.message : String(error);
        for (const record of records) {
          renderMessageDisplayTranslationSlot(record.slot, 'failed', '翻译失败', {
            fingerprint: record.fingerprint,
            requestedAt: Date.now(),
            reasonCode: 'request_failed',
            targetLang: 'zh-CN',
            direction: record.payload && record.payload.direction
          });
        }
      } finally {
        messageDisplayTranslationInFlight = false;
        if (messageDisplayTranslationRerunRequested) {
          messageDisplayTranslationRerunRequested = false;
          scheduleMessageDisplayTranslationOverlay(240, 'rerun');
        }
      }
    }

    function rememberMessageDisplayTranslationTrigger(triggerReason) {
      const reason = typeof triggerReason === 'string' && triggerReason.trim()
        ? triggerReason.trim()
        : 'scheduled';
      if (
        reason === 'conversation_open_reuse' ||
        !messageDisplayTranslationState.nextTriggerReason
      ) {
        messageDisplayTranslationState.nextTriggerReason = reason;
      }
    }

    function scheduleMessageDisplayTranslationOverlay(delayMs, triggerReason) {
      rememberMessageDisplayTranslationTrigger(triggerReason);
      if (messageDisplayTranslationState.scheduled) {
        return;
      }
      messageDisplayTranslationState.scheduled = true;
      const delay = typeof delayMs === 'number' && delayMs >= 0 ? delayMs : 180;
      window.setTimeout(() => {
        void refreshMessageDisplayTranslationOverlay();
      }, delay);
    }

    function scheduleMessageDisplayTranslationAfterObservation(payload) {
      if (!payload) {
        return;
      }
      messageDisplayTranslationState.realtimeTriggerCount =
        (messageDisplayTranslationState.realtimeTriggerCount || 0) + 1;
      messageDisplayTranslationState.lastRealtimeTriggerAt = new Date().toISOString();
      messageDisplayTranslationState.lastRealtimeTriggerMessageId = payload.messageId || undefined;
      messageDisplayTranslationState.lastRealtimeTriggerClientMessageId = payload.clientMessageId || undefined;
      messageDisplayTranslationState.lastRealtimeTriggerDirection = payload.direction || undefined;
      scheduleMessageDisplayTranslationOverlay(
        isPendingOutgoingEchoPayload(payload) ? 0 : 80,
        'realtime_observation'
      );
    }

    function runLiveDomProbe() {
      domProbeScheduled = false;
      probeTelegramRuntimeState();
      void probeTelegramPersistentIdentity();

      const runtimeSessionSnapshot = buildRuntimeSessionSnapshot();
      const activeConversationCandidate = runtimeSessionSnapshot
        ? undefined
        : findActiveConversationCandidate();
      const sessionSnapshot = runtimeSessionSnapshot || buildSessionSnapshot(activeConversationCandidate);
      emitSessionSnapshotIfChanged(sessionSnapshot);
      markMessageDisplayConversationOpenReuse(sessionSnapshot);
      const inputCandidate = findInputCandidate();
      emitInputReadyIfChanged(buildInputReadyPayload(inputCandidate));
      bindOutgoingSendInterception(inputCandidate && inputCandidate.node);
      scheduleLiveMessageObservation();
      scheduleConversationListDecorationUpdate();
      scheduleConversationEditButtonUpdate();
      scheduleMessageDisplayTranslationOverlay(220, 'probe');
    }

    function scheduleLiveDomProbe() {
      if (domProbeScheduled) {
        return;
      }
      domProbeScheduled = true;
      window.setTimeout(runLiveDomProbe, 80);
    }

    function mirrorTransport(input) {
      if (!transportEnabled) {
        return;
      }

      const matchedRules = [];
      for (const rule of tapConfig.whitelist) {
        if (!matchesRule(rule, input)) {
          continue;
        }
        matchedRules.push(rule);
      }

      if (!matchedRules.length) {
        return;
      }

      for (const rule of matchedRules) {
        const bodyMode = rule.capture && rule.capture.bodyMode ? rule.capture.bodyMode : 'none';
        const maxBytes = rule.capture && rule.capture.maxBytes ? rule.capture.maxBytes : 0;
        queueMirrorEvent({
          eventId: 'transport-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
          occurredAt: new Date().toISOString(),
          platform: 'telegram',
          targetViewId: target.viewId,
          sessionId: target.accountId,
          workspaceSessionId: args.context.workspaceSessionId,
          channel: 'transport',
          type: input.eventType,
          payload: {
            ruleId: rule.ruleId,
            channel: input.channel,
            direction: input.direction,
            url: input.url,
            method: input.method,
            status: input.status,
            contentType: input.contentType,
            byteLength: input.byteLength,
            bodyMode: bodyMode,
            bodySummary:
              bodyMode === 'none'
                ? undefined
                : summarizeBody(input.bodySummary || input.frameSummary, maxBytes),
            truncated: !!maxBytes && typeof input.bodySummary === 'string' && input.bodySummary.length > maxBytes,
            extra: input.extra
          }
        });
      }

      const sourceRuleIds = matchedRules.map((rule) => rule.ruleId);
      maybeEmitDerivedAuthSignal(input, sourceRuleIds);
      maybeEmitDerivedIdentitySignal(input, sourceRuleIds);

      if (transportQueue.length) {
        flushTransportQueue();
      }
    }

    if (transportEnabled && !window.__kt4TelegramTransportTapInstalled) {
      window.__kt4TelegramTransportTapInstalled = true;

      const originalFetch = window.fetch && window.fetch.bind(window);
      if (originalFetch) {
        window.fetch = async (...fetchArgs) => {
          const requestInput = fetchArgs[0];
          const init = fetchArgs[1] || {};
          const url = typeof requestInput === 'string' ? requestInput : requestInput && requestInput.url;
          const method = (init && init.method) || (requestInput && requestInput.method) || 'GET';

          mirrorTransport({
            channel: 'fetch',
            direction: 'request',
            eventType: 'transport.request',
            url,
            method,
            bodySummary: init && init.body
          });

          try {
            const response = await originalFetch(...fetchArgs);
            let responseBody;
            const responseContentType = response.headers && response.headers.get('content-type');
            if (responseContentType && /json|text|javascript|xml|html/i.test(responseContentType)) {
              try {
                responseBody = await response.clone().text();
              } catch (_error) {
              }
            }
            mirrorTransport({
              channel: 'fetch',
              direction: 'response',
              eventType: 'transport.response',
              url: response.url || url,
              method,
              status: response.status,
              contentType: responseContentType,
              bodySummary: responseBody,
              extra: {
                ok: response.ok
              }
            });
            return response;
          } catch (error) {
            mirrorTransport({
              channel: 'fetch',
              direction: 'error',
              eventType: 'transport.error',
              url,
              method,
              extra: {
                error: error && error.message ? error.message : String(error)
              }
            });
            throw error;
          }
        };
      }

      const XHR = window.XMLHttpRequest;
      if (XHR && XHR.prototype) {
        const originalOpen = XHR.prototype.open;
        const originalSend = XHR.prototype.send;

        XHR.prototype.open = function(method, url, ...rest) {
          this.__kt4TapMeta = {
            method: method || 'GET',
            url: url || ''
          };
          return originalOpen.call(this, method, url, ...rest);
        };

        XHR.prototype.send = function(body) {
          const meta = this.__kt4TapMeta || { method: 'GET', url: '' };
          mirrorTransport({
            channel: 'xhr',
            direction: 'request',
            eventType: 'transport.request',
            url: meta.url,
            method: meta.method,
            bodySummary: body
          });

          this.addEventListener('load', () => {
            mirrorTransport({
              channel: 'xhr',
              direction: 'response',
              eventType: 'transport.response',
              url: meta.url,
              method: meta.method,
              status: this.status,
              contentType: this.getResponseHeader && this.getResponseHeader('content-type'),
              bodySummary: typeof this.responseText === 'string' ? this.responseText : undefined
            });
          }, { once: true });

          this.addEventListener('error', () => {
            mirrorTransport({
              channel: 'xhr',
              direction: 'error',
              eventType: 'transport.error',
              url: meta.url,
              method: meta.method
            });
          }, { once: true });

          return originalSend.call(this, body);
        };
      }

      const OriginalWebSocket = window.WebSocket;
      if (OriginalWebSocket) {
        const WrappedWebSocket = function(url, protocols) {
          const socket = protocols ? new OriginalWebSocket(url, protocols) : new OriginalWebSocket(url);

          socket.addEventListener('open', () => {
            mirrorTransport({
              channel: 'ws',
              direction: 'open',
              eventType: 'transport.ws.open',
              url: socket.url || (typeof url === 'string' ? url : String(url))
            });
          });

          socket.addEventListener('message', (event) => {
            mirrorTransport({
              channel: 'ws',
              direction: 'frame-in',
              eventType: 'transport.ws.frame.in',
              url: socket.url,
              frameSummary: typeof event.data === 'string' ? event.data : '[binary-frame]'
            });
          });

          socket.addEventListener('close', (event) => {
            mirrorTransport({
              channel: 'ws',
              direction: 'close',
              eventType: 'transport.error',
              url: socket.url,
              extra: {
                code: event.code,
                reason: event.reason,
                wasClean: event.wasClean
              }
            });
          });

          socket.addEventListener('error', () => {
            mirrorTransport({
              channel: 'ws',
              direction: 'error',
              eventType: 'transport.error',
              url: socket.url
            });
          });

          const originalSend = socket.send.bind(socket);
          socket.send = function(data) {
            mirrorTransport({
              channel: 'ws',
              direction: 'frame-out',
              eventType: 'transport.ws.frame.out',
              url: socket.url,
              frameSummary: typeof data === 'string' ? data : '[binary-frame]'
            });
            return originalSend(data);
          };

          return socket;
        };

        WrappedWebSocket.prototype = OriginalWebSocket.prototype;
        window.WebSocket = WrappedWebSocket;
      }

      await bridge.log('info', 'telegram transport tap installed', {
        plugin: args.plugin.pluginId,
        source: args.source,
        whitelistRules: tapConfig.whitelist.map((rule) => rule.ruleId)
      });
    }

    const conversation = document.querySelector('[data-role="conversation"]');
    const messages = document.querySelector('[data-role="messages"]');
    const composer = document.querySelector('[data-role="composer"]');
    const sendButton = document.querySelector('[data-role="send"]');
    const status = document.querySelector('[data-role="status"]');
    if (!conversation || !messages || !composer || !sendButton) {
      await bridge.log('info', 'telegram artifact runtime running in transport-only mode', {
        plugin: args.plugin.pluginId,
        source: args.source
      });
      if (!window.__kt4TelegramLiveDomProbeInstalled) {
        window.__kt4TelegramLiveDomProbeInstalled = true;
        const liveObserver = new MutationObserver((records) => {
          const hasExternalMutation = records.some((record) => {
            if (record.type === 'attributes' && isKt4InjectedNode(record.target)) {
              return false;
            }
            if (record.type === 'attributes') {
              return isLiveMessageMutationTarget(record.target);
            }

            for (const node of record.addedNodes) {
              if (!isKt4InjectedNode(node)) {
                return true;
              }
            }

            let hasRemovedExternalNode = false;
            for (const node of record.removedNodes) {
              if (!isKt4InjectedNode(node)) {
                scheduleRemovedLiveMessageDeletedObservations(node);
                hasRemovedExternalNode = true;
              }
            }
            if (hasRemovedExternalNode) {
              return true;
            }

            return record.type !== 'attributes';
          });
          if (!hasExternalMutation) {
            return;
          }
          renderVisibleConversationDecorationsFromCache();
          scheduleLiveDomProbe();
          scheduleMessageDisplayTranslationOverlay(180, 'mutation');
        });
        if (document.body) {
          liveObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: [
              'class',
              'id',
              'data-message-id',
              'data-mid',
              'data-msg-id',
              'data-direction',
              'datetime',
              'title'
            ],
            characterData: false
          });
        }

        window.addEventListener('focus', scheduleLiveDomProbe, true);
        window.addEventListener('click', scheduleLiveDomProbe, true);
        window.addEventListener('keyup', scheduleLiveDomProbe, true);
        window.addEventListener('scroll', renderVisibleConversationDecorationsFromCache, true);
        window.addEventListener('resize', renderVisibleConversationDecorationsFromCache, true);
        window.addEventListener('scroll', scheduleConversationListDecorationUpdate, true);
        window.addEventListener('resize', scheduleConversationListDecorationUpdate, true);
        window.addEventListener('scroll', scheduleConversationEditButtonUpdate, true);
        window.addEventListener('resize', scheduleConversationEditButtonUpdate, true);
        window.addEventListener('scroll', scheduleLiveMessageObservation, true);
        window.addEventListener('resize', scheduleLiveMessageObservation, true);
        window.addEventListener('scroll', () => scheduleMessageDisplayTranslationOverlay(180, 'viewport'), true);
        window.addEventListener('resize', () => scheduleMessageDisplayTranslationOverlay(180, 'viewport'), true);

        scheduleLiveDomProbe();
        scheduleLiveMessageObservation();
        scheduleMessageDisplayTranslationOverlay(320, 'startup_visible_reuse');
        scheduleConversationListDecorationUpdate();
        scheduleConversationEditButtonUpdate();
        window.setTimeout(scheduleLiveDomProbe, 160);
        window.setTimeout(scheduleLiveDomProbe, 480);
        window.setTimeout(scheduleLiveDomProbe, 960);
        window.setTimeout(scheduleLiveDomProbe, 1800);
        window.setTimeout(scheduleLiveMessageObservation, 220);
        window.setTimeout(scheduleLiveMessageObservation, 720);
        window.setTimeout(scheduleLiveMessageObservation, 1440);
        window.setTimeout(() => scheduleMessageDisplayTranslationOverlay(0, 'startup_visible_reuse'), 420);
        window.setTimeout(() => scheduleMessageDisplayTranslationOverlay(0, 'startup_visible_reuse'), 1100);
        window.setTimeout(() => scheduleMessageDisplayTranslationOverlay(0, 'startup_visible_reuse'), 2400);
        window.setTimeout(scheduleConversationListDecorationUpdate, 220);
        window.setTimeout(scheduleConversationListDecorationUpdate, 680);
        window.setTimeout(scheduleConversationListDecorationUpdate, 1320);
        window.setTimeout(scheduleConversationEditButtonUpdate, 220);
        window.setTimeout(scheduleConversationEditButtonUpdate, 680);
        window.setTimeout(scheduleConversationEditButtonUpdate, 1320);
      }
      return;
    }

    const observed = new Set();
    let checkpointSeq = 1;
    const now = () => new Date().toISOString();

    async function emit(type, payload) {
      await bridge.emit(type, payload);
    }

    function writeDatasetString(node, key, value) {
      const text = typeof value === 'string' ? value.trim() : '';
      if (text) {
        node.dataset[key] = text;
      }
    }

    async function observeMessageNode(node) {
      const messageId = node.dataset.messageId;
      if (!messageId || observed.has(messageId) || isKt4InjectedNode(node)) {
        return;
      }
      observed.add(messageId);
      const observedText = typeof readLiveMessageText === 'function'
        ? readLiveMessageText(node)
        : (node.textContent || '').trim();

      const payload = {
        conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
        messageId,
        clientMessageId: node.dataset.clientMessageId || undefined,
        senderId: node.dataset.senderId || undefined,
        direction: node.dataset.direction || 'incoming',
        text: observedText,
        html: typeof readLiveMessageHtml === 'function'
          ? readLiveMessageHtml(node)
          : node.innerHTML,
        sentAt: node.dataset.sentAt || now(),
        conversationTitle: conversation.dataset.title || 'Telegram Fixture Conversation',
        sourceText: node.dataset.kt4SourceText || undefined,
        translatedText: node.dataset.kt4TranslatedText || undefined,
        deliveredText: node.dataset.kt4DeliveredText || undefined,
        detectedSourceLang: node.dataset.kt4DetectedSourceLang || undefined,
        targetLang: node.dataset.kt4TargetLang || undefined,
        deliveredLang: node.dataset.kt4DeliveredLang || undefined,
        translationId: node.dataset.kt4TranslationId || undefined,
        translationStatus: node.dataset.kt4TranslationStatus || undefined,
        deliveryStatus: node.dataset.kt4DeliveryStatus || undefined
      };

      await emit('message_observed', payload);
      scheduleMessageDisplayTranslationAfterObservation(payload);
      await emit('checkpoint', {
        conversationId: payload.conversationId,
        messageId: payload.messageId,
        clientMessageId: payload.clientMessageId,
        seq: checkpointSeq++
      });
    }

    function appendOutgoingMessage(text, clientMessageId, metadata) {
      const node = document.createElement('div');
      node.dataset.messageId = 'telegram-runtime-outgoing-' + Date.now();
      node.dataset.clientMessageId = clientMessageId;
      node.dataset.direction = 'outgoing';
      node.dataset.senderId = target.accountId;
      node.dataset.sentAt = now();
      writeDatasetString(node, 'kt4SourceText', metadata && metadata.sourceText);
      writeDatasetString(node, 'kt4TranslatedText', metadata && metadata.translatedText);
      writeDatasetString(node, 'kt4DeliveredText', metadata && metadata.deliveredText);
      writeDatasetString(node, 'kt4DetectedSourceLang', metadata && metadata.detectedSourceLang);
      writeDatasetString(node, 'kt4TargetLang', metadata && metadata.targetLang);
      writeDatasetString(node, 'kt4DeliveredLang', metadata && metadata.deliveredLang);
      writeDatasetString(node, 'kt4TranslationId', metadata && metadata.translationId);
      writeDatasetString(node, 'kt4TranslationStatus', metadata && metadata.translationStatus);
      writeDatasetString(node, 'kt4DeliveryStatus', metadata && metadata.deliveryStatus);
      node.textContent = text;
      messages.appendChild(node);
    }

    async function trySendDraft() {
      const text = composer.value.trim();
      if (!text) {
        return;
      }

      const clientMessageId = 'telegram-runtime-client-' + Date.now();
      if (typeof bridge.prepareOutgoing !== 'function') {
        if (status) {
          status.textContent = 'Send blocked: outgoing prepare unavailable';
        }
        await bridge.log('warn', 'telegram artifact runtime outgoing prepare unavailable for outgoing draft', {
          plugin: args.plugin.pluginId,
          source: args.source
        });
        return;
      }

      const previewContext = translationPreviewContext;
      const sourceMode = translationPreviewSourceMode === 'specified' ? 'specified' : 'auto';
      const requestedSourceLang = previewContext ? resolveTranslationPreviewRequestSourceLang(previewContext) : (
        sourceMode === 'auto' ? 'auto' : undefined
      );
      let prepareResult;
      try {
        prepareResult = await bridge.prepareOutgoing({
          conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
          sourceText: text,
          sourceMode,
          requestedSourceLang,
          targetLang: previewContext && typeof previewContext.targetLang === 'string'
            ? previewContext.targetLang
            : undefined,
          provider: previewContext && typeof previewContext.selectedProvider === 'string'
            ? previewContext.selectedProvider
            : undefined,
          clientMessageId
        });
      } catch (error) {
        if (status) {
          status.textContent = 'Send blocked: outgoing prepare failed';
        }
        await bridge.log('error', 'telegram artifact runtime outgoing prepare failed; draft blocked', {
          error: error instanceof Error ? error.message : String(error),
          plugin: args.plugin.pluginId,
          source: args.source
        });
        return;
      }
      const sendText = String(prepareResult && prepareResult.sendText ? prepareResult.sendText : '').trim();

      if (!prepareResult || !prepareResult.allowed || !sendText) {
        if (status) {
          status.textContent = 'Send blocked: ' + (
            (prepareResult && (prepareResult.reasonCode || prepareResult.message)) || 'blocked'
          );
        }
        await bridge.log('warn', 'telegram artifact runtime outgoing prepare blocked outgoing draft', {
          reasonCode: prepareResult && prepareResult.reasonCode,
          message: prepareResult && prepareResult.message,
          translationId: prepareResult && prepareResult.translationId,
          plugin: args.plugin.pluginId,
          source: args.source
        });
        return;
      }

      appendOutgoingMessage(sendText, clientMessageId, {
        sourceText: prepareResult.sourceText || text,
        translatedText: prepareResult.translatedText || sendText,
        deliveredText: sendText,
        detectedSourceLang: prepareResult.detectedSourceLang,
        targetLang: prepareResult.targetLang,
        deliveredLang: prepareResult.targetLang,
        translationId: prepareResult.translationId,
        translationStatus: 'completed',
        deliveryStatus: 'sent'
      });
      composer.value = '';
      if (status) {
        status.textContent = 'Last outgoing prepare mode: ' + prepareResult.mode;
      }
    }

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement) || isKt4InjectedNode(node) || !node.dataset.messageId) {
            continue;
          }
          void observeMessageNode(node);
        }
      }
      scheduleLiveDomProbe();
      scheduleMessageDisplayTranslationOverlay(180, 'fixture_mutation');
    });

    observer.observe(messages, { childList: true });

    await emit('auth_state', {
      authState: 'logged_in',
      account: {
        accountId: target.accountId,
        username: 'telegram_fixture',
        displayName: 'Telegram Artifact Fixture'
      }
    });

    await emit('session_snapshot', {
      conversationId: conversation.dataset.conversationId || 'telegram-fixture-conversation',
      peerId: conversation.dataset.peerId || 'telegram-fixture-peer',
      title: conversation.dataset.title || 'Telegram Fixture Conversation',
      kind: conversation.dataset.kind || 'user',
      confidence: 0.94,
      sourceSignals: ['fixture:conversation', 'data-role:conversation', 'visible:true']
    });

    await emit('input_ready', {
      selector: '[data-role="composer"]',
      inputKind: 'textarea',
      confidence: 0.95,
      sourceSignals: ['fixture:composer', 'data-role:composer', 'tag:textarea']
    });

    Array.from(messages.querySelectorAll('[data-message-id]')).forEach((node) => {
      if (node instanceof HTMLElement) {
        void observeMessageNode(node);
      }
    });

    sendButton.addEventListener('click', () => {
      void trySendDraft();
    });

    composer.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        void trySendDraft();
      }
    });

    window.addEventListener('focus', scheduleLiveDomProbe, true);
    if (!window.__kt4TranslationPreviewProviderMenuHandlersInstalled) {
      window.__kt4TranslationPreviewProviderMenuHandlersInstalled = true;
      window.addEventListener('mousedown', (event) => {
        const targetNode = event.target;
        if (
          targetNode instanceof Element &&
          targetNode.closest('.kt4-telegram-translation-preview-provider-menu, .kt4-telegram-translation-preview-pill[data-kt4-preview-role="provider"], .kt4-telegram-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]')
        ) {
          return;
        }
        closeAllTranslationPreviewProviderMenus();
      }, true);
    }
    window.addEventListener('resize', scheduleLiveDomProbe, true);
    window.addEventListener('scroll', () => scheduleMessageDisplayTranslationOverlay(180, 'fixture_viewport'), true);
    window.addEventListener('resize', () => scheduleMessageDisplayTranslationOverlay(180, 'fixture_viewport'), true);

    scheduleLiveDomProbe();
    scheduleMessageDisplayTranslationOverlay(320, 'fixture_startup_visible_reuse');
    window.setTimeout(scheduleLiveDomProbe, 240);
    window.setTimeout(() => scheduleMessageDisplayTranslationOverlay(0, 'fixture_startup_visible_reuse'), 720);

    await bridge.log('info', 'telegram artifact runtime bootstrapped', {
      plugin: args.plugin.pluginId,
      version: args.plugin.version,
      source: args.source,
      runtimeMode: args.context.runtimeMode,
      artifactPreparedAt: args.preparedArtifacts && args.preparedArtifacts.preparedAt,
      artifactRuntimeBytes: args.preparedArtifacts && args.preparedArtifacts.runtimeBytes,
      artifactStylesBytes: args.preparedArtifacts && args.preparedArtifacts.stylesBytes,
      viewId: target.viewId,
      accountId: target.accountId
    });
  }
});
`;

const telegramAdapterStyles = String.raw`
.kt4-telegram-tag-host {
  min-width: 0;
  overflow: hidden !important;
}

.ListItem.Chat .kt4-telegram-tag-host,
.ListItem.Chat .kt4-telegram-tag-host.info,
.ListItem.Chat .kt4-telegram-tag-host[class*="info"] {
  display: flex !important;
  flex-direction: column !important;
  align-items: stretch !important;
  justify-content: flex-start !important;
  gap: 2px;
  min-width: 0;
  width: 100%;
  overflow: hidden !important;
}

.kt4-telegram-tag-host .title,
.kt4-telegram-tag-host .fullName,
.kt4-telegram-tag-host [class*="title"],
.kt4-telegram-tag-host [class*="fullName"],
.kt4-telegram-tag-host .subtitle,
.kt4-telegram-tag-host [class*="subtitle"] {
  min-width: 0;
}

.kt4-telegram-header-wrapper-with-tags {
  height: auto !important;
  min-height: 58px;
  overflow: visible !important;
  padding-top: 6px;
  padding-bottom: 32px;
}

.kt4-telegram-header-wrapper-with-tags .chat-info,
.kt4-telegram-header-wrapper-with-tags [class*="chat-info"],
.kt4-telegram-header-wrapper-with-tags .chat-info-wrapper,
.kt4-telegram-header-wrapper-with-tags [class*="chat-info-wrapper"] {
  overflow: visible !important;
}

.kt4-telegram-header-host {
  position: relative !important;
  min-height: 0;
  width: 100%;
  overflow: visible !important;
}

.kt4-telegram-tag-host > .subtitle,
.kt4-telegram-tag-host > [class*="subtitle"] {
  display: block !important;
  min-width: 0;
  max-width: 100%;
  width: 100%;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}

.kt4-telegram-conversation-edit-overlay-root {
  position: fixed !important;
  left: 0;
  top: 0;
  z-index: 100002;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 24px;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(-50%);
  transition: opacity 120ms ease, visibility 120ms ease;
}

.kt4-telegram-conversation-edit-overlay-root.is-visible {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
}

.kt4-telegram-conversation-edit-overlay-root .kt4-telegram-conversation-edit-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  min-width: 44px;
  max-width: 44px;
  height: 24px;
  margin-left: 0;
  padding: 2px 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--secondary-text-color, rgba(255, 255, 255, 0.74));
  font-size: 13px;
  font-weight: 400;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  opacity: 1;
  visibility: inherit;
  overflow: visible;
  pointer-events: inherit;
  flex: 0 0 44px;
  box-shadow: none;
  transition: background-color 120ms ease, color 120ms ease;
}

.kt4-telegram-conversation-edit-overlay-root .kt4-telegram-conversation-edit-button:hover {
  background: rgba(148, 163, 184, 0.18);
  color: var(--primary-text-color, rgba(255, 255, 255, 0.96));
}

.kt4-telegram-conversation-edit-overlay-root .kt4-telegram-conversation-edit-button:focus-visible {
  outline: none;
  background: rgba(148, 163, 184, 0.22);
  color: var(--primary-text-color, rgba(255, 255, 255, 0.98));
}

.middle-column-footer {
  margin-top: 28px !important;
}

.kt4-telegram-managed-composer-host {
  position: relative !important;
  overflow: visible !important;
}

.kt4-telegram-native-composer-proxied {
  caret-color: transparent !important;
}

.kt4-telegram-managed-composer-shell {
  position: absolute !important;
  z-index: 2147483500;
  min-width: 120px;
  max-width: calc(100% - 54px);
  box-sizing: border-box;
  display: block;
  pointer-events: none;
  color: var(--kt4-tg-composer-text, rgba(255, 255, 255, 0.94));
}

.kt4-telegram-managed-composer-input {
  appearance: none;
  display: block;
  width: 100%;
  min-width: 0;
  min-height: 40px;
  max-height: 118px;
  resize: none;
  box-sizing: border-box;
  padding: 10px 14px;
  border: 1px solid var(--kt4-tg-composer-border, rgba(255, 255, 255, 0.16));
  border-radius: 14px;
  outline: none;
  background: var(--kt4-tg-composer-bg, rgba(36, 39, 45, 0.98));
  color: var(--kt4-tg-composer-text, rgba(255, 255, 255, 0.94));
  box-shadow: 0 8px 22px var(--kt4-tg-composer-shadow, rgba(0, 0, 0, 0.22));
  font: inherit;
  font-size: 14px;
  line-height: 20px;
  letter-spacing: 0;
  white-space: pre-wrap;
  word-break: break-word;
  overflow: auto;
  pointer-events: auto;
}

.kt4-telegram-managed-composer-input::placeholder {
  color: var(--kt4-tg-composer-muted, rgba(255, 255, 255, 0.46));
}

.kt4-telegram-managed-composer-input:focus {
  border-color: var(--kt4-tg-accent, rgba(122, 92, 255, 0.78));
  box-shadow: 0 0 0 2px var(--kt4-tg-accent-soft, rgba(122, 92, 255, 0.22)), 0 8px 22px var(--kt4-tg-composer-shadow, rgba(0, 0, 0, 0.22));
}

.kt4-telegram-managed-composer-send {
  appearance: none;
  position: absolute;
  left: var(--kt4-telegram-managed-send-left, calc(100% + 8px));
  top: var(--kt4-telegram-managed-send-top, 50%);
  transform: translateY(-50%);
  z-index: 2147483501;
  width: 42px;
  min-width: 42px;
  height: 42px;
  min-height: 42px;
  padding: 0;
  border: 1px solid var(--kt4-tg-accent, rgba(122, 92, 255, 0.78));
  border-radius: 50%;
  background: var(--kt4-tg-accent, rgba(122, 92, 255, 0.94));
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  pointer-events: auto;
  box-shadow: 0 8px 20px var(--kt4-tg-composer-shadow, rgba(0, 0, 0, 0.26));
  transition: transform 120ms ease, opacity 120ms ease, background-color 120ms ease, border-color 120ms ease;
}

.kt4-telegram-managed-composer-send[hidden] {
  display: none !important;
}

.kt4-telegram-managed-composer-send:hover,
.kt4-telegram-managed-composer-send:focus-visible {
  outline: none;
  transform: translateY(-50%) scale(1.03);
  background: var(--kt4-tg-accent-strong, rgba(101, 74, 235, 0.98));
}

.kt4-telegram-managed-composer-send:disabled {
  opacity: 0.58;
  cursor: default;
  transform: translateY(-50%);
}

.kt4-telegram-managed-composer-send-icon {
  width: 20px;
  height: 20px;
  display: block;
  transform: translateX(1px);
}

.kt4-telegram-managed-composer-send-icon path {
  fill: currentColor;
}

.kt4-telegram-translation-preview-shell {
  position: relative !important;
  overflow: visible !important;
  width: 100% !important;
  box-sizing: border-box !important;
  margin-bottom: 8px !important;
  background-color: #333 !important;
  border-top-left-radius: 12px !important;
  border-top-right-radius: 12px !important;
  pointer-events: auto !important;
}

.kt4-telegram-translation-preview {
  display: block;
  margin: 0;
  padding: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  color: rgba(255, 255, 255, 0.95);
  pointer-events: none;
  text-align: left;
}

.kt4-telegram-translation-preview-toolbar {
  position: absolute;
  top: -32px;
  right: 8px;
  z-index: 2147483600;
  display: flex;
  align-items: center;
  gap: 8px;
  pointer-events: auto;
}

.kt4-telegram-translation-preview-provider-menu {
  position: absolute;
  top: calc(100% + 6px);
  right: 72px;
  min-width: 132px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 10px;
  background: rgba(34, 34, 34, 0.98);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.36);
  pointer-events: auto;
}

.kt4-telegram-translation-preview-provider-menu[hidden] {
  display: none !important;
}

.kt4-telegram-translation-preview-provider-option {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
  padding: 7px 10px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.kt4-telegram-translation-preview-provider-option:hover,
.kt4-telegram-translation-preview-provider-option:focus-visible {
  outline: none;
  border-color: rgba(122, 92, 255, 0.6);
  background: rgba(122, 92, 255, 0.12);
  color: rgba(255, 255, 255, 0.98);
}

	.kt4-telegram-translation-preview-provider-option.is-active {
	  border-color: rgba(122, 92, 255, 0.94);
	  background: rgba(122, 92, 255, 0.18);
	  color: rgba(255, 255, 255, 0.98);
	}

	.kt4-telegram-translation-preview-source-toggle {
	  display: inline-flex;
	  align-items: center;
	  min-height: 26px;
	  padding: 2px;
	  border: 1px solid rgba(255, 255, 255, 0.34);
	  border-radius: 8px;
	  background: rgba(51, 51, 51, 0.82);
	  box-sizing: border-box;
	  pointer-events: auto;
	}

	.kt4-telegram-translation-preview-source-option {
	  appearance: none;
	  min-height: 20px;
	  padding: 0 9px;
	  border: 0;
	  border-radius: 6px;
	  background: transparent;
	  color: rgba(255, 255, 255, 0.66);
	  font: inherit;
	  font-size: 12px;
	  line-height: 16px;
	  font-weight: 600;
	  white-space: nowrap;
	  cursor: pointer;
	  transition: background-color 120ms ease, color 120ms ease;
	}

	.kt4-telegram-translation-preview-source-option:hover,
	.kt4-telegram-translation-preview-source-option:focus-visible {
	  outline: none;
	  color: rgba(255, 255, 255, 0.96);
	}

	.kt4-telegram-translation-preview-source-option.is-active {
	  background: rgba(122, 92, 255, 0.94);
	  color: rgba(255, 255, 255, 0.98);
	}

.kt4-telegram-translation-preview-tab,
.kt4-telegram-translation-preview-pill {
  appearance: none;
  position: relative;
  z-index: 1;
  border: 1px solid rgba(255, 255, 255, 0.48);
  border-radius: 999px;
  background: rgba(51, 51, 51, 0.8);
  color: rgba(255, 255, 255, 0.88);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 26px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  padding: 0 12px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
  box-sizing: border-box;
}

.kt4-telegram-translation-preview-tab:hover,
.kt4-telegram-translation-preview-tab:focus-visible {
  outline: none;
  border-color: rgba(122, 92, 255, 0.85);
  color: rgba(255, 255, 255, 0.96);
}

.kt4-telegram-translation-preview-tab.is-active {
  border-color: rgba(122, 92, 255, 0.94);
  background: rgba(122, 92, 255, 0.94);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-telegram-translation-preview-tab-provider,
.kt4-whatsapp-translation-preview-tab-provider {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  min-width: 14px;
  margin-right: 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.94);
  color: #5f6368;
  overflow: hidden;
}

.kt4-telegram-translation-preview-tab-provider svg,
.kt4-whatsapp-translation-preview-tab-provider svg {
  width: 10px;
  height: 10px;
  display: block;
}

.kt4-telegram-translation-preview-tab-provider path,
.kt4-whatsapp-translation-preview-tab-provider path {
  fill: currentColor;
}

.kt4-telegram-translation-preview-tab-provider[data-kt4-provider-kind="ai"] rect,
.kt4-whatsapp-translation-preview-tab-provider[data-kt4-provider-kind="ai"] rect {
  fill: transparent;
}

.kt4-telegram-translation-preview-tab-provider[data-kt4-provider-kind="ai"] text,
.kt4-whatsapp-translation-preview-tab-provider[data-kt4-provider-kind="ai"] text {
  fill: currentColor;
  font-family: Arial, sans-serif;
  font-weight: 1000;
}

.kt4-telegram-translation-preview-tab-provider[data-kt4-provider-kind="generic"],
.kt4-whatsapp-translation-preview-tab-provider[data-kt4-provider-kind="generic"] {
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}

.kt4-telegram-translation-preview-pill {
  border-color: rgba(255, 255, 255, 0.34);
  color: rgba(255, 255, 255, 0.84);
  font-weight: 500;
  white-space: nowrap;
  pointer-events: auto;
  background-color: #333;
}

.kt4-telegram-translation-preview-pill.is-disabled {
  color: rgba(255, 255, 255, 0.52);
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(51, 51, 51, 0.8);
  pointer-events: none;
  cursor: default;
}

.kt4-telegram-translation-preview-pill[data-kt4-preview-role="language"].is-disabled {
  pointer-events: auto;
  cursor: pointer;
}

.kt4-telegram-translation-preview-panel {
  min-height: 48px;
  width: 100%;
  box-sizing: border-box;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) 34px;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  font-size: 14px;
  background-color: #333;
  border-radius: 12px 12px 0 0;
  box-shadow: none !important;
  pointer-events: auto;
}

.kt4-telegram-translation-preview-panel-provider {
  grid-column: 1;
  justify-self: start;
}

.kt4-telegram-translation-preview-panel-ai {
  grid-column: 3;
  justify-self: end;
}

.kt4-telegram-translation-preview-panel-provider,
.kt4-telegram-translation-preview-panel-ai {
  appearance: none;
  width: 30px;
  height: 30px;
  min-width: 30px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: rgba(255, 255, 255, 0.84);
  background: rgba(255, 255, 255, 0.08);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  font-weight: 700;
  cursor: pointer;
  pointer-events: auto;
  position: relative;
  overflow: visible;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, transform 120ms ease, box-shadow 120ms ease;
}

.kt4-telegram-translation-preview-panel-provider:hover,
.kt4-telegram-translation-preview-panel-provider:focus-visible,
.kt4-telegram-translation-preview-panel-ai:hover,
.kt4-telegram-translation-preview-panel-ai:focus-visible {
  outline: none;
  border-color: rgba(122, 92, 255, 0.72);
  background: rgba(122, 92, 255, 0.2);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-telegram-translation-preview-panel-provider.is-active {
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
}

.kt4-telegram-translation-preview-panel-provider[data-kt4-provider-kind="google"] {
  background: rgba(255, 255, 255, 0.96);
  color: #5f6368;
  border-color: transparent;
}

.kt4-telegram-translation-preview-panel-provider[data-kt4-provider-kind="generic"] {
  background: rgba(255, 255, 255, 0.92);
  color: #374151;
  border-color: transparent;
}

.kt4-telegram-translation-preview-panel-provider svg,
.kt4-telegram-translation-preview-panel-ai svg {
  width: 16px;
  height: 16px;
  display: block;
}

.kt4-telegram-translation-preview-panel-provider path {
  fill: currentColor;
}

.kt4-telegram-translation-preview-panel-provider[data-kt4-provider-kind="ai"] rect {
  fill: transparent;
}

.kt4-telegram-translation-preview-panel-provider[data-kt4-provider-kind="ai"] text {
  fill: currentColor;
  font-family: Arial, sans-serif;
  font-weight: 1000;
}

.kt4-telegram-translation-preview-panel-provider [data-kt4-message-display-provider-text="true"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  line-height: 1;
}

.kt4-telegram-translation-preview-panel-ai.is-active {
  border-color: rgba(122, 92, 255, 0.9);
  background: rgba(122, 92, 255, 0.86);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-telegram-translation-preview-panel-ai.is-send-ready {
  border-color: var(--kt4-tg-accent-strong, rgba(101, 74, 235, 0.98));
  background: var(--kt4-tg-accent, rgba(122, 92, 255, 0.94));
  color: #fff;
  font-weight: 800;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18), 0 8px 18px rgba(122, 92, 255, 0.28);
}

.kt4-telegram-translation-preview-panel-ai.is-disabled {
  opacity: 0.56;
}

.kt4-telegram-translation-preview-panel-ai.is-pending {
  opacity: 1;
  background: var(--kt4-tg-accent, rgba(122, 92, 255, 0.94)) !important;
  border-color: var(--kt4-tg-accent-strong, rgba(101, 74, 235, 0.98)) !important;
  color: var(--kt4-tg-preview-active-text, rgba(255, 255, 255, 0.98)) !important;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18), 0 0 18px rgba(122, 92, 255, 0.48) !important;
  transform: translateY(-1px) scale(1.04);
  animation: kt4-telegram-ai-composer-button-breathe 880ms ease-in-out infinite;
}

.kt4-telegram-translation-preview-panel-ai.is-pending::before {
  content: "";
  position: absolute;
  inset: -5px;
  border: 2px solid rgba(122, 92, 255, 0.5);
  border-radius: 14px;
  pointer-events: none;
  animation: kt4-telegram-ai-composer-ring 1100ms ease-out infinite;
}

.kt4-telegram-translation-preview-panel-ai.is-pending::after {
  content: "";
  position: absolute;
  top: -3px;
  right: -3px;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #22d3ee;
  box-shadow: 0 0 0 2px var(--kt4-tg-preview-bg, rgba(51, 51, 51, 0.98)), 0 0 10px rgba(34, 211, 238, 0.9);
  pointer-events: none;
  animation: kt4-telegram-ai-composer-dot 760ms ease-in-out infinite;
}

.kt4-telegram-translation-preview-shell[data-kt4-state="loading"] .kt4-telegram-translation-preview-panel-ai.is-active,
.kt4-telegram-translation-preview-shell[data-kt4-state="loading"] .kt4-telegram-translation-preview-panel-ai.is-pending {
  animation: kt4-telegram-ai-composer-button-breathe 880ms ease-in-out infinite;
}

.kt4-telegram-translation-preview-content {
  grid-column: 2;
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  justify-content: flex-start;
  align-items: stretch;
  overflow: hidden;
  padding: 0;
  background: transparent;
  border-radius: 0;
  box-sizing: border-box;
  text-align: left;
}

.kt4-telegram-translation-preview-content .custom-scroll.input-scroller,
.kt4-telegram-translation-preview-content .input-scroller-content {
  overflow: visible !important;
}

.kt4-telegram-translation-preview-content > div {
  min-height: unset !important;
}

.kt4-telegram-translation-preview-text {
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.96);
  white-space: pre-wrap;
  overflow: hidden;
  margin: 0;
  word-break: break-word;
  text-align: left;
  padding-left: 0;
}

.kt4-telegram-translation-preview::after {
  display: none;
}

.kt4-telegram-translation-preview-shell[data-kt4-state="disabled"] .kt4-telegram-translation-preview-text,
.kt4-telegram-translation-preview-shell[data-kt4-state="idle"] .kt4-telegram-translation-preview-text {
  color: rgba(255, 255, 255, 0.72);
}

.kt4-telegram-translation-preview-shell[data-kt4-state="loading"] .kt4-telegram-translation-preview-panel {
  position: relative;
  overflow: hidden;
}

.kt4-telegram-translation-preview-shell[data-kt4-state="loading"] .kt4-telegram-translation-preview-panel::after {
  content: "";
  position: absolute;
  left: 42px;
  right: 42px;
  top: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(122, 92, 255, 0.18), rgba(34, 211, 238, 0.72), rgba(122, 92, 255, 0.18), transparent);
  transform: translateX(-72%);
  animation: kt4-telegram-ai-composer-panel-sweep 1250ms ease-in-out infinite;
  pointer-events: none;
}

.kt4-telegram-translation-preview-shell[data-kt4-state="loading"] .kt4-telegram-translation-preview-text {
  position: relative;
  padding-left: 18px;
  color: rgba(255, 255, 255, 0.84);
  animation: kt4-telegram-ai-composer-text-pulse 920ms ease-in-out infinite;
}

.kt4-telegram-translation-preview-shell[data-kt4-state="loading"] .kt4-telegram-translation-preview-text::before {
  content: "";
  position: absolute;
  left: 0;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  border: 2px solid rgba(122, 92, 255, 0.34);
  border-top-color: rgba(34, 211, 238, 0.96);
  box-sizing: border-box;
  animation: kt4-telegram-ai-composer-spin 720ms linear infinite;
}

.kt4-telegram-translation-preview-shell[data-kt4-state="error"] .kt4-telegram-translation-preview-text {
  color: rgba(255, 156, 156, 0.94);
}

:root[data-kt4-desktop-theme="light"],
body[data-kt4-desktop-theme="light"] {
  --kt4-tg-composer-bg: rgba(255, 255, 255, 0.98);
  --kt4-tg-composer-border: rgba(15, 23, 42, 0.12);
  --kt4-tg-composer-text: rgba(15, 23, 42, 0.9);
  --kt4-tg-composer-muted: rgba(71, 85, 105, 0.58);
  --kt4-tg-composer-shadow: rgba(15, 23, 42, 0.12);
  --kt4-tg-preview-bg: rgba(255, 255, 255, 0.96);
  --kt4-tg-preview-control-bg: rgba(248, 250, 252, 0.92);
  --kt4-tg-preview-border: rgba(15, 23, 42, 0.12);
  --kt4-tg-preview-text: rgba(15, 23, 42, 0.88);
  --kt4-tg-preview-muted: rgba(71, 85, 105, 0.68);
  --kt4-tg-preview-control-text: rgba(30, 41, 59, 0.78);
  --kt4-tg-preview-pill-text: rgba(30, 41, 59, 0.74);
  --kt4-tg-preview-active-text: rgba(255, 255, 255, 0.98);
  --kt4-tg-accent: rgba(91, 87, 255, 0.92);
  --kt4-tg-accent-strong: rgba(75, 70, 230, 0.98);
  --kt4-tg-accent-soft: rgba(91, 87, 255, 0.16);
}

:root[data-kt4-desktop-theme="dark"],
body[data-kt4-desktop-theme="dark"] {
  --kt4-tg-composer-bg: rgba(36, 39, 45, 0.98);
  --kt4-tg-composer-border: rgba(255, 255, 255, 0.16);
  --kt4-tg-composer-text: rgba(255, 255, 255, 0.94);
  --kt4-tg-composer-muted: rgba(255, 255, 255, 0.46);
  --kt4-tg-composer-shadow: rgba(0, 0, 0, 0.24);
  --kt4-tg-preview-bg: rgba(51, 51, 51, 0.98);
  --kt4-tg-preview-control-bg: rgba(51, 51, 51, 0.82);
  --kt4-tg-preview-border: rgba(255, 255, 255, 0.18);
  --kt4-tg-preview-text: rgba(255, 255, 255, 0.94);
  --kt4-tg-preview-muted: rgba(255, 255, 255, 0.7);
  --kt4-tg-preview-control-text: rgba(255, 255, 255, 0.86);
  --kt4-tg-preview-pill-text: rgba(255, 255, 255, 0.8);
  --kt4-tg-preview-active-text: rgba(255, 255, 255, 0.98);
  --kt4-tg-accent: rgba(122, 92, 255, 0.94);
  --kt4-tg-accent-strong: rgba(101, 74, 235, 0.98);
  --kt4-tg-accent-soft: rgba(122, 92, 255, 0.22);
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-shell,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-shell,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-shell,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-shell,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel {
  background: var(--kt4-tg-preview-bg) !important;
  color: var(--kt4-tg-preview-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-provider-menu,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-provider-menu,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-provider-menu,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-provider-menu {
  background: var(--kt4-tg-preview-bg) !important;
  border-color: var(--kt4-tg-preview-border) !important;
  color: var(--kt4-tg-preview-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-source-toggle,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-source-option,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-tab,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-pill,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-provider-option,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-source-toggle,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-source-option,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-tab,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-pill,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-provider-option,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-source-toggle,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-source-option,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-tab,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-pill,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-provider-option,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-source-toggle,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-source-option,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-tab,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-pill,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-provider-option {
  background: var(--kt4-tg-preview-control-bg) !important;
  border-color: var(--kt4-tg-preview-border) !important;
  color: var(--kt4-tg-preview-control-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-pill,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-pill,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-pill,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-pill {
  color: var(--kt4-tg-preview-pill-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-pill.is-disabled,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-pill.is-disabled,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-pill.is-disabled,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-pill.is-disabled {
  color: var(--kt4-tg-preview-muted) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai.is-disabled,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai.is-disabled,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai.is-disabled,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai.is-disabled {
  color: var(--kt4-tg-preview-muted) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-tab.is-active,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-tab.is-active,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-tab.is-active,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-tab.is-active,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-source-option.is-active,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-source-option.is-active,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-source-option.is-active,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-source-option.is-active,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai.is-active,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai.is-active,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai.is-active,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai.is-active {
  background: var(--kt4-tg-accent) !important;
  border-color: var(--kt4-tg-accent) !important;
  color: var(--kt4-tg-preview-active-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai.is-pending,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai.is-pending,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-panel-ai.is-pending,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-panel-ai.is-pending {
  opacity: 1 !important;
  background: var(--kt4-tg-accent) !important;
  border-color: var(--kt4-tg-accent-strong) !important;
  color: var(--kt4-tg-preview-active-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-text,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-text,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-text,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-text {
  color: var(--kt4-tg-preview-text) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-shell[data-kt4-state="disabled"] .kt4-telegram-translation-preview-text,
:root[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-shell[data-kt4-state="idle"] .kt4-telegram-translation-preview-text,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-shell[data-kt4-state="disabled"] .kt4-telegram-translation-preview-text,
:root[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-shell[data-kt4-state="idle"] .kt4-telegram-translation-preview-text,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-shell[data-kt4-state="disabled"] .kt4-telegram-translation-preview-text,
body[data-kt4-desktop-theme="light"] .kt4-telegram-translation-preview-shell[data-kt4-state="idle"] .kt4-telegram-translation-preview-text,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-shell[data-kt4-state="disabled"] .kt4-telegram-translation-preview-text,
body[data-kt4-desktop-theme="dark"] .kt4-telegram-translation-preview-shell[data-kt4-state="idle"] .kt4-telegram-translation-preview-text {
  color: var(--kt4-tg-preview-muted) !important;
}

@keyframes kt4-telegram-ai-retranslate-pulse {
  from {
    filter: brightness(1);
  }
  to {
    filter: brightness(1.12);
  }
}

@keyframes kt4-telegram-ai-composer-button-breathe {
  0%, 100% {
    filter: brightness(1);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 0 12px rgba(122, 92, 255, 0.34);
  }
  50% {
    filter: brightness(1.16);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.28), 0 0 22px rgba(34, 211, 238, 0.54);
  }
}

@keyframes kt4-telegram-ai-composer-ring {
  0% {
    opacity: 0.72;
    transform: scale(0.88);
  }
  100% {
    opacity: 0;
    transform: scale(1.28);
  }
}

@keyframes kt4-telegram-ai-composer-dot {
  0%, 100% {
    opacity: 0.62;
    transform: scale(0.82);
  }
  50% {
    opacity: 1;
    transform: scale(1.18);
  }
}

@keyframes kt4-telegram-ai-composer-panel-sweep {
  0% {
    transform: translateX(-72%);
  }
  100% {
    transform: translateX(72%);
  }
}

@keyframes kt4-telegram-ai-composer-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes kt4-telegram-ai-composer-text-pulse {
  0%, 100% {
    opacity: 0.78;
  }
  50% {
    opacity: 1;
  }
}

[data-kt4-message-display-bubble="true"] {
  position: relative !important;
}

.bubble-content[data-kt4-message-display-active="true"],
.message-content-wrapper[data-kt4-message-display-active="true"],
[data-kt4-message-display-active="true"] {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-start !important;
}

.bubble-content[data-kt4-message-display-active="true"][data-kt4-message-display-direction="outgoing"],
.message-content-wrapper[data-kt4-message-display-active="true"][data-kt4-message-display-direction="outgoing"],
[data-kt4-message-display-active="true"][data-kt4-message-display-direction="outgoing"] {
  align-items: flex-end !important;
}

[data-kt4-message-display-active="true"] > [data-kt4-message-display-native="true"] {
  border-bottom-left-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}

.kt4-telegram-message-display-translation.kt4-message-display {
  position: relative !important;
  box-sizing: border-box !important;
  display: block !important;
  width: var(--kt4-message-display-width, auto) !important;
  max-width: var(--kt4-message-display-width, 100%) !important;
  min-width: 200px !important;
  min-height: 34px !important;
  margin: 0 !important;
  padding: 8px 48px 8px 12px !important;
  color: rgba(255, 255, 255, 0.98) !important;
  background: rgb(0, 204, 94) !important;
  border-radius: 0 0 0 5px !important;
  font: inherit !important;
  font-weight: 500 !important;
  line-height: 1.42 !important;
  letter-spacing: 0 !important;
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
  pointer-events: auto !important;
  user-select: text !important;
  overflow: visible !important;
  z-index: 1 !important;
}

.message-content-wrapper[data-kt4-message-display-active="true"],
.message-content-wrapper[data-kt4-message-display-bubble="true"] {
  position: relative !important;
  overflow: visible !important;
}

.kt4-telegram-message-display-translation.kt4-message-display[data-kt4-direction="incoming"] {
  margin-left: 0 !important;
  margin-right: auto !important;
  border-radius: 0 0 5px 0 !important;
}

.kt4-telegram-message-display-translation.kt4-message-display[data-kt4-direction="outgoing"] {
  margin-left: auto !important;
  margin-right: 0 !important;
  border-radius: 0 0 0 5px !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-text="true"] {
  display: block !important;
  max-width: 100% !important;
  min-width: 0 !important;
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"] {
  position: absolute !important;
  left: -28px !important;
  bottom: 4px !important;
  width: 20px !important;
  height: 20px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 6px !important;
  background: rgba(255, 255, 255, 0.96) !important;
  color: #1f2937 !important;
  border: none !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18) !important;
  opacity: 0.72 !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  user-select: none !important;
  overflow: hidden !important;
  transition: opacity 120ms ease, box-shadow 120ms ease, transform 120ms ease !important;
}

.kt4-telegram-message-display-translation[data-kt4-direction="incoming"] [data-kt4-message-display-provider="true"] {
  left: auto !important;
  right: -28px !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"]:hover,
.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"]:focus-visible,
.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-retranslate-pending="true"] {
  opacity: 1 !important;
  outline: none !important;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.24) !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"] svg {
  width: 12px !important;
  height: 12px !important;
  display: block !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="google"] {
  color: #5f6368 !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="google"] path {
  fill: currentColor !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="ai"] rect {
  fill: transparent !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="ai"] text {
  fill: #186356 !important;
  font-family: Arial, sans-serif !important;
  font-weight: 1000 !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="generic"] {
  background: rgba(255, 255, 255, 0.92) !important;
  color: #374151 !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  letter-spacing: 0 !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-provider="true"] [data-kt4-message-display-provider-text="true"] {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  height: 100% !important;
  line-height: 1 !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"] {
  position: absolute !important;
  right: 8px !important;
  bottom: 6px !important;
  width: 20px !important;
  height: 20px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 6px !important;
  background: rgba(99, 102, 241, 0.94) !important;
  color: rgba(255, 255, 255, 0.96) !important;
  border: 1px solid rgba(255, 255, 255, 0.28) !important;
  box-shadow: 0 6px 16px rgba(79, 70, 229, 0.28) !important;
  opacity: 0.9 !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  user-select: none !important;
  overflow: hidden !important;
  transition: opacity 120ms ease, background-color 120ms ease, box-shadow 120ms ease, transform 120ms ease !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"]:hover,
.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"]:focus-visible,
.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"][data-kt4-retranslate-pending="true"] {
  opacity: 1 !important;
  outline: none !important;
  background: rgba(79, 70, 229, 1) !important;
  box-shadow: 0 8px 20px rgba(79, 70, 229, 0.36) !important;
  transform: translateY(-1px) !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"][data-kt4-disabled="true"] {
  opacity: 0.45 !important;
  cursor: not-allowed !important;
  pointer-events: auto !important;
  box-shadow: 0 4px 10px rgba(79, 70, 229, 0.16) !important;
  transform: none !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"] svg {
  width: 14px !important;
  height: 14px !important;
  display: block !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-ai-action="true"] text {
  fill: currentColor !important;
  font-family: Arial, sans-serif !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-notice="true"] {
  position: absolute !important;
  right: 8px !important;
  bottom: 30px !important;
  max-width: calc(100% - 16px) !important;
  box-sizing: border-box !important;
  padding: 3px 7px !important;
  border-radius: 7px !important;
  background: rgba(15, 23, 42, 0.88) !important;
  color: rgba(255, 255, 255, 0.94) !important;
  font-size: 11px !important;
  font-weight: 650 !important;
  line-height: 1.35 !important;
  letter-spacing: 0 !important;
  opacity: 0 !important;
  transform: translateY(4px) !important;
  pointer-events: none !important;
  transition: opacity 140ms ease, transform 140ms ease !important;
  z-index: 3 !important;
}

.kt4-telegram-message-display-translation [data-kt4-message-display-notice="true"][data-kt4-visible="true"] {
  opacity: 1 !important;
  transform: translateY(0) !important;
}

[data-kt4-message-display-original-tail-hidden="true"] {
  display: none !important;
}

[data-kt4-message-display-active="true"] > .message-content[data-kt4-message-display-native="true"] .svg-appendix:not([data-kt4-message-display-tail="true"]),
[data-kt4-message-display-active="true"] > .message-content[data-kt4-message-display-native="true"] > .svg-appendix:not([data-kt4-message-display-tail="true"]) {
  display: none !important;
}

.message-content-wrapper[data-kt4-message-display-active="true"] > [data-kt4-message-display-tail="true"] {
  position: absolute !important;
  right: var(--kt4-message-display-tail-offset, -9px) !important;
  bottom: 0 !important;
  top: auto !important;
  display: block !important;
  width: var(--kt4-message-display-tail-width, 9px) !important;
  height: var(--kt4-message-display-tail-height, 20px) !important;
  color: rgb(0, 204, 94) !important;
  pointer-events: none !important;
  overflow: visible !important;
  z-index: 0 !important;
  transform: none !important;
}

.message-content-wrapper[data-kt4-message-display-direction="incoming"] > [data-kt4-message-display-tail="true"] {
  left: var(--kt4-message-display-tail-offset, -9px) !important;
  right: auto !important;
}

.message-content-wrapper[data-kt4-message-display-active="true"] > [data-kt4-message-display-tail="true"] .corner {
  fill: rgb(0, 204, 94) !important;
  color: rgb(0, 204, 94) !important;
}

.kt4-telegram-message-display-translation[data-kt4-state="pending"] {
  color: rgba(255, 255, 255, 0.72) !important;
}

.kt4-telegram-message-display-translation[data-kt4-state="failed"] {
  color: rgba(255, 230, 230, 0.96) !important;
}

.kt4-telegram-message-display-translation[data-kt4-retranslate-pending="true"] {
  color: rgba(255, 255, 255, 0.86) !important;
}

.kt4-telegram-message-display-translation[hidden],
.kt4-telegram-message-display-translation[data-kt4-state="skipped"] {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  min-width: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}

.kt4-telegram-inline-tag-row {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  min-height: 16px !important;
  min-width: 0 !important;
  overflow: hidden !important;
  flex-wrap: nowrap !important;
  width: 100% !important;
  flex: 0 0 auto !important;
}

.kt4-telegram-inline-tag-row > * {
  min-width: 0 !important;
}

.kt4-telegram-inline-tag-row > :not(.kt4-telegram-conversation-tags) {
  flex: 0 1 auto !important;
}

.kt4-telegram-native-chat-tag-row,
.kt4-telegram-native-chat-tag-row-active {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  min-width: 0 !important;
  overflow: hidden !important;
  flex-wrap: nowrap !important;
  width: 100% !important;
}

.kt4-telegram-native-chat-tag-row > *,
.kt4-telegram-native-chat-tag-row-active > * {
  min-width: 0 !important;
}

.kt4-telegram-conversation-tags {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 4px;
  width: auto;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  pointer-events: auto;
  flex: 0 1 auto;
  align-self: center;
  min-height: 16px;
  vertical-align: middle;
}

.kt4-telegram-native-chat-tag-row > .kt4-telegram-conversation-tags,
.kt4-telegram-native-chat-tag-row-active > .kt4-telegram-conversation-tags {
  flex: 1 1 auto !important;
  width: 0 !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
}

.kt4-telegram-conversation-tags-viewport {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  white-space: nowrap;
  scrollbar-width: none;
  -ms-overflow-style: none;
  pointer-events: auto;
}

.kt4-telegram-conversation-tags-viewport::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.kt4-telegram-conversation-tags-track {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: max-content;
  padding-right: 2px;
}

.kt4-telegram-native-chat-tag {
  flex: 0 0 auto;
  min-width: 0;
  max-width: 88px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  align-self: center;
  color: var(--kt4-chat-tag-fg, inherit) !important;
  background: var(--kt4-chat-tag-bg, transparent) !important;
  box-shadow: none !important;
}

.kt4-telegram-conversation-tags-scroll {
  display: none;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  margin-left: 2px;
  padding: 0;
  border: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.82);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  pointer-events: auto;
  position: sticky;
  right: 0;
  z-index: 8;
}

.kt4-telegram-conversation-tags[data-kt4-scrollable="true"] .kt4-telegram-conversation-tags-scroll {
  display: inline-flex;
}

.kt4-telegram-conversation-tags[data-kt4-scrollable="true"][data-kt4-scroll-end="true"] .kt4-telegram-conversation-tags-scroll {
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.64);
}

.kt4-telegram-conversation-tag-chip {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  max-width: 72px;
  min-width: 0;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  color: rgba(255, 255, 255, 0.92);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.kt4-telegram-conversation-tag-chip--overflow {
  background: rgba(255, 255, 255, 0.12);
  color: rgba(255, 255, 255, 0.72);
}

.kt4-telegram-header-tags {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  gap: 4px;
  left: 8px;
  right: 8px;
  bottom: -28px;
  height: 24px;
  box-sizing: border-box;
  padding: 0 8px;
  margin: 0;
  min-width: 0;
  max-width: none;
  overflow: hidden;
  pointer-events: auto;
  position: absolute;
  z-index: 3;
  white-space: nowrap;
  text-align: center;
}

.kt4-telegram-header-tags .kt4-telegram-conversation-tag-chip {
  flex: 0 0 auto;
  max-width: 168px;
  height: 20px;
  font-size: 11px;
  cursor: help;
  pointer-events: auto;
  transition: transform 120ms ease, filter 120ms ease, box-shadow 120ms ease;
}

.kt4-telegram-header-tags .kt4-telegram-conversation-tag-chip:hover,
.kt4-telegram-header-tags .kt4-telegram-conversation-tag-chip:focus-visible {
  transform: translateY(-1px);
  filter: brightness(1.04);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.22);
  outline: none;
}

.kt4-telegram-header-tag-tooltip {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 2147483647;
  max-width: 240px;
  padding: 4px 8px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.94);
  color: #fff;
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  visibility: hidden;
  transform: translateY(2px);
  transition: opacity 120ms ease, transform 120ms ease, visibility 120ms ease;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.24);
}

.kt4-telegram-header-tag-tooltip--visible {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}
`;

const whatsappAdapterRuntime = String.raw`
KT4Runtime.define({
  async bootstrap(args) {
    const bridge = args.bridgeApi;
    const target = args.target;
    if (!bridge || !target || !args.document || !args.window) {
      return;
    }

    const document = args.document;
    const window = args.window;
    window.__kt4WhatsAppPageRuntimeInstalled = true;
    window.__kt4WhatsAppArtifactRuntimeInstalled = true;
    if (window.__kt4WhatsAppArtifactRuntimeBootstrapped) {
      await bridge.log('info', 'whatsapp artifact runtime already bootstrapped', {
        pluginId: args.plugin && args.plugin.pluginId,
        viewId: target.viewId,
        accountId: target.accountId
      });
      return;
    }
    window.__kt4WhatsAppArtifactRuntimeBootstrapped = true;

    if (args.preparedArtifacts && args.preparedArtifacts.styles) {
      const styleId = 'kt4-whatsapp-artifact-style';
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = args.preparedArtifacts.styles;
        document.head.appendChild(style);
      }
    }

    let lastAuthFingerprint = '';
    let lastSessionFingerprint = '';
    let lastInputFingerprint = '';
    let lastConversationEditFingerprint = '';
    let lastUnreadCountFingerprint = '';
    let conversationListDecorationScheduled = false;
    let conversationListDecorationInFlight = false;
    let conversationListDecorationRerunRequested = false;
    let conversationListDecorationLastFingerprint = '';
    let conversationListDecorationForceRefresh = false;
    let checkpointSeq = 1;
    let probeScheduled = false;
    let mutationProbeLastScheduledAt = 0;
    let unreadCountProbeScheduled = false;
    let unreadCountProbeInFlight = false;
    let lastAccountSnapshot = null;
    let lastAccountSnapshotAt = 0;
    let outgoingSendStateEmitScheduled = false;
    let outgoingSendStateEmitReason = 'bootstrap';
    let outgoingSendPreparing = false;
    let outgoingSendBoundInput = null;
    let outgoingSendBoundInputKeydownHandler = null;
    let outgoingSendBoundButton = null;
    let outgoingSendBoundButtonClickHandler = null;
    let outgoingSendGlobalKeydownHandler = null;
    let outgoingSendGlobalBeforeInputHandler = null;
    let managedComposerShell = null;
    let managedComposerInput = null;
    let managedComposerNativeInput = null;
    let managedComposerSendButton = null;
    let managedComposerLayout = null;
    let managedComposerLayoutRaf = 0;
    let managedComposerLayoutObservedFooter = null;
    let managedComposerLayoutObserver = null;
    let managedComposerResizeHandler = null;
    let managedComposerConversationId = '';
    let managedComposerDraftVersion = 0;
    let managedComposerComposing = false;
    let managedComposerState = 'idle';
    const managedComposerDrafts = window.__kt4WhatsAppManagedComposerDrafts instanceof Map
      ? window.__kt4WhatsAppManagedComposerDrafts
      : new Map();
    window.__kt4WhatsAppManagedComposerDrafts = managedComposerDrafts;
    const conversationListDecorationRenderCache = new Map();
    const seenMessageKeys = window.__kt4WhatsAppArtifactSeenMessageKeys || {};
    window.__kt4WhatsAppArtifactSeenMessageKeys = seenMessageKeys;
    const deletedMessageKeys = window.__kt4WhatsAppArtifactDeletedMessageKeys || {};
    window.__kt4WhatsAppArtifactDeletedMessageKeys = deletedMessageKeys;
    const outgoingSendReplayGuard =
      window.__kt4WhatsAppOutgoingSendReplayGuard &&
      typeof window.__kt4WhatsAppOutgoingSendReplayGuard === 'object'
        ? window.__kt4WhatsAppOutgoingSendReplayGuard
        : {};
    window.__kt4WhatsAppOutgoingSendReplayGuard = outgoingSendReplayGuard;
    const outgoingSendPendingEchoes = Array.isArray(window.__kt4WhatsAppOutgoingSendPendingEchoes)
      ? window.__kt4WhatsAppOutgoingSendPendingEchoes
      : [];
    window.__kt4WhatsAppOutgoingSendPendingEchoes = outgoingSendPendingEchoes;
    const outgoingSendDiagnostics =
      window.__kt4WhatsAppOutgoingSendDiagnostics &&
      typeof window.__kt4WhatsAppOutgoingSendDiagnostics === 'object'
        ? window.__kt4WhatsAppOutgoingSendDiagnostics
        : {};
    window.__kt4WhatsAppOutgoingSendDiagnostics = outgoingSendDiagnostics;
    if (!outgoingSendDiagnostics.status) {
      outgoingSendDiagnostics.status = 'early';
    }
    if (typeof outgoingSendDiagnostics.bindCount !== 'number') {
      outgoingSendDiagnostics.bindCount = 0;
    }
    if (typeof outgoingSendDiagnostics.prepareCount !== 'number') {
      outgoingSendDiagnostics.prepareCount = 0;
    }
    if (typeof outgoingSendDiagnostics.blockedCount !== 'number') {
      outgoingSendDiagnostics.blockedCount = 0;
    }
    if (typeof outgoingSendDiagnostics.failedCount !== 'number') {
      outgoingSendDiagnostics.failedCount = 0;
    }
    if (typeof outgoingSendDiagnostics.replayCount !== 'number') {
      outgoingSendDiagnostics.replayCount = 0;
    }
    if (typeof outgoingSendDiagnostics.echoMatchedCount !== 'number') {
      outgoingSendDiagnostics.echoMatchedCount = 0;
    }
    const messageDisplayTranslationState =
      window.__kt4WhatsAppMessageDisplayTranslationState &&
      typeof window.__kt4WhatsAppMessageDisplayTranslationState === 'object'
        ? window.__kt4WhatsAppMessageDisplayTranslationState
        : {};
    window.__kt4WhatsAppMessageDisplayTranslationState = messageDisplayTranslationState;
    const whatsAppMessageDisplayTranslationSuppressedFingerprints = new Map();
    let messageDisplayTranslationInFlight = false;
    let messageDisplayTranslationRerunRequested = false;
    let translationPreviewMode = 'forward';
    let translationPreviewSourceMode = 'auto';
    let translationPreviewActiveProvider = 'local';
    let translationPreviewContextFingerprint = '';
    let translationPreviewContext = null;
    let translationPreviewComposing = false;
    let translationPreviewLastRenderFingerprint = '';
    let translationPreviewLastRenderState = '';
    let translationPreviewBoundInput = null;
    let translationPreviewBoundInputHandler = null;
    let translationPreviewBoundCompositionStartHandler = null;
    let translationPreviewBoundCompositionEndHandler = null;
    let translationPreviewDebounceTimer = 0;
    let translationPreviewProviderSelectionPending = false;
    let translationPreviewLanguageSelectionPending = false;
    let translationPreviewInFlightToken = 0;
    let translationPreviewOutgoingStatus = null;
    let translationPreviewAIReplyDraft = null;
    let translationPreviewForwardCache = null;
    let aiMessageDisplayRetranslateAvailability = null;
    let aiMessageDisplayRetranslateAvailabilityPromise = null;
    let accountProfileProbeInFlight = false;
    let accountProfileProbeRestoreScheduled = false;
    let accountProfileProbeAttempts = 0;
    let accountProfileProbeLastAt = 0;
    let accountProfileProbeLastCompletedAt = 0;
    const WHATSAPP_ACCOUNT_PROFILE_REFRESH_INTERVAL_MS = 30 * 60 * 1000;
    const WHATSAPP_ACCOUNT_PROFILE_MISSING_RETRY_LIMIT = 2;
    const WHATSAPP_ACCOUNT_PROFILE_PROBE_MIN_INTERVAL_MS = 8000;
    const WHATSAPP_ACCOUNT_SNAPSHOT_TTL_MS = 5000;
    const WHATSAPP_MUTATION_PROBE_MIN_INTERVAL_MS = 750;
    const WHATSAPP_ACCOUNT_AVATAR_BLOB_MAX_BYTES = 2 * 1024 * 1024;
    const whatsappAvatarDataUrlCache = new Map();
    const whatsappAvatarDataUrlInflight = new Set();
    if (typeof messageDisplayTranslationState.requestCount !== 'number') {
      messageDisplayTranslationState.requestCount = 0;
    }
    if (typeof messageDisplayTranslationState.cachedCount !== 'number') {
      messageDisplayTranslationState.cachedCount = 0;
    }
    if (typeof messageDisplayTranslationState.queuedCount !== 'number') {
      messageDisplayTranslationState.queuedCount = 0;
    }
    if (typeof messageDisplayTranslationState.readyCount !== 'number') {
      messageDisplayTranslationState.readyCount = 0;
    }
    if (typeof messageDisplayTranslationState.pendingCount !== 'number') {
      messageDisplayTranslationState.pendingCount = 0;
    }
    if (typeof messageDisplayTranslationState.failedCount !== 'number') {
      messageDisplayTranslationState.failedCount = 0;
    }
    if (typeof messageDisplayTranslationState.skippedCount !== 'number') {
      messageDisplayTranslationState.skippedCount = 0;
    }
    if (typeof messageDisplayTranslationState.realtimeTriggerCount !== 'number') {
      messageDisplayTranslationState.realtimeTriggerCount = 0;
    }
    if (typeof messageDisplayTranslationState.conversationOpenReuseTriggerCount !== 'number') {
      messageDisplayTranslationState.conversationOpenReuseTriggerCount = 0;
    }
    if (typeof messageDisplayTranslationState.lastConversationOpenReuseCandidateCount !== 'number') {
      messageDisplayTranslationState.lastConversationOpenReuseCandidateCount = 0;
    }
    [
      'visibleTranslationCount',
      'hiddenTranslationCount',
      'skippedRemovedCount',
      'emptyReadySuppressedCount',
      'blankVisibleCount'
    ].forEach((key) => {
      if (typeof messageDisplayTranslationState[key] !== 'number') {
        messageDisplayTranslationState[key] = 0;
      }
    });
    const conversationEditRowNodeIds = new WeakMap();
    let conversationEditRowSeq = 1;
    window.__kt4ForceWhatsAppOutgoingSendProbe = () => {
      scheduleProbe('force_probe');
      return snapshotOutgoingSendDiagnostics();
    };
    window.__kt4ForceWhatsAppRuntimeProbe = () => {
      const sessionSnapshot = readConversationSnapshot();
      const composer = findComposerElement();
      const sendButton = findOutgoingSendButton(composer);
      scheduleProbe('force_probe');
      return {
        authState: resolveAuthState(),
        sessionSnapshot: sessionSnapshot || null,
        input: describeOutgoingSendElement(composer),
        sendButton: describeOutgoingSendElement(sendButton),
        outgoingSend: snapshotOutgoingSendDiagnostics(),
        messageDisplayTranslation: window.__kt4WhatsAppMessageDisplayTranslationState || null,
        bootstrapped: !!window.__kt4WhatsAppArtifactRuntimeBootstrapped
      };
    };

    const now = () => new Date().toISOString();
    const normalizeText = (value) =>
      typeof value === 'string'
        ? value.replace(/\u200e/g, '').replace(/\s+/g, ' ').trim()
        : '';

    function normalizeWhatsAppMessageDisplayText(value) {
      return normalizeText(
        String(value == null ? '' : value)
          .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
          .replace(/\u00a0/g, ' ')
      );
    }

    function hasEffectiveWhatsAppMessageDisplayText(value) {
      return Boolean(normalizeWhatsAppMessageDisplayText(value));
    }

    function pruneWhatsAppMessageDisplayTranslationSuppressedFingerprints(nowMs) {
      const nowMsValue = Number.isFinite(nowMs) ? nowMs : Date.now();
      for (const [fingerprint, entry] of whatsAppMessageDisplayTranslationSuppressedFingerprints.entries()) {
        const recordedAt = entry && typeof entry.recordedAt === 'number' ? entry.recordedAt : 0;
        if (!recordedAt || nowMsValue - recordedAt > 5 * 60 * 1000) {
          whatsAppMessageDisplayTranslationSuppressedFingerprints.delete(fingerprint);
        }
      }
    }

    function rememberWhatsAppMessageDisplayTranslationSuppressed(fingerprint, reasonCode, nowMs) {
      if (!fingerprint) {
        return;
      }
      const nowMsValue = Number.isFinite(nowMs) ? nowMs : Date.now();
      pruneWhatsAppMessageDisplayTranslationSuppressedFingerprints(nowMsValue);
      whatsAppMessageDisplayTranslationSuppressedFingerprints.set(fingerprint, {
        recordedAt: nowMsValue,
        reasonCode: normalizeWhatsAppMessageDisplayText(reasonCode || 'skipped')
      });
    }

    function isWhatsAppMessageDisplayTranslationSuppressed(fingerprint, nowMs) {
      if (!fingerprint) {
        return false;
      }
      pruneWhatsAppMessageDisplayTranslationSuppressedFingerprints(nowMs);
      return whatsAppMessageDisplayTranslationSuppressedFingerprints.has(fingerprint);
    }

    function updateWhatsAppMessageDisplayTranslationDiagnostics() {
      let visibleCount = 0;
      let hiddenCount = 0;
      let blankVisibleCount = 0;
      document.querySelectorAll('.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"]').forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }
        const rect = node.getBoundingClientRect();
        const style = window.getComputedStyle(node);
        const textNode = node.querySelector('[data-kt4-message-display-text="true"]');
        const text = normalizeWhatsAppMessageDisplayText(textNode ? textNode.textContent : node.textContent);
        const visible = !node.hidden && style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
        if (visible) {
          visibleCount += 1;
          if (!text) {
            blankVisibleCount += 1;
          }
        } else {
          hiddenCount += 1;
        }
      });
      messageDisplayTranslationState.visibleTranslationCount = visibleCount;
      messageDisplayTranslationState.hiddenTranslationCount = hiddenCount;
      messageDisplayTranslationState.blankVisibleCount = blankVisibleCount;
    }

    function isWhatsAppDeletedMessagePlaceholderText(value) {
      const text = normalizeText(value).toLowerCase();
      if (!text) {
        return false;
      }
      return (
        text === 'this message was deleted' ||
        text === 'you deleted this message' ||
        text === 'message deleted' ||
        text === 'deleted message' ||
        text === '此消息已删除' ||
        text === '你已删除这条消息' ||
        text === '你删除了这条消息' ||
        text === '消息已删除' ||
        text === '已删除消息'
      );
    }

    function isKt4OwnedNode(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      return !!node.closest(
        '[data-kt4-owned="true"], [data-kt4-owned="true"], ' +
          '[data-kt4-message-display-translation="true"], [data-kt4-message-display-translation="true"], ' +
          '[data-kt4-message-display-host="true"], [data-kt4-message-display-host="true"]'
      );
    }

    function readWhatsAppCompatDatasetValue(element, canonicalKey, legacyKey) {
      if (!(element instanceof HTMLElement)) {
        return '';
      }
      return normalizeText(element.dataset[canonicalKey] || element.dataset[legacyKey] || '');
    }

    function writeWhatsAppCompatDatasetValue(element, canonicalKey, legacyKey, value) {
      if (!(element instanceof HTMLElement)) {
        return;
      }
      if (value === undefined || value === null || value === '') {
        delete element.dataset[canonicalKey];
        delete element.dataset[legacyKey];
        return;
      }
      setWhatsAppDatasetValue(element, canonicalKey, String(value));
      setWhatsAppDatasetValue(element, legacyKey, String(value));
    }

    function clearWhatsAppPreparedOutgoingTranslation() {
      translationPreviewForwardCache = null;
    }

    function normalizeWhatsAppPreviewCredentialCount(value) {
      return typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? Math.floor(value)
        : undefined;
    }

    function rememberWhatsAppPreparedOutgoingTranslation(input) {
      const translatedText = normalizeText(input && input.translatedText);
      const sourceText = normalizeText(input && input.sourceText);
      if (!sourceText || !translatedText) {
        translationPreviewForwardCache = null;
        return;
      }
      translationPreviewForwardCache = {
        conversationId: normalizeText(input && input.conversationId),
        sourceText,
        sourceMode: input && input.sourceMode === 'specified' ? 'specified' : 'auto',
        requestedSourceLang: normalizeText(input && input.requestedSourceLang),
        targetLang: normalizeText(input && input.targetLang),
        provider: normalizeText(input && input.provider),
        translatedText,
        detectedSourceLang: normalizeText(input && input.detectedSourceLang),
        translationId: normalizeText(input && input.translationId),
        mode: normalizeText(input && input.mode),
        billingStatus: normalizeText(input && input.billingStatus),
        billingLedgerId: normalizeText(input && input.billingLedgerId),
        reservationId: normalizeText(input && input.reservationId),
        usageVersion: normalizeText(input && input.usageVersion),
        executionSide: normalizeText(input && input.executionSide),
        billableCharCount: normalizeWhatsAppPreviewCredentialCount(input && input.billableCharCount),
        chargedCharCount: normalizeWhatsAppPreviewCredentialCount(input && input.chargedCharCount),
        aiSourceKind: normalizeText(input && input.aiSourceKind),
        aiRequestFingerprint: normalizeText(input && input.aiRequestFingerprint),
        cachedAt: now()
      };
    }

    function resolveWhatsAppAIReplyDraftMatch(input) {
      const draft = translationPreviewAIReplyDraft;
      if (!draft || !input) {
        return null;
      }
      const sourceText = normalizeText(input.sourceText);
      if (!sourceText || sourceText !== normalizeText(draft.draftText)) {
        return null;
      }
      if (normalizeText(input.conversationId) !== normalizeText(draft.conversationId)) {
        return null;
      }
      if (normalizeText(input.targetLang) !== normalizeText(draft.targetLang)) {
        return null;
      }
      if (
        typeof draft.draftVersion === 'number' &&
        typeof managedComposerDraftVersion === 'number' &&
        draft.draftVersion !== managedComposerDraftVersion
      ) {
        return null;
      }
      return draft;
    }

    function isWhatsAppNativeComposerMirrored(inputNode, expectedText) {
      const nativeInput = getWhatsAppManagedComposerNativeInput(inputNode);
      const expected = normalizeText(expectedText);
      if (!(nativeInput instanceof HTMLElement) || !expected) {
        return false;
      }
      return whatsappComposerTextsEqual(readWhatsAppComposerText(nativeInput), expected);
    }

    async function syncWhatsAppNativeComposerMirror(input) {
      const nativeInput = getWhatsAppManagedComposerNativeInput(input && input.inputNode);
      const expectedText = String(input && input.translatedText ? input.translatedText : '').trim();
      if (!(nativeInput instanceof HTMLElement) || !expectedText) {
        updateOutgoingSendDiagnostics('native_mirror_missing_target', {
          nativeMirrorReady: false,
          lastNativeMirrorReason: 'missing_target_or_text'
        });
        return false;
      }
      if (isWhatsAppNativeComposerMirrored(nativeInput, expectedText)) {
        updateOutgoingSendDiagnostics('native_mirror_ready', {
          nativeMirrorReady: true,
          lastNativeMirrorTextCharCount: expectedText.length
        });
        return true;
      }
      const activeElement = document.activeElement;
      const managedInput = getWhatsAppManagedComposerInput();
      const shouldRefocusManaged =
        managedInput instanceof HTMLTextAreaElement &&
        activeElement === managedInput &&
        document.contains(managedInput);
      const written = await setWhatsAppComposerInputText(nativeInput, expectedText);
      const mirrored = written && isWhatsAppNativeComposerMirrored(nativeInput, expectedText);
      if (shouldRefocusManaged) {
        focusWhatsAppManagedComposerCaretAtEnd(managedInput);
      }
      updateOutgoingSendDiagnostics(mirrored ? 'native_mirror_ready' : 'native_mirror_failed', {
        nativeMirrorReady: mirrored,
        lastNativeMirrorTextCharCount: expectedText.length,
        lastNativeMirrorSourceTextCharCount: normalizeText(input && input.sourceText).length
      });
      return mirrored;
    }

    function resolveWhatsAppPreviewAIActionState(shell, context) {
      const pending = !!(shell instanceof HTMLElement && normalizeText(shell.dataset.kt4AIPending || ''));
      if (pending) {
        return {
          state: 'ai_pending',
          sendReady: false,
          pending: true
        };
      }
      const inputNode = findComposerElement();
      const sourceText = inputNode instanceof HTMLElement ? readWhatsAppOutgoingSourceText(inputNode) : '';
      const cached = translationPreviewForwardCache;
      const targetLang = normalizeText(context && context.targetLang);
      const aiSourceKind = normalizeText(cached && cached.aiSourceKind);
      const canSendAI =
        cached &&
        sourceText &&
        cached.sourceText === normalizeText(sourceText) &&
        targetLang &&
        cached.targetLang === targetLang &&
        (aiSourceKind === 'refine_translate_result' || aiSourceKind === 'reply_suggest_translated_draft') &&
        isWhatsAppNativeComposerMirrored(inputNode, cached.translatedText);
      return {
        state: canSendAI ? 'ai_send_ready' : 'ai_ready',
        sendReady: !!canSendAI,
        pending: false,
        aiSourceKind
      };
    }

    function resolveWhatsAppPreparedOutgoingTranslation(input) {
      const cached = translationPreviewForwardCache;
      if (!cached) {
        return undefined;
      }
      const sourceText = normalizeText(input && input.sourceText);
      const conversationId = normalizeText(input && input.conversationId);
      const sourceMode = input && input.sourceMode === 'specified' ? 'specified' : 'auto';
      const requestedSourceLang = normalizeText(input && input.requestedSourceLang);
      const targetLang = normalizeText(input && input.targetLang);
      const provider = normalizeText(input && input.provider);
      if (!sourceText || sourceText !== cached.sourceText) {
        return undefined;
      }
      if (conversationId !== cached.conversationId) {
        return undefined;
      }
      if (sourceMode !== cached.sourceMode) {
        return undefined;
      }
      if (requestedSourceLang !== cached.requestedSourceLang) {
        return undefined;
      }
      if (targetLang !== cached.targetLang) {
        return undefined;
      }
      if (provider !== cached.provider) {
        return undefined;
      }
      return {
        sourceText: cached.sourceText,
        translatedText: cached.translatedText,
        detectedSourceLang: cached.detectedSourceLang || undefined,
        targetLang: cached.targetLang || undefined,
        provider: cached.provider || undefined,
        translationId: cached.translationId || undefined,
        mode: cached.mode || undefined,
        billingStatus: cached.billingStatus || undefined,
        billingLedgerId: cached.billingLedgerId || undefined,
        reservationId: cached.reservationId || undefined,
        usageVersion: cached.usageVersion || undefined,
        executionSide: cached.executionSide || undefined,
        billableCharCount: cached.billableCharCount,
        chargedCharCount: cached.chargedCharCount,
        aiSourceKind: cached.aiSourceKind || undefined,
        aiRequestFingerprint: cached.aiRequestFingerprint || undefined
      };
    }

    function cloneSanitizedWhatsAppMessageRoot(root) {
      if (!(root instanceof HTMLElement)) {
        return null;
      }
      const clone = root.cloneNode(true);
      if (!(clone instanceof HTMLElement)) {
        return null;
      }
      clone.querySelectorAll(
        '[data-kt4-owned="true"], [data-kt4-owned="true"], [data-kt4-message-display-translation="true"], [data-kt4-message-display-translation="true"]'
      ).forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
      return clone;
    }

    function buildWhatsAppMessageDisplayResultKey(messageId, clientMessageId) {
      return [
        normalizeText(messageId || ''),
        normalizeText(clientMessageId || '')
      ].join('|');
    }

    function buildWhatsAppMessageDisplayFingerprint(payload, targetLang) {
      const stableIdentity =
        normalizeText(payload && payload.clientMessageId) ||
        normalizeText(payload && payload.messageId);
      return [
        normalizeText(payload && payload.conversationId),
        stableIdentity,
        normalizeText(payload && payload.direction),
        normalizeText(targetLang || 'zh-CN'),
        normalizeText(payload && payload.text).slice(0, 240)
      ].join(':');
    }

    function normalizeWhatsAppMessageDisplayLanguageFamily(value) {
      const normalized = normalizeText(value || '').toLowerCase().replace(/_/g, '-');
      if (!normalized || normalized === 'auto' || normalized === 'und' || normalized === 'unknown') {
        return '';
      }
      if (normalized === 'zh' || normalized.startsWith('zh-') || normalized.startsWith('cmn')) {
        return 'zh';
      }
      return normalized.split('-')[0] || '';
    }

    function isLikelyChineseWhatsAppMessageDisplayText(text) {
      const normalized = normalizeText(text || '');
      return !!normalized && /\p{Script=Han}/u.test(normalized);
    }

    function shouldSkipWhatsAppMessageDisplayTranslationForText(text, targetLang, sourceLang) {
      const targetFamily = normalizeWhatsAppMessageDisplayLanguageFamily(targetLang);
      const sourceFamily = normalizeWhatsAppMessageDisplayLanguageFamily(sourceLang);
      if (sourceFamily && sourceFamily === targetFamily) {
        return true;
      }
      return targetFamily === 'zh' && !sourceFamily && isLikelyChineseWhatsAppMessageDisplayText(text);
    }

    async function emit(type, payload) {
      await bridge.emit(type, payload);
    }

${contactProfileInjectedPanelRuntime}
    const contactProfileInjectedPanel = createKt4ContactProfileInjectedPanel({
      bridge,
      document,
      window,
      locale: 'zh-CN',
      fallbackFocus: (payload) => {
        void emit('contact_profile_focus', payload || {});
      }
    });

    function countPendingOutgoingSentEchoes() {
      prunePendingOutgoingSentEchoes(Date.now());
      return outgoingSendPendingEchoes.filter((item) => item && !item.consumed).length;
    }

    function snapshotOutgoingSendDiagnostics() {
      const pendingEchoCount = countPendingOutgoingSentEchoes();
      outgoingSendDiagnostics.pendingEchoCount = pendingEchoCount;
      return {
        status: outgoingSendDiagnostics.status || 'early',
        bindCount: outgoingSendDiagnostics.bindCount || 0,
        prepareCount: outgoingSendDiagnostics.prepareCount || 0,
        blockedCount: outgoingSendDiagnostics.blockedCount || 0,
        failedCount: outgoingSendDiagnostics.failedCount || 0,
        replayCount: outgoingSendDiagnostics.replayCount || 0,
        echoMatchedCount: outgoingSendDiagnostics.echoMatchedCount || 0,
        pendingEchoCount,
        preparing: !!outgoingSendPreparing,
        replayInProgress: !!outgoingSendReplayGuard.active,
        inputMode: outgoingSendDiagnostics.inputMode || 'native',
        composerTargetKind: outgoingSendDiagnostics.composerTargetKind || (managedComposerInput instanceof HTMLElement && document.contains(managedComposerInput) ? 'managed' : 'native'),
        managedComposerPresent: !!(managedComposerInput instanceof HTMLElement && document.contains(managedComposerInput)),
        lastInjectedSource: outgoingSendDiagnostics.lastInjectedSource || null,
        lastInjectedReplaceExisting:
          typeof outgoingSendDiagnostics.lastInjectedReplaceExisting === 'boolean'
            ? outgoingSendDiagnostics.lastInjectedReplaceExisting
            : undefined,
        managedComposerState,
        managedComposerMounted: !!(managedComposerInput instanceof HTMLElement && document.contains(managedComposerInput)),
        managedComposerConversationId,
        managedComposerDraftVersion,
        managedComposerTextCharCount: managedComposerInput instanceof HTMLTextAreaElement
          ? normalizeText(managedComposerInput.value).length
          : 0,
        managedComposerSendButtonMounted: !!(managedComposerSendButton instanceof HTMLElement && document.contains(managedComposerSendButton)),
        managedComposerSendButtonVisible: !!(managedComposerSendButton instanceof HTMLElement && document.contains(managedComposerSendButton) && !managedComposerSendButton.hidden),
        managedComposerSendButtonDisabled: !!(managedComposerSendButton instanceof HTMLButtonElement && managedComposerSendButton.disabled),
        managedComposerLayout,
        lastManagedComposerLayoutReason: outgoingSendDiagnostics.lastManagedComposerLayoutReason,
        lastNativeSendButtonWaitAttempts: outgoingSendDiagnostics.lastNativeSendButtonWaitAttempts,
        lastNativeSendButtonWaitResult: outgoingSendDiagnostics.lastNativeSendButtonWaitResult,
        lastInterceptSource: outgoingSendDiagnostics.lastInterceptSource || null,
        lastProtectiveBlockReason: outgoingSendDiagnostics.lastProtectiveBlockReason || null,
        lastNativeComposerTextCharCount: outgoingSendDiagnostics.lastNativeComposerTextCharCount,
        lastManagedComposerMode: outgoingSendDiagnostics.lastManagedComposerMode,
        input: describeOutgoingSendElement(outgoingSendBoundInput),
        sendButton: describeOutgoingSendElement(outgoingSendBoundButton),
        lastUpdatedAt: outgoingSendDiagnostics.lastUpdatedAt,
        lastReason: outgoingSendDiagnostics.lastReason,
        lastPrepareAt: outgoingSendDiagnostics.lastPrepareAt,
        lastPrepareAllowed:
          typeof outgoingSendDiagnostics.lastPrepareAllowed === 'boolean'
            ? outgoingSendDiagnostics.lastPrepareAllowed
            : undefined,
        lastPrepareMode: outgoingSendDiagnostics.lastPrepareMode,
        lastPrepareReasonCode: outgoingSendDiagnostics.lastPrepareReasonCode,
        lastPrepareMessage: outgoingSendDiagnostics.lastPrepareMessage,
        lastClientMessageId: outgoingSendDiagnostics.lastClientMessageId,
        lastConversationId: outgoingSendDiagnostics.lastConversationId,
        lastSourceMode: outgoingSendDiagnostics.lastSourceMode,
        lastRequestedSourceLang: outgoingSendDiagnostics.lastRequestedSourceLang,
        lastTargetLang: outgoingSendDiagnostics.lastTargetLang,
        lastProvider: outgoingSendDiagnostics.lastProvider,
        lastTranslationId: outgoingSendDiagnostics.lastTranslationId,
        lastTrigger: outgoingSendDiagnostics.lastTrigger || null,
        lastSourceTextCharCount: outgoingSendDiagnostics.lastSourceTextCharCount,
        lastSendTextCharCount: outgoingSendDiagnostics.lastSendTextCharCount,
        lastNativeReplayAt: outgoingSendDiagnostics.lastNativeReplayAt,
        lastNativeReplaySuccess:
          typeof outgoingSendDiagnostics.lastNativeReplaySuccess === 'boolean'
            ? outgoingSendDiagnostics.lastNativeReplaySuccess
            : undefined,
        lastPendingEchoAt: outgoingSendDiagnostics.lastPendingEchoAt,
        lastPendingEchoClientMessageId: outgoingSendDiagnostics.lastPendingEchoClientMessageId,
        lastEchoMatchedAt: outgoingSendDiagnostics.lastEchoMatchedAt,
        lastEchoClientMessageId: outgoingSendDiagnostics.lastEchoClientMessageId,
        lastEchoMessageId: outgoingSendDiagnostics.lastEchoMessageId,
        lastEchoConversationId: outgoingSendDiagnostics.lastEchoConversationId,
        lastEchoTextCharCount: outgoingSendDiagnostics.lastEchoTextCharCount,
        lastErrorMessage: outgoingSendDiagnostics.lastErrorMessage
      };
    }

    function scheduleOutgoingSendStateEmit(reason) {
      outgoingSendStateEmitReason = reason || outgoingSendStateEmitReason || 'update';
      if (outgoingSendStateEmitScheduled) {
        return;
      }
      outgoingSendStateEmitScheduled = true;
      window.setTimeout(() => {
        outgoingSendStateEmitScheduled = false;
        const payload = snapshotOutgoingSendDiagnostics();
        payload.lastReason = outgoingSendStateEmitReason || payload.lastReason || 'update';
        void emit('outgoing_send_state', payload).catch((error) => {
          void bridge.log('warn', 'whatsapp outgoing send diagnostics emit failed', {
            reason: outgoingSendStateEmitReason,
            error: error instanceof Error ? error.message : String(error)
          });
        });
      }, 60);
    }

    function updateOutgoingSendDiagnostics(status, patch) {
      outgoingSendDiagnostics.status = status;
      if (patch && typeof patch === 'object') {
        Object.assign(outgoingSendDiagnostics, patch);
      }
      outgoingSendDiagnostics.pendingEchoCount = countPendingOutgoingSentEchoes();
      window.__kt4WhatsAppOutgoingSendDebug = snapshotOutgoingSendDiagnostics();
      scheduleOutgoingSendStateEmit(status || 'update');
      return window.__kt4WhatsAppOutgoingSendDebug;
    }

    function isElementVisible(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      const style = window.getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
        return false;
      }
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }

    function resolveAuthState() {
      if (
        document.querySelector('canvas[aria-label*="Scan"]') ||
        document.querySelector('[data-testid="qrcode"]') ||
        document.querySelector('[data-ref] canvas')
      ) {
        return 'qr_required';
      }
      if (
        document.querySelector('#pane-side') ||
        document.querySelector('[data-testid="chat-list-search"]') ||
        document.querySelector('#main footer [contenteditable="true"][role="textbox"]')
      ) {
        return 'logged_in';
      }
      return 'logged_out';
    }

    function readWhatsAppObjectStringField(record, key) {
      if (!record || typeof record !== 'object') {
        return '';
      }
      return normalizeText(record[key]);
    }

    function readWhatsAppObjectAvatarUrl(record) {
      if (!record || typeof record !== 'object') {
        return '';
      }
      const keys = ['avatarUrl', 'avatarURL', 'avatarUri', 'profilePicUrl', 'profilePictureUrl', 'picture', 'eurl', 'img', 'imgFull'];
      for (const key of keys) {
        const direct = normalizeWhatsAppAvatarUrl(record[key]);
        if (direct) {
          return direct;
        }
      }
      const nestedKeys = ['profilePicThumbObj', 'profilePicThumb', 'profilePic', 'avatar', 'photo'];
      for (const key of nestedKeys) {
        const nested = record[key];
        if (!nested || typeof nested !== 'object') {
          continue;
        }
        for (const nestedKey of keys) {
          const value = normalizeWhatsAppAvatarUrl(nested[nestedKey]);
          if (value) {
            return value;
          }
        }
      }
      return '';
    }

    function normalizeWhatsAppAccountPhone(value) {
      const text = normalizeText(value);
      if (!text) {
        return '';
      }
      const beforeDomain = text.includes('@') ? text.split('@')[0] : text;
      const beforeDevice = beforeDomain.includes(':') ? beforeDomain.split(':')[0] : beforeDomain;
      const digits = beforeDevice.replace(/[^\d+]/g, '');
      if (!digits || digits.replace(/[^\d]/g, '').length < 5) {
        return '';
      }
      return digits;
    }

    function scheduleWhatsAppAvatarBlobResolution(avatarUrl, reason) {
      const normalized = normalizeText(avatarUrl);
      if (!/^blob:/i.test(normalized) || whatsappAvatarDataUrlCache.has(normalized) || whatsappAvatarDataUrlInflight.has(normalized)) {
        return;
      }
      whatsappAvatarDataUrlInflight.add(normalized);
      fetch(normalized)
        .then((response) => response.blob())
        .then((blob) => {
          if (!blob || !/^image\//i.test(blob.type || '') || blob.size > WHATSAPP_ACCOUNT_AVATAR_BLOB_MAX_BYTES) {
            return '';
          }
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve(typeof reader.result === 'string' ? reader.result : '');
            };
            reader.onerror = () => {
              resolve('');
            };
            reader.readAsDataURL(blob);
          });
        })
        .then((dataUrl) => {
          const resolved = normalizeText(dataUrl);
          if (resolved && /^data:image\//i.test(resolved)) {
            whatsappAvatarDataUrlCache.set(normalized, resolved);
            scheduleProbe(reason || 'account_avatar_blob_resolved');
          }
        })
        .catch(() => {
          // Blob avatar URLs are scoped to the WhatsApp page. Failure only means we skip this refresh cycle.
        })
        .finally(() => {
          whatsappAvatarDataUrlInflight.delete(normalized);
        });
    }

    function normalizeWhatsAppAvatarUrl(value) {
      const text = normalizeText(value);
      if (!text) {
        return '';
      }
      if (/^blob:/i.test(text)) {
        const cached = whatsappAvatarDataUrlCache.get(text);
        if (cached) {
          return cached;
        }
        scheduleWhatsAppAvatarBlobResolution(text, 'account_avatar_blob_resolved');
        return '';
      }
      if (/^data:image\//i.test(text)) {
        return text.length <= WHATSAPP_ACCOUNT_AVATAR_BLOB_MAX_BYTES * 2 ? text : '';
      }
      if (/^https?:\/\//i.test(text)) {
        return text;
      }
      return '';
    }

    function readWhatsAppLocalStorageText(key) {
      try {
        const raw = window.localStorage ? window.localStorage.getItem(key) : null;
        if (!raw) {
          return '';
        }
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed === 'string') {
            return normalizeText(parsed);
          }
        } catch (_) {
          // Plain localStorage strings are valid fallbacks for WhatsApp ids.
        }
        return normalizeText(raw);
      } catch (_) {
        return '';
      }
    }

    function readWhatsAppLocalStorageIdentityCandidate() {
      const knownKeys = ['last-wid-md', 'last-wid', 'lastWID', 'lastWid'];
      for (const key of knownKeys) {
        const phone = normalizeWhatsAppAccountPhone(readWhatsAppLocalStorageText(key));
        if (phone) {
          return {
            phone,
            source: 'localStorage:' + key
          };
        }
      }
      try {
        if (!window.localStorage) {
          return null;
        }
        for (let index = 0; index < window.localStorage.length; index += 1) {
          const key = window.localStorage.key(index);
          if (!key || !/wid|me|user/i.test(key)) {
            continue;
          }
          const phone = normalizeWhatsAppAccountPhone(readWhatsAppLocalStorageText(key));
          if (phone) {
            return {
              phone,
              source: 'localStorage:' + key
            };
          }
        }
      } catch (_) {
        return null;
      }
      return null;
    }

    function captureWhatsAppWebpackRequire() {
      if (window.__kt4WhatsAppWebpackRequire) {
        return window.__kt4WhatsAppWebpackRequire;
      }
      const chunkNames = [
        'webpackChunkwhatsapp_web_client',
        'webpackChunkbuild',
        'webpackChunkwhatsapp_web_client_webpack'
      ];
      for (const chunkName of chunkNames) {
        const chunk = window[chunkName];
        if (!Array.isArray(chunk) || typeof chunk.push !== 'function') {
          continue;
        }
        let captured = null;
        try {
          chunk.push([
            ['kt4_whatsapp_identity_probe_' + Date.now()],
            {},
            (webpackRequire) => {
              captured = webpackRequire;
            }
          ]);
        } catch (_) {
          captured = null;
        }
        if (captured) {
          window.__kt4WhatsAppWebpackRequire = captured;
          return captured;
        }
      }
      return null;
    }

    function collectWhatsAppWebpackModuleCandidates() {
      const webpackRequire = captureWhatsAppWebpackRequire();
      const cache = webpackRequire && webpackRequire.c && typeof webpackRequire.c === 'object'
        ? webpackRequire.c
        : {};
      const candidates = [];
      const seen = new Set();
      function addCandidate(candidate) {
        if (!candidate || (typeof candidate !== 'object' && typeof candidate !== 'function') || seen.has(candidate)) {
          return;
        }
        seen.add(candidate);
        candidates.push(candidate);
      }
      Object.keys(cache).forEach((key) => {
        const moduleRecord = cache[key];
        const exports = moduleRecord && moduleRecord.exports;
        addCandidate(exports);
        if (exports && typeof exports === 'object') {
          addCandidate(exports.default);
          Object.keys(exports).slice(0, 20).forEach((exportKey) => {
            addCandidate(exports[exportKey]);
          });
        }
      });
      return candidates;
    }

    function ensureWhatsAppStoreIdentityAccess() {
      const store = window.Store && typeof window.Store === 'object' ? window.Store : {};
      if (store.Conn && (store.getMe || store.User)) {
        window.Store = store;
        return store;
      }
      const candidates = collectWhatsAppWebpackModuleCandidates();
      for (const candidate of candidates) {
        if (!candidate || typeof candidate !== 'object') {
          continue;
        }
        if (!store.Conn && candidate.Conn && typeof candidate.Conn === 'object') {
          store.Conn = candidate.Conn;
        }
        if (!store.Conn && (candidate.pushname || candidate.wid || candidate.me) && typeof candidate === 'object') {
          store.Conn = candidate;
        }
        if (
          !store.User &&
          (typeof candidate.getMe === 'function' ||
            typeof candidate.getMaybeMeUser === 'function' ||
            typeof candidate.getMaybeMePnUser === 'function')
        ) {
          store.User = candidate;
        }
      }
      if (store.User && !store.getMe) {
        store.getMe = store.User.getMe || store.User.getMaybeMeUser || store.User.getMaybeMePnUser;
      }
      if (store.Conn || store.User || store.getMe) {
        window.Store = store;
      }
      return store;
    }

    function callWhatsAppIdentityGetter(getter, context) {
      if (typeof getter !== 'function') {
        return null;
      }
      try {
        return getter.call(context);
      } catch (_) {
        return null;
      }
    }

    function readWhatsAppStoreIdentityCandidate() {
      const store = ensureWhatsAppStoreIdentityAccess();
      const conn = store && store.Conn && typeof store.Conn === 'object' ? store.Conn : null;
      const userModule = store && store.User && typeof store.User === 'object' ? store.User : null;
      const me =
        callWhatsAppIdentityGetter(store && store.getMe, store) ||
        callWhatsAppIdentityGetter(userModule && userModule.getMe, userModule) ||
        callWhatsAppIdentityGetter(userModule && userModule.getMaybeMeUser, userModule) ||
        callWhatsAppIdentityGetter(userModule && userModule.getMaybeMePnUser, userModule);

      const phoneCandidates = [
        me && me.user,
        me && me._serialized,
        conn && conn.wid && conn.wid.user,
        conn && conn.wid && conn.wid._serialized,
        conn && conn.me && conn.me.user,
        conn && conn.me && conn.me._serialized
      ];
      const displayName =
        readWhatsAppObjectStringField(conn, 'pushname') ||
        readWhatsAppObjectStringField(me, 'pushname') ||
        readWhatsAppObjectStringField(me, 'formattedName') ||
        readWhatsAppObjectStringField(me, 'formattedTitle') ||
        readWhatsAppObjectStringField(me, 'shortName') ||
        readWhatsAppObjectStringField(me, 'name');
      const businessName =
        readWhatsAppObjectStringField(conn, 'businessName') ||
        readWhatsAppObjectStringField(me, 'businessName');
      const avatarUrl =
        readWhatsAppObjectAvatarUrl(me) ||
        readWhatsAppObjectAvatarUrl(conn);
      let phone = '';
      for (const candidate of phoneCandidates) {
        phone = normalizeWhatsAppAccountPhone(candidate);
        if (phone) {
          break;
        }
      }
      if (!phone && !displayName && !businessName && !avatarUrl) {
        return null;
      }
      return {
        phone,
        displayName,
        businessName,
        avatarUrl,
        source: 'whatsapp-store'
      };
    }

    function getWhatsAppVisibleRect(node) {
      if (!(node instanceof HTMLElement) || !isElementVisible(node)) {
        return null;
      }
      const rect = node.getBoundingClientRect();
      if (
        rect.right <= 0 ||
        rect.bottom <= 0 ||
        rect.left >= window.innerWidth ||
        rect.top >= window.innerHeight
      ) {
        return null;
      }
      return rect;
    }

    function readWhatsAppAvatarCandidateFromElement(root, source) {
      if (!root || typeof root.querySelectorAll !== 'function') {
        return null;
      }
      const imageSelectors = [
        'img[draggable="false"]',
        'img[alt]',
        'img[src]',
        '[data-testid*="avatar"] img',
        '[data-testid*="photo"] img',
        '[aria-label*="Profile"] img',
        '[aria-label*="profile"] img',
        '[aria-label*="个人资料"] img',
        '[aria-label*="头像"] img'
      ];
      const imageNodes = [];
      if (root instanceof HTMLImageElement) {
        imageNodes.push(root);
      }
      imageSelectors.forEach((selector) => {
        root.querySelectorAll(selector).forEach((node) => {
          if (node instanceof HTMLImageElement) {
            imageNodes.push(node);
          }
        });
      });
      const seenImages = new Set();
      for (const image of imageNodes) {
        if (seenImages.has(image) || isKt4OwnedNode(image)) {
          continue;
        }
        seenImages.add(image);
        const rect = getWhatsAppVisibleRect(image);
        if (!rect || rect.width < 24 || rect.height < 24 || rect.width > 260 || rect.height > 260) {
          continue;
        }
        const avatarUrl = normalizeWhatsAppAvatarUrl(
          image.currentSrc ||
          image.getAttribute('src') ||
          image.getAttribute('data-src') ||
          ''
        );
        if (avatarUrl) {
          return {
            avatarUrl,
            source: source || 'avatar-image'
          };
        }
      }

      const avatarSelectors = [
        '[data-testid*="avatar"]',
        '[data-testid*="photo"]',
        '[data-testid*="profile"]',
        '[aria-label*="Profile"]',
        '[aria-label*="profile"]',
        '[aria-label*="个人资料"]',
        '[aria-label*="头像"]'
      ];
      const avatarNodes = [];
      if (root instanceof HTMLElement) {
        avatarNodes.push(root);
      }
      avatarSelectors.forEach((selector) => {
        root.querySelectorAll(selector).forEach((node) => {
          if (node instanceof HTMLElement) {
            avatarNodes.push(node);
          }
        });
      });
      const seenAvatarNodes = new Set();
      for (const node of avatarNodes) {
        if (seenAvatarNodes.has(node) || isKt4OwnedNode(node)) {
          continue;
        }
        seenAvatarNodes.add(node);
        const rect = getWhatsAppVisibleRect(node);
        if (!rect || rect.width < 24 || rect.height < 24 || rect.width > 260 || rect.height > 260) {
          continue;
        }
        const rawInitials = normalizeText(node.textContent || '').replace(/\s+/g, '');
        const avatarInitials = /^[\p{L}\p{N}]{1,3}$/u.test(rawInitials) ? rawInitials : '';
        const style = window.getComputedStyle(node);
        const avatarColor =
          style.backgroundColor && !/rgba?\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)|transparent/i.test(style.backgroundColor)
            ? style.backgroundColor
            : '';
        if (avatarInitials || avatarColor) {
          return {
            avatarInitials,
            avatarColor,
            source: source || 'avatar-fallback'
          };
        }
      }
      return null;
    }

    function isWhatsAppBlockedProfileIdentityText(value) {
      const text = normalizeText(value);
      if (!text) {
        return true;
      }
      const lower = text.toLowerCase();
      const blocked = [
        'about',
        'account',
        'avatar',
        'business',
        'click to edit',
        'dark',
        'default',
        'edit',
        'emoji',
        'light',
        'name',
        'online',
        'phone',
        'photo',
        'profile',
        'system',
        'status',
        'theme',
        'whatsapp',
        'your name',
        'auto',
        '个人资料',
        '头像',
        '您的名字',
        '您的姓名',
        '名称',
        '名字',
        '姓名',
        '电话',
        '电话号码',
        '编辑',
        '关于',
        '状态',
        '账号'
      ];
      if (blocked.includes(lower)) {
        return true;
      }
      if (
        /^(your name|about|profile|account|status|theme|light|dark|system|default|auto)$/i.test(text) ||
        /^this is not your username or pin/i.test(text) ||
        /^这不是你的用户名或 pin/i.test(text)
      ) {
        return true;
      }
      if (/^\+?\d[\d\s().-]{4,}$/.test(text) || normalizeWhatsAppAccountPhone(text)) {
        return true;
      }
      return false;
    }

    function isWhatsAppPlausibleProfileDisplayName(value) {
      const text = normalizeText(value);
      if (!text || text.length > 80 || isWhatsAppBlockedProfileIdentityText(text)) {
        return false;
      }
      if (/^(last seen|message yourself|type a message|search|settings)$/i.test(text)) {
        return false;
      }
      return true;
    }

    function isWhatsAppPlausibleStoredDisplayName(value) {
      const text = normalizeText(value);
      if (!isWhatsAppPlausibleProfileDisplayName(text)) {
        return false;
      }
      const lower = text.toLowerCase();
      if (
        lower === 'true' ||
        lower === 'false' ||
        lower === 'null' ||
        lower === 'undefined' ||
        /^https?:\/\//i.test(text) ||
        /^[a-z]{2,3}(-[a-z0-9]{2,8})+$/i.test(text) ||
        /^[a-z0-9+/=]{12,}$/i.test(text) ||
        /^[{}[\]",:.\d\s-]+$/.test(text)
      ) {
        return false;
      }
      return /[\p{L}\p{N}]/u.test(text);
    }

    function isWhatsAppLocalStorageDisplayNameKeyCandidate(key) {
      const lowerKey = normalizeText(key).toLowerCase();
      if (!lowerKey) {
        return false;
      }
      if (/theme|appearance|color|dark|light|locale|language|lang|emoji|setting|preference|sidebar|layout|panel/.test(lowerKey)) {
        return false;
      }
      return /push|name|profile|me|own|user|account|identity/.test(lowerKey);
    }

    function readWhatsAppLocalStorageDisplayNameCandidate() {
      try {
        if (!window.localStorage) {
          return null;
        }
        const candidates = [];
        for (let index = 0; index < window.localStorage.length; index += 1) {
          const key = window.localStorage.key(index);
          if (!key) {
            continue;
          }
          if (!isWhatsAppLocalStorageDisplayNameKeyCandidate(key)) {
            continue;
          }
          const raw = window.localStorage.getItem(key);
          if (!raw) {
            continue;
          }
          const values = [];
          try {
            const parsed = JSON.parse(raw);
            if (typeof parsed === 'string') {
              values.push(parsed);
            }
          } catch (_) {
            values.push(raw);
          }
          values.push(raw);
          for (const value of values) {
            const displayName = normalizeText(value);
            if (!isWhatsAppPlausibleStoredDisplayName(displayName)) {
              continue;
            }
            const lowerKey = key.toLowerCase();
            candidates.push({
              displayName,
              source: 'localStorage:' + key,
              score:
                (/push|name|profile|me|own|user/.test(lowerKey) ? 500 : 0) +
                (/\s/.test(displayName) ? 120 : 0) +
                Math.max(0, 80 - displayName.length)
            });
          }
        }
        candidates.sort((a, b) => b.score - a.score);
        return candidates[0] || null;
      } catch (_) {
        return null;
      }
    }

    function collectWhatsAppProfilePanelRoots() {
      const selectors = [
        '[data-testid="drawer-left"]',
        '[data-testid="drawer-right"]',
        '[data-testid*="profile"][role="dialog"]',
        '[aria-label*="Profile"]',
        '[aria-label*="profile"]',
        '[aria-label*="个人资料"]',
        '[aria-label*="个人信息"]',
        '[role="dialog"]'
      ];
      const roots = [];
      const seen = new Set();
      function addRoot(node) {
        if (!(node instanceof HTMLElement) || seen.has(node) || !getWhatsAppVisibleRect(node)) {
          return;
        }
        seen.add(node);
        roots.push(node);
      }
      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach(addRoot);
      });
      return roots.filter((root) => {
        if (root.closest('#main')) {
          return false;
        }
        const marker = normalizeText(
          [
            root.getAttribute('aria-label') || '',
            root.getAttribute('title') || '',
            root.getAttribute('data-testid') || ''
          ].join(' ')
        ).toLowerCase();
        const text = normalizeText(root.textContent || '').toLowerCase();
        return (
          /profile|personal|个人资料|个人信息|个人主页/.test(marker) ||
          /profile|personal|个人资料|个人信息|个人主页/.test(text) ||
          (/drawer/.test(marker) && /(^|\s)(name|about)(\s|$)|名称|名字|关于|状态/.test(text))
        );
      });
    }

    function readWhatsAppProfileIdentityTextFromElement(node) {
      if (!(node instanceof HTMLElement) || !isElementVisible(node) || isKt4OwnedNode(node)) {
        return '';
      }
      const candidates = [];
      if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
        candidates.push(node.value);
      }
      if (node.isContentEditable) {
        candidates.push(node.textContent || '');
      }
      candidates.push(node.getAttribute('title') || '');
      candidates.push(node.getAttribute('aria-label') || '');
      const directText = Array.from(node.childNodes)
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent || '')
        .join(' ');
      candidates.push(directText);
      if (node.children.length <= 2) {
        candidates.push(node.textContent || '');
      }
      for (const candidate of candidates) {
        const text = normalizeText(candidate);
        if (isWhatsAppPlausibleProfileDisplayName(text)) {
          return text;
        }
      }
      return '';
    }

    function collectWhatsAppProfileTextEntries(root) {
      if (!(root instanceof HTMLElement)) {
        return [];
      }
      const selectors = [
        'input',
        'textarea',
        '[contenteditable="true"]',
        'span[dir="auto"]',
        'div[dir="auto"]',
        'span[title]',
        'div[title]',
        '[aria-label]'
      ];
      const entries = [];
      const seen = new Set();
      selectors.forEach((selector) => {
        root.querySelectorAll(selector).forEach((node) => {
          if (!(node instanceof HTMLElement) || seen.has(node) || !isElementVisible(node) || isKt4OwnedNode(node)) {
            return;
          }
          seen.add(node);
          const values = [];
          if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
            values.push(node.value);
          }
          values.push(node.getAttribute('title') || '');
          values.push(node.getAttribute('aria-label') || '');
          values.push(node.textContent || '');
          for (const value of values) {
            const text = normalizeText(value);
            if (!text) {
              continue;
            }
            const rect = node.getBoundingClientRect();
            entries.push({
              node,
              text,
              top: rect.top,
              left: rect.left,
              width: rect.width,
              height: rect.height
            });
          }
        });
      });
      return entries;
    }

    function isWhatsAppProfileNameLabelText(value) {
      const text = normalizeText(value).toLowerCase();
      return text === 'name' || text === 'your name' || text === '姓名' || text === '名字' || text === '您的名字' || text === '您的姓名';
    }

    function readWhatsAppProfileLabeledDisplayName(root) {
      const entries = collectWhatsAppProfileTextEntries(root);
      const labels = entries.filter((entry) => isWhatsAppProfileNameLabelText(entry.text));
      for (const label of labels) {
        const candidates = entries
          .filter((entry) => {
            if (entry.node === label.node || isWhatsAppProfileNameLabelText(entry.text)) {
              return false;
            }
            if (!isWhatsAppPlausibleProfileDisplayName(entry.text)) {
              return false;
            }
            const verticalDistance = entry.top - label.top;
            return verticalDistance >= -6 && verticalDistance <= 120 && Math.abs(entry.left - label.left) <= 220;
          })
          .sort((a, b) => Math.abs(a.top - label.top) - Math.abs(b.top - label.top));
        if (candidates[0]) {
          return candidates[0].text;
        }
      }
      return '';
    }

    function readWhatsAppProfilePhone(root) {
      const entries = collectWhatsAppProfileTextEntries(root);
      for (const entry of entries) {
        const phone = normalizeWhatsAppAccountPhone(entry.text);
        if (phone) {
          return phone;
        }
      }
      return '';
    }

    function readWhatsAppProfileAvatarCandidate(root) {
      return readWhatsAppAvatarCandidateFromElement(root, 'profile-panel');
    }

    function readWhatsAppVisibleAccountAvatarCandidate() {
      const trigger = findWhatsAppAccountProfileTrigger();
      if (!trigger) {
        return null;
      }
      return readWhatsAppAvatarCandidateFromElement(trigger, 'account-trigger');
    }

    function readWhatsAppProfilePanelIdentityCandidate() {
      const roots = collectWhatsAppProfilePanelRoots();
      const directNameSelectors = [
        '[data-testid*="pushname-input-read-only"]',
        '[data-testid*="pushname"]',
        '[data-testid*="profile-name"]'
      ];
      for (const selector of directNameSelectors) {
        const node = document.querySelector(selector);
        const displayName = readWhatsAppProfileIdentityTextFromElement(node);
        if (displayName) {
          const root = node instanceof HTMLElement ? node.closest('[data-testid="profile-drawer"], [data-testid="drawer-left"], [role="dialog"]') : null;
          const avatar = root instanceof HTMLElement ? readWhatsAppProfileAvatarCandidate(root) : null;
          return {
            displayName,
            phone: root instanceof HTMLElement ? readWhatsAppProfilePhone(root) : '',
            avatarUrl: avatar && avatar.avatarUrl,
            avatarInitials: avatar && avatar.avatarInitials,
            avatarColor: avatar && avatar.avatarColor,
            source: 'profile-pushname'
          };
        }
      }
      const selectors = [
        'input[aria-label*="Name"]',
        'input[aria-label*="name"]',
        'input[aria-label*="名称"]',
        'input[aria-label*="名字"]',
        'textarea[aria-label*="Name"]',
        'textarea[aria-label*="名称"]',
        '[contenteditable="true"][role="textbox"]',
        '[contenteditable="true"]',
        '[data-testid*="profile-name"]',
        '[data-testid*="profile-name"] [dir="auto"]',
        '[data-testid*="pushname"]',
        '[data-testid*="pushname"] [dir="auto"]',
        '[data-testid*="name"]',
        '[data-testid*="name"] [dir="auto"]',
        '[data-testid*="profile"] [title]',
        '[data-testid*="profile"] [dir="auto"]',
        'span[title]',
        'span[dir="auto"]',
        'div[dir="auto"]',
        'h1',
        'h2'
      ];
      for (const root of roots) {
        const avatar = readWhatsAppProfileAvatarCandidate(root);
        const labeledDisplayName = readWhatsAppProfileLabeledDisplayName(root);
        if (labeledDisplayName) {
          return {
            displayName: labeledDisplayName,
            phone: readWhatsAppProfilePhone(root),
            avatarUrl: avatar && avatar.avatarUrl,
            avatarInitials: avatar && avatar.avatarInitials,
            avatarColor: avatar && avatar.avatarColor,
            source: 'profile-home'
          };
        }
        for (const selector of selectors) {
          const nodes = Array.from(root.querySelectorAll(selector));
          for (const node of nodes) {
            const displayName = readWhatsAppProfileIdentityTextFromElement(node);
            if (displayName) {
              return {
                displayName,
                phone: readWhatsAppProfilePhone(root),
                avatarUrl: avatar && avatar.avatarUrl,
                avatarInitials: avatar && avatar.avatarInitials,
                avatarColor: avatar && avatar.avatarColor,
                source: 'profile-panel'
              };
            }
          }
        }
        const phone = readWhatsAppProfilePhone(root);
        if (phone || avatar) {
          return {
            phone,
            avatarUrl: avatar && avatar.avatarUrl,
            avatarInitials: avatar && avatar.avatarInitials,
            avatarColor: avatar && avatar.avatarColor,
            source: 'profile-panel'
          };
        }
      }
      return null;
    }

    function dispatchWhatsAppElementClick(node) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      try {
        node.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
        node.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
        node.click();
        return true;
      } catch (_) {
        try {
          node.click();
          return true;
        } catch (_) {
          return false;
        }
      }
    }

    function findWhatsAppAccountProfileTrigger() {
      const selectors = [
        'button[aria-label*="Profile"]',
        'button[aria-label*="profile"]',
        'button[aria-label*="个人资料"]',
        '[role="button"][aria-label*="Profile"]',
        '[role="button"][aria-label*="profile"]',
        '[role="button"][aria-label*="个人资料"]',
        '[title*="Profile"]',
        '[title*="profile"]',
        '[title*="个人资料"]',
        '[data-testid*="profile"]',
        '[data-testid*="avatar"]',
        '[data-testid*="default-user"]',
        '[data-icon*="default-user"]',
        'button',
        '[role="button"]',
        '[tabindex="0"]'
      ];
      const candidates = [];
      const seen = new Set();
      function addCandidate(node) {
        if (!(node instanceof HTMLElement) || seen.has(node) || isKt4OwnedNode(node)) {
          return;
        }
        const clickable = node.closest('button, [role="button"], [tabindex="0"]') || node;
        if (!(clickable instanceof HTMLElement) || seen.has(clickable) || isKt4OwnedNode(clickable)) {
          return;
        }
        seen.add(clickable);
        candidates.push(clickable);
      }
      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach(addCandidate);
      });
      const leftRailLimit = Math.max(96, Math.min(180, Math.round(window.innerWidth * 0.18)));
      const scored = candidates
        .map((node) => {
          const rect = getWhatsAppVisibleRect(node);
          if (!rect || rect.width > 120 || rect.height > 120) {
            return { node, score: -1 };
          }
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          if (centerX > leftRailLimit || centerY < window.innerHeight * 0.42) {
            return { node, score: -1 };
          }
          const descriptor = normalizeText(
            [
              node.getAttribute('aria-label') || '',
              node.getAttribute('title') || '',
              node.getAttribute('data-testid') || '',
              node.innerText || '',
              node.querySelector('[data-icon]')?.getAttribute('data-icon') || ''
            ].join(' ')
          ).toLowerCase();
          let score = centerY + Math.max(0, leftRailLimit - centerX) * 2;
          if (/profile|avatar|user|photo|me|个人资料|头像|用户/.test(descriptor)) {
            score += 700;
          }
          if (/settings|设置/.test(descriptor)) {
            score += 120;
          }
          if (node.querySelector('img, canvas')) {
            score += 260;
          }
          if (node.querySelector('[data-icon*="default-user"], [data-icon*="profile"]')) {
            score += 220;
          }
          if (rect.width <= 72 && rect.height <= 72) {
            score += 80;
          }
          return { node, score };
        })
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score);
      return scored[0] ? scored[0].node : null;
    }

    function findWhatsAppPersonalProfileHomeTrigger() {
      const candidates = [];
      const seen = new Set();
      document.querySelectorAll('button, [role="button"], [tabindex="0"], a').forEach((node) => {
        if (!(node instanceof HTMLElement) || seen.has(node) || isKt4OwnedNode(node)) {
          return;
        }
        const clickable = node.closest('button, [role="button"], [tabindex="0"], a') || node;
        if (!(clickable instanceof HTMLElement) || seen.has(clickable) || !getWhatsAppVisibleRect(clickable)) {
          return;
        }
        seen.add(clickable);
        const rect = clickable.getBoundingClientRect();
        if (rect.left > Math.min(540, window.innerWidth * 0.6) || clickable.closest('#main')) {
          return;
        }
        const descriptor = normalizeText(
          [
            clickable.getAttribute('aria-label') || '',
            clickable.getAttribute('title') || '',
            clickable.getAttribute('data-testid') || '',
            clickable.innerText || clickable.textContent || ''
          ].join(' ')
        );
        const lower = descriptor.toLowerCase();
        if (!/(个人主页|个人资料|个人信息|profile|my profile|view profile)/.test(lower)) {
          return;
        }
        if (/(settings|privacy|logout|notifications|chats|设置|隐私|退出|通知|聊天)/.test(lower)) {
          return;
        }
        candidates.push({
          node: clickable,
          score:
            (/个人主页|个人资料|个人信息|my profile|view profile/.test(lower) ? 1000 : 0) +
            (clickable.querySelector('img, canvas') ? 120 : 0) +
            Math.max(0, 500 - rect.top)
        });
      });
      candidates.sort((a, b) => b.score - a.score);
      return candidates[0] ? candidates[0].node : null;
    }

    function openWhatsAppPersonalProfileHome() {
      const trigger = findWhatsAppPersonalProfileHomeTrigger();
      if (!trigger) {
        return false;
      }
      return dispatchWhatsAppElementClick(trigger);
    }

    function closeWhatsAppAccountProfilePanel() {
      const roots = collectWhatsAppProfilePanelRoots();
      const selectors = [
        'button[aria-label*="Back"]',
        'button[aria-label*="back"]',
        'button[aria-label*="Close"]',
        'button[aria-label*="close"]',
        'button[aria-label*="返回"]',
        'button[aria-label*="关闭"]',
        '[role="button"][aria-label*="Back"]',
        '[role="button"][aria-label*="Close"]',
        '[role="button"][aria-label*="返回"]',
        '[role="button"][aria-label*="关闭"]',
        '[data-icon="back"]',
        '[data-icon="x"]'
      ];
      for (const root of roots) {
        for (const selector of selectors) {
          const node = root.querySelector(selector);
          const clickable = node instanceof HTMLElement
            ? node.closest('button, [role="button"], [tabindex="0"]') || node
            : null;
          if (clickable instanceof HTMLElement && getWhatsAppVisibleRect(clickable)) {
            if (dispatchWhatsAppElementClick(clickable)) {
              return true;
            }
          }
        }
      }
      try {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
      } catch (_) {
        // Escape is a best-effort fallback when WhatsApp changes drawer controls.
      }
      return false;
    }

    function createWhatsAppAccountProfileProbeRestoreContext() {
      const activeElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      return {
        activeElement,
        startedAt: Date.now()
      };
    }

    function restoreWhatsAppAccountProfileProbeFocus(context) {
      const activeElement = context && context.activeElement;
      if (!(activeElement instanceof HTMLElement) || !activeElement.isConnected || !getWhatsAppVisibleRect(activeElement)) {
        return;
      }
      try {
        activeElement.focus({ preventScroll: true });
      } catch (_) {
        try {
          activeElement.focus();
        } catch (_) {
          // Focusing the original element is best-effort only.
        }
      }
    }

    function finishWhatsAppAccountProfileProbeRestore(context, reason) {
      restoreWhatsAppAccountProfileProbeFocus(context);
      accountProfileProbeInFlight = false;
      accountProfileProbeRestoreScheduled = false;
      accountProfileProbeLastCompletedAt = Date.now();
      scheduleProbe(reason || 'account_profile_probe_restored');
    }

    function returnWhatsAppAccountProfileProbeToConversationList(context, reason) {
      const chatsButton = findWhatsAppPrimaryChatsButton();
      if (chatsButton && dispatchWhatsAppElementClick(chatsButton)) {
        window.setTimeout(() => {
          finishWhatsAppAccountProfileProbeRestore(context, reason || 'account_profile_probe_chats_restored');
        }, 260);
        return true;
      }
      return false;
    }

    function restoreWhatsAppAccountProfileProbePanel(context, attempt) {
      const openedProfileRoots = collectWhatsAppProfilePanelRoots();
      if (openedProfileRoots.length <= 0) {
        finishWhatsAppAccountProfileProbeRestore(context, 'account_profile_probe_restored');
        return;
      }
      if (returnWhatsAppAccountProfileProbeToConversationList(context, 'account_profile_probe_chats_restored')) {
        return;
      }
      if (attempt >= 6) {
        finishWhatsAppAccountProfileProbeRestore(context, 'account_profile_probe_restore_incomplete');
        return;
      }
      closeWhatsAppAccountProfilePanel();
      window.setTimeout(() => {
        restoreWhatsAppAccountProfileProbePanel(context, attempt + 1);
      }, 260 + attempt * 80);
    }

    function buildWhatsAppAccountProfileFingerprint(account) {
      if (!account || typeof account !== 'object') {
        return '';
      }
      return [
        normalizeText(account.displayName || ''),
        normalizeText(account.businessName || ''),
        normalizeText(account.phone || ''),
        normalizeText(account.avatarUrl || ''),
        normalizeText(account.avatarInitials || ''),
        normalizeText(account.avatarColor || '')
      ].join('|');
    }

    function isWhatsAppAccountProfileComplete(account) {
      if (!account || typeof account !== 'object') {
        return false;
      }
      const hasName = !!(normalizeText(account.displayName || '') || normalizeText(account.businessName || ''));
      const hasPhone = !!normalizeText(account.phone || '');
      const hasAvatar = !!(normalizeText(account.avatarUrl || '') || normalizeText(account.avatarInitials || ''));
      return hasName && hasPhone && hasAvatar;
    }

    function isWhatsAppAccountProfileReadyForListRestore(account) {
      if (!account || typeof account !== 'object') {
        return false;
      }
      const hasName = !!(normalizeText(account.displayName || '') || normalizeText(account.businessName || ''));
      const hasPhone = !!normalizeText(account.phone || '');
      const hasAvatar = !!(normalizeText(account.avatarUrl || '') || normalizeText(account.avatarInitials || ''));
      return isWhatsAppAccountProfileComplete(account) || (hasName && (hasPhone || hasAvatar));
    }

    function scheduleWhatsAppAccountProfileProbe(account) {
      if (accountProfileProbeInFlight) {
        return;
      }
      if (accountProfileProbeAttempts >= WHATSAPP_ACCOUNT_PROFILE_MISSING_RETRY_LIMIT) {
        const retryDue =
          accountProfileProbeLastCompletedAt > 0 &&
          Date.now() - accountProfileProbeLastCompletedAt >= WHATSAPP_ACCOUNT_PROFILE_REFRESH_INTERVAL_MS;
        if (!retryDue) {
          return;
        }
      }
      const openedProfileRoots = collectWhatsAppProfilePanelRoots();
      if (openedProfileRoots.length > 0) {
        accountProfileProbeLastCompletedAt = Date.now();
        return;
      }
      const nowMs = Date.now();
      const elapsed = nowMs - accountProfileProbeLastAt;
      if (elapsed >= 0 && elapsed < WHATSAPP_ACCOUNT_PROFILE_PROBE_MIN_INTERVAL_MS) {
        return;
      }
      const profileComplete = isWhatsAppAccountProfileComplete(account);
      const dueForPeriodicRefresh =
        accountProfileProbeLastCompletedAt <= 0 ||
        nowMs - accountProfileProbeLastCompletedAt >= WHATSAPP_ACCOUNT_PROFILE_REFRESH_INTERVAL_MS;
      const missingProfileRetryAllowed =
        !profileComplete &&
        (accountProfileProbeAttempts < WHATSAPP_ACCOUNT_PROFILE_MISSING_RETRY_LIMIT || dueForPeriodicRefresh);
      if (!missingProfileRetryAllowed && !(profileComplete && dueForPeriodicRefresh)) {
        return;
      }
      const trigger = findWhatsAppAccountProfileTrigger();
      if (!trigger) {
        return;
      }
      const restoreContext = createWhatsAppAccountProfileProbeRestoreContext();
      accountProfileProbeInFlight = true;
      accountProfileProbeRestoreScheduled = false;
      accountProfileProbeAttempts += 1;
      accountProfileProbeLastAt = Date.now();
      if (!dispatchWhatsAppElementClick(trigger)) {
        accountProfileProbeInFlight = false;
        return;
      }
      window.setTimeout(() => {
        scheduleProbe('account_profile_probe_opened');
      }, 360);
      window.setTimeout(() => {
        if (openWhatsAppPersonalProfileHome()) {
          scheduleProbe('account_profile_home_opened');
        }
      }, 720);
      window.setTimeout(() => {
        scheduleProbe('account_profile_probe_content');
      }, 1400);
      window.setTimeout(() => {
        scheduleProbe('account_profile_probe_late_content');
      }, 2600);
      window.setTimeout(() => {
        if (!accountProfileProbeInFlight) {
          return;
        }
        restoreWhatsAppAccountProfileProbePanel(restoreContext, 0);
      }, 4200);
    }

    function scheduleWhatsAppAccountProfileProbeConversationListRestore(account, source) {
      if (
        !accountProfileProbeInFlight ||
        accountProfileProbeRestoreScheduled ||
        !isWhatsAppAccountProfileReadyForListRestore(account)
      ) {
        return;
      }
      accountProfileProbeRestoreScheduled = true;
      window.setTimeout(() => {
        if (!accountProfileProbeInFlight) {
          return;
        }
        if (returnWhatsAppAccountProfileProbeToConversationList(
          null,
          source || 'account_profile_probe_chats_restored'
        )) {
          return;
        }
        restoreWhatsAppAccountProfileProbePanel(null, 0);
      }, 180);
    }

    function readWhatsAppAccountSnapshot(forceRefresh) {
      const force = forceRefresh === true;
      const nowMs = Date.now();
      if (
        !force &&
        lastAccountSnapshot &&
        nowMs - lastAccountSnapshotAt >= 0 &&
        nowMs - lastAccountSnapshotAt < WHATSAPP_ACCOUNT_SNAPSHOT_TTL_MS
      ) {
        return {
          ...lastAccountSnapshot,
          unreadCount: readWhatsAppPrimaryUnreadCount()
        };
      }
      const storeIdentity = readWhatsAppStoreIdentityCandidate();
      const profileIdentity = readWhatsAppProfilePanelIdentityCandidate();
      const visibleAvatarIdentity = readWhatsAppVisibleAccountAvatarCandidate();
      const storageIdentity = readWhatsAppLocalStorageIdentityCandidate();
      const storageDisplayNameIdentity = readWhatsAppLocalStorageDisplayNameCandidate();
      const phone =
        (profileIdentity && profileIdentity.phone) ||
        (storeIdentity && storeIdentity.phone) ||
        (storageIdentity && storageIdentity.phone) ||
        '';
      const displayName =
        (profileIdentity && profileIdentity.displayName) ||
        (storeIdentity && storeIdentity.displayName) ||
        (storageDisplayNameIdentity && storageDisplayNameIdentity.displayName) ||
        '';
      const businessName =
        (profileIdentity && profileIdentity.businessName) ||
        (storeIdentity && storeIdentity.businessName) ||
        '';
      const avatarUrl =
        (profileIdentity && profileIdentity.avatarUrl) ||
        (storeIdentity && storeIdentity.avatarUrl) ||
        (visibleAvatarIdentity && visibleAvatarIdentity.avatarUrl) ||
        '';
      const avatarInitials =
        (profileIdentity && profileIdentity.avatarInitials) ||
        (visibleAvatarIdentity && visibleAvatarIdentity.avatarInitials) ||
        '';
      const avatarColor =
        (profileIdentity && profileIdentity.avatarColor) ||
        (visibleAvatarIdentity && visibleAvatarIdentity.avatarColor) ||
        '';
      const account = {
        accountId: target.accountId
      };
      const unreadCount = readWhatsAppPrimaryUnreadCount();
      if (phone) {
        account.phone = phone;
      }
      if (displayName) {
        account.displayName = displayName;
      }
      if (businessName) {
        account.businessName = businessName;
      }
      if (avatarUrl) {
        account.avatarUrl = avatarUrl;
      }
      if (avatarInitials) {
        account.avatarInitials = avatarInitials;
      }
      if (avatarColor) {
        account.avatarColor = avatarColor;
      }
      account.unreadCount = unreadCount;
      lastAccountSnapshot = { ...account };
      lastAccountSnapshotAt = Date.now();
      if (phone || displayName || businessName || avatarUrl || avatarInitials) {
        window.__kt4WhatsAppAccountIdentity = {
          ...account,
          profileFingerprint: buildWhatsAppAccountProfileFingerprint(account),
          source: profileIdentity && (profileIdentity.displayName || profileIdentity.phone || profileIdentity.avatarUrl)
            ? profileIdentity.source
            : storeIdentity && (storeIdentity.displayName || storeIdentity.phone || storeIdentity.avatarUrl)
              ? storeIdentity.source
            : storageDisplayNameIdentity && storageDisplayNameIdentity.displayName
              ? storageDisplayNameIdentity.source
            : visibleAvatarIdentity && (visibleAvatarIdentity.avatarUrl || visibleAvatarIdentity.avatarInitials)
              ? visibleAvatarIdentity.source
            : storageIdentity && storageIdentity.source
        };
      }
      scheduleWhatsAppAccountProfileProbeConversationListRestore(
        account,
        profileIdentity && (profileIdentity.displayName || profileIdentity.phone || profileIdentity.avatarUrl || profileIdentity.avatarInitials)
          ? 'account_profile_probe_profile_identity_restored'
          : 'account_profile_probe_chats_restored'
      );
      return account;
    }

    function findConversationTitleElement() {
      const selectors = [
        '#main [data-testid="conversation-info-header-chat-title"]',
        '#main header span[dir="auto"]',
        '#main header h1',
        '#main header h2',
        '#main header [title]'
      ];
      for (const selector of selectors) {
        const nodes = selector === '#main header [title]'
          ? Array.from(document.querySelectorAll(selector))
          : [document.querySelector(selector)];
        for (const node of nodes) {
          if (!(node instanceof HTMLElement) || !isElementVisible(node) || isKt4OwnedNode(node)) {
            continue;
          }
          const text = normalizeText(node.getAttribute('title') || node.textContent || '');
          if (!text || text === '个人主页详情' || text === '语种' || text === '开始时间') {
            continue;
          }
          return node;
        }
      }
      return null;
    }

    function findSelectedConversationElement() {
      const selectors = [
        '#pane-side [aria-selected="true"]',
        '#pane-side [data-testid="cell-frame-container"][aria-selected="true"]',
        '#pane-side [data-id][aria-selected="true"]'
      ];
      for (const selector of selectors) {
        const node = document.querySelector(selector);
        if (node instanceof HTMLElement) {
          return node;
        }
      }
      return null;
    }

    function findComposerElement() {
      const selectors = [
        '#main footer div[contenteditable="true"][role="textbox"]',
        '#main footer [contenteditable="true"][data-tab]',
        '#main footer div[contenteditable="true"]'
      ];
      for (const selector of selectors) {
        const node = document.querySelector(selector);
        if (node instanceof HTMLElement && isElementVisible(node)) {
          return node;
        }
      }
      return null;
    }

    function getWhatsAppManagedComposerInput() {
      return managedComposerInput instanceof HTMLTextAreaElement &&
        document.contains(managedComposerInput)
        ? managedComposerInput
        : null;
    }

    function isWhatsAppManagedComposerEventTarget(target) {
      const targetElement = resolveEventTargetElement(target);
      return !!(
        targetElement instanceof Element &&
        managedComposerShell instanceof HTMLElement &&
        document.contains(managedComposerShell) &&
        managedComposerShell.contains(targetElement)
      );
    }

    function readWhatsAppManagedComposerText() {
      const input = getWhatsAppManagedComposerInput();
      return input ? normalizeText(input.value || '') : '';
    }

    function buildWhatsAppManagedComposerInjectedText(currentText, insertedText, replaceExisting) {
      const normalizedCurrentText = typeof currentText === 'string' ? currentText : '';
      const normalizedInsertedText = typeof insertedText === 'string' ? insertedText : '';
      if (replaceExisting) {
        return normalizedInsertedText;
      }
      if (!normalizedCurrentText) {
        return normalizedInsertedText;
      }
      if (!normalizedInsertedText) {
        return normalizedCurrentText;
      }
      return normalizedCurrentText + '\n' + normalizedInsertedText;
    }

    function focusWhatsAppManagedComposerCaretAtEnd(inputNode) {
      if (!(inputNode instanceof HTMLTextAreaElement)) {
        return false;
      }
      inputNode.focus();
      if (typeof inputNode.setSelectionRange === 'function') {
        const end = inputNode.value.length;
        inputNode.setSelectionRange(end, end);
      }
      return true;
    }

    function applyWhatsAppManagedComposerText(args) {
      const inputNode = getWhatsAppManagedComposerInput();
      if (!(inputNode instanceof HTMLTextAreaElement)) {
        updateOutgoingSendDiagnostics('managed_composer_external_inject_unavailable', {
          composerTargetKind: 'native',
          managedComposerPresent: false
        });
        return {
          ok: false,
          recoverable: true,
          reason: 'managed_composer_unavailable',
          targetKind: 'managed'
        };
      }
      const replaceExisting = !(args && args.replaceExisting === false);
      const insertedText = String(args && typeof args.text === 'string' ? args.text : '');
      const nextText = buildWhatsAppManagedComposerInjectedText(
        String(inputNode.value || ''),
        insertedText,
        replaceExisting
      );
      inputNode.value = nextText;
      focusWhatsAppManagedComposerCaretAtEnd(inputNode);
      dispatchComposerInputEvents(inputNode);
      const finalText = String(inputNode.value || '');
      if (finalText !== nextText) {
        updateOutgoingSendDiagnostics('managed_composer_external_inject_verify_failed', {
          composerTargetKind: 'managed',
          managedComposerPresent: true,
          lastInjectedSource: args && typeof args.source === 'string' ? args.source : 'runtime_bridge',
          lastInjectedReplaceExisting: replaceExisting
        });
        return {
          ok: false,
          recoverable: false,
          reason: 'managed_composer_write_verify_failed',
          targetKind: 'managed'
        };
      }
      updateOutgoingSendDiagnostics('managed_composer_external_inject', {
        composerTargetKind: 'managed',
        managedComposerPresent: true,
        lastInjectedSource: args && typeof args.source === 'string' ? args.source : 'runtime_bridge',
        lastInjectedReplaceExisting: replaceExisting,
        lastInjectedTextCharCount: insertedText.length,
        lastInjectedResultCharCount: finalText.length
      });
      return {
        ok: true,
        targetKind: 'managed'
      };
    }

    window.__kt4ApplyWhatsAppManagedComposerText = applyWhatsAppManagedComposerText;

    function getWhatsAppManagedComposerNativeInput(preferredNode) {
      if (preferredNode instanceof HTMLElement && document.contains(preferredNode)) {
        return preferredNode;
      }
      if (managedComposerNativeInput instanceof HTMLElement && document.contains(managedComposerNativeInput)) {
        return managedComposerNativeInput;
      }
      const fallback = findComposerElement();
      return fallback instanceof HTMLElement ? fallback : null;
    }

    function resolveWhatsAppManagedComposerConversationId() {
      const snapshot = readConversationSnapshot();
      return normalizeText(snapshot && snapshot.conversationId) || 'whatsapp:active-conversation';
    }

    function setWhatsAppManagedComposerState(state, reason, patch) {
      managedComposerState = state || 'idle';
      updateOutgoingSendDiagnostics(reason || 'managed_composer_state', {
        inputMode: 'proxy',
        lastManagedComposerMode: managedComposerState,
        lastManagedComposerReason: reason || '',
        lastManagedComposerConversationId: managedComposerConversationId,
        lastManagedComposerDraftVersion: managedComposerDraftVersion,
        ...(patch && typeof patch === 'object' ? patch : {})
      });
      updateWhatsAppManagedComposerSendButton(getWhatsAppManagedComposerNativeInput(null), reason || 'managed_composer_state');
    }

    function saveWhatsAppManagedComposerDraft(options) {
      const input = getWhatsAppManagedComposerInput();
      if (!(input instanceof HTMLTextAreaElement) || !managedComposerConversationId) {
        return;
      }
      const text = input.value || '';
      if (normalizeText(text)) {
        managedComposerDrafts.set(managedComposerConversationId, {
          text,
          version: managedComposerDraftVersion,
          savedAt: now()
        });
      } else if (!options || options.deleteEmpty !== false) {
        managedComposerDrafts.delete(managedComposerConversationId);
      }
    }

    function restoreWhatsAppManagedComposerDraft(conversationId) {
      const input = getWhatsAppManagedComposerInput();
      if (!(input instanceof HTMLTextAreaElement)) {
        return;
      }
      const draft = managedComposerDrafts.get(conversationId);
      input.value = draft && typeof draft.text === 'string' ? draft.text : '';
      managedComposerDraftVersion = draft && typeof draft.version === 'number' ? draft.version : 0;
      const text = readWhatsAppManagedComposerText();
      setWhatsAppManagedComposerState(text ? 'typing' : 'idle', 'managed_composer_restored', {
        lastSourceTextCharCount: text.length
      });
      updateWhatsAppManagedComposerSendButton(input, 'managed_composer_restored');
      scheduleWhatsAppManagedComposerLayoutSync(input, 'managed_composer_restored');
    }

    function clearWhatsAppManagedComposerDraft(conversationId) {
      const key = normalizeText(conversationId) || managedComposerConversationId;
      if (key) {
        managedComposerDrafts.delete(key);
      }
      const input = getWhatsAppManagedComposerInput();
      if (input instanceof HTMLTextAreaElement && (!key || key === managedComposerConversationId)) {
        input.value = '';
      }
      managedComposerDraftVersion += 1;
      clearWhatsAppPreparedOutgoingTranslation();
      clearWhatsAppOutgoingSendStatus();
      setWhatsAppManagedComposerState('sent', 'managed_composer_sent', {
        lastSourceTextCharCount: 0
      });
      window.setTimeout(() => {
        if (readWhatsAppManagedComposerText()) {
          return;
        }
        managedComposerState = 'idle';
        updateOutgoingSendDiagnostics('managed_composer_idle', {
          lastManagedComposerMode: 'idle',
          lastSourceTextCharCount: 0
        });
        updateWhatsAppManagedComposerSendButton(getWhatsAppManagedComposerNativeInput(null), 'managed_composer_idle');
      }, 120);
      updateWhatsAppManagedComposerSendButton(input, 'managed_composer_sent');
      scheduleWhatsAppManagedComposerLayoutSync(input, 'managed_composer_sent');
    }

    function markWhatsAppNativeComposerProxied(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return;
      }
      if (managedComposerNativeInput instanceof HTMLElement && managedComposerNativeInput !== inputNode) {
        managedComposerNativeInput.classList.remove('kt4-whatsapp-native-composer-proxied');
        managedComposerNativeInput.removeAttribute('data-kt4-managed-composer-native');
        managedComposerNativeInput.removeAttribute('aria-hidden');
        managedComposerNativeInput.removeAttribute('tabindex');
      }
      managedComposerNativeInput = inputNode;
      inputNode.classList.add('kt4-whatsapp-native-composer-proxied');
      inputNode.setAttribute('data-kt4-managed-composer-native', 'true');
      inputNode.setAttribute('aria-hidden', 'true');
      inputNode.setAttribute('tabindex', '-1');
    }

    async function clearWhatsAppNativeComposerIfUnauthorized(inputNode, reason) {
      if (!(inputNode instanceof HTMLElement)) {
        return false;
      }
      const nativeText = readWhatsAppComposerText(inputNode).trim();
      if (!nativeText || isAllowedNativeOutgoingReplayText(nativeText)) {
        return false;
      }
      const activeElement = document.activeElement;
      const managedInput = getWhatsAppManagedComposerInput();
      const shouldRefocusManaged = managedInput instanceof HTMLTextAreaElement && activeElement === managedInput;
      updateOutgoingSendDiagnostics('native_composer_clearing', {
        blockedCount: (outgoingSendDiagnostics.blockedCount || 0) + 1,
        lastProtectiveBlockReason: reason || 'native_text_detected',
        lastNativeComposerTextCharCount: nativeText.length
      });
      await setWhatsAppComposerInputText(inputNode, '');
      if (shouldRefocusManaged && managedInput instanceof HTMLTextAreaElement && document.contains(managedInput)) {
        managedInput.focus();
      }
      return true;
    }

    function scheduleWhatsAppNativeComposerCleanup(inputNode, expectedText) {
      if (!(inputNode instanceof HTMLElement)) {
        return;
      }
      window.setTimeout(() => {
        const currentText = readWhatsAppComposerText(inputNode).trim();
        if (!currentText) {
          return;
        }
        if (expectedText && whatsappComposerTextsEqual(currentText, expectedText)) {
          void setWhatsAppComposerInputText(inputNode, '');
        } else if (!isAllowedNativeOutgoingReplayText(currentText)) {
          void clearWhatsAppNativeComposerIfUnauthorized(inputNode, 'post_send_native_residue');
        }
      }, 1200);
    }

    function readWhatsAppOutgoingSourceText(inputNode) {
      return readWhatsAppManagedComposerText();
    }

    function getWhatsAppManagedComposerSendButton() {
      return managedComposerSendButton instanceof HTMLButtonElement &&
        document.contains(managedComposerSendButton)
        ? managedComposerSendButton
        : null;
    }

    function findWhatsAppManagedComposerFooter(inputNode) {
      if (inputNode instanceof HTMLElement) {
        const footer = inputNode.closest('#main footer') || inputNode.closest('footer');
        if (footer instanceof HTMLElement) {
          return footer;
        }
      }
      if (managedComposerShell instanceof HTMLElement && document.contains(managedComposerShell)) {
        const footer = managedComposerShell.closest('#main footer') || managedComposerShell.closest('footer');
        if (footer instanceof HTMLElement) {
          return footer;
        }
      }
      const fallback = document.querySelector('#main footer, footer');
      return fallback instanceof HTMLElement ? fallback : null;
    }

    function findWhatsAppManagedComposerRightAction(inputNode) {
      const footer = findWhatsAppManagedComposerFooter(inputNode);
      if (!(footer instanceof HTMLElement)) {
        return null;
      }
      const selectors = [
        'button[aria-label*="Voice" i]',
        '[role="button"][aria-label*="Voice" i]',
        'button[aria-label*="语音"]',
        '[role="button"][aria-label*="语音"]',
        '[data-icon="ptt"]',
        '[data-icon*="mic" i]',
        '[data-icon="send"]',
        'button[aria-label*="Send" i]',
        '[role="button"][aria-label*="Send" i]',
        'button[aria-label*="发送"]',
        '[role="button"][aria-label*="发送"]'
      ];
      const inputRect = inputNode instanceof HTMLElement ? inputNode.getBoundingClientRect() : null;
      const candidates = [];
      for (const selector of selectors) {
        let nodes = [];
        try {
          nodes = Array.from(footer.querySelectorAll(selector));
        } catch (_error) {
          nodes = [];
        }
        for (const node of nodes) {
          const candidate = normalizeSendButtonCandidate(node) || (node instanceof HTMLElement ? node : null);
          if (!(candidate instanceof HTMLElement) || isKt4OwnedNode(candidate) || !isElementVisible(candidate)) {
            continue;
          }
          const rect = candidate.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) {
            continue;
          }
          if (inputRect && rect.left < inputRect.left) {
            continue;
          }
          candidates.push({ node: candidate, rect });
        }
      }
      candidates.sort((left, right) => left.rect.left - right.rect.left);
      return candidates.length ? candidates[0].node : null;
    }

    function updateWhatsAppManagedComposerLayoutDiagnostics(reason, patch) {
      managedComposerLayout = {
        ...(managedComposerLayout && typeof managedComposerLayout === 'object' ? managedComposerLayout : {}),
        ...(patch && typeof patch === 'object' ? patch : {}),
        reason: reason || 'managed_composer_layout',
        updatedAt: new Date().toISOString()
      };
      outgoingSendDiagnostics.lastManagedComposerLayoutReason = reason || 'managed_composer_layout';
      try {
        window.__kt4WhatsAppOutgoingSendDebug = snapshotOutgoingSendDiagnostics();
      } catch (_error) {
        // Diagnostic refresh is best-effort and must not break composer input.
      }
    }

    function syncWhatsAppManagedComposerLayout(inputNode, reason) {
      const shell = managedComposerShell instanceof HTMLElement && document.contains(managedComposerShell)
        ? managedComposerShell
        : null;
      const nativeInput = getWhatsAppManagedComposerNativeInput(inputNode);
      const footer = findWhatsAppManagedComposerFooter(nativeInput || inputNode);
      const sendButton = getWhatsAppManagedComposerSendButton();
      if (!(shell instanceof HTMLElement) || !(footer instanceof HTMLElement)) {
        updateWhatsAppManagedComposerLayoutDiagnostics(reason || 'managed_composer_layout_missing', {
          layoutMode: 'missing-shell-or-footer',
          hasShell: !!shell,
          hasFooter: !!footer
        });
        return;
      }
      const footerRect = footer.getBoundingClientRect();
      const nativeRect = nativeInput instanceof HTMLElement ? nativeInput.getBoundingClientRect() : null;
      const rightAction = findWhatsAppManagedComposerRightAction(nativeInput || inputNode);
      const rightActionRect = rightAction instanceof HTMLElement ? rightAction.getBoundingClientRect() : null;
      let layoutMode = 'fallback';
      let left = 96;
      let top = Math.max(6, footerRect.height - 52);
      let width = Math.max(180, footerRect.width - 192);
      let height = 44;
      if (
        nativeRect &&
        Number.isFinite(nativeRect.left) &&
        Number.isFinite(nativeRect.top) &&
        nativeRect.width >= 120 &&
        nativeRect.height >= 10 &&
        footerRect.width > 0
      ) {
        layoutMode = 'native-input';
        left = Math.max(0, nativeRect.left - footerRect.left);
        width = Math.max(160, nativeRect.width);
        height = Math.max(44, Math.min(124, nativeRect.height + 18));
        top = Math.max(0, nativeRect.top - footerRect.top - Math.max(0, (height - nativeRect.height) / 2));
      }
      const footerWidth = Math.max(0, footerRect.width || 0);
      const footerHeight = Math.max(0, footerRect.height || 0);
      const minRightReserve = rightActionRect
        ? Math.max(48, footerRect.right - rightActionRect.left)
        : 56;
      const maxRight = Math.max(left + 120, footerWidth - minRightReserve - 2);
      width = Math.max(120, Math.min(width, maxRight - left));
      if (footerWidth > 0 && left + width > footerWidth - 48) {
        width = Math.max(120, footerWidth - left - 56);
      }
      if (footerHeight > 0 && top + height > footerHeight - 2) {
        top = Math.max(0, footerHeight - height - 2);
      }
      const inputRight = footerRect.left + left + width;
      const nativeRightGap = rightActionRect
        ? Math.max(6, Math.min(16, rightActionRect.left - inputRight))
        : 8;
      const hasText = !!readWhatsAppManagedComposerText();
      shell.style.setProperty('left', left.toFixed(1) + 'px', 'important');
      shell.style.setProperty('top', top.toFixed(1) + 'px', 'important');
      shell.style.setProperty('width', width.toFixed(1) + 'px', 'important');
      shell.style.setProperty('right', 'auto', 'important');
      shell.style.setProperty('bottom', 'auto', 'important');
      shell.style.setProperty('--kt4-managed-send-left', (width + nativeRightGap).toFixed(1) + 'px');
      shell.dataset.kt4LayoutMode = layoutMode;
      shell.dataset.kt4HasText = hasText ? 'true' : 'false';
      if (sendButton instanceof HTMLButtonElement) {
        sendButton.dataset.kt4LayoutMode = layoutMode;
      }
      updateWhatsAppManagedComposerLayoutDiagnostics(reason || 'managed_composer_layout_sync', {
        layoutMode,
        hasText,
        shell: {
          left: Math.round(left),
          top: Math.round(top),
          width: Math.round(width),
          height: Math.round(height)
        },
        footer: {
          width: Math.round(footerWidth),
          height: Math.round(footerHeight)
        },
        nativeInput: nativeRect
          ? {
              left: Math.round(nativeRect.left - footerRect.left),
              top: Math.round(nativeRect.top - footerRect.top),
              width: Math.round(nativeRect.width),
              height: Math.round(nativeRect.height)
            }
          : null,
        rightAction: rightActionRect
          ? {
              left: Math.round(rightActionRect.left - footerRect.left),
              top: Math.round(rightActionRect.top - footerRect.top),
              width: Math.round(rightActionRect.width),
              height: Math.round(rightActionRect.height)
            }
          : null,
        sendButtonVisible: !!(sendButton instanceof HTMLButtonElement && !sendButton.hidden),
        sendButtonDisabled: !!(sendButton instanceof HTMLButtonElement && sendButton.disabled),
        sendButtonLeft: Math.round(width + nativeRightGap)
      });
    }

    function scheduleWhatsAppManagedComposerLayoutSync(inputNode, reason) {
      if (managedComposerLayoutRaf) {
        window.cancelAnimationFrame(managedComposerLayoutRaf);
      }
      managedComposerLayoutRaf = window.requestAnimationFrame(() => {
        managedComposerLayoutRaf = 0;
        syncWhatsAppManagedComposerLayout(inputNode, reason || 'managed_composer_layout_scheduled');
      });
    }

    function ensureWhatsAppManagedComposerLayoutObservers(footer, inputNode) {
      if (!(footer instanceof HTMLElement)) {
        return;
      }
      if (!managedComposerResizeHandler) {
        managedComposerResizeHandler = () => {
          scheduleWhatsAppManagedComposerLayoutSync(getWhatsAppManagedComposerNativeInput(inputNode) || inputNode, 'managed_composer_resize');
        };
        window.addEventListener('resize', managedComposerResizeHandler, true);
      }
      if (managedComposerLayoutObservedFooter === footer && managedComposerLayoutObserver instanceof MutationObserver) {
        return;
      }
      if (managedComposerLayoutObserver instanceof MutationObserver) {
        managedComposerLayoutObserver.disconnect();
      }
      managedComposerLayoutObservedFooter = footer;
      managedComposerLayoutObserver = new MutationObserver(() => {
        scheduleWhatsAppManagedComposerLayoutSync(getWhatsAppManagedComposerNativeInput(inputNode) || inputNode, 'managed_composer_footer_mutation');
      });
      managedComposerLayoutObserver.observe(footer, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'aria-label', 'data-icon', 'data-testid']
      });
    }

    function updateWhatsAppManagedComposerSendButton(inputNode, reason) {
      const sendButton = getWhatsAppManagedComposerSendButton();
      const shell = managedComposerShell instanceof HTMLElement && document.contains(managedComposerShell)
        ? managedComposerShell
        : null;
      const hasText = !!readWhatsAppManagedComposerText();
      const busy = !!outgoingSendPreparing || managedComposerState === 'translating' || managedComposerState === 'sending' || managedComposerState === 'preparing';
      if (shell instanceof HTMLElement) {
        shell.dataset.kt4HasText = hasText ? 'true' : 'false';
        shell.dataset.kt4ComposerState = managedComposerState || 'idle';
      }
      if (sendButton instanceof HTMLButtonElement) {
        sendButton.hidden = !hasText;
        sendButton.disabled = !hasText || busy;
        sendButton.setAttribute('aria-hidden', hasText ? 'false' : 'true');
        sendButton.setAttribute('aria-disabled', sendButton.disabled ? 'true' : 'false');
        sendButton.dataset.kt4ComposerState = managedComposerState || 'idle';
        sendButton.title = busy ? '正在处理译文' : '发送译文';
      }
      updateWhatsAppManagedComposerLayoutDiagnostics(reason || 'managed_composer_button_state', {
        hasText,
        sendButtonVisible: !!(sendButton instanceof HTMLButtonElement && !sendButton.hidden),
        sendButtonDisabled: !!(sendButton instanceof HTMLButtonElement && sendButton.disabled),
        composerState: managedComposerState || 'idle'
      });
      scheduleWhatsAppManagedComposerLayoutSync(inputNode, reason || 'managed_composer_button_state');
    }

    function handleWhatsAppManagedComposerInput(inputNode) {
      const nativeInput = getWhatsAppManagedComposerNativeInput(inputNode);
      managedComposerDraftVersion += 1;
      saveWhatsAppManagedComposerDraft();
      const sourceText = readWhatsAppManagedComposerText();
      translationPreviewActiveProvider = 'local';
      translationPreviewAIReplyDraft = null;
      clearWhatsAppPreparedOutgoingTranslation();
      maybeResetWhatsAppOutgoingSendStatus(nativeInput || inputNode);
      void clearWhatsAppNativeComposerIfUnauthorized(nativeInput, 'managed_composer_input');
      setWhatsAppManagedComposerState(sourceText ? 'typing' : 'idle', 'managed_composer_input', {
        lastSourceTextCharCount: sourceText.length
      });
      updateWhatsAppManagedComposerSendButton(nativeInput || inputNode, 'managed_composer_input');
      scheduleWhatsAppTranslationPreviewRender(180);
    }

    function handleWhatsAppManagedComposerSend(event, inputNode, trigger) {
      stopNativeOutgoingSendEvent(event);
      const nativeInput = getWhatsAppManagedComposerNativeInput(inputNode);
      const sourceText = readWhatsAppManagedComposerText();
      if (!sourceText) {
        setWhatsAppManagedComposerState('idle', 'managed_composer_empty_enter', {
          lastInterceptSource: trigger || 'proxy_enter',
          lastSourceTextCharCount: 0
        });
        return true;
      }
      if (!(nativeInput instanceof HTMLElement)) {
        setWhatsAppManagedComposerState('failed', 'managed_composer_native_missing', {
          lastInterceptSource: trigger || 'proxy_enter',
          lastSourceTextCharCount: sourceText.length,
          lastErrorMessage: 'native composer unavailable'
        });
        return true;
      }
      setWhatsAppManagedComposerState('translating', 'managed_composer_send_requested', {
        lastInterceptSource: trigger || 'proxy_enter',
        lastSourceTextCharCount: sourceText.length
      });
      void clearWhatsAppNativeComposerIfUnauthorized(nativeInput, 'managed_composer_send_before_prepare');
      void prepareAndReplayOutgoingSend({
        inputNode: nativeInput,
        sendButton: null,
        trigger: trigger || 'proxy_enter',
        sourceText
      });
      return true;
    }

    function ensureWhatsAppManagedComposer(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return null;
      }
      const footer = inputNode.closest('#main footer') || inputNode.closest('footer');
      if (!(footer instanceof HTMLElement)) {
        return null;
      }
      footer.classList.add('kt4-whatsapp-managed-composer-footer');
      markWhatsAppNativeComposerProxied(inputNode);

      let shell = footer.querySelector('.kt4-whatsapp-managed-composer-shell[data-kt4-owned="true"]');
      if (!(shell instanceof HTMLElement)) {
        shell = document.createElement('div');
        shell.className = 'kt4-whatsapp-managed-composer-shell';
        shell.dataset.kt4Owned = 'true';
        shell.innerHTML = [
          '<textarea class="kt4-whatsapp-managed-composer-input" data-kt4-managed-composer-input="true" rows="1" autocomplete="off" autocorrect="off" spellcheck="true" aria-label="输入原文"></textarea>',
          '<button class="kt4-whatsapp-managed-composer-send" data-kt4-managed-composer-send="true" type="button" aria-label="发送译文" title="发送译文" hidden>',
          '<svg class="kt4-whatsapp-managed-composer-send-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 20L21 12L3 4V10L15 12L3 14V20Z"></path></svg>',
          '</button>'
        ].join('');
        footer.appendChild(shell);
      }
      managedComposerShell = shell;
      const textarea = shell.querySelector('textarea[data-kt4-managed-composer-input="true"]');
      if (!(textarea instanceof HTMLTextAreaElement)) {
        return null;
      }
      const sendButton = shell.querySelector('button[data-kt4-managed-composer-send="true"]');
      if (sendButton instanceof HTMLButtonElement && managedComposerSendButton !== sendButton) {
        managedComposerSendButton = sendButton;
        sendButton.addEventListener('pointerdown', stopNativeOutgoingSendEvent, true);
        sendButton.addEventListener('click', (event) => {
          stopNativeOutgoingSendEvent(event);
          if (sendButton.hidden || sendButton.disabled) {
            updateWhatsAppManagedComposerSendButton(inputNode, 'managed_composer_button_ignored');
            return;
          }
          handleWhatsAppManagedComposerSend(event, inputNode, 'proxy_button');
        }, true);
      }
      if (managedComposerInput !== textarea) {
        managedComposerInput = textarea;
        textarea.addEventListener('input', () => {
          if (managedComposerComposing) {
            saveWhatsAppManagedComposerDraft();
            return;
          }
          handleWhatsAppManagedComposerInput(inputNode);
        }, true);
        textarea.addEventListener('compositionstart', () => {
          managedComposerComposing = true;
          translationPreviewComposing = true;
          setWhatsAppManagedComposerState('typing', 'managed_composer_composition_start');
        }, true);
        textarea.addEventListener('compositionend', () => {
          managedComposerComposing = false;
          translationPreviewComposing = false;
          handleWhatsAppManagedComposerInput(inputNode);
        }, true);
        textarea.addEventListener('keydown', (event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.isComposing ||
            managedComposerComposing
          ) {
            return;
          }
          handleWhatsAppManagedComposerSend(event, inputNode, 'proxy_enter');
        }, true);
      }

      const nextConversationId = resolveWhatsAppManagedComposerConversationId();
      if (nextConversationId !== managedComposerConversationId) {
        saveWhatsAppManagedComposerDraft({ deleteEmpty: false });
        managedComposerConversationId = nextConversationId;
        restoreWhatsAppManagedComposerDraft(nextConversationId);
      }
      void clearWhatsAppNativeComposerIfUnauthorized(inputNode, 'managed_composer_ensure');
      ensureWhatsAppManagedComposerLayoutObservers(footer, inputNode);
      updateWhatsAppManagedComposerSendButton(inputNode, 'managed_composer_ready');
      updateOutgoingSendDiagnostics('managed_composer_ready', {
        inputMode: 'proxy',
        lastManagedComposerMode: managedComposerState,
        lastManagedComposerConversationId: managedComposerConversationId
      });
      return textarea;
    }

    function normalizeWhatsAppUnreadCountValue(value) {
      const text = normalizeText(value).replace(/[,，]/g, '');
      if (!text) {
        return null;
      }
      const plusMatch = text.match(/(\d{1,5})\s*\+/);
      if (plusMatch) {
        return Number.parseInt(plusMatch[1], 10);
      }
      const unreadLike = /unread|未读|未讀|未读消息|未讀訊息/i.test(text);
      const plainNumber = text.match(/^\d{1,5}$/);
      if (plainNumber) {
        return Number.parseInt(plainNumber[0], 10);
      }
      if (unreadLike) {
        const numberMatch = text.match(/\d{1,5}/);
        if (numberMatch) {
          return Number.parseInt(numberMatch[0], 10);
        }
      }
      return null;
    }

    function readWhatsAppUnreadCountFromElement(node) {
      if (!(node instanceof HTMLElement) || !isElementVisible(node) || isKt4OwnedNode(node)) {
        return null;
      }
      const sources = [
        node.getAttribute('aria-label') || '',
        node.getAttribute('title') || '',
        node.getAttribute('data-testid') || '',
        node.textContent || ''
      ];
      const badgeSelectors = [
        '[aria-label*="unread"]',
        '[aria-label*="Unread"]',
        '[aria-label*="未读"]',
        '[aria-label*="未讀"]',
        '[title*="unread"]',
        '[title*="Unread"]',
        '[title*="未读"]',
        '[title*="未讀"]',
        '[data-testid*="unread"]',
        '[class*="unread"]',
        '[class*="badge"]',
        '[class*="counter"]',
        'span',
        'div'
      ];
      badgeSelectors.forEach((selector) => {
        node.querySelectorAll(selector).forEach((child) => {
          if (!(child instanceof HTMLElement) || !isElementVisible(child)) {
            return;
          }
          sources.push(
            child.getAttribute('aria-label') || '',
            child.getAttribute('title') || '',
            child.textContent || ''
          );
        });
      });
      for (const source of sources) {
        const count = normalizeWhatsAppUnreadCountValue(source);
        if (typeof count === 'number' && Number.isFinite(count)) {
          return Math.max(0, count);
        }
      }
      return null;
    }

    function readWhatsAppPrimaryUnreadCount() {
      const candidates = [];
      const seen = new Set();
      const selectors = [
        'nav button',
        'nav [role="button"]',
        'button[aria-label*="Chats"]',
        'button[aria-label*="chats"]',
        'button[aria-label*="聊天"]',
        '[role="button"][aria-label*="Chats"]',
        '[role="button"][aria-label*="chats"]',
        '[role="button"][aria-label*="聊天"]',
        '[data-testid*="chat"]',
        '[data-icon="chat"]',
        '[data-icon="chats"]',
        'button',
        '[role="button"]'
      ];
      function addCandidate(node) {
        if (!(node instanceof HTMLElement) || seen.has(node) || isKt4OwnedNode(node)) {
          return;
        }
        const clickable = node.closest('button, [role="button"], [tabindex="0"]') || node;
        if (!(clickable instanceof HTMLElement) || seen.has(clickable) || !isElementVisible(clickable)) {
          return;
        }
        const rect = clickable.getBoundingClientRect();
        if (
          rect.left < -2 ||
          rect.top < -2 ||
          rect.left > Math.max(96, Math.min(150, window.innerWidth * 0.16)) ||
          rect.top > Math.max(150, window.innerHeight * 0.28) ||
          rect.width > 96 ||
          rect.height > 96
        ) {
          return;
        }
        seen.add(clickable);
        const descriptor = normalizeText(
          [
            clickable.getAttribute('aria-label') || '',
            clickable.getAttribute('title') || '',
            clickable.getAttribute('data-testid') || '',
            clickable.querySelector('[data-icon]')?.getAttribute('data-icon') || '',
            clickable.textContent || ''
          ].join(' ')
        ).toLowerCase();
        const count = readWhatsAppUnreadCountFromElement(clickable);
        candidates.push({
          node: clickable,
          count: typeof count === 'number' ? count : null,
          score:
            (/chat|chats|message|unread|聊天|消息|未读|未讀/.test(descriptor) ? 1000 : 0) +
            (typeof count === 'number' ? 320 : 0) +
            Math.max(0, 220 - rect.top) +
            Math.max(0, 140 - rect.left)
        });
      }
      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach(addCandidate);
      });
      candidates.sort((a, b) => b.score - a.score);
      const exact = candidates.find((candidate) => typeof candidate.count === 'number');
      return exact && typeof exact.count === 'number' ? exact.count : 0;
    }

    function findWhatsAppPrimaryChatsButton() {
      const candidates = [];
      const seen = new Set();
      const selectors = [
        'button[aria-label*="Chats"]',
        'button[aria-label*="chats"]',
        'button[aria-label*="聊天"]',
        '[role="button"][aria-label*="Chats"]',
        '[role="button"][aria-label*="chats"]',
        '[role="button"][aria-label*="聊天"]',
        '[data-testid*="chat"]',
        '[data-icon*="chat"]',
        'nav button',
        'nav [role="button"]',
        'button',
        '[role="button"]'
      ];
      function addCandidate(node) {
        if (!(node instanceof HTMLElement) || seen.has(node) || isKt4OwnedNode(node)) {
          return;
        }
        const clickable = node.closest('button, [role="button"], [tabindex="0"]') || node;
        if (!(clickable instanceof HTMLElement) || seen.has(clickable) || !isElementVisible(clickable)) {
          return;
        }
        const rect = clickable.getBoundingClientRect();
        const leftLimit = Math.max(96, Math.min(150, window.innerWidth * 0.16));
        const topLimit = Math.max(150, window.innerHeight * 0.28);
        if (
          rect.left < -2 ||
          rect.top < -2 ||
          rect.left > leftLimit ||
          rect.top > topLimit ||
          rect.width > 112 ||
          rect.height > 112
        ) {
          return;
        }
        seen.add(clickable);
        const descriptor = normalizeText(
          [
            clickable.getAttribute('aria-label') || '',
            clickable.getAttribute('title') || '',
            clickable.getAttribute('data-testid') || '',
            clickable.querySelector('[data-icon]')?.getAttribute('data-icon') || '',
            clickable.textContent || ''
          ].join(' ')
        ).toLowerCase();
        let score =
          (/chat|chats|message|聊天|消息/.test(descriptor) ? 1200 : 0) +
          Math.max(0, 260 - rect.top) +
          Math.max(0, 160 - rect.left);
        if (clickable.querySelector('[data-icon*="chat"]')) {
          score += 520;
        }
        if (/unread|未读|未讀/.test(descriptor)) {
          score += 180;
        }
        if (/profile|avatar|status|settings|call|community|channel|archive|个人|头像|状态|设置|通话|社群|频道|归档/.test(descriptor)) {
          score -= 1200;
        }
        candidates.push({ node: clickable, score });
      }
      selectors.forEach((selector) => {
        document.querySelectorAll(selector).forEach(addCandidate);
      });
      candidates.sort((a, b) => b.score - a.score);
      return candidates[0] && candidates[0].score > 0 ? candidates[0].node : null;
    }

    function buildWhatsAppDateOnly(year, month, day) {
      const normalizedYear = Number.parseInt(String(year), 10);
      const normalizedMonth = Number.parseInt(String(month), 10);
      const normalizedDay = Number.parseInt(String(day), 10);
      if (
        !Number.isFinite(normalizedYear) ||
        !Number.isFinite(normalizedMonth) ||
        !Number.isFinite(normalizedDay) ||
        normalizedYear < 2000 ||
        normalizedYear > 2100 ||
        normalizedMonth < 1 ||
        normalizedMonth > 12 ||
        normalizedDay < 1 ||
        normalizedDay > 31
      ) {
        return '';
      }
      return [
        String(normalizedYear).padStart(4, '0'),
        String(normalizedMonth).padStart(2, '0'),
        String(normalizedDay).padStart(2, '0')
      ].join('-');
    }

    function parseWhatsAppVisibleDateText(value) {
      const text = normalizeText(value || '').replace(/\u200e/g, '');
      if (!text) {
        return '';
      }

      const ymdMatch = text.match(/\b((?:19|20)\d{2})\s*(?:年|[./-])\s*(\d{1,2})\s*(?:月|[./-])\s*(\d{1,2})(?:\s*日)?\b/);
      if (ymdMatch) {
        return buildWhatsAppDateOnly(ymdMatch[1], ymdMatch[2], ymdMatch[3]);
      }

      const dmyMatch = text.match(/\b(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*((?:19|20)\d{2})\b/);
      if (dmyMatch) {
        let first = Number.parseInt(dmyMatch[1], 10);
        let second = Number.parseInt(dmyMatch[2], 10);
        let day = first;
        let month = second;
        if (first <= 12 && second > 12) {
          month = first;
          day = second;
        }
        return buildWhatsAppDateOnly(dmyMatch[3], month, day);
      }

      const today = new Date();
      const lowerText = text.toLowerCase();
      if (lowerText === 'today' || text === '今天') {
        return buildWhatsAppDateOnly(today.getFullYear(), today.getMonth() + 1, today.getDate());
      }
      if (lowerText === 'yesterday' || text === '昨天') {
        const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
        return buildWhatsAppDateOnly(yesterday.getFullYear(), yesterday.getMonth() + 1, yesterday.getDate());
      }
      return '';
    }

    function readWhatsAppMessageDateOnly(root) {
      if (!(root instanceof HTMLElement)) {
        return '';
      }
      const candidates = [];
      const pushCandidate = (value) => {
        const dateOnly = parseWhatsAppVisibleDateText(value);
        if (dateOnly) {
          candidates.push(dateOnly);
        }
      };
      pushCandidate(root.getAttribute('data-pre-plain-text') || '');
      root.querySelectorAll('[data-pre-plain-text]').forEach((node) => {
        if (node instanceof HTMLElement) {
          pushCandidate(node.getAttribute('data-pre-plain-text') || '');
        }
      });
      return candidates.reduce((earliest, current) => (!earliest || current < earliest ? current : earliest), '');
    }

    function readWhatsAppMessageSentAt(root) {
      const dateOnly = readWhatsAppMessageDateOnly(root);
      return dateOnly ? dateOnly + 'T12:00:00.000Z' : '';
    }

    function resolveVisibleWhatsAppFirstMessageDate() {
      const dates = [];
      const pushDate = (value) => {
        const dateOnly = parseWhatsAppVisibleDateText(value);
        if (dateOnly) {
          dates.push(dateOnly);
        }
      };
      for (const root of collectMessageRoots()) {
        const dateOnly = readWhatsAppMessageDateOnly(root);
        if (dateOnly) {
          dates.push(dateOnly);
        }
      }
      document.querySelectorAll('#main [data-pre-plain-text]').forEach((node) => {
        if (node instanceof HTMLElement) {
          pushDate(node.getAttribute('data-pre-plain-text') || '');
        }
      });
      document.querySelectorAll('#main span, #main div[role="button"], #main div[role="row"]').forEach((node) => {
        if (!(node instanceof HTMLElement) || !isElementVisible(node)) {
          return;
        }
        const text = normalizeText(node.textContent || '');
        if (text.length > 24) {
          return;
        }
        pushDate(text);
      });
      return dates.reduce((earliest, current) => (!earliest || current < earliest ? current : earliest), '');
    }

    function readConversationSnapshot() {
      const titleElement = findConversationTitleElement();
      const selectedConversation = findSelectedConversationElement();
      const title = normalizeText(
        (titleElement && (titleElement.getAttribute('title') || titleElement.textContent)) || ''
      );
      if (!title) {
        return null;
      }

      const rawChatId = normalizeText(
        (selectedConversation &&
          (selectedConversation.getAttribute('data-id') ||
            selectedConversation.dataset.id ||
            selectedConversation.getAttribute('aria-label'))) ||
          title
      );
      const kind =
        selectedConversation &&
        (selectedConversation.querySelector('[data-testid="default-group"]') ||
          selectedConversation.querySelector('[data-icon="default-group"]'))
          ? 'group'
          : 'user';
      const chatId = normalizeWhatsAppChatId(rawChatId || title) || title;

      return {
        conversationId: 'whatsapp:' + chatId,
        chatId,
        title,
        kind,
        unreadCount: readWhatsAppPrimaryUnreadCount(),
        firstVisibleMessageDate: resolveVisibleWhatsAppFirstMessageDate() || undefined
      };
    }

    function unbindWhatsAppTranslationPreviewInput() {
      if (!(translationPreviewBoundInput instanceof HTMLElement)) {
        return;
      }
      if (translationPreviewBoundInputHandler) {
        translationPreviewBoundInput.removeEventListener('input', translationPreviewBoundInputHandler, true);
      }
      if (translationPreviewBoundCompositionStartHandler) {
        translationPreviewBoundInput.removeEventListener('compositionstart', translationPreviewBoundCompositionStartHandler, true);
      }
      if (translationPreviewBoundCompositionEndHandler) {
        translationPreviewBoundInput.removeEventListener('compositionend', translationPreviewBoundCompositionEndHandler, true);
      }
      translationPreviewBoundInput = null;
      translationPreviewBoundInputHandler = null;
      translationPreviewBoundCompositionStartHandler = null;
      translationPreviewBoundCompositionEndHandler = null;
    }

    function clearWhatsAppTranslationPreviewDebounce() {
      if (translationPreviewDebounceTimer) {
        window.clearTimeout(translationPreviewDebounceTimer);
        translationPreviewDebounceTimer = 0;
      }
    }

    function clearWhatsAppTranslationPreviewShell() {
      clearWhatsAppTranslationPreviewDebounce();
      unbindWhatsAppTranslationPreviewInput();
      translationPreviewContextFingerprint = '';
      translationPreviewContext = null;
      translationPreviewComposing = false;
      translationPreviewLastRenderFingerprint = '';
      translationPreviewLastRenderState = '';
      clearWhatsAppPreparedOutgoingTranslation();
      clearWhatsAppOutgoingSendStatus();
      saveWhatsAppManagedComposerDraft({ deleteEmpty: false });
      if (managedComposerShell instanceof HTMLElement) {
        managedComposerShell.remove();
      }
      if (managedComposerNativeInput instanceof HTMLElement) {
        managedComposerNativeInput.classList.remove('kt4-whatsapp-native-composer-proxied');
        managedComposerNativeInput.removeAttribute('data-kt4-managed-composer-native');
        managedComposerNativeInput.removeAttribute('aria-hidden');
        managedComposerNativeInput.removeAttribute('tabindex');
      }
      managedComposerShell = null;
      managedComposerInput = null;
      managedComposerNativeInput = null;
      managedComposerConversationId = '';
      managedComposerComposing = false;
      managedComposerState = 'idle';
      document.querySelectorAll('#main footer.kt4-whatsapp-managed-composer-footer').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.classList.remove('kt4-whatsapp-managed-composer-footer');
        }
      });
      document.querySelectorAll('.kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"], .kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
      document.querySelectorAll('#main footer.kt4-whatsapp-translation-preview-footer').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.classList.remove('kt4-whatsapp-translation-preview-footer');
        }
      });
    }

    function findWhatsAppTranslationPreviewFooterHost() {
      const footers = Array.from(document.querySelectorAll('#main footer'));
      for (const footer of footers) {
        if (footer instanceof HTMLElement && isElementVisible(footer)) {
          return footer;
        }
      }
      return null;
    }

    function buildWhatsAppTranslationPreviewConversationRequest() {
      const snapshot = readConversationSnapshot();
      if (!snapshot) {
        return null;
      }
      return {
        conversationId: snapshot.conversationId || undefined,
        peerId: snapshot.chatId || undefined,
        title: snapshot.title || undefined,
        kind: snapshot.kind || undefined,
        avatarUrl: snapshot.avatarUrl || undefined,
        avatarInitials: snapshot.avatarInitials || undefined,
        avatarColor: snapshot.avatarColor || undefined,
        firstVisibleMessageDate: snapshot.firstVisibleMessageDate || undefined
      };
    }

    function closeWhatsAppTranslationPreviewProviderMenu(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const menu = shell.querySelector('.kt4-whatsapp-translation-preview-provider-menu[data-kt4-preview-role="provider-menu"]');
      const pill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]');
      const panelProvider = shell.querySelector('.kt4-whatsapp-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
      if (menu instanceof HTMLElement) {
        menu.hidden = true;
      }
      if (pill instanceof HTMLElement) {
        pill.setAttribute('aria-expanded', 'false');
      }
      if (panelProvider instanceof HTMLElement) {
        panelProvider.setAttribute('aria-expanded', 'false');
      }
    }

    function closeAllWhatsAppTranslationPreviewProviderMenus() {
      document.querySelectorAll('.kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"], .kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          closeWhatsAppTranslationPreviewProviderMenu(node);
        }
      });
    }

    function closeWhatsAppTranslationPreviewOverflowMenu(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const menu = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-menu[data-kt4-preview-role="overflow-menu"]');
      const trigger = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-trigger[data-kt4-preview-role="overflow-trigger"]');
      if (menu instanceof HTMLElement) {
        menu.hidden = true;
      }
      if (trigger instanceof HTMLElement) {
        trigger.setAttribute('aria-expanded', 'false');
      }
    }

    function closeAllWhatsAppTranslationPreviewOverflowMenus() {
      document.querySelectorAll('.kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"], .kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          closeWhatsAppTranslationPreviewOverflowMenu(node);
        }
      });
    }

    function buildWhatsAppTranslationPreviewOverflowMenu(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const menu = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-menu[data-kt4-preview-role="overflow-menu"]');
      if (!(menu instanceof HTMLElement)) {
        return;
      }

      const entries = [];
      const forwardTab = shell.querySelector('.kt4-whatsapp-translation-preview-tab[data-kt4-preview-mode="forward"]');
      const backwardTab = shell.querySelector('.kt4-whatsapp-translation-preview-tab[data-kt4-preview-mode="backward"]');
      const sourceToggle = shell.querySelector('.kt4-whatsapp-translation-preview-source-toggle[data-kt4-preview-role="source-mode"]');
      const sourceOptions = shell.querySelectorAll('.kt4-whatsapp-translation-preview-source-option[data-kt4-preview-source-mode]');
      const languagePill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="language"]');
      const providerPill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]');

      if (forwardTab instanceof HTMLButtonElement && forwardTab.hidden) {
        entries.push({
          label: forwardTab.textContent || '译文',
          active: translationPreviewMode === 'forward',
          disabled: false,
          onSelect() {
            forwardTab.click();
          }
        });
      }
      if (backwardTab instanceof HTMLButtonElement && backwardTab.hidden) {
        entries.push({
          label: backwardTab.textContent || '回译',
          active: translationPreviewMode === 'backward',
          disabled: false,
          onSelect() {
            backwardTab.click();
          }
        });
      }
      if (sourceToggle instanceof HTMLElement && sourceToggle.hidden) {
        sourceOptions.forEach((option) => {
          if (!(option instanceof HTMLButtonElement)) {
            return;
          }
          const mode = (option.dataset.kt4PreviewSourceMode || option.dataset.kt4PreviewSourceMode) === 'specified' ? 'specified' : 'auto';
          entries.push({
            label: option.textContent || (mode === 'specified' ? '简体中文' : '自动检测'),
            active: translationPreviewSourceMode === mode,
            disabled: false,
            onSelect() {
              option.click();
            }
          });
        });
      }
      if (languagePill instanceof HTMLButtonElement && languagePill.hidden) {
        entries.push({
          label: languagePill.textContent || '选择译入语言',
          active: false,
          disabled: languagePill.classList.contains('is-disabled'),
          onSelect() {
            languagePill.click();
          }
        });
      }
      if (providerPill instanceof HTMLButtonElement && providerPill.hidden) {
        entries.push({
          label: providerPill.textContent || 'Google',
          active: false,
          disabled: providerPill.classList.contains('is-disabled'),
          onSelect() {
            providerPill.click();
          }
        });
      }

      menu.replaceChildren(
        ...entries.map((entry) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'kt4-whatsapp-translation-preview-overflow-option';
          button.textContent = entry.label;
          button.disabled = !!entry.disabled;
          button.classList.toggle('is-active', !!entry.active);
          button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            closeWhatsAppTranslationPreviewOverflowMenu(shell);
            if (!entry.disabled) {
              entry.onSelect();
            }
          });
          return button;
        })
      );
    }

    function syncWhatsAppTranslationPreviewToolbarOverflow(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const toolbar = shell.querySelector('.kt4-whatsapp-translation-preview-toolbar');
      const trigger = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-trigger[data-kt4-preview-role="overflow-trigger"]');
      const menu = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-menu[data-kt4-preview-role="overflow-menu"]');
      const forwardTab = shell.querySelector('.kt4-whatsapp-translation-preview-tab[data-kt4-preview-mode="forward"]');
      const backwardTab = shell.querySelector('.kt4-whatsapp-translation-preview-tab[data-kt4-preview-mode="backward"]');
      const sourceToggle = shell.querySelector('.kt4-whatsapp-translation-preview-source-toggle[data-kt4-preview-role="source-mode"]');
      const languagePill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="language"]');
      const providerPill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]');
      const controls = [
        languagePill,
        sourceToggle,
        backwardTab,
        forwardTab
      ].filter((node) => node instanceof HTMLElement);
      if (!(toolbar instanceof HTMLElement) || !(trigger instanceof HTMLButtonElement)) {
        return;
      }
      const menuWasOpen = menu instanceof HTMLElement && !menu.hidden;
      const layoutFingerprint = JSON.stringify({
        shellWidth: Math.round(shell.getBoundingClientRect().width || shell.clientWidth || 0),
        toolbarWidth: Math.round(toolbar.getBoundingClientRect().width || toolbar.clientWidth || 0),
        mode: translationPreviewMode,
        sourceMode: translationPreviewSourceMode,
        forwardText: forwardTab instanceof HTMLElement ? normalizeText(forwardTab.textContent || '') : '',
        backwardText: backwardTab instanceof HTMLElement ? normalizeText(backwardTab.textContent || '') : '',
        sourceText: sourceToggle instanceof HTMLElement ? normalizeText(sourceToggle.textContent || '') : '',
        languageText: languagePill instanceof HTMLElement ? normalizeText(languagePill.textContent || '') : '',
        providerText: providerPill instanceof HTMLElement ? normalizeText(providerPill.textContent || '') : '',
        languageDisabled: languagePill instanceof HTMLElement ? languagePill.classList.contains('is-disabled') : false,
        providerDisabled: providerPill instanceof HTMLElement ? providerPill.classList.contains('is-disabled') : false
      });
      if (
        shell.dataset.kt4OverflowFingerprint === layoutFingerprint &&
        shell.dataset.kt4OverflowOpen === (menuWasOpen ? 'true' : 'false')
      ) {
        return;
      }

      controls.forEach((control) => {
        if (control instanceof HTMLElement) {
          control.hidden = false;
        }
      });
      trigger.hidden = true;
      buildWhatsAppTranslationPreviewOverflowMenu(shell);

      const availableWidth = Math.max(0, shell.clientWidth - 8);
      if (availableWidth <= 0) {
        return;
      }

      if (toolbar.scrollWidth > availableWidth) {
        trigger.hidden = false;
        for (const control of controls) {
          if (!(control instanceof HTMLElement)) {
            continue;
          }
          control.hidden = true;
          buildWhatsAppTranslationPreviewOverflowMenu(shell);
          if (toolbar.scrollWidth <= availableWidth) {
            break;
          }
        }
      }

      buildWhatsAppTranslationPreviewOverflowMenu(shell);
      const hasOverflow = menu instanceof HTMLElement && menu.childElementCount > 0;
      trigger.hidden = !hasOverflow;
      if (!hasOverflow) {
        closeWhatsAppTranslationPreviewOverflowMenu(shell);
      } else if (menuWasOpen) {
        menu.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
      } else {
        closeWhatsAppTranslationPreviewOverflowMenu(shell);
      }
      shell.dataset.kt4OverflowFingerprint = layoutFingerprint;
      shell.dataset.kt4OverflowOpen = menu instanceof HTMLElement && !menu.hidden ? 'true' : 'false';
    }

    function scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      if (shell.dataset.kt4OverflowSyncScheduled === 'true') {
        return;
      }
      shell.dataset.kt4OverflowSyncScheduled = 'true';
      window.requestAnimationFrame(() => {
        if (!document.contains(shell)) {
          return;
        }
        delete shell.dataset.kt4OverflowSyncScheduled;
        syncWhatsAppTranslationPreviewToolbarOverflow(shell);
      });
    }

    function syncWhatsAppTranslationPreviewTabState(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      shell.querySelectorAll('.kt4-whatsapp-translation-preview-tab').forEach((tab) => {
        if (!(tab instanceof HTMLElement)) {
          return;
        }
        const isActive = ((tab.dataset.kt4PreviewMode || tab.dataset.kt4PreviewMode) || 'forward') === translationPreviewMode;
        if (tab.classList.contains('is-active') !== isActive) {
          tab.classList.toggle('is-active', isActive);
        }
      });
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
    }

    function resolveWhatsAppTranslationPreviewSpecifiedSourceLabel(context) {
      if (context && typeof context.sourceLangLabel === 'string' && context.sourceLangLabel.trim()) {
        return context.sourceLangLabel.trim();
      }
      if (context && typeof context.sourceLang === 'string' && context.sourceLang.trim()) {
        return context.sourceLang.trim();
      }
      return '简体中文';
    }

    function syncWhatsAppTranslationPreviewSourceModeToggle(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const specifiedLabel = resolveWhatsAppTranslationPreviewSpecifiedSourceLabel(context);
      shell.querySelectorAll('.kt4-whatsapp-translation-preview-source-option[data-kt4-preview-source-mode]').forEach((option) => {
        if (!(option instanceof HTMLElement)) {
          return;
        }
        const mode = (option.dataset.kt4PreviewSourceMode || option.dataset.kt4PreviewSourceMode) === 'specified' ? 'specified' : 'auto';
        const isActive = mode === translationPreviewSourceMode;
        if (option.classList.contains('is-active') !== isActive) {
          option.classList.toggle('is-active', isActive);
        }
        if (option.getAttribute('aria-pressed') !== (isActive ? 'true' : 'false')) {
          option.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        }
        if (mode === 'specified') {
          if (option.textContent !== specifiedLabel) {
            option.textContent = specifiedLabel;
          }
          const nextTitle = '按指定原文语言翻译：' + specifiedLabel;
          if (option.title !== nextTitle) {
            option.title = nextTitle;
          }
        } else {
          if (option.textContent !== '自动检测') {
            option.textContent = '自动检测';
          }
          if (option.title !== '让 Google 自动检测当前输入原文语言') {
            option.title = '让 Google 自动检测当前输入原文语言';
          }
        }
      });
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
    }

    function resolveWhatsAppTranslationPreviewTargetLanguageSourceLabel(context) {
      const source = context && typeof context.targetLangSource === 'string'
        ? context.targetLangSource
        : '';
      if (source === 'profile') {
        return '客户档案';
      }
      if (source === 'port_default') {
        return '端口默认';
      }
      if (source === 'user_default') {
        return '默认目标语言';
      }
      if (source === 'manual_override') {
        return '手动选择';
      }
      return '';
    }

    function resolveWhatsAppTranslationPreviewTargetLanguageLabel(context) {
      return (context && (context.targetLangLabel || context.targetLang)) || '目标语言';
    }

    function resolveWhatsAppTranslationPreviewLanguageRegionFlag(regionLabel) {
      const key = String(regionLabel || '').trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
      const regionFlags = {
        '美国': '🇺🇸',
        us: '🇺🇸',
        usa: '🇺🇸',
        'u s': '🇺🇸',
        'united states': '🇺🇸',
        '英国': '🇬🇧',
        uk: '🇬🇧',
        gb: '🇬🇧',
        'u k': '🇬🇧',
        britain: '🇬🇧',
        'great britain': '🇬🇧',
        '澳大利亚': '🇦🇺',
        au: '🇦🇺',
        australia: '🇦🇺',
        '新西兰': '🇳🇿',
        nz: '🇳🇿',
        'new zealand': '🇳🇿',
        '巴西': '🇧🇷',
        br: '🇧🇷',
        brazil: '🇧🇷',
        '加拿大': '🇨🇦',
        ca: '🇨🇦',
        canada: '🇨🇦'
      };
      return regionFlags[key] || '';
    }

    function formatWhatsAppTranslationPreviewLanguageDisplay(label) {
      const text = String(label || '').trim() || '目标语言';
      return text.replace(/\s*[（(]([^（）()]+)[）)]\s*$/, (match, regionLabel) => {
        const flag = resolveWhatsAppTranslationPreviewLanguageRegionFlag(regionLabel);
        return flag ? ' ' + flag : match;
      });
    }

    function resolveWhatsAppTranslationPreviewTargetLanguageDisplay(context) {
      return formatWhatsAppTranslationPreviewLanguageDisplay(resolveWhatsAppTranslationPreviewTargetLanguageLabel(context));
    }

    function syncWhatsAppTranslationPreviewLanguagePill(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const pill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="language"]');
      if (!(pill instanceof HTMLElement)) {
        return;
      }
      if (translationPreviewLanguageSelectionPending) {
        if (pill.textContent !== '选择中…') {
          pill.textContent = '选择中…';
        }
        if (pill.title !== '正在选择语言') {
          pill.title = '正在选择语言';
        }
        if (!pill.classList.contains('is-disabled')) {
          pill.classList.add('is-disabled');
        }
        scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
        return;
      }
      if (!context || (!context.matchedContactId && context.disabledReason === 'contact_not_matched')) {
        if (pill.textContent !== '选择客户语言') {
          pill.textContent = '选择客户语言';
        }
        if (pill.title !== '点击选择语言，必要时会为当前会话自动建档') {
          pill.title = '点击选择语言，必要时会为当前会话自动建档';
        }
        if (pill.classList.contains('is-disabled')) {
          pill.classList.remove('is-disabled');
        }
        scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
        return;
      }
      if (!context.targetLang) {
        if (pill.textContent !== '未设置目标语言') {
          pill.textContent = '未设置目标语言';
        }
        if (pill.title !== '当前会话未设置目标语言，点击手动设置') {
          pill.title = '当前会话未设置目标语言，点击手动设置';
        }
        if (pill.classList.contains('is-disabled')) {
          pill.classList.remove('is-disabled');
        }
        scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
        return;
      }
      const languageDisplay = resolveWhatsAppTranslationPreviewTargetLanguageDisplay(context);
      const sourceLabel = resolveWhatsAppTranslationPreviewTargetLanguageSourceLabel(context);
      const nextText = '译成' + languageDisplay;
      const nextTitle = '目标语言：' + resolveWhatsAppTranslationPreviewTargetLanguageLabel(context) + (sourceLabel ? '；来源：' + sourceLabel : '') + '，点击修改';
      if (pill.textContent !== nextText) {
        pill.textContent = nextText;
      }
      if (pill.title !== nextTitle) {
        pill.title = nextTitle;
      }
      if (pill.classList.contains('is-disabled')) {
        pill.classList.remove('is-disabled');
      }
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
    }

    function syncWhatsAppTranslationPreviewProviderPill(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const pill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]');
      if (!(pill instanceof HTMLElement)) {
        return;
      }
      const providerLabel =
        context && typeof context.selectedProviderLabel === 'string' && context.selectedProviderLabel.trim()
          ? context.selectedProviderLabel
          : 'Google';
      const availableProviders = Array.isArray(context && context.availableLocalProviders)
        ? context.availableLocalProviders
        : [];
      if (translationPreviewProviderSelectionPending) {
        if (pill.textContent !== '切换中…') {
          pill.textContent = '切换中…';
        }
        if (pill.title !== '正在切换本地翻译通道') {
          pill.title = '正在切换本地翻译通道';
        }
        if (!pill.classList.contains('is-disabled')) {
          pill.classList.add('is-disabled');
        }
        if (pill.getAttribute('aria-expanded') !== 'false') {
          pill.setAttribute('aria-expanded', 'false');
        }
        syncWhatsAppTranslationPreviewPanelActions(shell, context);
        scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
        return;
      }
      const nextTitle = '当前本地翻译通道：' + providerLabel;
      if (pill.textContent !== providerLabel) {
        pill.textContent = providerLabel;
      }
      if (pill.title !== nextTitle) {
        pill.title = nextTitle;
      }
      const shouldDisable = availableProviders.length <= 1;
      if (pill.classList.contains('is-disabled') !== shouldDisable) {
        pill.classList.toggle('is-disabled', shouldDisable);
      }
      if (pill.getAttribute('aria-expanded') !== 'false') {
        pill.setAttribute('aria-expanded', 'false');
      }
      syncWhatsAppTranslationPreviewPanelActions(shell, context);
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
    }

    function resolveWhatsAppAIComposerAssistWorkingLang(context) {
      if (translationPreviewSourceMode === 'specified' && context && typeof context.sourceLang === 'string' && context.sourceLang.trim()) {
        return context.sourceLang.trim();
      }
      const sourceLang = context && typeof context.sourceLang === 'string' ? context.sourceLang.trim() : '';
      return sourceLang && sourceLang !== 'auto' ? sourceLang : 'zh-Hans-CN';
    }

    function buildWhatsAppAIComposerAssistFingerprint(input) {
      return JSON.stringify({
        kind: 'ai-composer-assist',
        mode: input && input.mode,
        conversationId: input && input.conversationId,
        targetLang: input && input.targetLang,
        workingLang: input && input.workingLang,
        sourceMode: translationPreviewSourceMode,
        sourceText: normalizeText(input && input.sourceText || '')
      });
    }

    function resolveWhatsAppAIComposerAssistFailureText(reasonCode) {
      switch (String(reasonCode || '').trim()) {
        case 'gateway_not_configured':
          return 'AI 网关未配置';
        case 'service_not_deployed':
        case 'ai_unavailable':
          return 'AI 服务不可用';
        case 'context_insufficient':
          return '上下文不足';
        case 'target_language_missing':
          return '未设置目标语言';
        case 'source_text_missing':
          return '输入内容为空';
        case 'placeholder_response':
          return 'AI 服务未就绪';
        case 'request_timeout':
          return 'AI 服务超时';
        default:
          return 'AI 处理失败';
      }
    }

    function resolveWhatsAppAIComposerAssistTitle(availability, hasText, bridgeAvailable, pending) {
      if (pending) {
        return 'AI 正在处理…';
      }
      if (!bridgeAvailable) {
        return 'AI 助手不可用';
      }
      if (!availability || availability.available) {
        return hasText ? 'AI 润色并翻译' : 'AI 生成回复草稿';
      }
      return resolveWhatsAppAIAvailabilityTitle(availability);
    }

    function resolveWhatsAppTranslationPreviewPanelProviderLabel(context) {
      const providerLabel =
        context && typeof context.selectedProviderLabel === 'string' && context.selectedProviderLabel.trim()
          ? context.selectedProviderLabel.trim()
          : 'Google';
      const normalized = providerLabel.toLowerCase();
      if (normalized.includes('google')) {
        return 'G';
      }
      if (normalized.includes('gogopad')) {
        return 'Go';
      }
      return providerLabel.slice(0, 2) || '译';
    }

    function syncWhatsAppTranslationPreviewPanelActions(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const providerAction = shell.querySelector('.kt4-whatsapp-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
      const aiAction = shell.querySelector('.kt4-whatsapp-translation-preview-panel-ai[data-kt4-preview-role="panel-ai"]');
      const providerLabel =
        context && typeof context.selectedProviderLabel === 'string' && context.selectedProviderLabel.trim()
          ? context.selectedProviderLabel.trim()
          : 'Google';
      const providerKey =
        context && typeof context.selectedProvider === 'string' && context.selectedProvider.trim()
          ? context.selectedProvider.trim()
          : providerLabel;
      const descriptor = resolveWhatsAppMessageDisplayProviderDescriptor(providerKey) ||
        resolveWhatsAppMessageDisplayProviderDescriptor(providerLabel);
      const providerMarkup = descriptor
        ? buildWhatsAppMessageDisplayProviderBadgeMarkup(descriptor)
        : escapeWhatsAppMessageDisplayProviderLabel(resolveWhatsAppTranslationPreviewPanelProviderLabel(context));
      const forwardTab = shell.querySelector('.kt4-whatsapp-translation-preview-tab[data-kt4-preview-mode="forward"]');
      if (forwardTab instanceof HTMLElement) {
        let providerIcon = forwardTab.querySelector('[data-kt4-preview-role="forward-provider"]');
        let labelNode = forwardTab.querySelector('[data-kt4-preview-role="forward-label"]');
        if (!(providerIcon instanceof HTMLElement) || !(labelNode instanceof HTMLElement)) {
          providerIcon = document.createElement('span');
          providerIcon.className = 'kt4-whatsapp-translation-preview-tab-provider';
          providerIcon.dataset.kt4PreviewRole = 'forward-provider';
          labelNode = document.createElement('span');
          labelNode.dataset.kt4PreviewRole = 'forward-label';
          forwardTab.replaceChildren(providerIcon, labelNode);
        }
        if (providerIcon.innerHTML !== providerMarkup) {
          providerIcon.innerHTML = providerMarkup;
        }
        if (descriptor) {
          providerIcon.dataset.kt4ProviderKind = descriptor.kind;
        } else {
          delete providerIcon.dataset.kt4ProviderKind;
        }
        providerIcon.title = '当前翻译通道：' + providerLabel;
        labelNode.textContent = '译文';
      }
      if (providerAction instanceof HTMLElement) {
        if (providerAction.innerHTML !== providerMarkup) {
          providerAction.innerHTML = providerMarkup;
        }
        const nextTitle = '翻译通道：' + providerLabel + '，点击切换';
        if (providerAction.title !== nextTitle) {
          providerAction.title = nextTitle;
        }
        if (descriptor && providerAction.dataset.kt4ProviderKind !== descriptor.kind) {
          providerAction.dataset.kt4ProviderKind = descriptor.kind;
        } else if (!descriptor) {
          delete providerAction.dataset.kt4ProviderKind;
        }
        providerAction.classList.toggle('is-active', translationPreviewActiveProvider !== 'ai-context');
        providerAction.setAttribute('aria-pressed', translationPreviewActiveProvider === 'ai-context' ? 'false' : 'true');
      }
      if (aiAction instanceof HTMLElement) {
        const inputNode = findComposerElement();
        const sourceText = inputNode instanceof HTMLElement ? readWhatsAppOutgoingSourceText(inputNode) : '';
        const hasText = normalizeText(sourceText).length > 0;
        const availability = getWhatsAppAIMessageDisplayRetranslateAvailability();
        const actionState = resolveWhatsAppPreviewAIActionState(shell, context);
        const pending = actionState.pending;
        const sendReady = actionState.sendReady;
        const bridgeAvailable = !!(bridge && typeof bridge.requestAIComposerAssist === 'function');
        const disabled = !sendReady && (pending || !bridgeAvailable || (availability ? availability.available === false : false));
        aiAction.textContent = sendReady ? '发' : 'AI';
        aiAction.dataset.kt4PreviewActionState = actionState.state;
        aiAction.classList.toggle('is-active', sendReady || translationPreviewActiveProvider === 'ai-context');
        aiAction.setAttribute('aria-pressed', sendReady || translationPreviewActiveProvider === 'ai-context' ? 'true' : 'false');
        aiAction.classList.toggle('is-disabled', disabled);
        aiAction.classList.toggle('is-pending', pending);
        aiAction.classList.toggle('is-send-ready', sendReady);
        aiAction.title = sendReady
          ? '发送 AI 生成内容'
          : resolveWhatsAppAIComposerAssistTitle(availability, hasText, bridgeAvailable, pending);
        aiAction.setAttribute('aria-label', aiAction.title);
      }
      shell.dataset.kt4PreviewProvider = translationPreviewActiveProvider === 'ai-context' ? 'ai-context' : 'local';
    }

    function setWhatsAppTranslationPreviewActiveProvider(shell, provider) {
      translationPreviewActiveProvider = provider === 'ai-context' ? 'ai-context' : 'local';
      if (shell instanceof HTMLElement) {
        syncWhatsAppTranslationPreviewPanelActions(shell, translationPreviewContext);
      }
    }

    function syncWhatsAppTranslationPreviewProviderMenu(shell, context) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const menu = shell.querySelector('.kt4-whatsapp-translation-preview-provider-menu[data-kt4-preview-role="provider-menu"]');
      if (!(menu instanceof HTMLElement)) {
        return;
      }
      const availableProviders = Array.isArray(context && context.availableLocalProviders)
        ? context.availableLocalProviders.filter((option) => option && option.enabled !== false)
        : [];
      if (availableProviders.length <= 1) {
        menu.hidden = true;
        menu.replaceChildren();
        scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
        return;
      }
      const selectedProvider = context && typeof context.selectedProvider === 'string'
        ? context.selectedProvider
        : '';
      menu.replaceChildren(
        ...availableProviders.map((option) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'kt4-whatsapp-translation-preview-provider-option';
          button.dataset.kt4ProviderId = option.id;
          button.dataset.kt4ProviderId = option.id;
          button.textContent = option.label;
          button.classList.toggle('is-active', option.id === selectedProvider);
          button.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleWhatsAppTranslationPreviewProviderSelection(shell, option.id);
          });
          return button;
        })
      );
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
    }

    function resolveWhatsAppTranslationPreviewLocale() {
      const normalized = String(
        document.documentElement.lang ||
        window.navigator.language ||
        ''
      ).trim().toLowerCase();
      return normalized === 'en-us' ? 'en-US' : 'zh-CN';
    }

    function normalizeWhatsAppTranslationPreviewLanguageCode(value) {
      return String(value || '').trim().replace(/_/g, '-').toLowerCase();
    }

    function resolveWhatsAppTranslationPreviewRequestSourceLang(context) {
      if (translationPreviewSourceMode === 'auto') {
        return 'auto';
      }
      return context && typeof context.sourceLang === 'string' && context.sourceLang.trim()
        ? context.sourceLang.trim()
        : 'zh-Hans-CN';
    }

    function resolveWhatsAppTranslationPreviewUsableDetectedSourceLang(value) {
      const normalized = normalizeWhatsAppTranslationPreviewLanguageCode(value);
      if (!normalized || normalized === 'auto' || normalized === 'und' || normalized === 'unknown') {
        return '';
      }
      return normalized;
    }

    function resolveWhatsAppTranslationPreviewBackwardTargetSourceLang(context, forwardResult) {
      if (translationPreviewSourceMode === 'auto') {
        const detected = resolveWhatsAppTranslationPreviewUsableDetectedSourceLang(
          forwardResult && forwardResult.sourceLangDetected
        );
        if (detected) {
          return detected;
        }
      }
      return context && typeof context.sourceLang === 'string' && context.sourceLang.trim()
        ? context.sourceLang.trim()
        : 'zh-Hans-CN';
    }

    function resolveWhatsAppTranslationPreviewSourceModeMeta(context) {
      if (translationPreviewSourceMode === 'auto') {
        return '原文：自动检测';
      }
      return '原文：' + resolveWhatsAppTranslationPreviewSpecifiedSourceLabel(context);
    }

    function resolveWhatsAppTranslationPreviewForwardMeta(context) {
      return resolveWhatsAppTranslationPreviewSourceModeMeta(context) + '，译成：' + resolveWhatsAppTranslationPreviewTargetLanguageDisplay(context);
    }

    function resolveWhatsAppTranslationPreviewBackwardMeta(context, forwardResult) {
      const detected = translationPreviewSourceMode === 'auto'
        ? resolveWhatsAppTranslationPreviewUsableDetectedSourceLang(forwardResult && forwardResult.sourceLangDetected)
        : '';
      if (detected) {
        return '回译到检测源语言：' + detected;
      }
      return '回译到' + resolveWhatsAppTranslationPreviewSpecifiedSourceLabel(context);
    }

    function resolveWhatsAppTranslationPreviewMeta(context, forwardResult) {
      if (translationPreviewActiveProvider === 'ai-context') {
        return 'AI 上下文，译成：' + resolveWhatsAppTranslationPreviewTargetLanguageDisplay(context);
      }
      return translationPreviewMode === 'backward'
        ? resolveWhatsAppTranslationPreviewBackwardMeta(context, forwardResult)
        : resolveWhatsAppTranslationPreviewForwardMeta(context);
    }

    function buildWhatsAppTranslationPreviewAIContextMessages(sourceText) {
      const text = normalizeText(sourceText);
      return text ? ['outgoing: ' + text] : [];
    }

    function setWhatsAppTranslationPreviewMessage(shell, text, options) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const textNode = shell.querySelector('.kt4-whatsapp-translation-preview-text');
      if (!(textNode instanceof HTMLElement)) {
        return;
      }
      textNode.textContent = typeof text === 'string' ? text : '';
      shell.dataset.kt4State = options && options.state ? options.state : 'idle';
      shell.dataset.kt4State = options && options.state ? options.state : 'idle';
      if (options && options.meta) {
        shell.dataset.kt4Meta = options.meta;
        shell.dataset.kt4Meta = options.meta;
      } else {
        delete shell.dataset.kt4Meta;
        delete shell.dataset.kt4Meta;
      }
      if (options && typeof options.renderFingerprint === 'string') {
        shell.dataset.kt4RenderFingerprint = options.renderFingerprint;
        shell.dataset.kt4RenderFingerprint = options.renderFingerprint;
        translationPreviewLastRenderFingerprint = options.renderFingerprint;
      }
      if (options && typeof options.state === 'string') {
        shell.dataset.kt4RenderState = options.state;
        shell.dataset.kt4RenderState = options.state;
        translationPreviewLastRenderState = options.state;
      }
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
    }

    function resolveWhatsAppOutgoingSendStatusMessage(reasonCode, fallbackMessage) {
      switch (String(reasonCode || '').trim()) {
        case 'contact_not_matched':
          return '未匹配客户，已阻止发送';
        case 'missing_customer_language':
          return '未检测到客户语言，已阻止发送';
        case 'source_language_required':
          return '请选择原文语言，已阻止发送';
        case 'empty_translated_text':
          return '译文为空，已阻止发送';
        case 'translation_failed':
          return '译文不可用，已阻止发送';
        case 'send_gate_blocked':
          return '当前消息不允许发送，已阻止发送';
        case 'outgoing_prepare_not_implemented':
          return '发送能力不可用，已阻止发送';
        default:
          return typeof fallbackMessage === 'string' && fallbackMessage.trim()
            ? fallbackMessage.trim()
            : '发送校验失败，已阻止发送';
      }
    }

    function clearWhatsAppOutgoingSendStatus() {
      translationPreviewOutgoingStatus = null;
    }

    function maybeResetWhatsAppOutgoingSendStatus(inputNode) {
      if (!translationPreviewOutgoingStatus || !(inputNode instanceof HTMLElement)) {
        return;
      }
      const currentText = readWhatsAppOutgoingSourceText(inputNode);
      const sourceText = String(translationPreviewOutgoingStatus.sourceText || '').trim();
      const sendText = String(translationPreviewOutgoingStatus.sendText || '').trim();
      if (
        currentText &&
        (
          currentText === sourceText ||
          (sendText && currentText === sendText)
        )
      ) {
        return;
      }
      if (currentText !== sourceText) {
        clearWhatsAppOutgoingSendStatus();
      }
    }

    function setWhatsAppOutgoingSendStatus(inputNode, message, state, details) {
      const footer = findWhatsAppTranslationPreviewFooterHost();
      const shell = footer instanceof HTMLElement ? ensureWhatsAppTranslationPreviewShell(footer) : null;
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const sourceText = readWhatsAppOutgoingSourceText(inputNode);
      translationPreviewOutgoingStatus = {
        message: typeof message === 'string' ? message : '',
        state: typeof state === 'string' ? state : 'idle',
        sourceText,
        sendText:
          details && typeof details.sendText === 'string'
            ? details.sendText.trim()
            : '',
        conversationId:
          details && typeof details.conversationId === 'string'
            ? details.conversationId
            : '',
        reasonCode:
          details && typeof details.reasonCode === 'string'
            ? details.reasonCode
            : ''
      };
      setWhatsAppTranslationPreviewMessage(shell, translationPreviewOutgoingStatus.message, {
        state: translationPreviewOutgoingStatus.state,
        meta: '',
        renderFingerprint: JSON.stringify({
          kind: 'send-status',
          conversationId: translationPreviewOutgoingStatus.conversationId,
          sourceText: translationPreviewOutgoingStatus.sourceText,
          sendText: translationPreviewOutgoingStatus.sendText,
          reasonCode: translationPreviewOutgoingStatus.reasonCode,
          message: translationPreviewOutgoingStatus.message,
          state: translationPreviewOutgoingStatus.state
        })
      });
    }

    function shouldSkipWhatsAppTranslationPreviewRender(shell, fingerprint) {
      if (!(shell instanceof HTMLElement) || typeof fingerprint !== 'string' || !fingerprint) {
        return false;
      }
      const shellFingerprint = shell.dataset.kt4RenderFingerprint || '';
      const shellState = shell.dataset.kt4RenderState || '';
      if (shellFingerprint !== fingerprint) {
        return false;
      }
      return shellState !== 'error';
    }

    function findWhatsAppTranslationPreviewInputNode(footer) {
      const composer = findComposerElement();
      if (!(footer instanceof HTMLElement) || !(composer instanceof HTMLElement) || !footer.contains(composer)) {
        return null;
      }
      return composer;
    }

    function ensureWhatsAppTranslationPreviewShell(footer) {
      if (!(footer instanceof HTMLElement)) {
        return null;
      }
      footer.classList.add('kt4-whatsapp-translation-preview-footer');
      let shell = Array.from(footer.children).find((candidate) => (
        candidate instanceof HTMLElement &&
        candidate.classList.contains('kt4-whatsapp-translation-preview-shell')
      ));
      if (!(shell instanceof HTMLElement)) {
        shell = document.createElement('div');
        shell.className = 'kt4-actions kt4-whatsapp-translation-preview-shell';
        shell.dataset.kt4Owned = 'true';
        shell.dataset.kt4Owned = 'true';
        shell.innerHTML = [
          '<div class="kt4-whatsapp-translation-preview-toolbar">',
          '<button type="button" class="kt4-whatsapp-translation-preview-tab is-active" data-kt4-preview-mode="forward"><span class="kt4-whatsapp-translation-preview-tab-provider" data-kt4-preview-role="forward-provider">G</span><span data-kt4-preview-role="forward-label">译文</span></button>',
          '<button type="button" class="kt4-whatsapp-translation-preview-tab" data-kt4-preview-mode="backward">回译</button>',
          '<div class="kt4-whatsapp-translation-preview-source-toggle" data-kt4-preview-role="source-mode" role="group" aria-label="原文语言">',
          '<button type="button" class="kt4-whatsapp-translation-preview-source-option is-active" data-kt4-preview-source-mode="auto">自动检测</button>',
          '<button type="button" class="kt4-whatsapp-translation-preview-source-option" data-kt4-preview-source-mode="specified">简体中文</button>',
          '</div>',
          '<button type="button" class="kt4-whatsapp-translation-preview-pill is-disabled" data-kt4-preview-role="language" tabindex="-1">未配置语言</button>',
          '<button type="button" class="kt4-whatsapp-translation-preview-overflow-trigger" data-kt4-preview-role="overflow-trigger" aria-label="更多操作" aria-expanded="false" hidden>...</button>',
          '<div class="kt4-whatsapp-translation-preview-overflow-menu" data-kt4-preview-role="overflow-menu" hidden></div>',
          '<div class="kt4-whatsapp-translation-preview-provider-menu" data-kt4-preview-role="provider-menu" hidden></div>',
          '</div>',
          '<div class="kt4-whatsapp-translation-preview-panel">',
          '<button type="button" class="kt4-whatsapp-translation-preview-panel-provider is-active" data-kt4-preview-role="panel-provider" data-kt4-provider-kind="google" aria-label="翻译通道" aria-pressed="true">G</button>',
          '<div class="kt4-whatsapp-translation-preview-text">输入内容后显示译文预览</div>',
          '<button type="button" class="kt4-whatsapp-translation-preview-panel-ai" data-kt4-preview-role="panel-ai" aria-label="AI 翻译" aria-pressed="false">AI</button>',
          '</div>'
        ].join('');
        shell.querySelectorAll('.kt4-whatsapp-translation-preview-tab').forEach((tab) => {
          if (!(tab instanceof HTMLButtonElement)) {
            return;
          }
          tab.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            translationPreviewMode = (tab.dataset.kt4PreviewMode || tab.dataset.kt4PreviewMode) === 'backward' ? 'backward' : 'forward';
            setWhatsAppTranslationPreviewActiveProvider(shell, 'local');
            translationPreviewInFlightToken += 1;
            syncWhatsAppTranslationPreviewTabState(shell);
            scheduleWhatsAppTranslationPreviewRender(0);
          });
        });
        shell.querySelectorAll('.kt4-whatsapp-translation-preview-source-option[data-kt4-preview-source-mode]').forEach((option) => {
          if (!(option instanceof HTMLButtonElement)) {
            return;
          }
          option.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const nextMode = (option.dataset.kt4PreviewSourceMode || option.dataset.kt4PreviewSourceMode) === 'specified' ? 'specified' : 'auto';
            if (translationPreviewSourceMode !== nextMode) {
              translationPreviewSourceMode = nextMode;
              setWhatsAppTranslationPreviewActiveProvider(shell, 'local');
              translationPreviewInFlightToken += 1;
              syncWhatsAppTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
              scheduleWhatsAppTranslationPreviewRender(0);
            }
          });
        });
        const languagePill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="language"]');
        if (languagePill instanceof HTMLButtonElement) {
          languagePill.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleWhatsAppTranslationPreviewLanguageSelection(shell);
          });
        }
        const providerPill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]');
        if (providerPill instanceof HTMLButtonElement) {
          providerPill.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            void handleWhatsAppTranslationPreviewProviderPillClick(shell);
          });
        }
        const panelProviderAction = shell.querySelector('.kt4-whatsapp-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
        if (panelProviderAction instanceof HTMLButtonElement) {
          panelProviderAction.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            setWhatsAppTranslationPreviewActiveProvider(shell, 'local');
            translationPreviewInFlightToken += 1;
            scheduleWhatsAppTranslationPreviewRender(0);
            void handleWhatsAppTranslationPreviewProviderPillClick(shell);
          });
        }
        const panelAIAction = shell.querySelector('.kt4-whatsapp-translation-preview-panel-ai[data-kt4-preview-role="panel-ai"]');
        if (panelAIAction instanceof HTMLButtonElement) {
          panelAIAction.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            handleWhatsAppTranslationPreviewPanelAIButtonClick(shell);
          });
        }
        const overflowTrigger = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-trigger[data-kt4-preview-role="overflow-trigger"]');
        if (overflowTrigger instanceof HTMLButtonElement) {
          overflowTrigger.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const menu = shell.querySelector('.kt4-whatsapp-translation-preview-overflow-menu[data-kt4-preview-role="overflow-menu"]');
            if (!(menu instanceof HTMLElement) || menu.childElementCount === 0) {
              closeWhatsAppTranslationPreviewOverflowMenu(shell);
              return;
            }
            const willOpen = menu.hidden;
            closeAllWhatsAppTranslationPreviewProviderMenus();
            closeAllWhatsAppTranslationPreviewOverflowMenus();
            menu.hidden = !willOpen;
            overflowTrigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          });
        }
        footer.insertBefore(shell, footer.firstChild);
      }
      shell.querySelectorAll('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
      document.querySelectorAll('.kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"], .kt4-whatsapp-translation-preview-shell[data-kt4-owned="true"]').forEach((node) => {
        if (node instanceof HTMLElement && node !== shell) {
          node.remove();
        }
      });
      document.querySelectorAll('#main footer.kt4-whatsapp-translation-preview-footer').forEach((node) => {
        if (node instanceof HTMLElement && node !== footer) {
          node.classList.remove('kt4-whatsapp-translation-preview-footer');
        }
      });
      if (footer.firstElementChild !== shell) {
        footer.insertBefore(shell, footer.firstChild);
      }
      syncWhatsAppTranslationPreviewTabState(shell);
      scheduleWhatsAppTranslationPreviewToolbarOverflowSync(shell);
      return shell;
    }

    async function resolveWhatsAppTranslationPreviewContext(shell) {
      if (!(shell instanceof HTMLElement) || !bridge || typeof bridge.requestTranslationPreviewContext !== 'function') {
        return null;
      }
      const request = buildWhatsAppTranslationPreviewConversationRequest();
      if (!request) {
        return translationPreviewContext;
      }
      const fingerprint = JSON.stringify(request);
      if (fingerprint === translationPreviewContextFingerprint && translationPreviewContext) {
        return translationPreviewContext;
      }
      const previousContext = translationPreviewContext;
      translationPreviewContextFingerprint = fingerprint;
      translationPreviewContext = null;
      try {
        const context = await bridge.requestTranslationPreviewContext(request);
        if (
          previousContext &&
          previousContext.enabled &&
          previousContext.targetLang &&
          (!context || !context.enabled || !context.targetLang)
        ) {
          translationPreviewContext = previousContext;
          return previousContext;
        }
        translationPreviewContext = context;
        return context;
      } catch (_error) {
        translationPreviewContext = previousContext;
        return previousContext;
      }
    }

    async function handleWhatsAppTranslationPreviewLanguageSelection(shell) {
      if (
        !(shell instanceof HTMLElement) ||
        !bridge ||
        typeof bridge.selectTranslationPreviewLanguage !== 'function' ||
        translationPreviewLanguageSelectionPending
      ) {
        return;
      }
      const request = buildWhatsAppTranslationPreviewConversationRequest();
      closeWhatsAppTranslationPreviewProviderMenu(shell);
      translationPreviewLanguageSelectionPending = true;
      setWhatsAppTranslationPreviewActiveProvider(shell, 'local');
      translationPreviewInFlightToken += 1;
      shell.dataset.kt4LanguageSelectionPending = 'true';
      shell.dataset.kt4LanguageSelectionPending = 'true';
      syncWhatsAppTranslationPreviewLanguagePill(shell, translationPreviewContext);
      if (!request) {
        setWhatsAppTranslationPreviewMessage(shell, '未识别当前会话，无法选择客户语言', {
          state: 'error',
          meta: ''
        });
        translationPreviewLanguageSelectionPending = false;
        delete shell.dataset.kt4LanguageSelectionPending;
        delete shell.dataset.kt4LanguageSelectionPending;
        syncWhatsAppTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewLanguagePill(shell, translationPreviewContext);
        return;
      }
      try {
        const result = await bridge.selectTranslationPreviewLanguage({
          ...request,
          locale: resolveWhatsAppTranslationPreviewLocale()
        });
        if (result && result.context) {
          translationPreviewContext = result.context;
          translationPreviewContextFingerprint = JSON.stringify(request);
          syncWhatsAppTranslationPreviewProviderPill(shell, result.context);
          syncWhatsAppTranslationPreviewSourceModeToggle(shell, result.context);
          syncWhatsAppTranslationPreviewLanguagePill(shell, result.context);
          scheduleWhatsAppTranslationPreviewRender(0);
        }
      } catch (_error) {
        syncWhatsAppTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewLanguagePill(shell, translationPreviewContext);
      } finally {
        translationPreviewLanguageSelectionPending = false;
        delete shell.dataset.kt4LanguageSelectionPending;
        delete shell.dataset.kt4LanguageSelectionPending;
        syncWhatsAppTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewLanguagePill(shell, translationPreviewContext);
      }
    }

    async function handleWhatsAppTranslationPreviewProviderSelection(shell, providerId) {
      if (
        !(shell instanceof HTMLElement) ||
        !bridge ||
        typeof bridge.selectTranslationPreviewProvider !== 'function' ||
        translationPreviewProviderSelectionPending
      ) {
        return;
      }
      const request = buildWhatsAppTranslationPreviewConversationRequest();
      const currentContext = translationPreviewContext || await resolveWhatsAppTranslationPreviewContext(shell);
      const availableProviders = Array.isArray(currentContext && currentContext.availableLocalProviders)
        ? currentContext.availableLocalProviders.filter((option) => option && option.enabled !== false)
        : [];
      if (
        !request ||
        !currentContext ||
        availableProviders.length <= 1 ||
        !availableProviders.some((option) => option.id === providerId)
      ) {
        closeWhatsAppTranslationPreviewProviderMenu(shell);
        syncWhatsAppTranslationPreviewProviderPill(shell, currentContext);
        syncWhatsAppTranslationPreviewSourceModeToggle(shell, currentContext);
        return;
      }
      translationPreviewProviderSelectionPending = true;
      setWhatsAppTranslationPreviewActiveProvider(shell, 'local');
      translationPreviewInFlightToken += 1;
      shell.dataset.kt4ProviderSelectionPending = 'true';
      shell.dataset.kt4ProviderSelectionPending = 'true';
      try {
        const result = await bridge.selectTranslationPreviewProvider({
          conversationId: request.conversationId,
          peerId: request.peerId,
          title: request.title,
          provider: providerId
        });
        if (result && result.context) {
          translationPreviewContext = result.context;
          translationPreviewContextFingerprint = JSON.stringify(request);
          syncWhatsAppTranslationPreviewProviderMenu(shell, result.context);
          syncWhatsAppTranslationPreviewProviderPill(shell, result.context);
          syncWhatsAppTranslationPreviewSourceModeToggle(shell, result.context);
          syncWhatsAppTranslationPreviewLanguagePill(shell, result.context);
          closeWhatsAppTranslationPreviewProviderMenu(shell);
          scheduleWhatsAppTranslationPreviewRender(0);
        }
      } catch (_error) {
        syncWhatsAppTranslationPreviewProviderMenu(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
      } finally {
        translationPreviewProviderSelectionPending = false;
        delete shell.dataset.kt4ProviderSelectionPending;
        delete shell.dataset.kt4ProviderSelectionPending;
        syncWhatsAppTranslationPreviewProviderMenu(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewProviderPill(shell, translationPreviewContext);
        syncWhatsAppTranslationPreviewSourceModeToggle(shell, translationPreviewContext);
      }
    }

    async function handleWhatsAppTranslationPreviewProviderPillClick(shell) {
      if (!(shell instanceof HTMLElement) || translationPreviewProviderSelectionPending) {
        return;
      }
      const context = translationPreviewContext || await resolveWhatsAppTranslationPreviewContext(shell);
      syncWhatsAppTranslationPreviewProviderMenu(shell, context);
      syncWhatsAppTranslationPreviewProviderPill(shell, context);
      syncWhatsAppTranslationPreviewSourceModeToggle(shell, context);
      const availableProviders = Array.isArray(context && context.availableLocalProviders)
        ? context.availableLocalProviders.filter((option) => option && option.enabled !== false)
        : [];
      if (availableProviders.length <= 1) {
        closeWhatsAppTranslationPreviewProviderMenu(shell);
        return;
      }
      const menu = shell.querySelector('.kt4-whatsapp-translation-preview-provider-menu[data-kt4-preview-role="provider-menu"]');
      const pill = shell.querySelector('.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"]');
      const panelProvider = shell.querySelector('.kt4-whatsapp-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"]');
      const anchor = pill instanceof HTMLElement ? pill : panelProvider;
      if (!(menu instanceof HTMLElement) || !(anchor instanceof HTMLElement)) {
        return;
      }
      const willOpen = menu.hidden;
      closeAllWhatsAppTranslationPreviewOverflowMenus();
      closeAllWhatsAppTranslationPreviewProviderMenus();
      menu.hidden = !willOpen;
      anchor.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    }

    function handleWhatsAppTranslationPreviewPanelAIButtonClick(shell) {
      if (!(shell instanceof HTMLElement)) {
        return;
      }
      const footer = findWhatsAppTranslationPreviewFooterHost();
      const inputNode = findWhatsAppTranslationPreviewInputNode(footer);
      const sourceText = inputNode instanceof HTMLElement ? readWhatsAppOutgoingSourceText(inputNode) : '';
      const actionState = resolveWhatsAppPreviewAIActionState(shell, translationPreviewContext);
      if (actionState.sendReady) {
        const nativeInput = getWhatsAppManagedComposerNativeInput(inputNode);
        if (!(nativeInput instanceof HTMLElement)) {
          setWhatsAppTranslationPreviewMessage(shell, '发送保护未就绪，请稍后重试', {
            state: 'error',
            meta: ''
          });
          return;
        }
        void prepareAndReplayOutgoingSend({
          inputNode: nativeInput,
          sendButton: null,
          trigger: 'preview_ai_send',
          sourceText
        });
        return;
      }
      void handleWhatsAppTranslationPreviewAIAction(shell);
    }

    async function handleWhatsAppTranslationPreviewAIAction(shell) {
      if (!(shell instanceof HTMLElement) || !bridge || typeof bridge.requestAIComposerAssist !== 'function') {
        return;
      }
      const existingPending = normalizeText(shell.dataset.kt4AIPending || '');
      if (existingPending) {
        syncWhatsAppTranslationPreviewPanelActions(shell, translationPreviewContext);
        return;
      }
      const footer = findWhatsAppTranslationPreviewFooterHost();
      const inputNode = findWhatsAppTranslationPreviewInputNode(footer);
      const context = translationPreviewContext || await resolveWhatsAppTranslationPreviewContext(shell);
      const request = buildWhatsAppTranslationPreviewConversationRequest();
      const sourceText = inputNode instanceof HTMLElement ? readWhatsAppOutgoingSourceText(inputNode) : '';
      const mode = sourceText ? 'refine_translate' : 'reply_suggest';
      if (!(inputNode instanceof HTMLElement) || !context || !context.targetLang || !request || !request.conversationId) {
        const errorText = context && !context.targetLang ? '未设置目标语言' : 'AI 助手不可用';
        setWhatsAppTranslationPreviewMessage(shell, errorText, {
          state: 'error',
          meta: 'AI 助手',
          renderFingerprint: JSON.stringify({
            kind: 'ai-composer-assist-unavailable',
            mode,
            sourceText,
            targetLang: context && context.targetLang || ''
          })
        });
        syncWhatsAppTranslationPreviewPanelActions(shell, context);
        return;
      }
      const workingLang = resolveWhatsAppAIComposerAssistWorkingLang(context);
      const fingerprint = buildWhatsAppAIComposerAssistFingerprint({
        mode,
        conversationId: request.conversationId,
        targetLang: context.targetLang,
        workingLang,
        sourceText
      });
      shell.dataset.kt4AIPending = fingerprint;
      clearWhatsAppPreparedOutgoingTranslation();
      clearWhatsAppOutgoingSendStatus();
      translationPreviewInFlightToken += 1;
      setWhatsAppTranslationPreviewActiveProvider(shell, mode === 'refine_translate' ? 'ai-context' : 'local');
      setWhatsAppManagedComposerState('ai_assisting', 'managed_composer_ai_assisting', {
        lastSourceTextCharCount: sourceText.length
      });
      setWhatsAppTranslationPreviewMessage(shell, mode === 'refine_translate' ? 'AI 润色翻译中…' : 'AI 生成回复中…', {
        state: 'loading',
        meta: mode === 'refine_translate' ? 'AI 润色翻译' : 'AI 回复草稿',
        renderFingerprint: fingerprint
      });

      try {
        const availability = await resolveWhatsAppAIAvailabilityForAction();
        if (availability && availability.available === false) {
          setWhatsAppTranslationPreviewMessage(shell, resolveWhatsAppAIAvailabilityTitle(availability), {
            state: 'error',
            meta: 'AI 助手',
            renderFingerprint: fingerprint
          });
          return;
        }
        const result = await bridge.requestAIComposerAssist({
          mode,
          conversationId: request.conversationId,
          targetLang: context.targetLang,
          workingLang,
          sourceText: mode === 'refine_translate' ? sourceText : undefined,
          contextMessageLimit: 8,
          requestFingerprint: fingerprint
        });
        if (normalizeText(shell.dataset.kt4AIPending || '') !== fingerprint) {
          return;
        }
        const latestSourceText = readWhatsAppOutgoingSourceText(inputNode);
        if (mode === 'refine_translate') {
          if (latestSourceText !== sourceText) {
            return;
          }
          const translatedText = normalizeText(result && result.translatedText || '');
          if (result && result.status === 'ready' && translatedText) {
            setWhatsAppTranslationPreviewActiveProvider(shell, 'ai-context');
            rememberWhatsAppPreparedOutgoingTranslation({
              conversationId: request.conversationId || '',
              sourceText,
              sourceMode: translationPreviewSourceMode,
              requestedSourceLang: resolveWhatsAppTranslationPreviewRequestSourceLang(context),
              targetLang: context.targetLang,
              provider: 'ai-context',
              translatedText,
              detectedSourceLang: undefined,
              translationId: result.translationId || '',
              mode,
              billingStatus: result.usage && result.usage.billingStatus || '',
              billingLedgerId: result.usage && result.usage.billingLedgerId || '',
              reservationId: result.usage && result.usage.reservationId || '',
              usageVersion: result.usage && result.usage.usageVersion || '',
              executionSide: result.usage && result.usage.executionSide || '',
              billableCharCount: result.usage && result.usage.billableCharCount,
              chargedCharCount: result.usage && result.usage.chargedCharCount,
              aiSourceKind: 'refine_translate_result',
              aiRequestFingerprint: fingerprint
            });
            await syncWhatsAppNativeComposerMirror({
              inputNode,
              sourceText,
              translatedText
            });
            setWhatsAppTranslationPreviewMessage(shell, translatedText, {
              state: 'ready',
              meta: 'AI 润色翻译',
              renderFingerprint: fingerprint
            });
            setWhatsAppManagedComposerState('ready', 'managed_composer_ai_refine_ready', {
              lastSourceTextCharCount: sourceText.length,
              lastSendTextCharCount: translatedText.length
            });
            return;
          }
        } else {
          if (latestSourceText) {
            return;
          }
          const draftText = normalizeText(result && result.draftText || '');
          if (result && result.status === 'ready' && draftText) {
            const injectResult = applyWhatsAppManagedComposerText({
              text: draftText,
              replaceExisting: true,
              source: 'ai_composer_reply_suggest'
            });
            if (injectResult && injectResult.ok) {
              setWhatsAppTranslationPreviewActiveProvider(shell, 'local');
              clearWhatsAppPreparedOutgoingTranslation();
              translationPreviewAIReplyDraft = {
                conversationId: request.conversationId,
                targetLang: context.targetLang,
                draftText,
                requestFingerprint: fingerprint,
                draftVersion: managedComposerDraftVersion
              };
              translationPreviewInFlightToken += 1;
              setWhatsAppTranslationPreviewMessage(shell, 'AI 回复已填入', {
                state: 'ready',
                meta: 'AI 回复草稿',
                renderFingerprint: fingerprint
              });
              setWhatsAppManagedComposerState('ready', 'managed_composer_ai_reply_inserted', {
                lastSourceTextCharCount: draftText.length
              });
              scheduleWhatsAppTranslationPreviewRender(0);
              return;
            }
            setWhatsAppTranslationPreviewMessage(shell, '写入输入框失败', {
              state: 'error',
              meta: 'AI 回复草稿',
              renderFingerprint: fingerprint
            });
            return;
          }
        }
        const errorText = resolveWhatsAppAIComposerAssistFailureText(result && result.reasonCode);
        setWhatsAppTranslationPreviewMessage(shell, errorText, {
          state: 'error',
          meta: mode === 'refine_translate' ? 'AI 润色翻译' : 'AI 回复草稿',
          renderFingerprint: fingerprint
        });
        setWhatsAppManagedComposerState('failed', 'managed_composer_ai_failed', {
          lastErrorMessage: errorText
        });
      } catch (error) {
        const errorText = error instanceof Error ? error.message : 'AI 处理失败';
        setWhatsAppTranslationPreviewMessage(shell, resolveWhatsAppAIComposerAssistFailureText(errorText), {
          state: 'error',
          meta: mode === 'refine_translate' ? 'AI 润色翻译' : 'AI 回复草稿',
          renderFingerprint: fingerprint
        });
        setWhatsAppManagedComposerState('failed', 'managed_composer_ai_failed', {
          lastErrorMessage: errorText
        });
      } finally {
        if (normalizeText(shell.dataset.kt4AIPending || '') === fingerprint) {
          delete shell.dataset.kt4AIPending;
        }
        syncWhatsAppTranslationPreviewPanelActions(shell, context);
      }
    }

    async function renderWhatsAppTranslationPreview(shell, inputNode) {
      if (!(shell instanceof HTMLElement) || !(inputNode instanceof HTMLElement)) {
        return;
      }
      const context = await resolveWhatsAppTranslationPreviewContext(shell);
      syncWhatsAppTranslationPreviewProviderPill(shell, context);
      syncWhatsAppTranslationPreviewProviderMenu(shell, context);
      syncWhatsAppTranslationPreviewSourceModeToggle(shell, context);
      syncWhatsAppTranslationPreviewLanguagePill(shell, context);
      syncWhatsAppTranslationPreviewPanelActions(shell, context);
      const activePreviewProvider = translationPreviewActiveProvider === 'ai-context' ? 'ai-context' : 'local';
      const contextFingerprint = JSON.stringify({
        conversationId: context && typeof context.conversationId === 'string' ? context.conversationId : '',
        targetLang: context && typeof context.targetLang === 'string' ? context.targetLang : '',
        selectedProvider: context && typeof context.selectedProvider === 'string' ? context.selectedProvider : '',
        disabledReason: context && typeof context.disabledReason === 'string' ? context.disabledReason : '',
        sourceMode: translationPreviewSourceMode,
        sourceLang: context && typeof context.sourceLang === 'string' ? context.sourceLang : '',
        enabled: !!(context && context.enabled),
        mode: translationPreviewMode,
        activeProvider: activePreviewProvider
      });
      if (!context || !context.enabled || !context.targetLang) {
        clearWhatsAppPreparedOutgoingTranslation();
        if (shouldSkipWhatsAppTranslationPreviewRender(shell, contextFingerprint)) {
          return;
        }
        setWhatsAppTranslationPreviewMessage(
          shell,
          context && context.disabledReason === 'missing_customer_language'
            ? '未设置目标语言'
            : '翻译预览不可用',
          {
            state: 'disabled',
            meta: '',
            renderFingerprint: contextFingerprint
          }
        );
        return;
      }

      const sourceText = readWhatsAppOutgoingSourceText(inputNode);
      const currentInputText = sourceText;
      const outgoingStatus = translationPreviewOutgoingStatus;
      if (
        outgoingStatus &&
        currentInputText &&
        (
          currentInputText === String(outgoingStatus.sourceText || '').trim() ||
          currentInputText === String(outgoingStatus.sendText || '').trim()
        ) &&
        (
          !outgoingStatus.conversationId ||
          outgoingStatus.conversationId === (context && typeof context.conversationId === 'string' ? context.conversationId : '')
        )
      ) {
        const sendStatusFingerprint = JSON.stringify({
          kind: 'send-status',
          conversationId: outgoingStatus.conversationId || '',
          sourceText: currentInputText,
          sendText: String(outgoingStatus.sendText || '').trim(),
          reasonCode: outgoingStatus.reasonCode || '',
          message: outgoingStatus.message || '',
          state: outgoingStatus.state || 'idle'
        });
        if (shouldSkipWhatsAppTranslationPreviewRender(shell, sendStatusFingerprint)) {
          return;
        }
        setWhatsAppTranslationPreviewMessage(shell, outgoingStatus.message || '', {
          state: outgoingStatus.state || 'idle',
          meta: '',
          renderFingerprint: sendStatusFingerprint
        });
        return;
      }
      const previewFingerprint = JSON.stringify({
        conversationId: context.conversationId || '',
        targetLang: context.targetLang || '',
        sourceMode: translationPreviewSourceMode,
        sourceLang: resolveWhatsAppTranslationPreviewRequestSourceLang(context),
        selectedProvider: context.selectedProvider || '',
        mode: translationPreviewMode,
        activeProvider: activePreviewProvider,
        sourceText: currentInputText
      });
      if (!currentInputText) {
        clearWhatsAppPreparedOutgoingTranslation();
        setWhatsAppManagedComposerState('idle', 'managed_composer_preview_idle', {
          lastSourceTextCharCount: 0
        });
        if (shouldSkipWhatsAppTranslationPreviewRender(shell, previewFingerprint)) {
          return;
        }
        setWhatsAppTranslationPreviewMessage(
          shell,
          '输入内容后显示' + (translationPreviewMode === 'backward' ? '回译' : '译文') + '预览',
          {
            state: 'idle',
            meta: resolveWhatsAppTranslationPreviewMeta(context, null),
            renderFingerprint: previewFingerprint
          }
        );
        return;
      }

      if (shouldSkipWhatsAppTranslationPreviewRender(shell, previewFingerprint)) {
        const cached = translationPreviewForwardCache;
        if (
          cached &&
          normalizeText(cached.sourceText) === normalizeText(currentInputText) &&
          normalizeText(cached.targetLang) === normalizeText(context.targetLang) &&
          normalizeText(cached.translatedText)
        ) {
          await syncWhatsAppNativeComposerMirror({
            inputNode,
            sourceText: currentInputText,
            translatedText: cached.translatedText
          });
          syncWhatsAppTranslationPreviewPanelActions(shell, context);
        }
        return;
      }

      const requestToken = ++translationPreviewInFlightToken;
      setWhatsAppManagedComposerState('translating', 'managed_composer_preview_loading', {
        lastSourceTextCharCount: currentInputText.length
      });
      setWhatsAppTranslationPreviewMessage(shell, activePreviewProvider === 'ai-context' ? 'AI 翻译中…' : '翻译中…', {
        state: 'loading',
        meta: resolveWhatsAppTranslationPreviewMeta(context, null),
        renderFingerprint: previewFingerprint
      });

      try {
        const requestSourceLang = resolveWhatsAppTranslationPreviewRequestSourceLang(context);
        const forward = await bridge.requestLocalTranslationPreview({
          conversationId: context.conversationId || undefined,
          sourceText: currentInputText,
          sourceLang: requestSourceLang,
          targetLang: context.targetLang,
          mode: 'forward',
          provider: activePreviewProvider === 'ai-context' ? 'ai-context' : context.selectedProvider,
          contextMessages: activePreviewProvider === 'ai-context'
            ? buildWhatsAppTranslationPreviewAIContextMessages(currentInputText)
            : undefined
        });
        if (requestToken !== translationPreviewInFlightToken) {
          return;
        }
        rememberWhatsAppPreparedOutgoingTranslation({
          conversationId: context.conversationId || '',
          sourceText: currentInputText,
          sourceMode: translationPreviewSourceMode,
          requestedSourceLang: requestSourceLang,
          targetLang: context.targetLang,
          provider: activePreviewProvider === 'ai-context' ? 'ai-context' : context.selectedProvider,
          translatedText: forward.translatedText,
          detectedSourceLang: forward.sourceLangDetected,
          translationId: forward.translationId || '',
          mode: forward.usage && forward.usage.mode || 'translate',
          billingStatus: forward.usage && forward.usage.billingStatus || '',
          billingLedgerId: forward.usage && forward.usage.billingLedgerId || '',
          reservationId: forward.usage && forward.usage.reservationId || '',
          usageVersion: forward.usage && forward.usage.usageVersion || '',
          executionSide: forward.usage && forward.usage.executionSide || '',
          billableCharCount: forward.usage && forward.usage.billableCharCount,
          chargedCharCount: forward.usage && forward.usage.chargedCharCount,
          aiSourceKind: activePreviewProvider === 'ai-context'
            ? 'refine_translate_result'
            : resolveWhatsAppAIReplyDraftMatch({
                conversationId: context.conversationId || '',
                sourceText: currentInputText,
                targetLang: context.targetLang
              })
              ? 'reply_suggest_translated_draft'
              : '',
          aiRequestFingerprint: activePreviewProvider === 'ai-context'
            ? ''
            : (resolveWhatsAppAIReplyDraftMatch({
                conversationId: context.conversationId || '',
                sourceText: currentInputText,
                targetLang: context.targetLang
              }) || {}).requestFingerprint
        });
        await syncWhatsAppNativeComposerMirror({
          inputNode,
          sourceText: currentInputText,
          translatedText: forward.translatedText
        });

        if (translationPreviewMode === 'forward') {
          setWhatsAppManagedComposerState('ready', 'managed_composer_preview_ready', {
            lastSourceTextCharCount: currentInputText.length,
            lastSendTextCharCount: normalizeText(forward.translatedText).length
          });
          setWhatsAppTranslationPreviewMessage(shell, forward.translatedText, {
            state: 'ready',
            meta: resolveWhatsAppTranslationPreviewMeta(context, forward),
            renderFingerprint: previewFingerprint
          });
          syncWhatsAppTranslationPreviewPanelActions(shell, context);
          return;
        }

        const backwardTargetSourceLang = resolveWhatsAppTranslationPreviewBackwardTargetSourceLang(context, forward);
        const backward = await bridge.requestLocalTranslationPreview({
          conversationId: context.conversationId || undefined,
          sourceText: forward.translatedText,
          sourceLang: backwardTargetSourceLang,
          targetLang: context.targetLang,
          mode: 'backward',
          provider: activePreviewProvider === 'ai-context' ? 'ai-context' : context.selectedProvider,
          contextMessages: activePreviewProvider === 'ai-context'
            ? buildWhatsAppTranslationPreviewAIContextMessages(currentInputText)
            : undefined
        });
        if (requestToken !== translationPreviewInFlightToken) {
          return;
        }
        setWhatsAppTranslationPreviewMessage(shell, backward.translatedText, {
          state: 'ready',
          meta: resolveWhatsAppTranslationPreviewMeta(context, forward),
          renderFingerprint: previewFingerprint
        });
        setWhatsAppManagedComposerState('ready', 'managed_composer_preview_ready', {
          lastSourceTextCharCount: currentInputText.length,
          lastSendTextCharCount: normalizeText(forward.translatedText).length
        });
        syncWhatsAppTranslationPreviewPanelActions(shell, context);
      } catch (_error) {
        clearWhatsAppPreparedOutgoingTranslation();
        if (requestToken !== translationPreviewInFlightToken) {
          return;
        }
        setWhatsAppManagedComposerState('failed', 'managed_composer_preview_failed', {
          lastSourceTextCharCount: currentInputText.length,
          lastErrorMessage: activePreviewProvider === 'ai-context' ? 'AI 翻译失败' : '翻译预览失败'
        });
        setWhatsAppTranslationPreviewMessage(shell, activePreviewProvider === 'ai-context' ? 'AI 翻译失败' : '翻译预览失败', {
          state: 'error',
          meta: '',
          renderFingerprint: previewFingerprint
        });
      }
    }

    function bindWhatsAppTranslationPreviewInput(inputNode) {
      if (!(inputNode instanceof HTMLElement) || translationPreviewBoundInput === inputNode) {
        return;
      }
      unbindWhatsAppTranslationPreviewInput();
      translationPreviewBoundInput = inputNode;
      translationPreviewBoundInputHandler = () => {
        if (translationPreviewComposing) {
          return;
        }
        translationPreviewActiveProvider = 'local';
        maybeResetWhatsAppOutgoingSendStatus(inputNode);
        scheduleWhatsAppTranslationPreviewRender(180);
      };
      translationPreviewBoundCompositionStartHandler = () => {
        translationPreviewComposing = true;
      };
      translationPreviewBoundCompositionEndHandler = () => {
        translationPreviewComposing = false;
        translationPreviewActiveProvider = 'local';
        maybeResetWhatsAppOutgoingSendStatus(inputNode);
        scheduleWhatsAppTranslationPreviewRender(80);
      };
      inputNode.addEventListener('input', translationPreviewBoundInputHandler, true);
      inputNode.addEventListener('compositionstart', translationPreviewBoundCompositionStartHandler, true);
      inputNode.addEventListener('compositionend', translationPreviewBoundCompositionEndHandler, true);
    }

    function refreshWhatsAppTranslationPreviewShell() {
      const footer = findWhatsAppTranslationPreviewFooterHost();
      if (!(footer instanceof HTMLElement)) {
        clearWhatsAppTranslationPreviewShell();
        return;
      }
      const shell = ensureWhatsAppTranslationPreviewShell(footer);
      if (!(shell instanceof HTMLElement)) {
        clearWhatsAppTranslationPreviewShell();
        return;
      }
      const inputNode = findWhatsAppTranslationPreviewInputNode(footer);
      if (!(inputNode instanceof HTMLElement)) {
        unbindWhatsAppTranslationPreviewInput();
        setWhatsAppTranslationPreviewMessage(shell, '等待输入框就绪', {
          state: 'disabled',
          meta: ''
        });
        return;
      }
      const managedInput = ensureWhatsAppManagedComposer(inputNode) || inputNode;
      bindWhatsAppTranslationPreviewInput(managedInput);
      void renderWhatsAppTranslationPreview(shell, inputNode);
    }

    function scheduleWhatsAppTranslationPreviewRender(delay) {
      clearWhatsAppTranslationPreviewDebounce();
      translationPreviewDebounceTimer = window.setTimeout(() => {
        translationPreviewDebounceTimer = 0;
        refreshWhatsAppTranslationPreviewShell();
      }, typeof delay === 'number' ? delay : 180);
    }

    window.__kt4ResetTranslationPreviewContext = () => {
      translationPreviewContextFingerprint = '';
      translationPreviewContext = null;
      scheduleWhatsAppTranslationPreviewRender(0);
    };

    function buildWhatsAppConversationAvatarInitials(title) {
      const normalized = normalizeText(typeof title === 'string' ? title : '');
      if (!normalized) {
        return '';
      }
      return normalized.slice(0, 2).toUpperCase();
    }

    function getWhatsAppConversationRowNodeId(node) {
      if (!(node instanceof HTMLElement)) {
        return 'wa-row:unknown';
      }
      let existing = conversationEditRowNodeIds.get(node);
      if (typeof existing === 'number' && Number.isFinite(existing)) {
        return 'wa-row:' + existing;
      }
      existing = conversationEditRowSeq++;
      conversationEditRowNodeIds.set(node, existing);
      return 'wa-row:' + existing;
    }

    function normalizeWhatsAppConversationRowNode(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      const paneSide = node.closest('#pane-side');
      if (!(paneSide instanceof HTMLElement)) {
        return null;
      }
      const candidates = [
        node.matches('[role="row"]') ? node : null,
        node.closest('[role="row"]'),
        node.matches('[data-testid="cell-frame-container"]') ? node : null,
        node.querySelector('[data-testid="cell-frame-container"]'),
        node.closest('[data-testid="cell-frame-container"]'),
        node.matches('[data-id]') ? node : null,
        node.querySelector('[data-id]'),
        node.closest('[data-id]'),
        node.matches('[role="listitem"]') ? node : null,
        node.closest('[role="listitem"]')
      ];
      for (const candidate of candidates) {
        if (candidate instanceof HTMLElement && paneSide.contains(candidate)) {
          return candidate;
        }
      }
      return null;
    }

    function resolveWhatsAppConversationCardHost(rowHost) {
      if (!(rowHost instanceof HTMLElement)) {
        return null;
      }
      const selectable = rowHost.querySelector('[aria-selected]');
      const candidates = [
        selectable instanceof HTMLElement ? selectable.firstElementChild : null,
        rowHost.querySelector('[aria-selected] > div'),
        rowHost.querySelector('[role="gridcell"] > div > div'),
        rowHost.querySelector('div._ak72'),
        rowHost.querySelector('[data-testid="cell-frame-container"]')
      ];
      for (const candidate of candidates) {
        if (
          candidate instanceof HTMLElement &&
          rowHost.contains(candidate) &&
          isElementVisible(candidate)
        ) {
          return candidate;
        }
      }
      return rowHost;
    }

    function resolveWhatsAppConversationEditButtonMountHost(rowHost) {
      const cardHost = resolveWhatsAppConversationCardHost(rowHost);
      if (!(cardHost instanceof HTMLElement)) {
        return null;
      }
      const candidates = [
        cardHost.querySelector('div._ak8l > div._ak8o'),
        cardHost.querySelector('div._ak8l > [role="gridcell"][aria-colindex="2"]'),
        cardHost.querySelector('div._ak8l > :first-child')
      ];
      for (const candidate of candidates) {
        if (candidate instanceof HTMLElement && cardHost.contains(candidate) && isElementVisible(candidate)) {
          return candidate;
        }
      }
      return cardHost;
    }

    function resolveWhatsAppConversationEditButtonAnchor(mountHost) {
      if (!(mountHost instanceof HTMLElement)) {
        return null;
      }
      const candidates = [
        mountHost.querySelector('div._ak8i'),
        mountHost.querySelector('[data-testid="cell-frame-secondary"]'),
        mountHost.lastElementChild
      ];
      for (const candidate of candidates) {
        if (candidate instanceof HTMLElement && mountHost.contains(candidate) && isElementVisible(candidate)) {
          return candidate;
        }
      }
      return null;
    }

    function resolveWhatsAppConversationTagLineHost(rowHost) {
      const cardHost = resolveWhatsAppConversationCardHost(rowHost);
      if (!(cardHost instanceof HTMLElement)) {
        return null;
      }
      const candidates = [
        cardHost.children[1],
        cardHost.lastElementChild
      ];
      for (const candidate of candidates) {
        if (candidate instanceof HTMLElement && cardHost.contains(candidate) && isElementVisible(candidate)) {
          return candidate;
        }
      }
      return null;
    }

    function resolveWhatsAppConversationPreviewRowHost(contentHost) {
      if (!(contentHost instanceof HTMLElement)) {
        return null;
      }
      const candidates = [
        contentHost.lastElementChild,
        contentHost.children[1]
      ];
      for (const candidate of candidates) {
        if (candidate instanceof HTMLElement && contentHost.contains(candidate) && isElementVisible(candidate)) {
          return candidate;
        }
      }
      return null;
    }

    function resolveWhatsAppConversationTagSlotTemplateClassName(contentHost) {
      if (!(contentHost instanceof HTMLElement)) {
        return '_ak8o';
      }
      for (const candidate of Array.from(contentHost.children)) {
        if (
          candidate instanceof HTMLElement &&
          candidate.getAttribute('role') === 'gridcell' &&
          normalizeText(candidate.className)
        ) {
          return candidate.className;
        }
      }
      return '_ak8o';
    }

    function buildWhatsAppConversationDecorationCacheKey(conversation) {
      if (!conversation || typeof conversation !== 'object') {
        return '';
      }
      return normalizeText(
        conversation.conversationId ||
        conversation.peerId ||
        conversation.chatId ||
        ''
      );
    }

    function getCachedWhatsAppConversationDecoration(row) {
      const primaryKey = buildWhatsAppConversationDecorationCacheKey({
        conversationId: row && row.conversationId,
        chatId: row && row.chatId
      });
      if (primaryKey) {
        const cached = conversationListDecorationRenderCache.get(primaryKey);
        if (cached && Array.isArray(cached.chips)) {
          return cached;
        }
      }

      const fallbackKey = buildWhatsAppConversationDecorationCacheKey({
        peerId: row && row.chatId
      });
      if (!fallbackKey || fallbackKey === primaryKey) {
        return null;
      }
      const cached = conversationListDecorationRenderCache.get(fallbackKey);
      return cached && Array.isArray(cached.chips) ? cached : null;
    }

    function cacheWhatsAppConversationDecorations(decorations) {
      if (!Array.isArray(decorations)) {
        return;
      }
      for (const decoration of decorations) {
        if (!decoration || typeof decoration !== 'object') {
          continue;
        }
        const primaryKey = buildWhatsAppConversationDecorationCacheKey({
          conversationId: decoration.conversationId
        });
        if (primaryKey) {
          conversationListDecorationRenderCache.set(primaryKey, decoration);
        }
      }
    }

    let whatsAppConversationDecorationFeedbackMessageTimer = 0;

    function ensureWhatsAppConversationDecorationFeedbackStyle() {
      if (document.getElementById('kt4-contact-profile-auto-message-style')) {
        return;
      }
      const style = document.createElement('style');
      style.id = 'kt4-contact-profile-auto-message-style';
      style.textContent = [
        '.kt4-contact-profile-auto-message{position:fixed;top:12px;right:16px;z-index:2147483647;box-sizing:border-box;max-width:340px;min-height:32px;padding:7px 12px;border-radius:6px;border:1px solid rgba(255,255,255,.1);background:rgba(25,29,36,.96);color:rgba(226,232,240,.92);box-shadow:0 8px 22px rgba(0,0,0,.24);font-size:13px;font-weight:500;line-height:1.45;text-align:center;pointer-events:none;}',
        '.kt4-contact-profile-auto-message[data-tone="success"]{border-color:rgba(94,230,168,.22);color:#bdf7d8;}',
        '.kt4-contact-profile-auto-message[data-tone="error"]{border-color:rgba(248,113,113,.24);color:#ffc6c6;}',
        ':root[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message,body[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message{background:rgba(255,255,255,.96);border-color:rgba(15,23,42,.1);box-shadow:0 6px 16px rgba(31,41,55,.12);color:rgba(15,23,42,.86);}',
        ':root[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="success"],body[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="success"]{border-color:rgba(53,169,111,.22);color:#35a96f;}',
        ':root[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="error"],body[data-kt4-desktop-theme="light"] .kt4-contact-profile-auto-message[data-tone="error"]{border-color:rgba(199,80,80,.22);color:#c75050;}'
      ].join('');
      (document.head || document.documentElement).appendChild(style);
    }

    function showWhatsAppConversationDecorationFeedback(feedbackItems) {
      const feedbackList = Array.isArray(feedbackItems) ? feedbackItems : [];
      const feedback = feedbackList
        .filter((item) => item && typeof item.message === 'string' && item.message.trim())
        .pop();
      const message = normalizeText(feedback && feedback.message);
      if (!message) {
        return;
      }
      ensureWhatsAppConversationDecorationFeedbackStyle();
      let messageEl = document.querySelector('.kt4-contact-profile-auto-message');
      if (!(messageEl instanceof HTMLElement)) {
        messageEl = document.createElement('div');
        messageEl.className = 'kt4-contact-profile-auto-message';
        messageEl.setAttribute('role', 'status');
        messageEl.setAttribute('aria-live', 'polite');
        document.documentElement.appendChild(messageEl);
      }
      messageEl.dataset.tone = normalizeText(feedback && feedback.tone) || 'info';
      messageEl.textContent = message;
      window.clearTimeout(whatsAppConversationDecorationFeedbackMessageTimer);
      whatsAppConversationDecorationFeedbackMessageTimer = window.setTimeout(() => {
        messageEl.remove();
      }, 2800);
    }

    function buildWhatsAppConversationDecorationFingerprint(rows) {
      return Array.isArray(rows)
        ? rows
            .map((row) => [
              getWhatsAppConversationRowNodeId(row && row.node),
              normalizeText(row && row.conversationId),
              normalizeText(row && row.chatId),
              normalizeText(row && row.title)
            ].join('|'))
            .join('###')
        : '';
    }

    function buildWhatsAppConversationRefreshFingerprint(rows, activeConversation) {
      const rowsFingerprint = buildWhatsAppConversationDecorationFingerprint(rows);
      const activeFingerprint = activeConversation
        ? [
            normalizeText(activeConversation.conversationId),
            normalizeText(activeConversation.chatId),
            normalizeText(activeConversation.title),
            normalizeText(activeConversation.firstVisibleMessageDate)
          ].join('|')
        : '';
      return rowsFingerprint + '###' + activeFingerprint;
    }

    function buildWhatsAppConversationDecorationSignature(decoration) {
      if (!decoration || !Array.isArray(decoration.chips)) {
        return '';
      }
      return JSON.stringify({
        conversationId: normalizeText(decoration.conversationId),
        matchedContactId: normalizeText(decoration.matchedContactId),
        overflowCount:
          typeof decoration.overflowCount === 'number' && Number.isFinite(decoration.overflowCount)
            ? decoration.overflowCount
            : 0,
        chips: decoration.chips
          .filter((chip) => chip && typeof chip.text === 'string' && chip.text.trim())
          .map((chip) => ({
            text: normalizeText(chip.text),
            color: normalizeText(chip.color),
            label: normalizeText(chip.label)
          }))
      });
    }

    function findWhatsAppConversationRowTitleNode(rowHost) {
      if (!(rowHost instanceof HTMLElement)) {
        return null;
      }
      const selectors = [
        '[data-testid="cell-frame-title"] span[title]',
        '[data-testid="cell-frame-title"] span[dir="auto"]',
        'span[title]',
        'span[dir="auto"]'
      ];
      for (const selector of selectors) {
        const nodes = rowHost.querySelectorAll(selector);
        for (const node of nodes) {
          if (!(node instanceof HTMLElement) || !isElementVisible(node)) {
            continue;
          }
          const value = normalizeText(node.getAttribute('title') || node.textContent || '');
          if (!value) {
            continue;
          }
          return node;
        }
      }
      return null;
    }

    function extractWhatsAppConversationRowTitle(rowHost) {
      const titleNode = findWhatsAppConversationRowTitleNode(rowHost);
      if (!(titleNode instanceof HTMLElement)) {
        return '';
      }
      return normalizeText(titleNode.getAttribute('title') || titleNode.textContent || '');
    }

    function readWhatsAppConversationRowRawChatId(rowHost) {
      if (!(rowHost instanceof HTMLElement)) {
        return '';
      }
      const candidates = [
        rowHost,
        rowHost.closest('[data-id]'),
        rowHost.querySelector('[data-id]')
      ];
      for (const candidate of candidates) {
        if (!(candidate instanceof HTMLElement)) {
          continue;
        }
        const value = normalizeText(
          candidate.getAttribute('data-id') ||
          candidate.dataset.id ||
          ''
        );
        if (value) {
          return value;
        }
      }
      return extractWhatsAppConversationRowTitle(rowHost);
    }

    function normalizeWhatsAppChatId(rawChatId) {
      const normalized = normalizeText(rawChatId);
      if (!normalized) {
        return '';
      }
      const booleanPrefixedMatch = /^(?:true|false)_(.+)$/i.exec(normalized);
      if (booleanPrefixedMatch && booleanPrefixedMatch[1]) {
        return booleanPrefixedMatch[1];
      }
      return normalized;
    }

    function extractWhatsAppConversationKind(rowHost, chatId) {
      const normalizedChatId = normalizeText(chatId).toLowerCase();
      if (/@g\.us\b/.test(normalizedChatId)) {
        return 'group';
      }
      if (/@newsletter\b/.test(normalizedChatId)) {
        return 'community';
      }
      if (/@broadcast\b/.test(normalizedChatId) || normalizedChatId.includes('status@broadcast')) {
        return 'broadcast';
      }
      if (
        rowHost instanceof HTMLElement &&
        (
          rowHost.querySelector('[data-testid="default-group"], [data-icon="default-group"]') ||
          rowHost.querySelector('[data-testid*="group" i], [data-icon*="group" i]')
        )
      ) {
        return 'group';
      }
      if (
        rowHost instanceof HTMLElement &&
        (
          rowHost.querySelector('[data-testid*="community" i], [data-icon*="community" i]') ||
          rowHost.querySelector('[data-testid*="newsletter" i], [data-icon*="newsletter" i]')
        )
      ) {
        return 'community';
      }
      return 'user';
    }

    function isSupportedWhatsAppConversationEditRow(kind, chatId) {
      if (kind !== 'user') {
        return false;
      }
      const normalizedChatId = normalizeText(chatId).toLowerCase();
      if (!normalizedChatId) {
        return false;
      }
      return !/^(archive|archived|status|my status|社区|频道)$/i.test(normalizedChatId);
    }

    function collectVisibleWhatsAppConversationRows(maxRows) {
      const rows = [];
      const seen = new Set();
      const selectors = [
        '#pane-side [role="row"]',
        '#pane-side [data-testid="cell-frame-container"]',
        '#pane-side [data-id]',
        '#pane-side [role="listitem"]',
        '#pane-side [aria-selected]'
      ];
      for (const selector of selectors) {
        const nodes = document.querySelectorAll(selector);
        for (const candidate of nodes) {
          const rowHost = normalizeWhatsAppConversationRowNode(candidate);
          if (!(rowHost instanceof HTMLElement) || seen.has(rowHost) || !isElementVisible(rowHost)) {
            continue;
          }
          const rect = rowHost.getBoundingClientRect();
          if (rect.bottom < 0 || rect.top > window.innerHeight || rect.height < 16 || rect.width < 120) {
            continue;
          }
          const title = extractWhatsAppConversationRowTitle(rowHost);
          const chatId = normalizeWhatsAppChatId(readWhatsAppConversationRowRawChatId(rowHost));
          const kind = extractWhatsAppConversationKind(rowHost, chatId);
          seen.add(rowHost);
          if (!title || !isSupportedWhatsAppConversationEditRow(kind, chatId)) {
            continue;
          }
          rows.push({
            node: rowHost,
            conversationId: 'whatsapp:' + chatId,
            chatId,
            title,
            kind
          });
        }
      }
      return rows.slice(0, typeof maxRows === 'number' ? maxRows : 80);
    }

    function getOwnedWhatsAppConversationEditButtons(scope, rowId) {
      const root = scope instanceof Element || scope instanceof Document ? scope : document;
      const selector = typeof rowId === 'string' && rowId
        ? '.kt4-whatsapp-conversation-edit-button[data-kt4-row-id="' + rowId + '"], '
          + '.kt4-whatsapp-conversation-edit-button[data-kt4-row-id="' + rowId + '"]'
        : '.kt4-whatsapp-conversation-edit-button[data-kt4-owned="true"], '
          + '.kt4-whatsapp-conversation-edit-button[data-kt4-owned="true"]';
      return Array.from(root.querySelectorAll(selector)).filter((button) => button instanceof HTMLElement);
    }

    function getOwnedWhatsAppConversationTagSlots(scope, rowId) {
      const root = scope instanceof Element || scope instanceof Document ? scope : document;
      const selector = typeof rowId === 'string' && rowId
        ? '.kt4-whatsapp-conversation-tag-slot[data-kt4-row-id="' + rowId + '"], '
          + '.kt4-whatsapp-conversation-tag-slot[data-kt4-row-id="' + rowId + '"]'
        : '.kt4-whatsapp-conversation-tag-slot[data-kt4-owned="true"], '
          + '.kt4-whatsapp-conversation-tag-slot[data-kt4-owned="true"]';
      return Array.from(root.querySelectorAll(selector)).filter((slot) => slot instanceof HTMLElement);
    }

    function getOwnedWhatsAppHeaderTagStrip(scope) {
      const root = scope instanceof Element || scope instanceof Document ? scope : document;
      return Array.from(
        root.querySelectorAll('.kt4-whatsapp-header-tags[data-kt4-owned="true"], .kt4-whatsapp-header-tags[data-kt4-owned="true"]')
      ).find((node) => node instanceof HTMLElement) || null;
    }

    function setWhatsAppDatasetValue(element, key, value) {
      if (!(element instanceof HTMLElement) || !key) {
        return false;
      }
      const nextValue = String(value);
      if (element.dataset[key] === nextValue) {
        return false;
      }
      element.dataset[key] = nextValue;
      return true;
    }

    function markWhatsAppOwnedElement(element, rowId) {
      if (!(element instanceof HTMLElement)) {
        return;
      }
      setWhatsAppDatasetValue(element, 'kt4Owned', 'true');
      setWhatsAppDatasetValue(element, 'kt4Owned', 'true');
      if (typeof rowId === 'string' && rowId) {
        setWhatsAppDatasetValue(element, 'kt4RowId', rowId);
        setWhatsAppDatasetValue(element, 'kt4RowId', rowId);
      }
    }

    function cleanupWhatsAppConversationRowOwnedButtons(rowHost, keepButton, keepMountHost) {
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      getOwnedWhatsAppConversationEditButtons(rowHost).forEach((button) => {
        if (!(button instanceof HTMLElement) || button === keepButton) {
          return;
        }
        button.remove();
      });
      rowHost.querySelectorAll('.kt4-whatsapp-conversation-edit-button-host').forEach((host) => {
        if (!(host instanceof HTMLElement) || host === keepMountHost) {
          return;
        }
        host.classList.remove('kt4-whatsapp-conversation-edit-button-host');
      });
      if (keepMountHost instanceof HTMLElement) {
        keepMountHost.classList.add('kt4-whatsapp-conversation-edit-button-host');
      }
      rowHost.classList.add('kt4-whatsapp-conversation-edit-row');
    }

    function cleanupWhatsAppConversationRowTagSlots(rowHost, keepSlot) {
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      getOwnedWhatsAppConversationTagSlots(rowHost).forEach((slot) => {
        if (!(slot instanceof HTMLElement) || slot === keepSlot) {
          return;
        }
        slot.remove();
      });
    }

    function clearAllWhatsAppConversationEditButtons() {
      getOwnedWhatsAppConversationEditButtons(document).forEach((button) => {
        if (button instanceof HTMLElement) {
          button.remove();
        }
      });
      getOwnedWhatsAppConversationTagSlots(document).forEach((slot) => {
        if (slot instanceof HTMLElement) {
          slot.remove();
        }
      });
      document.querySelectorAll('.kt4-whatsapp-conversation-edit-button-host').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.classList.remove('kt4-whatsapp-conversation-edit-button-host');
        }
      });
      document.querySelectorAll('.kt4-whatsapp-conversation-edit-row').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.classList.remove('kt4-whatsapp-conversation-edit-row');
        }
      });
    }

    function removeWhatsAppConversationEditButton(node) {
      const rowHost = normalizeWhatsAppConversationRowNode(node);
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      const mountHost = resolveWhatsAppConversationEditButtonMountHost(rowHost);
      getOwnedWhatsAppConversationEditButtons(rowHost).forEach((button) => {
        if (button instanceof HTMLElement) {
          button.remove();
        }
      });
      getOwnedWhatsAppConversationTagSlots(rowHost).forEach((slot) => {
        if (slot instanceof HTMLElement) {
          slot.remove();
        }
      });
      if (mountHost instanceof HTMLElement) {
        mountHost.classList.remove('kt4-whatsapp-conversation-edit-button-host');
      }
      rowHost.classList.remove('kt4-whatsapp-conversation-edit-row');
    }

    function clearStaleWhatsAppConversationEditButtons(rows) {
      const visibleRowIds = new Set(
        Array.isArray(rows)
          ? rows
              .map((row) => row && row.node)
              .filter((node) => node instanceof HTMLElement)
              .map((node) => getWhatsAppConversationRowNodeId(node))
          : []
      );
      getOwnedWhatsAppConversationEditButtons(document).forEach((button) => {
        if (!(button instanceof HTMLElement)) {
          return;
        }
        const rowId = button.dataset.kt4RowId || button.dataset.kt4RowId || '';
        if (!rowId || visibleRowIds.has(rowId)) {
          return;
        }
        const rowHost = normalizeWhatsAppConversationRowNode(button);
        button.remove();
        if (rowHost instanceof HTMLElement) {
          const mountHost = resolveWhatsAppConversationEditButtonMountHost(rowHost);
          if (
            mountHost instanceof HTMLElement &&
            getOwnedWhatsAppConversationEditButtons(mountHost).length === 0
          ) {
            mountHost.classList.remove('kt4-whatsapp-conversation-edit-button-host');
            rowHost.classList.remove('kt4-whatsapp-conversation-edit-row');
          }
        }
      });
      getOwnedWhatsAppConversationTagSlots(document).forEach((slot) => {
        if (!(slot instanceof HTMLElement)) {
          return;
        }
        const rowId = slot.dataset.kt4RowId || slot.dataset.kt4RowId || '';
        if (!rowId || visibleRowIds.has(rowId)) {
          return;
        }
        const rowHost = normalizeWhatsAppConversationRowNode(slot);
        slot.remove();
        void rowHost;
      });
    }

    function renderWhatsAppConversationEditButton(node, row) {
      if (!(node instanceof HTMLElement) || !row) {
        return;
      }
      const rowHost = normalizeWhatsAppConversationRowNode(node);
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      const mountHost = resolveWhatsAppConversationEditButtonMountHost(rowHost);
      if (!(mountHost instanceof HTMLElement)) {
        return;
      }
      const rowRect = rowHost.getBoundingClientRect();
      if (rowRect.bottom < 0 || rowRect.top > window.innerHeight) {
        removeWhatsAppConversationEditButton(rowHost);
        return;
      }

      mountHost.classList.add('kt4-whatsapp-conversation-edit-button-host');
      const rowId = getWhatsAppConversationRowNodeId(rowHost);
      const existingButtons = getOwnedWhatsAppConversationEditButtons(rowHost, rowId)
        .filter((button) => button instanceof HTMLButtonElement);
      let button = existingButtons[0];
      for (const duplicate of existingButtons.slice(1)) {
        duplicate.remove();
      }

      if (!(button instanceof HTMLButtonElement)) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'kt4-whatsapp-conversation-edit-button kt4-telegram-conversation-edit-button';
        button.setAttribute('aria-label', '编辑客户资料');
        button.title = '编辑客户资料';
        button.textContent = '编辑';
        const stopEventPropagation = (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === 'function') {
            event.stopImmediatePropagation();
          }
        };
        const triggerFocusRequest = (event) => {
          event.preventDefault();
          stopEventPropagation(event);
          const nowMs = Date.now();
          const lastTriggeredAt = Number.parseInt(button.dataset.kt4LastTriggeredAt || '0', 10);
          if (Number.isFinite(lastTriggeredAt) && nowMs - lastTriggeredAt < 220) {
            return;
          }
          button.dataset.kt4LastTriggeredAt = String(nowMs);
          const conversationId = normalizeText(button.dataset.kt4ConversationId || '');
          const chatId = normalizeText(button.dataset.kt4ChatId || '') || conversationId.replace(/^whatsapp:/, '');
          const title = normalizeText(button.dataset.kt4Title || '');
          if (!conversationId || !chatId || !title) {
            return;
          }
          const activeSnapshot = readConversationSnapshot();
          const isActiveConversation = !!(
            activeSnapshot &&
            activeSnapshot.conversationId === conversationId
          );
          void contactProfileInjectedPanel.open({
            conversationId,
            peerId: chatId,
            chatId,
            title,
            kind: normalizeText(button.dataset.kt4Kind || '') || 'user',
            avatarInitials: normalizeText(button.dataset.kt4AvatarInitials || '') || undefined,
            firstVisibleMessageDate: isActiveConversation
              ? normalizeText(activeSnapshot.firstVisibleMessageDate)
              : undefined,
            matchedContactId: normalizeText(button.dataset.kt4MatchedContactId || '') || undefined,
            source: 'conversation-list-edit-button'
          });
        };
        button.addEventListener('pointerdown', stopEventPropagation, true);
        button.addEventListener('mousedown', stopEventPropagation, true);
        button.addEventListener('pointerup', triggerFocusRequest, true);
        button.addEventListener('click', triggerFocusRequest, true);
        button.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') {
            return;
          }
          triggerFocusRequest(event);
        }, true);
      }
      markWhatsAppOwnedElement(button, rowId);

      const anchor = resolveWhatsAppConversationEditButtonAnchor(mountHost);
      if (anchor instanceof HTMLElement && anchor.parentElement === mountHost) {
        if (button.parentElement !== mountHost || button.previousElementSibling !== anchor) {
          anchor.insertAdjacentElement('afterend', button);
        }
      } else if (button.parentElement !== mountHost) {
        mountHost.appendChild(button);
      }
      cleanupWhatsAppConversationRowOwnedButtons(rowHost, button, mountHost);

      const signature = JSON.stringify([
        row.conversationId,
        row.chatId,
        row.title
      ]);
      if (button.dataset.kt4ButtonSignature !== signature) {
        button.dataset.kt4ButtonSignature = signature;
        button.dataset.kt4ConversationId = row.conversationId;
        button.dataset.kt4ChatId = row.chatId || row.conversationId.replace(/^whatsapp:/, '');
        button.dataset.kt4Title = row.title;
        button.dataset.kt4Kind = row.kind || 'user';
        button.dataset.kt4AvatarInitials = buildWhatsAppConversationAvatarInitials(row.title);
      }
    }

    function renderWhatsAppConversationTagSlot(node, row) {
      if (!(node instanceof HTMLElement) || !row) {
        return null;
      }
      const rowHost = normalizeWhatsAppConversationRowNode(node);
      if (!(rowHost instanceof HTMLElement)) {
        return null;
      }
      const contentHost = resolveWhatsAppConversationTagLineHost(rowHost);
      if (!(contentHost instanceof HTMLElement)) {
        return null;
      }
      const previewHost = resolveWhatsAppConversationPreviewRowHost(contentHost);
      const rowId = getWhatsAppConversationRowNodeId(rowHost);
      let slot = getOwnedWhatsAppConversationTagSlots(rowHost, rowId)
        .find((candidate) => candidate instanceof HTMLElement);
      if (!(slot instanceof HTMLElement)) {
        slot = document.createElement('div');
        slot.className =
          resolveWhatsAppConversationTagSlotTemplateClassName(contentHost) + ' kt4-whatsapp-conversation-tag-slot';
        slot.setAttribute('role', 'gridcell');
        slot.setAttribute('aria-colindex', '2');
        slot.setAttribute('aria-hidden', 'true');
      }
      markWhatsAppOwnedElement(slot, rowId);
      if (previewHost instanceof HTMLElement && previewHost.parentElement === contentHost) {
        if (slot.parentElement !== contentHost || slot.previousElementSibling !== previewHost) {
          previewHost.insertAdjacentElement('afterend', slot);
        }
      } else if (slot.parentElement !== contentHost) {
        contentHost.appendChild(slot);
      }
      cleanupWhatsAppConversationRowTagSlots(rowHost, slot);
      const signature = JSON.stringify([
        row.conversationId,
        row.chatId,
        row.title
      ]);
      if (slot.dataset.kt4SlotSignature !== signature) {
        slot.dataset.kt4SlotSignature = signature;
        slot.dataset.kt4ConversationId = row.conversationId;
        slot.dataset.kt4ChatId = row.chatId || row.conversationId.replace(/^whatsapp:/, '');
        slot.dataset.kt4Title = row.title;
      }
      if (!slot.textContent) {
        slot.textContent = '\u00A0';
      }
      return slot;
    }

    function syncWhatsAppConversationMatchedContactId(rowHost, decoration) {
      if (!(rowHost instanceof HTMLElement)) {
        return;
      }
      const matchedContactId =
        decoration && typeof decoration.matchedContactId === 'string' && decoration.matchedContactId.trim()
          ? decoration.matchedContactId.trim()
          : '';
      getOwnedWhatsAppConversationEditButtons(rowHost).forEach((button) => {
          if (!(button instanceof HTMLElement)) {
            return;
          }
          if (matchedContactId) {
            button.dataset.kt4MatchedContactId = matchedContactId;
          } else {
            delete button.dataset.kt4MatchedContactId;
          }
        });
    }

    function renderWhatsAppConversationTagDecoration(node, row, decoration) {
      const slot = renderWhatsAppConversationTagSlot(node, row);
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      syncWhatsAppConversationMatchedContactId(normalizeWhatsAppConversationRowNode(node), decoration);

      if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
        delete slot.dataset.kt4DecorationSignature;
        delete slot.dataset.kt4MatchedContactId;
        slot.replaceChildren();
        slot.textContent = '\u00A0';
        return;
      }

      const signature = buildWhatsAppConversationDecorationSignature(decoration);
      if (slot.dataset.kt4DecorationSignature === signature) {
        return;
      }

      slot.dataset.kt4DecorationSignature = signature;
      if (typeof decoration.matchedContactId === 'string' && decoration.matchedContactId.trim()) {
        slot.dataset.kt4MatchedContactId = decoration.matchedContactId.trim();
      } else {
        delete slot.dataset.kt4MatchedContactId;
      }

      const strip = document.createElement('div');
      strip.className = 'kt4-whatsapp-conversation-tag-strip';
      const chipsToRender = decoration.chips
        .filter((chip) => chip && typeof chip.text === 'string' && chip.text.trim())
        .slice(0, 4);

      for (const chip of chipsToRender) {
        const chipEl = document.createElement('span');
        chipEl.className = 'kt4-whatsapp-conversation-tag-chip kt4-telegram-conversation-tag-chip';
        chipEl.textContent = chip.text.trim();
        if (typeof chip.label === 'string' && chip.label.trim()) {
          chipEl.title = chip.label.trim();
          chipEl.setAttribute('aria-label', chip.label.trim());
        }
        if (typeof chip.color === 'string' && chip.color.trim()) {
          chipEl.style.backgroundColor = chip.color.trim();
          chipEl.style.color = '#ffffff';
        }
        strip.appendChild(chipEl);
      }

      const overflowCount =
        typeof decoration.overflowCount === 'number' && Number.isFinite(decoration.overflowCount)
          ? decoration.overflowCount
          : Math.max(0, decoration.chips.length - chipsToRender.length);
      if (overflowCount > 0) {
        const overflowEl = document.createElement('span');
        overflowEl.className =
          'kt4-whatsapp-conversation-tag-chip kt4-whatsapp-conversation-tag-chip--overflow '
          + 'kt4-telegram-conversation-tag-chip kt4-telegram-conversation-tag-chip--overflow';
        overflowEl.textContent = '+' + overflowCount;
        strip.appendChild(overflowEl);
      }

      slot.replaceChildren(strip);
      if (!strip.childElementCount) {
        slot.textContent = '\u00A0';
      }
    }

    function findWhatsAppConversationHeaderTagStripHost() {
      const selectors = [
        '#main header',
        '#main .header',
        '.main header',
        '.main .header'
      ];
      for (const selector of selectors) {
        const node = document.querySelector(selector);
        if (node instanceof HTMLElement && isElementVisible(node)) {
          return node;
        }
      }
      return null;
    }

    function clearWhatsAppConversationHeaderTagStrip() {
      Array.from(
        document.querySelectorAll('.kt4-whatsapp-header-tags[data-kt4-owned="true"], .kt4-whatsapp-header-tags[data-kt4-owned="true"]')
      ).forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
      document.querySelectorAll('.kt4-whatsapp-header-host').forEach((node) => {
        if (node instanceof HTMLElement) {
          node.classList.remove('kt4-whatsapp-header-host');
        }
      });
    }

    function resolveWhatsAppConversationHeaderDecoration(activeConversation, rows) {
      if (activeConversation) {
        const cached = getCachedWhatsAppConversationDecoration(activeConversation);
        if (cached && Array.isArray(cached.chips) && cached.chips.length > 0) {
          return cached;
        }
      }
      const selectedConversation = findSelectedConversationElement();
      const activeRowNode = normalizeWhatsAppConversationRowNode(selectedConversation);
      if (!(activeRowNode instanceof HTMLElement)) {
        return null;
      }
      const activeRow = Array.isArray(rows) ? rows.find((row) => row && row.node === activeRowNode) : null;
      if (!activeRow) {
        return null;
      }
      const cached = getCachedWhatsAppConversationDecoration(activeRow);
      return cached && Array.isArray(cached.chips) && cached.chips.length > 0 ? cached : null;
    }

    function renderWhatsAppConversationHeaderTagStrip(decoration) {
      const host = findWhatsAppConversationHeaderTagStripHost();
      if (!(host instanceof HTMLElement)) {
        clearWhatsAppConversationHeaderTagStrip();
        return;
      }
      if (!decoration || !Array.isArray(decoration.chips) || decoration.chips.length === 0) {
        clearWhatsAppConversationHeaderTagStrip();
        return;
      }

      host.classList.add('kt4-whatsapp-header-host');
      let strip = getOwnedWhatsAppHeaderTagStrip(host);
      if (!(strip instanceof HTMLElement)) {
        strip = document.createElement('div');
        strip.className = 'kt4-whatsapp-header-tags';
        host.appendChild(strip);
      } else if (strip.parentElement !== host) {
        host.appendChild(strip);
      }
      markWhatsAppOwnedElement(strip);

      strip.style.left = '0px';
      strip.style.right = '0px';
      const signature = buildWhatsAppConversationDecorationSignature(decoration);
      if (strip.dataset.kt4DecorationSignature === signature) {
        return;
      }
      strip.dataset.kt4DecorationSignature = signature;
      strip.dataset.kt4ConversationId = normalizeText(decoration.conversationId);
      if (typeof decoration.matchedContactId === 'string' && decoration.matchedContactId.trim()) {
        strip.dataset.kt4MatchedContactId = decoration.matchedContactId.trim();
      } else {
        delete strip.dataset.kt4MatchedContactId;
      }

      const fragment = document.createDocumentFragment();
      const chipsToRender = decoration.chips
        .filter((chip) => chip && typeof chip.text === 'string' && chip.text.trim())
        .slice(0, 4);

      for (const chip of chipsToRender) {
        const chipEl = document.createElement('span');
        chipEl.className = 'kt4-whatsapp-conversation-tag-chip kt4-whatsapp-header-tag-chip kt4-telegram-conversation-tag-chip';
        chipEl.textContent = chip.text.trim();
        if (typeof chip.label === 'string' && chip.label.trim()) {
          chipEl.title = chip.label.trim();
          chipEl.setAttribute('aria-label', chip.label.trim());
        }
        if (typeof chip.color === 'string' && chip.color.trim()) {
          chipEl.style.backgroundColor = chip.color.trim();
          chipEl.style.color = '#ffffff';
        }
        fragment.appendChild(chipEl);
      }

      const overflowCount =
        typeof decoration.overflowCount === 'number' && Number.isFinite(decoration.overflowCount)
          ? decoration.overflowCount
          : Math.max(0, decoration.chips.length - chipsToRender.length);
      if (overflowCount > 0) {
        const overflowEl = document.createElement('span');
        overflowEl.className =
          'kt4-whatsapp-conversation-tag-chip kt4-whatsapp-conversation-tag-chip--overflow '
          + 'kt4-whatsapp-header-tag-chip kt4-telegram-conversation-tag-chip kt4-telegram-conversation-tag-chip--overflow';
        overflowEl.textContent = '+' + overflowCount;
        fragment.appendChild(overflowEl);
      }

      strip.replaceChildren(fragment);
    }

    function applyWhatsAppConversationDecorationsFromCache(rows, activeConversation) {
      for (const row of Array.isArray(rows) ? rows : []) {
        renderWhatsAppConversationTagDecoration(row && row.node, row, getCachedWhatsAppConversationDecoration(row));
      }
      renderWhatsAppConversationHeaderTagStrip(
        resolveWhatsAppConversationHeaderDecoration(activeConversation, rows)
      );
    }

    function renderVisibleWhatsAppConversationDecorationsFromCache() {
      const rows = collectVisibleWhatsAppConversationRows(80);
      const activeConversation = readConversationSnapshot();
      if (!rows.length && !activeConversation) {
        clearWhatsAppConversationHeaderTagStrip();
        return;
      }
      applyWhatsAppConversationDecorationsFromCache(rows, activeConversation);
    }

    function parseWhatsAppConversationDecorationSignature(signature) {
      if (typeof signature !== 'string' || !signature.trim()) {
        return null;
      }
      try {
        const parsed = JSON.parse(signature);
        return parsed && typeof parsed === 'object'
          ? {
              conversationId: typeof parsed.conversationId === 'string' ? parsed.conversationId : '',
              matchedContactId: typeof parsed.matchedContactId === 'string' ? parsed.matchedContactId : undefined,
              overflowCount:
                typeof parsed.overflowCount === 'number' && Number.isFinite(parsed.overflowCount)
                  ? parsed.overflowCount
                  : 0,
              chips: Array.isArray(parsed.chips)
                ? parsed.chips
                    .map((chip) => ({
                      text: typeof chip.text === 'string' ? chip.text : '',
                      color: typeof chip.color === 'string' ? chip.color : undefined,
                      label: typeof chip.label === 'string' ? chip.label : undefined
                    }))
                    .filter((chip) => chip.text.trim())
                : []
            }
          : null;
      } catch (_error) {
        return null;
      }
    }

    function patchWhatsAppConversationDecorationLanguageChip(decoration, nextLanguageText) {
      if (!decoration || !Array.isArray(decoration.chips)) {
        return decoration;
      }
      const normalizedText = normalizeText(typeof nextLanguageText === 'string' ? nextLanguageText : '');
      if (!normalizedText) {
        return decoration;
      }

      let changed = false;
      let foundLanguageChip = false;
      const nextChips = [];
      for (const chip of decoration.chips) {
        if (!chip || typeof chip.text !== 'string' || !chip.text.trim()) {
          continue;
        }
        const normalizedLabel = normalizeText(typeof chip.label === 'string' ? chip.label : '');
        if (normalizedLabel === '语种' || normalizedLabel === '语言') {
          if (!foundLanguageChip) {
            nextChips.push({
              ...chip,
              text: normalizedText,
              label: '语种',
              color: typeof chip.color === 'string' && chip.color.trim() ? chip.color.trim() : '#2563eb'
            });
            if (normalizeText(chip.text) !== normalizedText || normalizedLabel !== '语种') {
              changed = true;
            }
            foundLanguageChip = true;
          } else {
            changed = true;
          }
          continue;
        }
        nextChips.push(chip);
      }

      if (!foundLanguageChip) {
        nextChips.unshift({
          text: normalizedText,
          color: '#2563eb',
          label: '语种'
        });
        changed = true;
      }

      return changed
        ? {
            ...decoration,
            chips: nextChips
          }
        : decoration;
    }

    function patchRenderedWhatsAppConversationDecorationLanguage(payload) {
      if (!payload || typeof payload !== 'object') {
        return false;
      }
      const matchedContactId = normalizeText(payload.matchedContactId);
      const conversationId = normalizeText(payload.conversationId);
      const nextLanguageText = normalizeText(payload.languageText);
      if (!nextLanguageText || (!matchedContactId && !conversationId)) {
        return false;
      }

      let changed = false;
      const nodes = Array.from(document.querySelectorAll(
        '.kt4-whatsapp-conversation-tag-slot[data-kt4-owned="true"], '
        + '.kt4-whatsapp-header-tags[data-kt4-owned="true"]'
      )).filter((node) => node instanceof HTMLElement);
      for (const node of nodes) {
        if (!(node instanceof HTMLElement)) {
          continue;
        }
        const nodeMatchedContactId = normalizeText(node.dataset.kt4MatchedContactId);
        const nodeConversationId = normalizeText(node.dataset.kt4ConversationId);
        if (
          matchedContactId
            ? nodeMatchedContactId !== matchedContactId
            : nodeConversationId !== conversationId
        ) {
          continue;
        }
        const decoration = parseWhatsAppConversationDecorationSignature(node.dataset.kt4DecorationSignature || '');
        if (!decoration) {
          continue;
        }
        const nextDecoration = patchWhatsAppConversationDecorationLanguageChip(decoration, nextLanguageText);
        if (nextDecoration === decoration) {
          continue;
        }
        if (node.classList.contains('kt4-whatsapp-header-tags')) {
          renderWhatsAppConversationHeaderTagStrip(nextDecoration);
          changed = true;
          continue;
        }
        const rowHost = normalizeWhatsAppConversationRowNode(node);
        if (!(rowHost instanceof HTMLElement)) {
          continue;
        }
        renderWhatsAppConversationTagDecoration(rowHost, {
          node: rowHost,
          conversationId: nodeConversationId,
          chatId: normalizeText(node.dataset.kt4ChatId) || nodeConversationId.replace(/^whatsapp:/, ''),
          title: normalizeText(node.dataset.kt4Title) || nodeConversationId
        }, nextDecoration);
        changed = true;
      }
      return changed;
    }

    function patchWhatsAppConversationDecorationLanguage(payload) {
      if (!payload || typeof payload !== 'object') {
        return false;
      }
      const matchedContactId = normalizeText(payload.matchedContactId);
      const conversationId = normalizeText(payload.conversationId);
      const nextLanguageText = normalizeText(payload.languageText);
      if (!nextLanguageText || (!matchedContactId && !conversationId)) {
        return false;
      }

      let changed = false;
      for (const [cacheKey, decoration] of conversationListDecorationRenderCache.entries()) {
        if (!decoration) {
          continue;
        }
        const decorationMatchedContactId = normalizeText(decoration.matchedContactId);
        const decorationConversationId = normalizeText(decoration.conversationId);
        if (
          matchedContactId
            ? decorationMatchedContactId !== matchedContactId
            : decorationConversationId !== conversationId
        ) {
          continue;
        }
        const nextDecoration = patchWhatsAppConversationDecorationLanguageChip(decoration, nextLanguageText);
        if (nextDecoration !== decoration) {
          conversationListDecorationRenderCache.set(cacheKey, nextDecoration);
          changed = true;
        }
      }

      if (changed) {
        renderVisibleWhatsAppConversationDecorationsFromCache();
      }
      const renderedChanged = patchRenderedWhatsAppConversationDecorationLanguage(payload);
      return changed || renderedChanged;
    }

    async function refreshWhatsAppConversationDecorations() {
      conversationListDecorationScheduled = false;
      if (conversationListDecorationInFlight) {
        conversationListDecorationRerunRequested = true;
        return;
      }
      if (!bridge || typeof bridge.requestConversationListDecorations !== 'function') {
        return;
      }

      const rows = collectVisibleWhatsAppConversationRows(80);
      const activeConversation = readConversationSnapshot();
      applyWhatsAppConversationDecorationsFromCache(rows, activeConversation);
      const requestRows = rows.map((row) => {
        const isActiveRow = !!(
          activeConversation &&
          row.conversationId === activeConversation.conversationId
        );
        return {
          conversationId: row.conversationId,
          peerId: row.chatId,
          title: row.title,
          kind: isActiveRow ? activeConversation.kind : row.kind,
          active: isActiveRow,
          avatarUrl: isActiveRow ? activeConversation.avatarUrl : row.avatarUrl,
          avatarInitials: isActiveRow
            ? activeConversation.avatarInitials || buildWhatsAppConversationAvatarInitials(activeConversation.title)
            : row.avatarInitials,
          avatarColor: isActiveRow ? activeConversation.avatarColor : row.avatarColor,
          firstVisibleMessageDate: isActiveRow ? activeConversation.firstVisibleMessageDate : row.firstVisibleMessageDate
        };
      });
      if (
        activeConversation &&
        !requestRows.some((row) => row.conversationId === activeConversation.conversationId)
      ) {
        requestRows.push({
          conversationId: activeConversation.conversationId,
          peerId: activeConversation.chatId,
          title: activeConversation.title,
          kind: activeConversation.kind,
          active: true,
          avatarUrl: activeConversation.avatarUrl,
          avatarInitials: activeConversation.avatarInitials || buildWhatsAppConversationAvatarInitials(activeConversation.title),
          avatarColor: activeConversation.avatarColor,
          firstVisibleMessageDate: activeConversation.firstVisibleMessageDate
        });
      }

      if (!requestRows.length) {
        conversationListDecorationLastFingerprint = '';
        clearWhatsAppConversationHeaderTagStrip();
        return;
      }
      const requestFingerprint = buildWhatsAppConversationRefreshFingerprint(rows, activeConversation);
      const rowsNeedingPrefetch = requestRows.filter((row) => (
        conversationListDecorationForceRefresh ||
        !getCachedWhatsAppConversationDecoration({
          conversationId: row.conversationId,
          chatId: row.peerId,
          title: row.title
        })
      ));
      const activeConversationNeedsRefresh = !!(
        activeConversation &&
        requestFingerprint !== conversationListDecorationLastFingerprint
      );
      if (
        activeConversationNeedsRefresh &&
        !rowsNeedingPrefetch.some((row) => row.conversationId === activeConversation.conversationId)
      ) {
        rowsNeedingPrefetch.push({
          conversationId: activeConversation.conversationId,
          peerId: activeConversation.chatId,
          title: activeConversation.title,
          kind: activeConversation.kind,
          active: true,
          avatarUrl: activeConversation.avatarUrl,
          avatarInitials: activeConversation.avatarInitials || buildWhatsAppConversationAvatarInitials(activeConversation.title),
          avatarColor: activeConversation.avatarColor,
          firstVisibleMessageDate: activeConversation.firstVisibleMessageDate
        });
      }

      if (
        !conversationListDecorationForceRefresh &&
        requestFingerprint === conversationListDecorationLastFingerprint &&
        rowsNeedingPrefetch.length === 0
      ) {
        return;
      }

      if (!conversationListDecorationForceRefresh && rowsNeedingPrefetch.length === 0) {
        conversationListDecorationLastFingerprint = requestFingerprint;
        return;
      }

      conversationListDecorationInFlight = true;
      try {
        const response = await bridge.requestConversationListDecorations({
          rows: conversationListDecorationForceRefresh ? requestRows : rowsNeedingPrefetch
        });
        cacheWhatsAppConversationDecorations(response && response.decorations);
        showWhatsAppConversationDecorationFeedback(response && response.feedback);
        applyWhatsAppConversationDecorationsFromCache(rows, activeConversation);
        conversationListDecorationLastFingerprint = requestFingerprint;
        conversationListDecorationForceRefresh = false;
      } catch (error) {
        await bridge.log('debug', 'whatsapp conversation list decoration refresh failed', {
          error: error instanceof Error ? error.message : String(error)
        });
      } finally {
        conversationListDecorationInFlight = false;
        if (conversationListDecorationRerunRequested) {
          conversationListDecorationRerunRequested = false;
          scheduleWhatsAppConversationDecorationUpdate();
        }
      }
    }

    function scheduleWhatsAppConversationDecorationUpdate(force) {
      if (force) {
        conversationListDecorationForceRefresh = true;
      }
      if (conversationListDecorationScheduled) {
        return;
      }
      renderVisibleWhatsAppConversationDecorationsFromCache();
      conversationListDecorationScheduled = true;
      window.setTimeout(refreshWhatsAppConversationDecorations, 120);
    }

    window.__kt4ForceConversationListDecorationRefresh = () => {
      scheduleWhatsAppConversationDecorationUpdate(true);
    };

    window.__kt4ResetConversationListDecorationCache = () => {
      conversationListDecorationRenderCache.clear();
      conversationListDecorationLastFingerprint = '';
      conversationListDecorationForceRefresh = true;
      clearWhatsAppConversationHeaderTagStrip();
      renderVisibleWhatsAppConversationDecorationsFromCache();
      scheduleWhatsAppConversationDecorationUpdate(true);
    };

    window.__kt4PatchConversationDecorationLanguage = (payload) => {
      try {
        return patchWhatsAppConversationDecorationLanguage(payload);
      } catch (_error) {
        return false;
      }
    };

    function buildWhatsAppConversationEditButtonFingerprint(rows) {
      return Array.isArray(rows)
        ? rows
            .map((row) => [
              getWhatsAppConversationRowNodeId(row && row.node),
              normalizeText(row && row.conversationId),
              normalizeText(row && row.chatId),
              normalizeText(row && row.title)
            ].join('|'))
            .join('###')
        : '';
    }

    function renderWhatsAppConversationEditButtons() {
      const rows = collectVisibleWhatsAppConversationRows(80);
      if (!rows.length) {
        if (lastConversationEditFingerprint) {
          lastConversationEditFingerprint = '';
          clearAllWhatsAppConversationEditButtons();
        }
        return;
      }
      const fingerprint = buildWhatsAppConversationEditButtonFingerprint(rows);
      if (fingerprint === lastConversationEditFingerprint) {
        return;
      }
      lastConversationEditFingerprint = fingerprint;
      clearAllWhatsAppConversationEditButtons();
      for (const row of rows) {
        renderWhatsAppConversationEditButton(row.node, row);
        renderWhatsAppConversationTagSlot(row.node, row);
      }
      applyWhatsAppConversationDecorationsFromCache(rows);
    }

    function readWhatsAppComposerText(node) {
      if (!(node instanceof HTMLElement)) {
        return '';
      }
      const clone = node.cloneNode(true);
      if (clone instanceof HTMLElement) {
        clone.querySelectorAll('[data-lexical-placeholder="true"], [data-testid="placeholder"], .selectable-text[aria-hidden="true"]').forEach((child) => {
          child.remove();
        });
        return normalizeText(clone.innerText || clone.textContent || '');
      }
      return normalizeText(node.innerText || node.textContent || '');
    }

    function dispatchComposerInputEvents(node) {
      if (!(node instanceof HTMLElement)) {
        return;
      }
      try {
        const inputEvent = typeof InputEvent === 'function'
          ? new InputEvent('input', {
              bubbles: true,
              cancelable: true,
              inputType: 'insertText'
            })
          : new Event('input', { bubbles: true, cancelable: true });
        node.dispatchEvent(inputEvent);
      } catch (_error) {
        node.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      }
      node.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function whatsappComposerTextsEqual(left, right) {
      const normalizedLeft = normalizeText(String(left || ''));
      const normalizedRight = normalizeText(String(right || ''));
      if (!normalizedLeft || !normalizedRight) {
        return normalizedLeft === normalizedRight;
      }
      return (
        normalizedLeft === normalizedRight ||
        normalizedLeft.replace(/\s+/g, '') === normalizedRight.replace(/\s+/g, '')
      );
    }

    function waitForWhatsAppComposerWriteFrame() {
      return new Promise((resolve) => {
        window.requestAnimationFrame(() => resolve(undefined));
      });
    }

    function prepareWhatsAppComposerTextSelection(inputNode, replaceExisting) {
      if (!(inputNode instanceof HTMLElement)) {
        return false;
      }
      inputNode.focus();
      if (inputNode instanceof HTMLInputElement || inputNode instanceof HTMLTextAreaElement) {
        if (replaceExisting && typeof inputNode.select === 'function') {
          inputNode.select();
        } else if (typeof inputNode.setSelectionRange === 'function') {
          const end = inputNode.value.length;
          inputNode.setSelectionRange(end, end);
        }
        return true;
      }
      if (!inputNode.isContentEditable) {
        return false;
      }
      try {
        const selection = window.getSelection();
        if (!selection) {
          return false;
        }
        const range = document.createRange();
        range.selectNodeContents(inputNode);
        if (!replaceExisting) {
          range.collapse(false);
        }
        selection.removeAllRanges();
        selection.addRange(range);
        return true;
      } catch (_error) {
        return false;
      }
    }

    async function setWhatsAppComposerInputTextViaHost(inputNode, text) {
      if (!(inputNode instanceof HTMLElement) || !bridge || typeof bridge.injectComposerText !== 'function') {
        return false;
      }
      const normalizedText = String(text || '');
      prepareWhatsAppComposerTextSelection(inputNode, true);
      let result = null;
      try {
        window.__kt4ComposerInjectionIntent = {
          targetKind: 'native',
          source: 'whatsapp_native_transport',
          createdAt: Date.now()
        };
        try {
          result = await bridge.injectComposerText({
            text: normalizedText,
            replaceExisting: true
          });
        } finally {
          try {
            delete window.__kt4ComposerInjectionIntent;
          } catch (_error) {
            window.__kt4ComposerInjectionIntent = null;
          }
        }
      } catch (_error) {
        result = null;
      }
      if (!result || !result.ok) {
        return false;
      }
      for (let attempt = 0; attempt < 4; attempt += 1) {
        if (whatsappComposerTextsEqual(readWhatsAppComposerText(inputNode), normalizedText)) {
          updateOutgoingSendDiagnostics('native_transport_host_inject', {
            composerTargetKind: 'native',
            lastInjectedSource: 'whatsapp_native_transport',
            lastInjectedReplaceExisting: true,
            lastInjectedTextCharCount: normalizedText.length,
            lastInjectedResultCharCount: normalizedText.length
          });
          return true;
        }
        await waitForWhatsAppComposerWriteFrame();
      }
      const hostWriteMatched = whatsappComposerTextsEqual(readWhatsAppComposerText(inputNode), normalizedText);
      if (hostWriteMatched) {
        updateOutgoingSendDiagnostics('native_transport_host_inject', {
          composerTargetKind: 'native',
          lastInjectedSource: 'whatsapp_native_transport',
          lastInjectedReplaceExisting: true,
          lastInjectedTextCharCount: normalizedText.length,
          lastInjectedResultCharCount: normalizedText.length
        });
      }
      return hostWriteMatched;
    }

    async function setWhatsAppComposerInputText(inputNode, text) {
      if (!(inputNode instanceof HTMLElement)) {
        return false;
      }
      const normalizedText = String(text || '');
      const hostInjected = await setWhatsAppComposerInputTextViaHost(inputNode, normalizedText);
      if (hostInjected) {
        return true;
      }
      inputNode.focus();

      let inserted = false;
      try {
        prepareWhatsAppComposerTextSelection(inputNode, true);
        inserted = document.execCommand('insertText', false, normalizedText);
      } catch (_error) {
        inserted = false;
      }

      if (!inserted) {
        inputNode.textContent = normalizedText;
      }
      dispatchComposerInputEvents(inputNode);
      for (let attempt = 0; attempt < 3; attempt += 1) {
        if (whatsappComposerTextsEqual(readWhatsAppComposerText(inputNode), normalizedText)) {
          return true;
        }
        await waitForWhatsAppComposerWriteFrame();
        dispatchComposerInputEvents(inputNode);
      }
      return whatsappComposerTextsEqual(readWhatsAppComposerText(inputNode), normalizedText);
    }

    function findOutgoingComposerContainer(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return null;
      }
      const container =
        inputNode.closest('#main footer') ||
        inputNode.closest('footer') ||
        inputNode.closest('form') ||
        inputNode.parentElement;
      return container instanceof HTMLElement ? container : null;
    }

    function normalizeSendButtonCandidate(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      if (node.matches('button, [role="button"]')) {
        return node;
      }
      const interactiveAncestor = node.closest('button, [role="button"]');
      if (interactiveAncestor instanceof HTMLElement) {
        return interactiveAncestor;
      }
      if (node.matches('[data-icon="send"], [data-testid*="send" i], [aria-label*="Send" i], [title*="Send" i], [aria-label*="发送"], [title*="发送"]')) {
        return node;
      }
      return null;
    }

    function resolveEventTargetElement(target) {
      if (target instanceof Element) {
        return target;
      }
      const parent = target && target.parentElement;
      return parent instanceof Element ? parent : null;
    }

    function isEventInsideWhatsAppComposer(target, inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        return false;
      }
      const targetElement = resolveEventTargetElement(target);
      if (!(targetElement instanceof Element)) {
        return false;
      }
      if (targetElement === inputNode || inputNode.contains(targetElement)) {
        return true;
      }
      const editable = targetElement.closest(
        '[contenteditable="true"], [contenteditable="plaintext-only"], textarea, input'
      );
      return editable instanceof Element && (editable === inputNode || inputNode.contains(editable));
    }

    function isLikelyWhatsAppSendButton(node, inputNode) {
      const candidate = normalizeSendButtonCandidate(node);
      if (!(candidate instanceof HTMLElement) || !isElementVisible(candidate)) {
        return false;
      }
      if (isKt4OwnedNode(candidate) || isEventInsideWhatsAppComposer(candidate, inputNode)) {
        return false;
      }
      const disabled =
        candidate.hasAttribute('disabled') ||
        candidate.getAttribute('aria-disabled') === 'true' ||
        candidate.getAttribute('disabled') === 'true';
      if (disabled) {
        return false;
      }
      const container = findOutgoingComposerContainer(inputNode);
      if (container instanceof HTMLElement && !container.contains(candidate)) {
        const rect = candidate.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        const nearContainer =
          Math.abs(rect.top - containerRect.top) < 200 &&
          Math.abs(rect.left - containerRect.right) < 280;
        if (!nearContainer) {
          return false;
        }
      }
      const candidateDataIcon = candidate.getAttribute('data-icon') || '';
      const candidateDataTestId = candidate.getAttribute('data-testid') || '';
      const candidateAriaLabel = candidate.getAttribute('aria-label') || '';
      const candidateTitle = candidate.getAttribute('title') || '';
      const nodeDataIcon = node instanceof HTMLElement ? (node.getAttribute('data-icon') || '') : '';
      const nodeDataTestId = node instanceof HTMLElement ? (node.getAttribute('data-testid') || '') : '';
      const isButtonLike = candidate.matches('button, [role="button"]') || candidate instanceof HTMLButtonElement;
      const explicitSend =
        candidateDataIcon.toLowerCase() === 'send' ||
        nodeDataIcon.toLowerCase() === 'send' ||
        /send/i.test(candidateDataTestId) ||
        /send/i.test(nodeDataTestId) ||
        /\bsend\b/i.test(candidateAriaLabel) ||
        /\bsend\b/i.test(candidateTitle) ||
        /发送/.test(candidateAriaLabel) ||
        /发送/.test(candidateTitle);
      const source = [
        candidateAriaLabel,
        candidateTitle,
        candidateDataTestId,
        candidateDataIcon,
        candidate.getAttribute('id') || '',
        isButtonLike ? normalizeText(candidate.textContent || '') : '',
        nodeDataIcon,
        nodeDataTestId
      ].join(' ').toLowerCase();
      if (/search|attach|attachment|emoji|voice|record|microphone|mic|camera|sticker|plus|menu/.test(source)) {
        return false;
      }
      return explicitSend ||
        (candidate instanceof HTMLButtonElement && candidate.type === 'submit') ||
        (isButtonLike && /\bsend\b|发送|submit/.test(source));
    }

    function findOutgoingSendButton(inputNode) {
      const containers = [];
      const container = findOutgoingComposerContainer(inputNode);
      if (container instanceof HTMLElement) {
        containers.push(container);
        if (container.parentElement instanceof HTMLElement) {
          containers.push(container.parentElement);
        }
      }
      containers.push(document);

      const selectors = [
        'button[aria-label*="Send" i]',
        '[role="button"][aria-label*="Send" i]',
        'button[title*="Send" i]',
        '[role="button"][title*="Send" i]',
        'button[aria-label*="发送"]',
        '[role="button"][aria-label*="发送"]',
        '[data-icon="send"]',
        '[data-testid*="send" i]',
        'button[type="submit"]'
      ];

      for (const scope of containers) {
        for (const selector of selectors) {
          let candidates = [];
          try {
            candidates = Array.from(scope.querySelectorAll(selector));
          } catch (_error) {
            candidates = [];
          }
          for (const candidate of candidates) {
            if (isLikelyWhatsAppSendButton(candidate, inputNode)) {
              return normalizeSendButtonCandidate(candidate);
            }
          }
        }
      }
      return null;
    }

    function describeOutgoingSendElement(node) {
      if (!(node instanceof HTMLElement)) {
        return null;
      }
      return {
        selector:
          node.getAttribute('data-testid') ||
          node.getAttribute('data-icon') ||
          node.getAttribute('aria-label') ||
          node.tagName.toLowerCase(),
        textLength: readWhatsAppComposerText(node).trim().length
      };
    }

    function normalizeOutgoingEchoMatchText(value) {
      return normalizeText(String(value || '')).toLowerCase();
    }

    function buildOutgoingEchoMatchTextVariants(value) {
      const base = normalizeOutgoingEchoMatchText(value);
      if (!base) {
        return [];
      }
      const variants = new Set([base]);
      const compact = base.replace(/\s+/g, '');
      if (compact) {
        variants.add(compact);
      }
      return Array.from(variants);
    }

    function outgoingEchoTextsMatch(pending, observedText) {
      if (!pending) {
        return false;
      }
      const pendingVariants = Array.isArray(pending.matchTextVariants) && pending.matchTextVariants.length
        ? pending.matchTextVariants
        : buildOutgoingEchoMatchTextVariants(pending.matchText || pending.deliveredText || '');
      const observedVariants = buildOutgoingEchoMatchTextVariants(observedText);
      for (const pendingVariant of pendingVariants) {
        for (const observedVariant of observedVariants) {
          if (
            pendingVariant === observedVariant ||
            (pendingVariant.length >= 16 && observedVariant.includes(pendingVariant)) ||
            (observedVariant.length >= 16 && pendingVariant.includes(observedVariant))
          ) {
            return true;
          }
        }
      }
      return false;
    }

    function prunePendingOutgoingSentEchoes(nowMs) {
      const currentMs = typeof nowMs === 'number' ? nowMs : Date.now();
      for (let index = outgoingSendPendingEchoes.length - 1; index >= 0; index -= 1) {
        const pending = outgoingSendPendingEchoes[index];
        if (!pending || pending.consumed || pending.expiresAt <= currentMs) {
          outgoingSendPendingEchoes.splice(index, 1);
        }
      }
    }

    function rememberPendingOutgoingSentEcho(input) {
      const prepareRequest = input && input.prepareRequest;
      const prepareResult = input && input.prepareResult;
      const deliveredText = String(input && input.sendText ? input.sendText : '').trim();
      if (!prepareRequest || !prepareResult || !prepareRequest.conversationId || !prepareRequest.clientMessageId || !deliveredText) {
        return;
      }

      const nowMs = Date.now();
      prunePendingOutgoingSentEchoes(nowMs);
      outgoingSendPendingEchoes.push({
        conversationId: prepareRequest.conversationId,
        clientMessageId: prepareRequest.clientMessageId,
        sourceText: prepareResult.sourceText || prepareRequest.sourceText,
        translatedText: prepareResult.translatedText || deliveredText,
        deliveredText,
        detectedSourceLang: prepareResult.detectedSourceLang,
        targetLang: prepareResult.targetLang || prepareRequest.targetLang,
        deliveredLang: prepareResult.targetLang || prepareRequest.targetLang,
        provider: prepareResult.provider || prepareRequest.provider,
        translationId: prepareResult.translationId,
        translationStatus: 'completed',
        deliveryStatus: 'sent',
        createdAt: nowMs,
        expiresAt: nowMs + 45000,
        consumed: false,
        matchText: normalizeOutgoingEchoMatchText(deliveredText),
        matchTextVariants: buildOutgoingEchoMatchTextVariants(deliveredText)
      });
      while (outgoingSendPendingEchoes.length > 20) {
        outgoingSendPendingEchoes.shift();
      }
      updateOutgoingSendDiagnostics('pending_echo_wait', {
        lastPendingEchoAt: new Date(nowMs).toISOString(),
        lastPendingEchoClientMessageId: prepareRequest.clientMessageId,
        lastConversationId: prepareRequest.conversationId,
        lastTranslationId: prepareResult.translationId
      });
    }

    function resolvePendingOutgoingSentEcho(payload) {
      if (!payload || payload.direction !== 'outgoing') {
        return null;
      }
      const messageText = normalizeOutgoingEchoMatchText(payload.text);
      if (!payload.conversationId || !messageText) {
        return null;
      }

      prunePendingOutgoingSentEchoes(Date.now());
      for (const pending of outgoingSendPendingEchoes) {
        if (
          pending &&
          !pending.consumed &&
          pending.conversationId === payload.conversationId &&
          outgoingEchoTextsMatch(pending, messageText)
        ) {
          pending.consumed = true;
          updateOutgoingSendDiagnostics('echo_matched', {
            echoMatchedCount: (outgoingSendDiagnostics.echoMatchedCount || 0) + 1,
            lastEchoMatchedAt: new Date().toISOString(),
            lastEchoClientMessageId: pending.clientMessageId,
            lastEchoMessageId: payload.messageId,
            lastEchoConversationId: payload.conversationId,
            lastTranslationId: pending.translationId
          });
          return pending;
        }
      }
      return null;
    }

    function applyPendingOutgoingSentEchoToPayload(payload, pendingEcho) {
      if (!payload || !pendingEcho) {
        return payload;
      }
      payload.direction = 'outgoing';
      payload.senderId = target.accountId;
      payload.clientMessageId = pendingEcho.clientMessageId;
      payload.sourceText = pendingEcho.sourceText;
      payload.translatedText = pendingEcho.translatedText;
      payload.deliveredText = pendingEcho.deliveredText || payload.text;
      payload.detectedSourceLang = pendingEcho.detectedSourceLang;
      payload.targetLang = pendingEcho.targetLang;
      payload.deliveredLang = pendingEcho.deliveredLang || pendingEcho.targetLang;
      payload.translationId = pendingEcho.translationId;
      payload.translationStatus = pendingEcho.translationStatus;
      payload.deliveryStatus = pendingEcho.deliveryStatus;
      return payload;
    }

    function setOutgoingReplayGuard(inputNode, allowedTextOverride) {
      const allowedText = normalizeText(
        typeof allowedTextOverride === 'string'
          ? allowedTextOverride
          : inputNode instanceof HTMLElement
            ? readWhatsAppComposerText(inputNode).trim()
            : ''
      );
      outgoingSendReplayGuard.active = true;
      outgoingSendReplayGuard.allowedText = allowedText;
      outgoingSendReplayGuard.allowedUntil = Date.now() + 5000;
    }

    function resetOutgoingReplayFlagSoon() {
      window.setTimeout(() => {
        outgoingSendReplayGuard.active = false;
        outgoingSendReplayGuard.allowedText = '';
        outgoingSendReplayGuard.allowedUntil = 0;
      }, 5000);
    }

    function isAllowedWhatsAppPreviewMirrorText(sourceText) {
      const cached = translationPreviewForwardCache;
      const mirrorText = normalizeText(cached && cached.translatedText);
      const managedSourceText = normalizeText(readWhatsAppManagedComposerText());
      if (!cached || !mirrorText || !managedSourceText || managedSourceText !== cached.sourceText) {
        return false;
      }
      return outgoingEchoTextsMatch(
        { matchTextVariants: buildOutgoingEchoMatchTextVariants(mirrorText) },
        sourceText
      );
    }

    function isAllowedNativeOutgoingReplayText(sourceText) {
      if (isAllowedWhatsAppPreviewMirrorText(sourceText)) {
        return true;
      }
      const guard = outgoingSendReplayGuard || {};
      if (!guard.active || !guard.allowedText) {
        return false;
      }
      if (Date.now() > guard.allowedUntil) {
        outgoingSendReplayGuard.active = false;
        outgoingSendReplayGuard.allowedText = '';
        outgoingSendReplayGuard.allowedUntil = 0;
        return false;
      }
      return outgoingEchoTextsMatch(
        { matchTextVariants: buildOutgoingEchoMatchTextVariants(guard.allowedText) },
        sourceText
      );
    }

    function canReplayWhatsAppNativeText(inputNode, expectedText) {
      if (!(inputNode instanceof HTMLElement)) {
        return false;
      }
      const expected = normalizeText(expectedText);
      if (!expected) {
        return false;
      }
      const currentText = readWhatsAppComposerText(inputNode).trim();
      const matches = whatsappComposerTextsEqual(currentText, expected);
      if (!matches) {
        updateOutgoingSendDiagnostics('native_replay_text_mismatch', {
          blockedCount: (outgoingSendDiagnostics.blockedCount || 0) + 1,
          lastNativeSendButtonWaitResult: 'native_text_mismatch',
          lastNativeComposerTextCharCount: currentText.length,
          lastSendTextCharCount: expected.length,
          lastErrorMessage: 'native composer text mismatch before replay'
        });
      }
      return matches;
    }

    async function waitForWhatsAppNativeSendButton(inputNode, expectedText) {
      const expected = normalizeText(expectedText);
      for (let attempt = 1; attempt <= 8; attempt += 1) {
        if (expected && !canReplayWhatsAppNativeText(inputNode, expected)) {
          outgoingSendDiagnostics.lastNativeSendButtonWaitAttempts = attempt;
          outgoingSendDiagnostics.lastNativeSendButtonWaitResult = 'native_text_mismatch';
          return null;
        }
        const candidate = findOutgoingSendButton(inputNode);
        if (candidate instanceof HTMLElement) {
          outgoingSendDiagnostics.lastNativeSendButtonWaitAttempts = attempt;
          outgoingSendDiagnostics.lastNativeSendButtonWaitResult = 'found';
          return candidate;
        }
        if (inputNode instanceof HTMLElement) {
          dispatchComposerInputEvents(inputNode);
        }
        await waitForWhatsAppComposerWriteFrame();
      }
      outgoingSendDiagnostics.lastNativeSendButtonWaitAttempts = 8;
      outgoingSendDiagnostics.lastNativeSendButtonWaitResult = 'not_found';
      return null;
    }

    async function triggerNativeOutgoingSend(inputNode, sendButton, trigger, allowedTextOverride) {
      const expectedText = normalizeText(
        typeof allowedTextOverride === 'string'
          ? allowedTextOverride
          : inputNode instanceof HTMLElement
            ? readWhatsAppComposerText(inputNode).trim()
            : ''
      );
      if (!canReplayWhatsAppNativeText(inputNode, expectedText)) {
        resetOutgoingReplayFlagSoon();
        return false;
      }
      setOutgoingReplayGuard(inputNode, expectedText);
      const resolvedButton = await waitForWhatsAppNativeSendButton(inputNode, expectedText);
      if (resolvedButton instanceof HTMLElement) {
        resolvedButton.click();
        resetOutgoingReplayFlagSoon();
        return true;
      }

      if (
        inputNode instanceof HTMLElement &&
        (trigger === 'keyboard' || trigger === 'proxy_enter' || trigger === 'proxy_button' || trigger === 'global_keyboard' || trigger === 'beforeinput') &&
        canReplayWhatsAppNativeText(inputNode, expectedText)
      ) {
        inputNode.dispatchEvent(new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          bubbles: true,
          cancelable: true
        }));
        inputNode.dispatchEvent(new KeyboardEvent('keyup', {
          key: 'Enter',
          code: 'Enter',
          bubbles: true,
          cancelable: true
        }));
        resetOutgoingReplayFlagSoon();
        return true;
      }

      resetOutgoingReplayFlagSoon();
      return false;
    }

    function stopNativeOutgoingSendEvent(event) {
      if (!event) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') {
        event.stopImmediatePropagation();
      }
    }

    function buildOutgoingPrepareRequest(input) {
      const sessionSnapshot = input && input.sessionSnapshot;
      const context = input && input.context;
      const sourceMode = translationPreviewSourceMode === 'specified' ? 'specified' : 'auto';
      const requestedSourceLang = context
        ? resolveWhatsAppTranslationPreviewRequestSourceLang(context)
        : sourceMode === 'auto'
          ? 'auto'
          : 'zh-Hans-CN';
      const conversationId =
        (sessionSnapshot && sessionSnapshot.conversationId) ||
        'whatsapp:active-conversation';
      const targetLang = context && typeof context.targetLang === 'string'
        ? context.targetLang
        : undefined;
      const provider = translationPreviewActiveProvider === 'ai-context'
        ? 'ai-context'
        : context && typeof context.selectedProvider === 'string'
          ? context.selectedProvider
          : undefined;
      return {
        conversationId,
        clientMessageId: input.clientMessageId,
        sourceText: input.sourceText,
        sourceMode,
        requestedSourceLang,
        targetLang,
        provider,
        preparedTranslation: resolveWhatsAppPreparedOutgoingTranslation({
          conversationId,
          sourceText: input.sourceText,
          sourceMode,
          requestedSourceLang,
          targetLang,
          provider
        })
      };
    }

    async function resolveWhatsAppOutgoingPrepareContext() {
      const footer = findWhatsAppTranslationPreviewFooterHost();
      const shell = footer instanceof HTMLElement ? ensureWhatsAppTranslationPreviewShell(footer) : null;
      if (shell instanceof HTMLElement) {
        return await resolveWhatsAppTranslationPreviewContext(shell);
      }
      return translationPreviewContext;
    }

    async function prepareAndReplayOutgoingSend(input) {
      if (outgoingSendPreparing) {
        return;
      }
      if (!bridge || typeof bridge.prepareOutgoing !== 'function') {
        updateOutgoingSendDiagnostics('prepare_unavailable', {
          failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
          lastErrorMessage: 'bridge.prepareOutgoing unavailable',
          lastTrigger: input && input.trigger
        });
        setWhatsAppManagedComposerState('failed', 'managed_composer_prepare_unavailable', {
          lastErrorMessage: 'bridge.prepareOutgoing unavailable'
        });
        if (bridge && typeof bridge.log === 'function') {
          await bridge.log('warn', 'whatsapp live outgoing prepare unavailable; native send blocked');
        }
        setWhatsAppOutgoingSendStatus(input.inputNode, '发送能力不可用，已阻止发送', 'error');
        return;
      }

      const sourceText = normalizeText(input && input.sourceText) || readWhatsAppOutgoingSourceText(input.inputNode);
      if (!sourceText) {
        setWhatsAppManagedComposerState('idle', 'managed_composer_empty_prepare', {
          lastSourceTextCharCount: 0,
          lastInterceptSource: input && input.trigger
        });
        return;
      }

      outgoingSendPreparing = true;
      setWhatsAppManagedComposerState('sending', 'managed_composer_preparing', {
        lastSourceTextCharCount: sourceText.length,
        lastInterceptSource: input && input.trigger
      });
      const clientMessageId = 'whatsapp-live-client-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      updateOutgoingSendDiagnostics('preparing', {
        prepareCount: (outgoingSendDiagnostics.prepareCount || 0) + 1,
        lastPrepareAt: new Date().toISOString(),
        lastClientMessageId: clientMessageId,
        lastTrigger: input.trigger,
        lastSourceTextCharCount: sourceText.length,
        lastPrepareAllowed: undefined,
        lastPrepareMode: undefined,
        lastPrepareReasonCode: undefined,
        lastPrepareMessage: undefined,
        lastTranslationId: undefined,
        lastNativeReplaySuccess: undefined,
        lastErrorMessage: undefined
      });

      try {
        const sessionSnapshot = readConversationSnapshot();
        const context = await resolveWhatsAppOutgoingPrepareContext();
        const prepareRequest = buildOutgoingPrepareRequest({
          sessionSnapshot,
          context,
          clientMessageId,
          sourceText
        });
        updateOutgoingSendDiagnostics('prepare_request_ready', {
          lastConversationId: prepareRequest.conversationId,
          lastSourceMode: prepareRequest.sourceMode,
          lastRequestedSourceLang: prepareRequest.requestedSourceLang,
          lastTargetLang: prepareRequest.targetLang,
          lastProvider: prepareRequest.provider
        });
        if (!prepareRequest.preparedTranslation || !prepareRequest.preparedTranslation.translatedText) {
          updateOutgoingSendDiagnostics('preview_not_ready', {
            blockedCount: (outgoingSendDiagnostics.blockedCount || 0) + 1,
            lastPrepareAllowed: false,
            lastPrepareMode: undefined,
            lastPrepareReasonCode: 'translation_preview_not_ready',
            lastPrepareMessage: 'translation preview is not ready',
            lastSendTextCharCount: 0,
            lastErrorMessage: 'translation preview is not ready'
          });
          await bridge.log('warn', 'whatsapp live outgoing preview not ready; native send blocked', {
            clientMessageId,
            conversationId: prepareRequest.conversationId
          });
          setWhatsAppOutgoingSendStatus(input.inputNode, '译文未生成，暂不能发送', 'error', {
            conversationId: prepareRequest.conversationId
          });
          setWhatsAppManagedComposerState('typing', 'managed_composer_preview_not_ready', {
            lastSourceTextCharCount: sourceText.length,
            lastErrorMessage: 'translation preview is not ready'
          });
          return;
        }
        setWhatsAppOutgoingSendStatus(input.inputNode, '发送校验中…', 'loading', {
          conversationId: prepareRequest.conversationId,
          sendText: prepareRequest.preparedTranslation.translatedText
        });
        const prepareResult = await bridge.prepareOutgoing(prepareRequest);
        const sendText = String(prepareResult && prepareResult.sendText ? prepareResult.sendText : '').trim();
        if (!prepareResult || !prepareResult.allowed || !sendText) {
          const blockedMessage = resolveWhatsAppOutgoingSendStatusMessage(
            prepareResult && prepareResult.reasonCode,
            prepareResult && prepareResult.message
          );
          updateOutgoingSendDiagnostics('blocked', {
            blockedCount: (outgoingSendDiagnostics.blockedCount || 0) + 1,
            lastPrepareAllowed: !!(prepareResult && prepareResult.allowed),
            lastPrepareMode: prepareResult && prepareResult.mode,
            lastPrepareReasonCode: prepareResult && prepareResult.reasonCode,
            lastPrepareMessage: prepareResult && prepareResult.message,
            lastTranslationId: prepareResult && prepareResult.translationId,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'outgoing prepare returned blocked or empty sendText'
          });
          await bridge.log('warn', 'whatsapp live outgoing prepare blocked native send', {
            reasonCode: prepareResult && prepareResult.reasonCode,
            message: prepareResult && prepareResult.message,
            translationId: prepareResult && prepareResult.translationId
          });
          setWhatsAppOutgoingSendStatus(input.inputNode, blockedMessage, 'error', {
            conversationId: prepareRequest.conversationId,
            reasonCode: prepareResult && prepareResult.reasonCode,
            sendText
          });
          setWhatsAppManagedComposerState('failed', 'managed_composer_prepare_blocked', {
            lastSourceTextCharCount: sourceText.length,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: blockedMessage
          });
          return;
        }

        const written = await setWhatsAppComposerInputText(input.inputNode, sendText);
        if (!written) {
          updateOutgoingSendDiagnostics('write_failed', {
            failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
            lastPrepareAllowed: true,
            lastPrepareMode: prepareResult.mode,
            lastTranslationId: prepareResult.translationId,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'translated text write failed'
          });
          await bridge.log('error', 'whatsapp live outgoing translated text write failed; native send blocked', {
            clientMessageId,
            translationId: prepareResult.translationId
          });
          setWhatsAppOutgoingSendStatus(input.inputNode, '写入译文失败，已阻止发送', 'error', {
            conversationId: prepareRequest.conversationId,
            sendText
          });
          setWhatsAppManagedComposerState('failed', 'managed_composer_write_failed', {
            lastSourceTextCharCount: sourceText.length,
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'translated text write failed'
          });
          return;
        }

        updateOutgoingSendDiagnostics('prepared', {
          lastPrepareAllowed: true,
          lastPrepareMode: prepareResult.mode,
          lastPrepareReasonCode: undefined,
          lastPrepareMessage: undefined,
          lastTranslationId: prepareResult.translationId,
          lastTargetLang: prepareResult.targetLang || prepareRequest.targetLang,
          lastProvider: prepareResult.provider || prepareRequest.provider,
          lastSendTextCharCount: sendText.length,
          lastErrorMessage: undefined
        });
        rememberPendingOutgoingSentEcho({
          prepareRequest,
          prepareResult,
          sendText
        });
        setWhatsAppOutgoingSendStatus(input.inputNode, '正在发送译文', 'ready', {
          conversationId: prepareRequest.conversationId,
          sendText
        });
        const sent = await triggerNativeOutgoingSend(input.inputNode, input.sendButton, input.trigger, sendText);
        if (sent) {
          clearWhatsAppManagedComposerDraft(prepareRequest.conversationId);
          scheduleWhatsAppNativeComposerCleanup(input.inputNode, sendText);
        } else {
          setWhatsAppManagedComposerState('ready', 'managed_composer_replay_unavailable', {
            lastSendTextCharCount: sendText.length,
            lastErrorMessage: 'native send replay unavailable'
          });
        }
        updateOutgoingSendDiagnostics(sent ? 'native_replayed' : 'native_replay_unavailable', {
          replayCount: sent ? (outgoingSendDiagnostics.replayCount || 0) + 1 : outgoingSendDiagnostics.replayCount || 0,
          lastNativeReplayAt: new Date().toISOString(),
          lastNativeReplaySuccess: sent,
          lastErrorMessage: sent ? undefined : 'native send replay unavailable'
        });
        if (!sent) {
          await bridge.log('warn', 'whatsapp live outgoing native send replay unavailable', {
            clientMessageId,
            translationId: prepareResult.translationId
          });
          setWhatsAppOutgoingSendStatus(input.inputNode, '译文已写入，请再次发送', 'ready', {
            conversationId: prepareRequest.conversationId,
            sendText
          });
        }
      } catch (error) {
        updateOutgoingSendDiagnostics('prepare_failed', {
          failedCount: (outgoingSendDiagnostics.failedCount || 0) + 1,
          lastErrorMessage: error instanceof Error ? error.message : String(error)
        });
        await bridge.log('error', 'whatsapp live outgoing prepare failed; native send blocked', {
          error: error instanceof Error ? error.message : String(error)
        });
        setWhatsAppOutgoingSendStatus(input.inputNode, '发送校验失败，已阻止发送', 'error');
        setWhatsAppManagedComposerState('failed', 'managed_composer_prepare_failed', {
          lastSourceTextCharCount: sourceText.length,
          lastErrorMessage: error instanceof Error ? error.message : String(error)
        });
      } finally {
        outgoingSendPreparing = false;
        updateWhatsAppManagedComposerSendButton(input && input.inputNode, 'managed_composer_prepare_finished');
      }
    }

    function interceptNativeOutgoingSendEvent(event, inputNode, sendButton, trigger) {
      if (event && event.__kt4OutgoingSendIntercepted) {
        return true;
      }
      if (!(inputNode instanceof HTMLElement) || !isElementVisible(inputNode)) {
        return false;
      }
      const nativeText = readWhatsAppComposerText(inputNode).trim();
      if (nativeText && isAllowedNativeOutgoingReplayText(nativeText)) {
        return false;
      }
      const sourceText = readWhatsAppOutgoingSourceText(inputNode);
      if (!sourceText) {
        if (nativeText) {
          stopNativeOutgoingSendEvent(event);
          void clearWhatsAppNativeComposerIfUnauthorized(inputNode, trigger || 'native_send_without_proxy_text');
          return true;
        }
        return false;
      }
      if (event) {
        event.__kt4OutgoingSendIntercepted = true;
      }
      stopNativeOutgoingSendEvent(event);
      updateOutgoingSendDiagnostics('intercepted', {
        lastInterceptSource: trigger || 'unknown',
        lastSourceTextCharCount: sourceText.length,
        lastNativeComposerTextCharCount: nativeText.length
      });
      void prepareAndReplayOutgoingSend({
        inputNode,
        sendButton: null,
        trigger,
        sourceText
      });
      return true;
    }

    function isPlainOutgoingEnterEvent(event) {
      return !!(
        event &&
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.isComposing &&
        !managedComposerComposing
      );
    }

    function handleOutgoingSendWindowKeydown(event) {
      if (!isPlainOutgoingEnterEvent(event)) {
        return;
      }
      if (isWhatsAppManagedComposerEventTarget(event && event.target)) {
        return;
      }
      const inputNode =
        outgoingSendBoundInput instanceof HTMLElement
          ? outgoingSendBoundInput
          : findComposerElement();
      if (!(inputNode instanceof HTMLElement)) {
        return;
      }
      const active = document.activeElement;
      const targetInsideComposer = isEventInsideWhatsAppComposer(event && event.target, inputNode);
      const activeInsideComposer = active instanceof Element && isEventInsideWhatsAppComposer(active, inputNode);
      if (!targetInsideComposer && !activeInsideComposer) {
        return;
      }
      interceptNativeOutgoingSendEvent(event, inputNode, findOutgoingSendButton(inputNode), 'global_keyboard');
    }

    function handleOutgoingSendWindowBeforeInput(event) {
      const inputType = String(event && event.inputType ? event.inputType : '');
      if (inputType !== 'insertParagraph' && inputType !== 'insertLineBreak') {
        return;
      }
      if (isWhatsAppManagedComposerEventTarget(event && event.target)) {
        return;
      }
      const inputNode =
        outgoingSendBoundInput instanceof HTMLElement
          ? outgoingSendBoundInput
          : findComposerElement();
      if (!(inputNode instanceof HTMLElement) || !isEventInsideWhatsAppComposer(event && event.target, inputNode)) {
        return;
      }
      interceptNativeOutgoingSendEvent(event, inputNode, findOutgoingSendButton(inputNode), 'beforeinput');
    }

    function handleOutgoingSendWindowClick(event) {
      const inputNode =
        outgoingSendBoundInput instanceof HTMLElement
          ? outgoingSendBoundInput
          : findComposerElement();
      if (isEventInsideWhatsAppComposer(event && event.target, inputNode)) {
        return;
      }
      const targetNode = resolveEventTargetElement(event && event.target);
      if (!(targetNode instanceof Element)) {
        return;
      }
      const candidate = targetNode.closest(
        'button, [role="button"], [data-icon="send"], [data-testid*="send" i], [aria-label*="Send" i], [title*="Send" i], [aria-label*="发送"], [title*="发送"]'
      );
      const sendButton = normalizeSendButtonCandidate(candidate);
      if (!(sendButton instanceof HTMLElement) || !isLikelyWhatsAppSendButton(candidate, inputNode)) {
        return;
      }
      interceptNativeOutgoingSendEvent(event, inputNode, sendButton, 'click');
    }

    function unbindOutgoingSendInterception() {
      if (outgoingSendBoundInput instanceof HTMLElement && outgoingSendBoundInputKeydownHandler) {
        outgoingSendBoundInput.removeEventListener('keydown', outgoingSendBoundInputKeydownHandler, true);
      }
      if (outgoingSendBoundButton instanceof HTMLElement && outgoingSendBoundButtonClickHandler) {
        outgoingSendBoundButton.removeEventListener('click', outgoingSendBoundButtonClickHandler, true);
      }
      outgoingSendBoundInput = null;
      outgoingSendBoundInputKeydownHandler = null;
      outgoingSendBoundButton = null;
      outgoingSendBoundButtonClickHandler = null;
      updateOutgoingSendDiagnostics('unbound', {
        lastInputSelector: null,
        lastSendButtonSelector: null
      });
    }

    function bindOutgoingSendInterception(inputNode) {
      if (!(inputNode instanceof HTMLElement)) {
        unbindOutgoingSendInterception();
        return;
      }

      const sendButton = findOutgoingSendButton(inputNode);
      if (outgoingSendBoundInput !== inputNode) {
        if (outgoingSendBoundInput instanceof HTMLElement && outgoingSendBoundInputKeydownHandler) {
          outgoingSendBoundInput.removeEventListener('keydown', outgoingSendBoundInputKeydownHandler, true);
        }
        outgoingSendBoundInput = inputNode;
        outgoingSendBoundInputKeydownHandler = (event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.isComposing
          ) {
            return;
          }
          interceptNativeOutgoingSendEvent(event, inputNode, findOutgoingSendButton(inputNode), 'keyboard');
        };
        inputNode.addEventListener('keydown', outgoingSendBoundInputKeydownHandler, true);
      }

      if (outgoingSendBoundButton !== sendButton) {
        if (outgoingSendBoundButton instanceof HTMLElement && outgoingSendBoundButtonClickHandler) {
          outgoingSendBoundButton.removeEventListener('click', outgoingSendBoundButtonClickHandler, true);
        }
        outgoingSendBoundButton = sendButton;
        outgoingSendBoundButtonClickHandler = sendButton instanceof HTMLElement
          ? (event) => {
              interceptNativeOutgoingSendEvent(event, inputNode, sendButton, 'click');
            }
          : null;
        if (sendButton instanceof HTMLElement && outgoingSendBoundButtonClickHandler) {
          sendButton.addEventListener('click', outgoingSendBoundButtonClickHandler, true);
        }
      }

      const inputDescription = describeOutgoingSendElement(inputNode);
      const sendButtonDescription = describeOutgoingSendElement(sendButton);
      const bindFingerprint = [
        inputDescription && inputDescription.selector,
        sendButtonDescription && sendButtonDescription.selector
      ].join('|');
      if (outgoingSendDiagnostics.bindFingerprint !== bindFingerprint) {
        updateOutgoingSendDiagnostics('bound', {
          bindCount: (outgoingSendDiagnostics.bindCount || 0) + 1,
          bindFingerprint,
          lastInputSelector: inputDescription && inputDescription.selector,
          lastSendButtonSelector: sendButtonDescription && sendButtonDescription.selector
        });
      } else {
        outgoingSendDiagnostics.pendingEchoCount = countPendingOutgoingSentEchoes();
        window.__kt4WhatsAppOutgoingSendDebug = snapshotOutgoingSendDiagnostics();
      }

      if (!window.__kt4WhatsAppOutgoingSendGlobalHandlerInstalled) {
        window.__kt4WhatsAppOutgoingSendGlobalHandlerInstalled = true;
        window.addEventListener('click', handleOutgoingSendWindowClick, true);
      }
      if (!window.__kt4WhatsAppOutgoingSendKeyboardHandlerInstalled) {
        window.__kt4WhatsAppOutgoingSendKeyboardHandlerInstalled = true;
        outgoingSendGlobalKeydownHandler = handleOutgoingSendWindowKeydown;
        outgoingSendGlobalBeforeInputHandler = handleOutgoingSendWindowBeforeInput;
        window.addEventListener('keydown', outgoingSendGlobalKeydownHandler, true);
        window.addEventListener('beforeinput', outgoingSendGlobalBeforeInputHandler, true);
      }
    }

    function collectMessageRoots() {
      const roots = [];
      const seen = new Set();
      const selectors = [
        '#main span.selectable-text.copyable-text',
        '#main div.copyable-text[data-pre-plain-text]',
        '#main [data-testid="msg-container"]'
      ];
      for (const selector of selectors) {
        const nodes = document.querySelectorAll(selector);
        for (const node of nodes) {
          const root =
            (node instanceof HTMLElement &&
              (node.closest('[data-id]') ||
                node.closest('[data-testid="msg-container"]') ||
                node.closest('[data-testid="msg-in"]') ||
                node.closest('[data-testid="msg-out"]'))) ||
            null;
          if (!(root instanceof HTMLElement) || seen.has(root)) {
            continue;
          }
          seen.add(root);
          roots.push(root);
        }
      }
      return roots;
    }

    function isWhatsAppMessageDisplayQuotedNode(node, root) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      const boundary = root instanceof HTMLElement ? root : null;
      const quotedSelectors = [
        '[data-testid*="quoted"]',
        '[data-testid*="quote"]',
        '[data-qa*="quoted"]',
        '[data-qa*="quote"]',
        '[data-testid*="reply-context"]',
        '[data-qa*="reply-context"]',
        '[aria-label*="Quoted"]',
        '[aria-label*="quoted"]'
      ];
      for (const selector of quotedSelectors) {
        const match = node.closest(selector);
        if (match instanceof HTMLElement && match !== boundary && (!boundary || boundary.contains(match))) {
          return true;
        }
      }

      let current = node;
      while (current instanceof HTMLElement && current !== boundary) {
        const descriptor = [
          current.getAttribute('data-testid'),
          current.getAttribute('data-qa'),
          current.getAttribute('aria-label'),
          current.getAttribute('title')
        ].map((value) => normalizeText(value).toLocaleLowerCase()).join(' ');
        if (
          descriptor.includes('quoted') ||
          descriptor.includes('quote') ||
          descriptor.includes('reply-context') ||
          descriptor.includes('replied message')
        ) {
          return true;
        }
        current = current.parentElement;
      }
      return false;
    }

    function isWhatsAppMessageDisplayReadableTextNode(node, root) {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      if (isKt4OwnedNode(node) || node.closest('[data-kt4-owned="true"], [data-kt4-owned="true"]')) {
        return false;
      }
      if (isWhatsAppMessageDisplayQuotedNode(node, root)) {
        return false;
      }
      return normalizeText(node.textContent || '').length > 0;
    }

    function collectWhatsAppMessageDisplayReadableTextNodes(root) {
      if (!(root instanceof HTMLElement)) {
        return [];
      }
      return Array.from(
        root.querySelectorAll(
          'span[data-testid="selectable-text"], span.selectable-text.copyable-text, span.copyable-text[dir], [data-testid="msg-text"]'
        )
      ).filter((node) => isWhatsAppMessageDisplayReadableTextNode(node, root));
    }

    function resolveWhatsAppMessageDisplayTextBlockFromNode(node, root) {
      if (!(node instanceof HTMLElement) || !(root instanceof HTMLElement)) {
        return null;
      }
      const copyableText = node.matches('div.copyable-text[data-pre-plain-text]')
        ? node
        : node.closest('div.copyable-text[data-pre-plain-text]');
      if (
        copyableText instanceof HTMLElement &&
        root.contains(copyableText) &&
        !isKt4OwnedNode(copyableText) &&
        !isWhatsAppMessageDisplayQuotedNode(copyableText, root)
      ) {
        const wrapper = copyableText.parentElement;
        if (
          wrapper instanceof HTMLElement &&
          root.contains(wrapper) &&
          wrapper !== root &&
          !isKt4OwnedNode(wrapper) &&
          !isWhatsAppMessageDisplayQuotedNode(wrapper, root)
        ) {
          return wrapper;
        }
        return copyableText;
      }

      const msgText = node.matches('[data-testid="msg-text"]')
        ? node
        : node.closest('[data-testid="msg-text"]');
      if (
        msgText instanceof HTMLElement &&
        root.contains(msgText) &&
        !isKt4OwnedNode(msgText) &&
        !isWhatsAppMessageDisplayQuotedNode(msgText, root)
      ) {
        const wrapper = msgText.parentElement;
        if (
          wrapper instanceof HTMLElement &&
          root.contains(wrapper) &&
          wrapper !== root &&
          !isKt4OwnedNode(wrapper) &&
          !isWhatsAppMessageDisplayQuotedNode(wrapper, root)
        ) {
          return wrapper;
        }
        return msgText;
      }

      const closestBlock = node.closest('div');
      if (
        closestBlock instanceof HTMLElement &&
        root.contains(closestBlock) &&
        closestBlock !== root &&
        !isKt4OwnedNode(closestBlock) &&
        !isWhatsAppMessageDisplayQuotedNode(closestBlock, root)
      ) {
        return closestBlock;
      }
      return null;
    }

    function readMessageText(root) {
      const sanitizedRoot = cloneSanitizedWhatsAppMessageRoot(root) || root;
      const textNodes = collectWhatsAppMessageDisplayReadableTextNodes(sanitizedRoot);
      const parts = textNodes
        .map((node) => normalizeText(node.textContent || ''))
        .filter((value) => value.length > 0);
      if (parts.length > 0) {
        return Array.from(new Set(parts)).join('\n').trim();
      }

      const nativeBlock = findWhatsAppNativeMessageTextBlock(sanitizedRoot);
      const copyableTextContainer = nativeBlock instanceof HTMLElement
        ? nativeBlock.querySelector('div.copyable-text[data-pre-plain-text] ._akbu')
        : null;
      if (copyableTextContainer instanceof HTMLElement) {
        const directText = Array.from(copyableTextContainer.children)
          .filter((child) => (
            child instanceof HTMLElement &&
            child.matches('span[data-testid="selectable-text"], span.copyable-text') &&
            isWhatsAppMessageDisplayReadableTextNode(child, sanitizedRoot)
          ))
          .map((child) => normalizeText(child.textContent || ''))
          .filter((value) => value.length > 0);
        if (directText.length > 0) {
          return Array.from(new Set(directText)).join('\n').trim();
        }
      }
      if (nativeBlock instanceof HTMLElement && !isWhatsAppMessageDisplayQuotedNode(nativeBlock, sanitizedRoot)) {
        return normalizeText(nativeBlock.textContent || '');
      }
      return '';
    }

    function readMessageHtml(root) {
      const sanitizedRoot = cloneSanitizedWhatsAppMessageRoot(root);
      return sanitizedRoot instanceof HTMLElement ? sanitizedRoot.innerHTML : root.innerHTML;
    }

    function readMessageDirection(root) {
      if (
        root.matches('[data-testid="msg-out"], .message-out') ||
        root.closest('[data-testid="msg-out"]') ||
        root.closest('.message-out') ||
        root.querySelector('[data-icon="msg-dblcheck"]') ||
        root.querySelector('[data-icon="msg-check"]')
      ) {
        return 'outgoing';
      }
      return 'incoming';
    }

    function isMessageRootNearViewport(root) {
      if (!(root instanceof HTMLElement)) {
        return false;
      }
      const rect = root.getBoundingClientRect();
      const viewportHeight = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
      const viewportWidth = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
      if (rect.width < 24 || rect.height < 12) {
        return false;
      }
      return rect.bottom >= -180 && rect.top <= viewportHeight + 180 && rect.right >= 0 && rect.left <= viewportWidth;
    }

    function findWhatsAppNativeMessageTextBlock(root) {
      if (!(root instanceof HTMLElement)) {
        return null;
      }
      const textNodes = collectWhatsAppMessageDisplayReadableTextNodes(root);
      for (const node of textNodes) {
        const candidate = resolveWhatsAppMessageDisplayTextBlockFromNode(node, root);
        if (
          candidate instanceof HTMLElement &&
          root.contains(candidate) &&
          !isKt4OwnedNode(candidate) &&
          !isWhatsAppMessageDisplayQuotedNode(candidate, root) &&
          normalizeText(candidate.textContent || '').length > 0
        ) {
          return candidate;
        }
      }

      const fallbackSelectors = [
        'div.copyable-text[data-pre-plain-text]',
        '[data-testid="msg-text"]'
      ];
      for (const selector of fallbackSelectors) {
        const nodes = root.querySelectorAll(selector);
        for (const node of nodes) {
          if (
            !(node instanceof HTMLElement) ||
            isKt4OwnedNode(node) ||
            isWhatsAppMessageDisplayQuotedNode(node, root) ||
            normalizeText(node.textContent || '').length <= 0
          ) {
            continue;
          }
          const candidate = resolveWhatsAppMessageDisplayTextBlockFromNode(node, root);
          if (
            candidate instanceof HTMLElement &&
            root.contains(candidate) &&
            !isKt4OwnedNode(candidate) &&
            !isWhatsAppMessageDisplayQuotedNode(candidate, root)
          ) {
            return candidate;
          }
          return node;
        }
      }
      return null;
    }

    function findWhatsAppMessageDisplaySlot(root) {
      if (!(root instanceof HTMLElement)) {
        return null;
      }
      const nativeBlock = findWhatsAppNativeMessageTextBlock(root);
      const scope = nativeBlock instanceof HTMLElement && nativeBlock.parentElement instanceof HTMLElement
        ? nativeBlock.parentElement
        : root;
      const direct = Array.from(scope.children).find((child) => (
        child instanceof HTMLElement &&
        (
          child.dataset.kt4MessageDisplayTranslation === 'true' ||
          child.dataset.kt4MessageDisplayTranslation === 'true'
        )
      ));
      if (direct instanceof HTMLElement) {
        return direct;
      }
      const nested = root.querySelector(
        '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"], ' +
          '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"]'
      );
      return nested instanceof HTMLElement ? nested : null;
    }

    function clearStaleWhatsAppMessageDisplaySlots() {
      document.querySelectorAll(
        '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"], ' +
          '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"]'
      ).forEach((node) => {
        if (!(node instanceof HTMLElement)) {
          return;
        }
        const parent = node.parentElement;
        if (!(parent instanceof HTMLElement)) {
          node.remove();
          return;
        }
        const root = parent.closest('[data-id], [data-testid="msg-container"], [data-testid="msg-in"], [data-testid="msg-out"]');
        if (!(root instanceof HTMLElement) || !document.contains(root)) {
          node.remove();
        }
      });
    }

    function clearAllWhatsAppMessageDisplaySlots() {
      document.querySelectorAll(
        '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"], ' +
          '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"]'
      ).forEach((node) => {
        if (node instanceof HTMLElement) {
          node.remove();
        }
      });
    }

    function resolveWhatsAppMessageDisplayTextHostTemplate(nativeBlock) {
      if (!(nativeBlock instanceof HTMLElement)) {
        return null;
      }
      const candidates = [
        nativeBlock.querySelector('div.copyable-text[data-pre-plain-text] > ._akbu'),
        nativeBlock.querySelector('div.copyable-text[data-pre-plain-text]'),
        nativeBlock.querySelector('span.selectable-text.copyable-text'),
        nativeBlock.firstElementChild,
        nativeBlock
      ];
      for (const candidate of candidates) {
        if (candidate instanceof HTMLElement && !isKt4OwnedNode(candidate)) {
          return candidate;
        }
      }
      return null;
    }

    function ensureWhatsAppMessageDisplayTextNode(slot, nativeBlock) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      let host = slot.querySelector(':scope > [data-kt4-message-display-host="true"]');
      if (!(host instanceof HTMLElement)) {
        host = document.createElement('div');
        setWhatsAppDatasetValue(host, 'kt4Owned', 'true');
        setWhatsAppDatasetValue(host, 'kt4Owned', 'true');
        setWhatsAppDatasetValue(host, 'kt4MessageDisplayHost', 'true');
        setWhatsAppDatasetValue(host, 'kt4MessageDisplayHost', 'true');
        const template = resolveWhatsAppMessageDisplayTextHostTemplate(nativeBlock);
        if (template instanceof HTMLElement && normalizeText(template.className)) {
          host.className = template.className;
        }
        slot.replaceChildren(host);
      }

      let textNode = host.querySelector(':scope > [data-kt4-message-display-text="true"]');
      if (!(textNode instanceof HTMLElement)) {
        const nativeTextTemplate = nativeBlock instanceof HTMLElement
          ? nativeBlock.querySelector('span[data-testid="selectable-text"], span.selectable-text.copyable-text')
          : null;
        textNode = document.createElement('span');
        setWhatsAppDatasetValue(textNode, 'kt4MessageDisplayText', 'true');
        setWhatsAppDatasetValue(textNode, 'kt4MessageDisplayText', 'true');
        if (nativeTextTemplate instanceof HTMLElement && normalizeText(nativeTextTemplate.className)) {
          textNode.className = nativeTextTemplate.className;
        } else {
          textNode.className = 'selectable-text copyable-text';
        }
        textNode.setAttribute('dir', 'auto');
        host.appendChild(textNode);
      }
      return textNode;
    }

    function normalizeWhatsAppMessageDisplayProviderKey(provider) {
      return normalizeText(provider).toLocaleLowerCase();
    }

    function escapeWhatsAppMessageDisplayProviderLabel(value) {
      return normalizeText(value).replace(/[&<>"']/g, (char) => {
        if (char === '&') {
          return '&amp;';
        }
        if (char === '<') {
          return '&lt;';
        }
        if (char === '>') {
          return '&gt;';
        }
        if (char === '"') {
          return '&quot;';
        }
        return '&#39;';
      });
    }

    function buildWhatsAppMessageDisplayProviderBadgeMarkup(descriptor) {
      if (!descriptor || !descriptor.kind) {
        return '';
      }
      if (descriptor.kind === 'google') {
        return '<svg viewBox="0 0 1024 1024" aria-hidden="true" focusable="false"><path d="M853.333333 213.333333h-389.12L426.666667 85.333333H170.666667a85.589333 85.589333 0 0 0-85.333334 85.333334v554.666666a85.589333 85.589333 0 0 0 85.333334 85.333334h298.666666l42.666667 128h341.333333a85.589333 85.589333 0 0 0 85.333334-85.333334V298.666667a85.589333 85.589333 0 0 0-85.333334-85.333334zM305.92 622.506667a174.506667 174.506667 0 0 1 0-349.013334 168.490667 168.490667 0 0 1 116.906667 45.653334l2.986666 2.56-52.48 50.346666-2.56-2.133333a92.672 92.672 0 0 0-64.853333-25.173333 103.253333 103.253333 0 0 0 0 206.506666 87.424 87.424 0 0 0 90.453333-62.293333H302.08V422.826667h168.533333l0.426667 2.986666a133.973333 133.973333 0 0 1 2.133333 26.026667 161.749333 161.749333 0 0 1-167.253333 170.666667z m257.28-72.96a425.898667 425.898667 0 0 0 50.773333 72.533333l-23.04 22.613333-27.733333-95.146666z m32.853333-32.426667h-42.24l-13.226666-44.373333h170.24a327.722667 327.722667 0 0 1-66.56 116.906666 391.722667 391.722667 0 0 1-48.213334-72.533333zM896 853.333333a42.666667 42.666667 0 0 1-42.666667 42.666667h-298.666666l85.333333-85.333333-34.56-118.186667 39.253333-39.253333L759.04 768l31.146667-31.146667-115.626667-114.346666a372.522667 372.522667 0 0 0 81.92-149.76H810.666667v-44.373334h-155.306667V384h-44.373333v44.373333h-83.626667L477.013333 256H853.333333a42.666667 42.666667 0 0 1 42.666667 42.666667z"></path></svg>';
      }
      if (descriptor.kind === 'ai') {
        return '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="15" ry="15"></rect><text x="32" y="45" font-family="Arial" font-size="38" text-anchor="middle">AI</text></svg>';
      }
      return '<span data-kt4-message-display-provider-text="true">' + escapeWhatsAppMessageDisplayProviderLabel(descriptor.label) + '</span>';
    }

    function buildWhatsAppMessageDisplayAIBadgeMarkup() {
      return '<svg width="18" height="18" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" rx="15" ry="15" fill="transparent"></rect><text x="32" y="45" font-family="Arial" font-size="34" text-anchor="middle" fill="currentColor">AI</text></svg>';
    }

    function resolveWhatsAppMessageDisplayProviderDescriptor(provider) {
      const normalized = normalizeWhatsAppMessageDisplayProviderKey(provider);
      if (!normalized || normalized === 'archive-source') {
        return null;
      }
      if (normalized.includes('google')) {
        return {
          key: normalized,
          kind: 'google',
          title: 'Google',
          label: 'G'
        };
      }
      if (
        normalized === 'ai' ||
        normalized === 'ai-context' ||
        normalized.includes('ai-context') ||
        normalized.includes('openrouter') ||
        normalized.includes('grok') ||
        normalized.includes('openai') ||
        normalized.includes('gpt') ||
        normalized.includes('claude') ||
        normalized.includes('deepseek') ||
        normalized.includes('gemini') ||
        normalized.includes('qwen') ||
        normalized.includes('kimi') ||
        normalized.includes('doubao') ||
        normalized.includes('llm')
      ) {
        return {
          key: normalized,
          kind: 'ai',
          title: 'AI',
          label: 'AI'
        };
      }
      const compactLabel = normalizeText(provider).replace(/\s+/g, '');
      return {
        key: normalized,
        kind: 'generic',
        title: compactLabel || '翻译',
        label: (compactLabel || 'T').slice(0, 2).toLocaleUpperCase()
      };
    }

    function ensureWhatsAppMessageDisplayProviderBadge(slot, provider) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      const host = slot.querySelector(':scope > [data-kt4-message-display-host="true"]');
      if (!(host instanceof HTMLElement)) {
        return null;
      }
      const descriptor = resolveWhatsAppMessageDisplayProviderDescriptor(provider);
      let badge = host.querySelector(':scope > [data-kt4-message-display-provider="true"]');
      if (!descriptor) {
        if (badge instanceof HTMLElement) {
          badge.remove();
        }
        return null;
      }
      if (!(badge instanceof HTMLElement)) {
        badge = document.createElement('div');
        badge.dataset.kt4MessageDisplayProvider = 'true';
        badge.setAttribute('role', 'button');
        badge.tabIndex = 0;
        badge.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          void requestWhatsAppMessageDisplayProviderRetranslate(slot);
        });
        badge.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          void requestWhatsAppMessageDisplayProviderRetranslate(slot);
        });
        host.appendChild(badge);
      }
      badge.dataset.kt4ProviderKind = descriptor.kind;
      badge.dataset.kt4ProviderKey = descriptor.key;
      badge.title = '翻译通道：' + descriptor.title + '，点击重新翻译';
      badge.setAttribute('aria-label', '翻译通道：' + descriptor.title + '，点击重新翻译');
      const nextMarkup = buildWhatsAppMessageDisplayProviderBadgeMarkup(descriptor);
      if (badge.innerHTML !== nextMarkup) {
        badge.innerHTML = nextMarkup;
      }
      return badge;
    }

    async function requestWhatsAppMessageDisplayProviderRetranslate(slot) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      if (!bridge || typeof bridge.resolveMessageDisplayTranslations !== 'function') {
        return;
      }
      if (slot.dataset.kt4RetranslatePending === 'true') {
        return;
      }
      const root = slot.closest('[data-id], [data-testid="msg-container"], [data-testid="msg-in"], [data-testid="msg-out"]');
      if (!(root instanceof HTMLElement)) {
        return;
      }
      const sessionSnapshot = readConversationSnapshot();
      const payload = buildWhatsAppMessageDisplayPayload(root, sessionSnapshot);
      if (!payload || !normalizeText(payload.conversationId)) {
        return;
      }
      const fingerprint = buildWhatsAppMessageDisplayFingerprint(payload, 'zh-CN');
      const badge = slot.querySelector(':scope [data-kt4-message-display-provider="true"]');
      slot.dataset.kt4RetranslatePending = 'true';
      setWhatsAppMessageDisplayRetranslatePending(slot, true);
      if (badge instanceof HTMLElement) {
        badge.dataset.kt4RetranslatePending = 'true';
        badge.title = '重新翻译中…';
        badge.setAttribute('aria-label', '重新翻译中…');
      }
      try {
        const result = await bridge.resolveMessageDisplayTranslations({
          conversationId: payload.conversationId,
          targetLang: 'zh-CN',
          mode: 'translate',
          items: [{
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt,
            forceRefresh: true
          }]
        });
        applyWhatsAppMessageDisplayTranslationResults([{
          root,
          payload,
          fingerprint,
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt,
            forceRefresh: true
          }
        }], result);
      } catch (error) {
        renderWhatsAppMessageDisplayTranslationSlot(root, 'failed', '翻译失败', {
          fingerprint,
          requestedAt: Date.now(),
          reasonCode: 'request_failed',
          clientMessageId: payload.clientMessageId,
          targetLang: 'zh-CN',
          direction: payload.direction,
          provider: normalizeText(slot.dataset.kt4Provider || '') || undefined
        });
        messageDisplayTranslationState.lastError = error instanceof Error ? error.message : String(error);
      } finally {
        delete slot.dataset.kt4RetranslatePending;
        setWhatsAppMessageDisplayRetranslatePending(slot, false);
        if (badge instanceof HTMLElement) {
          delete badge.dataset.kt4RetranslatePending;
        }
      }
    }

    function resolveWhatsAppAIAvailabilityTitle(availability) {
      if (!availability) {
        return '检测 AI 服务中…';
      }
      if (availability.available) {
        return 'AI 上下文重翻，点击使用上下文重新翻译';
      }
      if (availability.reasonCode === 'service_not_deployed') {
        return 'AI 服务未部署';
      }
      if (availability.reasonCode === 'placeholder_response') {
        return 'AI 服务仍是占位实现，暂不可用';
      }
      if (availability.reasonCode === 'timeout') {
        return 'AI 服务超时';
      }
      if (availability.reasonCode === 'network_error') {
        return 'AI 服务不可用';
      }
      if (availability.reasonCode === 'gateway_not_configured') {
        return 'AI 网关未配置';
      }
      return 'AI 上下文重翻不可用';
    }

    function getWhatsAppAIMessageDisplayRetranslateAvailability(force) {
      if (
        force &&
        !aiMessageDisplayRetranslateAvailabilityPromise &&
        bridge &&
        typeof bridge.requestAIMessageDisplayRetranslateAvailability === 'function'
      ) {
        aiMessageDisplayRetranslateAvailability = null;
      }
      if (
        !aiMessageDisplayRetranslateAvailability &&
        !aiMessageDisplayRetranslateAvailabilityPromise &&
        bridge &&
        typeof bridge.requestAIMessageDisplayRetranslateAvailability === 'function'
      ) {
        aiMessageDisplayRetranslateAvailabilityPromise = bridge.requestAIMessageDisplayRetranslateAvailability({
          force: force === true
        }).then((result) => {
          aiMessageDisplayRetranslateAvailability = result || {
            available: false,
            reasonCode: 'unknown',
            checkedAt: new Date().toISOString()
          };
          return aiMessageDisplayRetranslateAvailability;
        }).catch(() => {
          aiMessageDisplayRetranslateAvailability = {
            available: false,
            reasonCode: 'network_error',
            checkedAt: new Date().toISOString()
          };
          return aiMessageDisplayRetranslateAvailability;
        }).finally(() => {
          aiMessageDisplayRetranslateAvailabilityPromise = null;
          scheduleWhatsAppMessageDisplayTranslationOverlay(0, 'ai_availability_refresh');
        });
      }
      return aiMessageDisplayRetranslateAvailability;
    }

    async function resolveWhatsAppAIAvailabilityForAction() {
      const availability = getWhatsAppAIMessageDisplayRetranslateAvailability(true);
      if (availability) {
        return availability;
      }
      if (aiMessageDisplayRetranslateAvailabilityPromise) {
        return await aiMessageDisplayRetranslateAvailabilityPromise.catch(() => aiMessageDisplayRetranslateAvailability);
      }
      return aiMessageDisplayRetranslateAvailability;
    }

    function resolveWhatsAppAIRetranslateFailureText(error) {
      const message = normalizeText(error instanceof Error ? error.message : String(error || ''));
      if (!message) {
        return 'AI 重翻失败';
      }
      if (message.includes('runtime_controller_not_found')) {
        return '运行时桥接不可用';
      }
      if (message.includes('gateway_not_configured')) {
        return 'AI 网关未配置';
      }
      if (message.includes('translation_ai_context_timeout') || message.includes('translation_gateway_upstream_timeout') || message.includes('timeout')) {
        return 'AI 服务超时';
      }
      if (message.includes('translation_ai_context_unavailable') || message.includes('translation_gateway_upstream_unavailable')) {
        return 'AI 服务不可用';
      }
      if (message.includes('translation_ai_context_placeholder_response')) {
        return 'AI 服务仍是占位实现';
      }
      return 'AI 重翻失败';
    }

    function resolveWhatsAppMessageDisplayFailureText(item) {
      const reason = normalizeText(
        (item && (item.reasonCode || item.errorCode || item.message || item.errorMessage)) || ''
      );
      const provider = normalizeText(item && item.provider);
      if (
        provider === 'ai-context' ||
        reason.includes('translation_ai_context') ||
        reason.includes('placeholder_response')
      ) {
        return resolveWhatsAppAIRetranslateFailureText(reason);
      }
      return '翻译失败';
    }

    function setWhatsAppMessageDisplayRetranslatePending(slot, pending) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const textNode = slot.querySelector(':scope [data-kt4-message-display-text="true"], :scope [data-kt4-message-display-text="true"]');
      if (!(textNode instanceof HTMLElement)) {
        return;
      }
      if (pending) {
        writeWhatsAppCompatDatasetValue(slot, 'kt4RetranslatePending', 'kt4RetranslatePending', 'true');
        writeWhatsAppCompatDatasetValue(slot, 'kt4State', 'kt4State', 'retranslate-pending');
        const currentText = normalizeText(textNode.textContent);
        if (currentText && !readWhatsAppCompatDatasetValue(slot, 'kt4RetranslateOriginalText', 'kt4RetranslateOriginalText')) {
          writeWhatsAppCompatDatasetValue(slot, 'kt4RetranslateOriginalText', 'kt4RetranslateOriginalText', currentText);
        }
        textNode.textContent = 'AI 正在重新翻译…';
        return;
      }
      const originalText = normalizeText(
        readWhatsAppCompatDatasetValue(slot, 'kt4RetranslateOriginalText', 'kt4RetranslateOriginalText')
      );
      if (originalText && normalizeText(textNode.textContent) === 'AI 正在重新翻译…') {
        textNode.textContent = originalText;
      }
      writeWhatsAppCompatDatasetValue(slot, 'kt4RetranslatePending', 'kt4RetranslatePending', '');
      writeWhatsAppCompatDatasetValue(slot, 'kt4RetranslateOriginalText', 'kt4RetranslateOriginalText', '');
      if (readWhatsAppCompatDatasetValue(slot, 'kt4State', 'kt4State') === 'retranslate-pending') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4State', 'kt4State', '');
      }
    }

    function showWhatsAppMessageDisplayActionNotice(slot, message) {
      const text = normalizeText(message) || 'AI 上下文重翻不可用';
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const host = slot.querySelector(':scope > [data-kt4-message-display-host="true"], :scope > [data-kt4-message-display-host="true"]');
      if (!(host instanceof HTMLElement)) {
        return;
      }
      let notice = host.querySelector(':scope > [data-kt4-message-display-notice="true"]');
      if (!(notice instanceof HTMLElement)) {
        notice = document.createElement('div');
        notice.dataset.kt4MessageDisplayNotice = 'true';
        notice.setAttribute('role', 'status');
        notice.setAttribute('aria-live', 'polite');
        host.appendChild(notice);
      }
      notice.textContent = text;
      notice.dataset.kt4Visible = 'true';
      if (notice.__kt4NoticeTimer) {
        window.clearTimeout(notice.__kt4NoticeTimer);
      }
      notice.__kt4NoticeTimer = window.setTimeout(() => {
        if (notice instanceof HTMLElement) {
          delete notice.dataset.kt4Visible;
        }
      }, 1800);
    }

    function buildWhatsAppMessageDisplayPayload(root, sessionSnapshot) {
      if (!(root instanceof HTMLElement)) {
        return null;
      }
      const text = readMessageText(root);
      if (!text) {
        return null;
      }
      const direction = readMessageDirection(root);
      const rawMessageId = normalizeText(
        root.getAttribute('data-id') ||
          root.dataset.id ||
          root.getAttribute('data-testid') ||
          ''
      );
      const payload = {
        conversationId: normalizeText(sessionSnapshot && sessionSnapshot.conversationId),
        messageId:
          rawMessageId ||
          [
            normalizeText(sessionSnapshot && sessionSnapshot.conversationId),
            direction,
            normalizeText(root.getAttribute('data-pre-plain-text') || ''),
            text.slice(0, 96)
          ].join('|'),
        direction,
        text,
        sentAt: readWhatsAppMessageSentAt(root) || now()
      };
      const existingSlot = findWhatsAppMessageDisplaySlot(root);
      const pendingEcho = direction === 'outgoing' ? resolvePendingOutgoingSentEcho(payload, {
        allowUnconfirmedDirection: true,
        consume: false
      }) : null;
      if (pendingEcho) {
        applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, text);
      } else if (existingSlot instanceof HTMLElement) {
        const existingClientMessageId = readWhatsAppCompatDatasetValue(
          existingSlot,
          'kt4ClientMessageId',
          'kt4ClientMessageId'
        );
        if (existingClientMessageId) {
          payload.clientMessageId = existingClientMessageId;
        }
      }
      return payload;
    }

    async function requestWhatsAppMessageDisplayRetranslate(slot) {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      if (!bridge || typeof bridge.requestAIMessageDisplayRetranslate !== 'function') {
        showWhatsAppMessageDisplayActionNotice(slot, '运行时桥接不可用');
        return;
      }
      if (readWhatsAppCompatDatasetValue(slot, 'kt4RetranslatePending', 'kt4RetranslatePending') === 'true') {
        showWhatsAppMessageDisplayActionNotice(slot, '正在重新翻译…');
        return;
      }
      const badge = ensureWhatsAppMessageDisplayAIBadge(slot, true);
      setWhatsAppMessageDisplayRetranslatePending(slot, true);
      showWhatsAppMessageDisplayActionNotice(slot, 'AI 正在重新翻译…');
      if (badge instanceof HTMLElement) {
        badge.dataset.kt4RetranslatePending = 'true';
        badge.title = 'AI 正在重新翻译…';
        badge.setAttribute('aria-label', 'AI 正在重新翻译…');
      }
      let root = null;
      let payload = null;
      let fingerprint = '';
      try {
        root = slot.closest('[data-id], [data-testid="msg-container"], [data-testid="msg-in"], [data-testid="msg-out"]');
        if (!(root instanceof HTMLElement)) {
          showWhatsAppMessageDisplayActionNotice(slot, '当前消息暂不可重翻');
          return;
        }
        const sessionSnapshot = readConversationSnapshot();
        payload = buildWhatsAppMessageDisplayPayload(root, sessionSnapshot);
        if (!payload || !normalizeText(payload.conversationId)) {
          showWhatsAppMessageDisplayActionNotice(slot, '当前会话暂不可重翻');
          return;
        }
        const availability = await resolveWhatsAppAIAvailabilityForAction();
        if (availability && availability.available === false) {
          showWhatsAppMessageDisplayActionNotice(slot, resolveWhatsAppAIAvailabilityTitle(availability));
          return;
        }
        fingerprint = buildWhatsAppMessageDisplayFingerprint(payload, 'zh-CN');
        const result = await bridge.requestAIMessageDisplayRetranslate({
          conversationId: payload.conversationId,
          targetLang: 'zh-CN',
          mode: 'translate_with_context',
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt
          }
        });
        const currentProvider = normalizeText(
          readWhatsAppCompatDatasetValue(slot, 'kt4Provider', 'kt4Provider') || ''
        ) || undefined;
        const normalizedItems = Array.isArray(result && result.items)
          ? result.items.map((item) => {
              if (!item) {
                return item;
              }
              if (item.status === 'ready') {
                return {
                  ...item,
                  provider: 'ai-context',
                  reasonCode: item.reasonCode || 'ai_message_display_retranslated'
                };
              }
              if (item.status === 'failed') {
                return {
                  ...item,
                  provider: currentProvider || item.provider
                };
              }
              return item;
            })
          : result && result.items;
        const hasAIReadyResult = Array.isArray(normalizedItems)
          ? normalizedItems.some((item) => item && item.status === 'ready')
          : false;
        applyWhatsAppMessageDisplayTranslationResults([{
          root,
          payload,
          fingerprint,
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: payload.text,
            sentAt: payload.sentAt,
            forceRefresh: true
          }
        }], {
          ...result,
          items: normalizedItems
        });
        if (hasAIReadyResult) {
          showWhatsAppMessageDisplayActionNotice(slot, 'AI 重翻完成');
        }
      } catch (error) {
        if (root instanceof HTMLElement && payload && fingerprint) {
          renderWhatsAppMessageDisplayTranslationSlot(root, 'failed', resolveWhatsAppAIRetranslateFailureText(error), {
            fingerprint,
            requestedAt: Date.now(),
            reasonCode: 'request_failed',
            clientMessageId: payload.clientMessageId,
            targetLang: 'zh-CN',
            direction: payload.direction,
            provider: normalizeText(readWhatsAppCompatDatasetValue(slot, 'kt4Provider', 'kt4Provider') || '') || undefined
          });
        }
        messageDisplayTranslationState.lastError = error instanceof Error ? error.message : String(error);
      } finally {
        writeWhatsAppCompatDatasetValue(slot, 'kt4RetranslatePending', 'kt4RetranslatePending', '');
        setWhatsAppMessageDisplayRetranslatePending(slot, false);
        if (badge instanceof HTMLElement) {
          delete badge.dataset.kt4RetranslatePending;
        }
      }
    }

    function ensureWhatsAppMessageDisplayAIBadge(slot, visible) {
      if (!(slot instanceof HTMLElement)) {
        return null;
      }
      const host = slot.querySelector(':scope > [data-kt4-message-display-host="true"], :scope > [data-kt4-message-display-host="true"]');
      if (!(host instanceof HTMLElement)) {
        return null;
      }
      let badge = host.querySelector(':scope > [data-kt4-message-display-ai-action="true"], :scope > [data-kt4-message-display-ai-action="true"]');
      if (!visible) {
        if (badge instanceof HTMLElement) {
          badge.remove();
        }
        return null;
      }
      if (!(badge instanceof HTMLElement)) {
        badge = document.createElement('div');
        setWhatsAppDatasetValue(badge, 'kt4MessageDisplayAiAction', 'true');
        badge.setAttribute('role', 'button');
        badge.tabIndex = 0;
        badge.style.display = 'inline-flex';
        badge.style.alignItems = 'center';
        badge.style.justifyContent = 'center';
        badge.style.width = '22px';
        badge.style.height = '22px';
        badge.style.borderRadius = '6px';
        badge.style.background = 'rgba(255, 255, 255, 0.18)';
        badge.style.color = 'rgba(255, 255, 255, 0.96)';
        badge.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          void requestWhatsAppMessageDisplayRetranslate(slot);
        });
        badge.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          void requestWhatsAppMessageDisplayRetranslate(slot);
        });
        host.appendChild(badge);
      }
      const availability = getWhatsAppAIMessageDisplayRetranslateAvailability();
      const serviceUnavailable = availability ? availability.available === false : false;
      if (serviceUnavailable) {
        badge.dataset.kt4Disabled = 'true';
        badge.tabIndex = 0;
        const title = resolveWhatsAppAIAvailabilityTitle(availability);
        badge.title = title;
        badge.setAttribute('aria-label', title);
      } else {
        delete badge.dataset.kt4Disabled;
        badge.tabIndex = 0;
        badge.title = 'AI 上下文重翻，点击使用上下文重新翻译';
        badge.setAttribute('aria-label', 'AI 上下文重翻，点击使用上下文重新翻译');
      }
      const nextMarkup = buildWhatsAppMessageDisplayAIBadgeMarkup();
      if (badge.innerHTML !== nextMarkup) {
        badge.innerHTML = nextMarkup;
      }
      return badge;
    }

    function ensureWhatsAppMessageDisplayTranslationSlot(root) {
      if (!(root instanceof HTMLElement)) {
        return null;
      }
      const nativeBlock = findWhatsAppNativeMessageTextBlock(root);
      if (!(nativeBlock instanceof HTMLElement) || !(nativeBlock.parentElement instanceof HTMLElement)) {
        return null;
      }
      let slot = findWhatsAppMessageDisplaySlot(root);
      if (!(slot instanceof HTMLElement)) {
        slot = nativeBlock.cloneNode(false);
        if (!(slot instanceof HTMLElement)) {
          return null;
        }
        slot.classList.add('kt4-whatsapp-message-display-translation');
        setWhatsAppDatasetValue(slot, 'kt4Owned', 'true');
        setWhatsAppDatasetValue(slot, 'kt4Owned', 'true');
        setWhatsAppDatasetValue(slot, 'kt4MessageDisplayTranslation', 'true');
        setWhatsAppDatasetValue(slot, 'kt4MessageDisplayTranslation', 'true');
        slot.setAttribute('aria-live', 'polite');
      }

      const scope = nativeBlock.parentElement;
      Array.from(
        scope.querySelectorAll(
          '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"], ' +
            '.kt4-whatsapp-message-display-translation[data-kt4-message-display-translation="true"]'
        )
      ).forEach((candidate) => {
        if (candidate instanceof HTMLElement && candidate !== slot) {
          candidate.remove();
        }
      });

      ensureWhatsAppMessageDisplayTextNode(slot, nativeBlock);
      if (slot.parentElement !== scope) {
        nativeBlock.insertAdjacentElement('afterend', slot);
      } else if (slot.previousElementSibling !== nativeBlock) {
        nativeBlock.insertAdjacentElement('afterend', slot);
      }
      return slot;
    }

    function removeWhatsAppMessageDisplayTranslationSlot(root, reasonCode) {
      const slot = findWhatsAppMessageDisplaySlot(root);
      if (slot instanceof HTMLElement) {
        slot.remove();
        if (reasonCode === 'empty_ready') {
          messageDisplayTranslationState.emptyReadySuppressedCount =
            (messageDisplayTranslationState.emptyReadySuppressedCount || 0) + 1;
        } else if (reasonCode === 'skipped') {
          messageDisplayTranslationState.skippedRemovedCount =
            (messageDisplayTranslationState.skippedRemovedCount || 0) + 1;
        }
        updateWhatsAppMessageDisplayTranslationDiagnostics();
      }
    }

    function renderWhatsAppMessageDisplayTranslationSlot(root, state, text, metadata) {
      if (!(root instanceof HTMLElement)) {
        return;
      }
      const nextState = state || 'ready';
      const displayText = normalizeWhatsAppMessageDisplayText(text);
      const reasonCode = metadata && typeof metadata.reasonCode === 'string' ? metadata.reasonCode : '';
      const fingerprint = metadata && typeof metadata.fingerprint === 'string' ? metadata.fingerprint : '';
      if (nextState === 'ready' && !hasEffectiveWhatsAppMessageDisplayText(displayText)) {
        rememberWhatsAppMessageDisplayTranslationSuppressed(fingerprint, 'no_effective_translation', Date.now());
        removeWhatsAppMessageDisplayTranslationSlot(root, 'empty_ready');
        updateWhatsAppMessageDisplayTranslationDiagnostics();
        return;
      }
      if (nextState === 'skipped') {
        if (reasonCode !== 'stale_fingerprint') {
          rememberWhatsAppMessageDisplayTranslationSuppressed(fingerprint, reasonCode || 'skipped', Date.now());
        }
        removeWhatsAppMessageDisplayTranslationSlot(root, 'skipped');
        return;
      }
      if (nextState === 'pending' && !hasEffectiveWhatsAppMessageDisplayText(displayText)) {
        removeWhatsAppMessageDisplayTranslationSlot(root, 'pending_empty');
        return;
      }
      if (nextState === 'pending') {
        let slot = findWhatsAppMessageDisplaySlot(root);
        if (slot instanceof HTMLElement && slot.dataset.kt4DisplayFingerprint !== (metadata && metadata.fingerprint)) {
          slot.remove();
          slot = null;
        }
        if (!(slot instanceof HTMLElement)) {
          slot = ensureWhatsAppMessageDisplayTranslationSlot(root);
        }
        if (slot instanceof HTMLElement) {
          writeWhatsAppCompatDatasetValue(slot, 'kt4State', 'kt4State', 'pending');
          if (metadata && (metadata.direction === 'incoming' || metadata.direction === 'outgoing')) {
            writeWhatsAppCompatDatasetValue(slot, 'kt4Direction', 'kt4Direction', metadata.direction);
          }
          if (metadata && typeof metadata.fingerprint === 'string') {
            writeWhatsAppCompatDatasetValue(slot, 'kt4DisplayFingerprint', 'kt4DisplayFingerprint', metadata.fingerprint);
          }
          if (metadata && typeof metadata.requestedAt === 'number') {
            writeWhatsAppCompatDatasetValue(slot, 'kt4RequestedAt', 'kt4RequestedAt', String(metadata.requestedAt));
          }
          if (metadata && typeof metadata.reasonCode === 'string') {
            writeWhatsAppCompatDatasetValue(slot, 'kt4ReasonCode', 'kt4ReasonCode', metadata.reasonCode);
          }
          if (metadata && typeof metadata.targetLang === 'string' && metadata.targetLang) {
            writeWhatsAppCompatDatasetValue(slot, 'kt4TargetLang', 'kt4TargetLang', metadata.targetLang);
          }
          const textNode = ensureWhatsAppMessageDisplayTextNode(slot, findWhatsAppNativeMessageTextBlock(root));
          if (textNode instanceof HTMLElement) {
            textNode.textContent = displayText;
          }
          slot.hidden = false;
          slot.style.removeProperty('display');
          updateWhatsAppMessageDisplayTranslationDiagnostics();
        }
        return;
      }
      const slot = ensureWhatsAppMessageDisplayTranslationSlot(root);
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      slot.hidden = false;
      slot.style.removeProperty('display');
      const textNode = ensureWhatsAppMessageDisplayTextNode(slot, findWhatsAppNativeMessageTextBlock(root));
      if (!(textNode instanceof HTMLElement)) {
        return;
      }
      writeWhatsAppCompatDatasetValue(slot, 'kt4State', 'kt4State', nextState);
      if (metadata && (metadata.direction === 'incoming' || metadata.direction === 'outgoing')) {
        writeWhatsAppCompatDatasetValue(slot, 'kt4Direction', 'kt4Direction', metadata.direction);
      }
      if (metadata && typeof metadata.fingerprint === 'string') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4DisplayFingerprint', 'kt4DisplayFingerprint', metadata.fingerprint);
      }
      if (metadata && typeof metadata.requestedAt === 'number') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4RequestedAt', 'kt4RequestedAt', String(metadata.requestedAt));
      }
      if (metadata && typeof metadata.reasonCode === 'string') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4ReasonCode', 'kt4ReasonCode', metadata.reasonCode);
      } else {
        writeWhatsAppCompatDatasetValue(slot, 'kt4ReasonCode', 'kt4ReasonCode', '');
      }
      if (metadata && typeof metadata.clientMessageId === 'string' && metadata.clientMessageId) {
        writeWhatsAppCompatDatasetValue(slot, 'kt4ClientMessageId', 'kt4ClientMessageId', metadata.clientMessageId);
      } else if (nextState !== 'ready' && nextState !== 'pending') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4ClientMessageId', 'kt4ClientMessageId', '');
      }
      if (metadata && typeof metadata.provider === 'string' && metadata.provider) {
        writeWhatsAppCompatDatasetValue(slot, 'kt4Provider', 'kt4Provider', metadata.provider);
      } else if (nextState !== 'ready') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4Provider', 'kt4Provider', '');
      }
      if (metadata && typeof metadata.translationId === 'string' && metadata.translationId) {
        writeWhatsAppCompatDatasetValue(slot, 'kt4TranslationId', 'kt4TranslationId', metadata.translationId);
      } else if (nextState !== 'ready') {
        writeWhatsAppCompatDatasetValue(slot, 'kt4TranslationId', 'kt4TranslationId', '');
      }
      if (metadata && typeof metadata.targetLang === 'string' && metadata.targetLang) {
        writeWhatsAppCompatDatasetValue(slot, 'kt4TargetLang', 'kt4TargetLang', metadata.targetLang);
      }
      textNode.textContent = displayText;
      const providerForBadge = readWhatsAppCompatDatasetValue(slot, 'kt4Provider', 'kt4Provider') || '';
      ensureWhatsAppMessageDisplayProviderBadge(slot, providerForBadge);
      ensureWhatsAppMessageDisplayAIBadge(slot, true);
      updateWhatsAppMessageDisplayTranslationDiagnostics();
    }

    function shouldRequestWhatsAppMessageDisplayTranslation(root, fingerprint, nowMs) {
      if (isWhatsAppMessageDisplayTranslationSuppressed(fingerprint, nowMs)) {
        return false;
      }
      const slot = findWhatsAppMessageDisplaySlot(root);
      if (!(slot instanceof HTMLElement)) {
        return true;
      }
      const currentFingerprint = readWhatsAppCompatDatasetValue(slot, 'kt4DisplayFingerprint', 'kt4DisplayFingerprint');
      const currentState = readWhatsAppCompatDatasetValue(slot, 'kt4State', 'kt4State');
      if (currentFingerprint !== fingerprint) {
        return true;
      }
      if (currentState === 'ready' || currentState === 'skipped') {
        return false;
      }
      const requestedAt = Number.parseInt(
        readWhatsAppCompatDatasetValue(slot, 'kt4RequestedAt', 'kt4RequestedAt') || '0',
        10
      );
      const elapsed = Number.isFinite(requestedAt) ? nowMs - requestedAt : Number.POSITIVE_INFINITY;
      if (currentState === 'pending' && elapsed < 1200) {
        return false;
      }
      if (currentState === 'failed' && elapsed < 10000) {
        return false;
      }
      return true;
    }

    function resolveWhatsAppMessageDisplayConversationKey(sessionSnapshot) {
      return normalizeText(sessionSnapshot && sessionSnapshot.conversationId) || '';
    }

    function markWhatsAppMessageDisplayConversationOpenReuse(sessionSnapshot, options) {
      const conversationKey = resolveWhatsAppMessageDisplayConversationKey(sessionSnapshot);
      if (!conversationKey || messageDisplayTranslationState.conversationKey === conversationKey) {
        return conversationKey;
      }
      messageDisplayTranslationState.conversationKey = conversationKey;
      messageDisplayTranslationState.conversationOpenReuseTriggerCount =
        (messageDisplayTranslationState.conversationOpenReuseTriggerCount || 0) + 1;
      messageDisplayTranslationState.lastConversationOpenReuseAt = new Date().toISOString();
      messageDisplayTranslationState.lastConversationOpenReuseKey = conversationKey;
      messageDisplayTranslationState.lastTriggerReason = 'conversation_open_reuse';
      messageDisplayTranslationState.lastConversationOpenReuseCandidateCount = 0;
      if (!(options && options.skipSchedule)) {
        scheduleWhatsAppMessageDisplayTranslationOverlay(120, 'conversation_open_reuse');
      }
      return conversationKey;
    }

    function collectWhatsAppMessageDisplayTranslationCandidates(sessionSnapshot) {
      const targetLang = 'zh-CN';
      const nowMs = Date.now();
      const records = [];
      const seen = new Set();
      for (const root of collectMessageRoots()) {
        if (!(root instanceof HTMLElement) || !isMessageRootNearViewport(root)) {
          continue;
        }
        const text = readMessageText(root);
        if (!text) {
          removeWhatsAppMessageDisplayTranslationSlot(root);
          continue;
        }
        const direction = readMessageDirection(root);
        const rawMessageId = normalizeText(
          root.getAttribute('data-id') ||
            root.dataset.id ||
            root.getAttribute('data-testid') ||
            ''
        );
        const messageId =
          rawMessageId ||
          [
            normalizeText(sessionSnapshot && sessionSnapshot.conversationId),
            direction,
            normalizeText(root.getAttribute('data-pre-plain-text') || ''),
            text.slice(0, 96)
          ].join('|');
        const payload = {
          conversationId: normalizeText(sessionSnapshot && sessionSnapshot.conversationId),
          messageId,
          direction,
          text,
          sentAt: readWhatsAppMessageSentAt(root) || now()
        };
        const existingSlot = findWhatsAppMessageDisplaySlot(root);
        const pendingEcho = direction === 'outgoing' ? resolvePendingOutgoingSentEcho(payload, {
          allowUnconfirmedDirection: true,
          consume: false
        }) : null;
        if (pendingEcho) {
          applyPendingOutgoingSentEchoToPayload(payload, pendingEcho, text);
        } else if (existingSlot instanceof HTMLElement) {
          const existingClientMessageId = readWhatsAppCompatDatasetValue(
            existingSlot,
            'kt4ClientMessageId',
            'kt4ClientMessageId'
          );
          if (existingClientMessageId) {
            payload.clientMessageId = existingClientMessageId;
          }
        }
        const key = buildWhatsAppMessageDisplayResultKey(payload.messageId, payload.clientMessageId);
        if (!key || seen.has(key)) {
          continue;
        }
        seen.add(key);
        const fingerprint = buildWhatsAppMessageDisplayFingerprint(payload, targetLang);
        if (isWhatsAppMessageDisplayTranslationSuppressed(fingerprint, nowMs)) {
          continue;
        }
        if (shouldSkipWhatsAppMessageDisplayTranslationForText(text, targetLang, payload.detectedSourceLang || payload.sourceLang)) {
          renderWhatsAppMessageDisplayTranslationSlot(root, 'skipped', '', {
            fingerprint,
            requestedAt: nowMs,
            targetLang,
            reasonCode: 'same_language_or_same_text',
            direction
          });
          continue;
        }
        if (!shouldRequestWhatsAppMessageDisplayTranslation(root, fingerprint, nowMs)) {
          continue;
        }
        records.push({
          root,
          payload,
          fingerprint,
          item: {
            messageId: payload.messageId,
            clientMessageId: payload.clientMessageId,
            direction: payload.direction,
            observedText: text,
            sentAt: payload.sentAt
          }
        });
      }
      return records;
    }

    function applyWhatsAppMessageDisplayTranslationResults(records, result) {
      const recordsByKey = new Map();
      for (const record of records) {
        const primaryKey = buildWhatsAppMessageDisplayResultKey(record.item.messageId, record.item.clientMessageId);
        if (primaryKey !== '|') {
          recordsByKey.set(primaryKey, record);
        }
        const messageKey = buildWhatsAppMessageDisplayResultKey(record.item.messageId, '');
        if (messageKey !== '|') {
          recordsByKey.set(messageKey, record);
        }
        const clientKey = buildWhatsAppMessageDisplayResultKey('', record.item.clientMessageId);
        if (clientKey !== '|') {
          recordsByKey.set(clientKey, record);
        }
      }

      let readyCount = 0;
      let pendingCount = 0;
      let failedCount = 0;
      let skippedCount = 0;
      const items = result && Array.isArray(result.items) ? result.items : [];
      for (const item of items) {
        const record =
          recordsByKey.get(buildWhatsAppMessageDisplayResultKey(item.messageId, item.clientMessageId)) ||
          recordsByKey.get(buildWhatsAppMessageDisplayResultKey(item.messageId, '')) ||
          recordsByKey.get(buildWhatsAppMessageDisplayResultKey('', item.clientMessageId));
        if (!record) {
          continue;
        }
        if (item.status === 'ready') {
          const displayText = normalizeWhatsAppMessageDisplayText(item.displayText);
          if (!displayText) {
            renderWhatsAppMessageDisplayTranslationSlot(record.root, 'skipped', '', {
              fingerprint: record.fingerprint,
              requestedAt: Date.now(),
              reasonCode: item.reasonCode || 'no_effective_translation',
              clientMessageId: record.payload.clientMessageId,
              targetLang: item.targetLang,
              direction: record.payload.direction
            });
            skippedCount += 1;
            continue;
          }
          renderWhatsAppMessageDisplayTranslationSlot(record.root, 'ready', displayText, {
            fingerprint: record.fingerprint,
            reasonCode: item.reasonCode || 'ready',
            clientMessageId: record.payload.clientMessageId,
            provider: item.provider,
            targetLang: item.targetLang,
            translationId: item.translationId,
            direction: record.payload.direction
          });
          readyCount += 1;
          continue;
        }
        if (item.status === 'failed') {
          renderWhatsAppMessageDisplayTranslationSlot(record.root, 'failed', resolveWhatsAppMessageDisplayFailureText(item), {
            fingerprint: record.fingerprint,
            requestedAt: Date.now(),
            reasonCode: item.reasonCode || 'failed',
            clientMessageId: record.payload.clientMessageId,
            provider: item.provider,
            targetLang: item.targetLang,
            direction: record.payload.direction
          });
          failedCount += 1;
          continue;
        }
        if (item.status === 'skipped') {
          renderWhatsAppMessageDisplayTranslationSlot(record.root, 'skipped', '', {
            fingerprint: record.fingerprint,
            requestedAt: Date.now(),
            reasonCode: item.reasonCode || 'skipped',
            clientMessageId: record.payload.clientMessageId,
            targetLang: item.targetLang,
            direction: record.payload.direction
          });
          skippedCount += 1;
          continue;
        }
        renderWhatsAppMessageDisplayTranslationSlot(record.root, 'pending', '', {
          fingerprint: record.fingerprint,
          requestedAt: Date.now(),
          reasonCode: item.reasonCode || 'pending',
          clientMessageId: record.payload.clientMessageId,
          provider: item.provider,
          targetLang: item.targetLang,
          direction: record.payload.direction
        });
        pendingCount += 1;
      }

      messageDisplayTranslationState.readyCount = readyCount;
      messageDisplayTranslationState.pendingCount = pendingCount;
      messageDisplayTranslationState.failedCount = failedCount;
      messageDisplayTranslationState.skippedCount = skippedCount;
      messageDisplayTranslationState.lastResolvedAt = new Date().toISOString();
      updateWhatsAppMessageDisplayTranslationDiagnostics();
      if (pendingCount > 0) {
        scheduleWhatsAppMessageDisplayTranslationOverlay(1400, 'pending_retry');
      }
    }

    async function refreshWhatsAppMessageDisplayTranslationOverlay() {
      messageDisplayTranslationState.scheduled = false;
      const triggerReason = messageDisplayTranslationState.nextTriggerReason || 'scheduled';
      messageDisplayTranslationState.nextTriggerReason = undefined;
      messageDisplayTranslationState.lastTriggerReason = triggerReason;
      if (!bridge || typeof bridge.resolveMessageDisplayTranslations !== 'function') {
        messageDisplayTranslationState.lastError = 'bridge.resolveMessageDisplayTranslations unavailable';
        return;
      }
      if (messageDisplayTranslationInFlight) {
        messageDisplayTranslationState.nextTriggerReason = triggerReason;
        messageDisplayTranslationRerunRequested = true;
        return;
      }

      const sessionSnapshot = readConversationSnapshot();
      markWhatsAppMessageDisplayConversationOpenReuse(sessionSnapshot, { skipSchedule: true });
      clearStaleWhatsAppMessageDisplaySlots();
      const records = collectWhatsAppMessageDisplayTranslationCandidates(sessionSnapshot);
      messageDisplayTranslationState.lastCandidateCount = records.length;
      if (triggerReason === 'conversation_open_reuse') {
        messageDisplayTranslationState.lastConversationOpenReuseCandidateCount = records.length;
      }
      if (!records.length) {
        return;
      }

      messageDisplayTranslationInFlight = true;
      messageDisplayTranslationState.requestCount = (messageDisplayTranslationState.requestCount || 0) + 1;
      messageDisplayTranslationState.lastRequestedAt = new Date().toISOString();
      messageDisplayTranslationState.lastError = undefined;
      try {
        const firstPayload = records[0].payload;
        const result = await bridge.resolveMessageDisplayTranslations({
          conversationId: firstPayload.conversationId,
          targetLang: 'zh-CN',
          mode: 'translate',
          items: records.map((record) => record.item)
        });
        messageDisplayTranslationState.cachedCount = result && result.summary
          ? result.summary.cachedCount || 0
          : 0;
        messageDisplayTranslationState.queuedCount = result && result.summary
          ? result.summary.queuedCount || 0
          : 0;
        applyWhatsAppMessageDisplayTranslationResults(records, result);
      } catch (error) {
        messageDisplayTranslationState.cachedCount = 0;
        messageDisplayTranslationState.queuedCount = 0;
        messageDisplayTranslationState.failedCount = records.length;
        messageDisplayTranslationState.lastError = error instanceof Error ? error.message : String(error);
        records.forEach((record) => {
          renderWhatsAppMessageDisplayTranslationSlot(record.root, 'failed', '翻译失败', {
            fingerprint: record.fingerprint,
            requestedAt: Date.now(),
            reasonCode: 'request_failed',
            targetLang: 'zh-CN',
            direction: record.payload.direction
          });
        });
      } finally {
        messageDisplayTranslationInFlight = false;
        if (messageDisplayTranslationRerunRequested) {
          messageDisplayTranslationRerunRequested = false;
          scheduleWhatsAppMessageDisplayTranslationOverlay(240, 'rerun');
        }
      }
    }

    function rememberWhatsAppMessageDisplayTranslationTrigger(triggerReason) {
      const reason = typeof triggerReason === 'string' && triggerReason.trim()
        ? triggerReason.trim()
        : 'scheduled';
      if (
        reason === 'conversation_open_reuse' ||
        !messageDisplayTranslationState.nextTriggerReason
      ) {
        messageDisplayTranslationState.nextTriggerReason = reason;
      }
    }

    function scheduleWhatsAppMessageDisplayTranslationOverlay(delayMs, triggerReason) {
      rememberWhatsAppMessageDisplayTranslationTrigger(triggerReason);
      if (messageDisplayTranslationState.scheduled) {
        return;
      }
      messageDisplayTranslationState.scheduled = true;
      const delay = typeof delayMs === 'number' && delayMs >= 0 ? delayMs : 180;
      window.setTimeout(() => {
        void refreshWhatsAppMessageDisplayTranslationOverlay();
      }, delay);
    }

    function scheduleWhatsAppMessageDisplayTranslationAfterObservation(payload) {
      if (!payload) {
        return;
      }
      messageDisplayTranslationState.realtimeTriggerCount =
        (messageDisplayTranslationState.realtimeTriggerCount || 0) + 1;
      messageDisplayTranslationState.lastRealtimeTriggerAt = new Date().toISOString();
      messageDisplayTranslationState.lastRealtimeTriggerMessageId = payload.messageId || undefined;
      messageDisplayTranslationState.lastRealtimeTriggerClientMessageId = payload.clientMessageId || undefined;
      messageDisplayTranslationState.lastRealtimeTriggerDirection = payload.direction || undefined;
      scheduleWhatsAppMessageDisplayTranslationOverlay(
        payload.direction === 'outgoing' && payload.clientMessageId ? 0 : 80,
        'realtime_observation'
      );
    }

    async function emitAuthState(reason) {
      const authState = resolveAuthState();
      const forceAccountSnapshot = /account_profile|identity|avatar|focus|visibility|bootstrap/.test(String(reason || ''));
      const account = authState === 'logged_in' ? readWhatsAppAccountSnapshot(forceAccountSnapshot) : undefined;
      if (authState === 'logged_in') {
        scheduleWhatsAppAccountProfileProbe(account);
        if (account && typeof account.unreadCount === 'number') {
          lastUnreadCountFingerprint = String(account.unreadCount);
        }
      } else {
        lastUnreadCountFingerprint = '';
      }
      const fingerprint = [
        authState,
        account && account.displayName ? account.displayName : '',
        account && account.businessName ? account.businessName : '',
        account && account.phone ? account.phone : '',
        account && account.avatarUrl ? account.avatarUrl : '',
        account && account.avatarInitials ? account.avatarInitials : '',
        account && account.avatarColor ? account.avatarColor : '',
        account && typeof account.unreadCount === 'number' ? String(account.unreadCount) : ''
      ].join('|');
      if (fingerprint === lastAuthFingerprint) {
        return authState;
      }
      lastAuthFingerprint = fingerprint;

      await emit('auth_state', {
        authState,
        account
      });
      return authState;
    }

    async function emitWhatsAppUnreadCountState(reason) {
      if (unreadCountProbeInFlight) {
        return;
      }
      unreadCountProbeInFlight = true;
      try {
        const authState = resolveAuthState();
        if (authState !== 'logged_in') {
          lastUnreadCountFingerprint = '';
          return;
        }
        const unreadCount = readWhatsAppPrimaryUnreadCount();
        const fingerprint = String(unreadCount);
        if (fingerprint === lastUnreadCountFingerprint) {
          return;
        }
        lastUnreadCountFingerprint = fingerprint;
        await emit('auth_state', {
          authState,
          account: {
            accountId: target.accountId,
            unreadCount
          }
        });
      } catch (error) {
        await bridge.log('warn', 'whatsapp unread count probe failed', {
          reason,
          error: error instanceof Error ? error.message : String(error)
        });
      } finally {
        unreadCountProbeInFlight = false;
      }
    }

    function scheduleWhatsAppUnreadCountProbe(reason) {
      if (unreadCountProbeScheduled) {
        return;
      }
      unreadCountProbeScheduled = true;
      window.setTimeout(() => {
        unreadCountProbeScheduled = false;
        void emitWhatsAppUnreadCountState(reason || 'unread_probe');
      }, 40);
    }

    async function emitSessionSnapshot() {
      const snapshot = readConversationSnapshot();
      const fingerprint = snapshot
        ? [snapshot.conversationId, snapshot.chatId, snapshot.title, snapshot.kind].join('|')
        : '';
      if (!snapshot || fingerprint === lastSessionFingerprint) {
        return snapshot;
      }
      lastSessionFingerprint = fingerprint;
      await emit('session_snapshot', snapshot);
      markWhatsAppMessageDisplayConversationOpenReuse(snapshot);
      return snapshot;
    }

    async function emitInputReady(composer) {
      const fingerprint = composer ? 'contenteditable:#main footer' : '';
      if (!(composer instanceof HTMLElement) || fingerprint === lastInputFingerprint) {
        return;
      }
      lastInputFingerprint = fingerprint;
      await emit('input_ready', {
        selector: '#main footer div[contenteditable="true"]',
        inputKind: 'contenteditable'
      });
    }

    async function observeMessages(snapshot) {
      if (!snapshot) {
        return;
      }
      const roots = collectMessageRoots();
      for (const root of roots) {
        const text = readMessageText(root);
        if (!text) {
          continue;
        }
        const direction = readMessageDirection(root);
        const rawMessageId = normalizeText(
          root.getAttribute('data-id') ||
            root.dataset.id ||
            root.getAttribute('data-testid') ||
            ''
        );
        const messageId =
          rawMessageId ||
          [
            snapshot.conversationId,
            direction,
            normalizeText(root.getAttribute('data-pre-plain-text') || ''),
            text.slice(0, 96)
          ].join('|');
        const seenKey = snapshot.conversationId + '|' + messageId;
        const deleted = isWhatsAppDeletedMessagePlaceholderText(text);
        if (deleted && deletedMessageKeys[seenKey]) {
          continue;
        }
        if (!deleted && seenMessageKeys[seenKey]) {
          continue;
        }
        const occurredAt = now();
        const payload = {
          conversationId: snapshot.conversationId,
          messageId,
          direction,
          text,
          html: readMessageHtml(root),
          senderId: direction === 'outgoing' ? target.accountId : undefined,
          sentAt: occurredAt,
          conversationTitle: snapshot.title,
          deleted,
          deletedAt: deleted ? occurredAt : undefined
        };
        if (!deleted) {
          const pendingEcho = resolvePendingOutgoingSentEcho(payload);
          if (pendingEcho) {
            applyPendingOutgoingSentEchoToPayload(payload, pendingEcho);
          }
        }
        if (deleted) {
          deletedMessageKeys[seenKey] = true;
        } else {
          seenMessageKeys[seenKey] = true;
        }
        await emit('message_observed', payload);
        if (!deleted) {
          scheduleWhatsAppMessageDisplayTranslationAfterObservation(payload);
        }
        await emit('checkpoint', {
          conversationId: snapshot.conversationId,
          messageId,
          clientMessageId: payload.clientMessageId,
          seq: checkpointSeq++
        });
      }
    }

    async function runProbe(reason) {
      try {
        const authState = await emitAuthState(reason);
        const snapshot = authState === 'logged_in' ? await emitSessionSnapshot() : null;
        const composer = authState === 'logged_in' ? findComposerElement() : null;
        if (authState === 'logged_in') {
          renderWhatsAppConversationEditButtons();
          scheduleWhatsAppConversationDecorationUpdate();
          markWhatsAppMessageDisplayConversationOpenReuse(snapshot);
          scheduleWhatsAppMessageDisplayTranslationOverlay(220, reason || 'probe');
        } else if (lastConversationEditFingerprint) {
          lastConversationEditFingerprint = '';
          clearAllWhatsAppConversationEditButtons();
        }
        if (authState !== 'logged_in') {
          clearAllWhatsAppMessageDisplaySlots();
          clearWhatsAppTranslationPreviewShell();
          messageDisplayTranslationState.conversationKey = '';
        }
        await emitInputReady(composer);
        if (composer instanceof HTMLElement) {
          bindOutgoingSendInterception(composer);
          refreshWhatsAppTranslationPreviewShell();
        } else {
          unbindOutgoingSendInterception();
          clearWhatsAppTranslationPreviewShell();
        }
        await observeMessages(snapshot);
      } catch (error) {
        await bridge.log('warn', 'whatsapp artifact runtime probe failed', {
          reason,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    function scheduleProbe(reason) {
      if (probeScheduled) {
        return;
      }
      probeScheduled = true;
      window.setTimeout(() => {
        probeScheduled = false;
        void runProbe(reason);
      }, 80);
    }

    function scheduleWhatsAppMutationProbe(reason) {
      const nowMs = Date.now();
      if (
        mutationProbeLastScheduledAt > 0 &&
        nowMs - mutationProbeLastScheduledAt >= 0 &&
        nowMs - mutationProbeLastScheduledAt < WHATSAPP_MUTATION_PROBE_MIN_INTERVAL_MS
      ) {
        return;
      }
      mutationProbeLastScheduledAt = nowMs;
      scheduleProbe(reason || 'mutation');
    }

    function isWhatsAppPrimaryUnreadMutationNode(node) {
      const element =
        node instanceof HTMLElement
          ? node
          : node && node.parentElement instanceof HTMLElement
            ? node.parentElement
            : null;
      if (!element || isKt4OwnedNode(element)) {
        return false;
      }
      const clickable = element.closest('button, [role="button"], [tabindex="0"]');
      if (!(clickable instanceof HTMLElement) || !isElementVisible(clickable)) {
        return false;
      }
      const rect = clickable.getBoundingClientRect();
      if (
        rect.left < -2 ||
        rect.top < -2 ||
        rect.left > Math.max(104, Math.min(168, window.innerWidth * 0.18)) ||
        rect.top > Math.max(168, window.innerHeight * 0.3) ||
        rect.width > 112 ||
        rect.height > 112
      ) {
        return false;
      }
      const descriptor = normalizeText(
        [
          clickable.getAttribute('aria-label') || '',
          clickable.getAttribute('title') || '',
          clickable.getAttribute('data-testid') || '',
          clickable.querySelector('[data-icon]')?.getAttribute('data-icon') || '',
          clickable.textContent || ''
        ].join(' ')
      ).toLowerCase();
      return /chat|chats|message|unread|聊天|消息|未读|未讀/.test(descriptor) ||
        typeof readWhatsAppUnreadCountFromElement(clickable) === 'number';
    }

    function isWhatsAppPrimaryUnreadMutationRecord(record) {
      if (isWhatsAppPrimaryUnreadMutationNode(record.target)) {
        return true;
      }
      if (record.addedNodes) {
        for (const node of record.addedNodes) {
          if (isWhatsAppPrimaryUnreadMutationNode(node)) {
            return true;
          }
        }
      }
      return false;
    }

    const observer = new MutationObserver((records) => {
      if (records.some(isWhatsAppPrimaryUnreadMutationRecord)) {
        scheduleWhatsAppUnreadCountProbe('unread_mutation');
      }
      if (records.some((record) => record.type !== 'characterData' && record.attributeName !== 'class')) {
        scheduleWhatsAppMutationProbe('mutation');
      }
    });

    if (document.documentElement) {
      observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['aria-selected', 'data-id', 'data-testid', 'title', 'data-icon', 'aria-label', 'class', 'data-count']
      });
    }

    if (!window.__kt4WhatsAppTranslationPreviewProviderMenuHandlersInstalled) {
      window.__kt4WhatsAppTranslationPreviewProviderMenuHandlersInstalled = true;
      window.addEventListener('mousedown', (event) => {
        const targetNode = event.target;
        if (
          targetNode instanceof Element &&
          targetNode.closest(
            '.kt4-whatsapp-translation-preview-provider-menu, .kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="provider"], .kt4-whatsapp-translation-preview-panel-provider[data-kt4-preview-role="panel-provider"], .kt4-whatsapp-translation-preview-overflow-menu, .kt4-whatsapp-translation-preview-overflow-trigger[data-kt4-preview-role="overflow-trigger"]'
          )
        ) {
          return;
        }
        closeAllWhatsAppTranslationPreviewProviderMenus();
        closeAllWhatsAppTranslationPreviewOverflowMenus();
      }, true);
    }

    if (!window.__kt4WhatsAppTranslationPreviewResizeHandlerInstalled) {
      window.__kt4WhatsAppTranslationPreviewResizeHandlerInstalled = true;
      window.addEventListener('resize', () => {
        scheduleWhatsAppTranslationPreviewRender(0);
      });
    }

    if (!window.__kt4WhatsAppAccountIdentityRefreshHandlersInstalled) {
      window.__kt4WhatsAppAccountIdentityRefreshHandlersInstalled = true;
      window.addEventListener('focus', () => {
        scheduleProbe('window_focus_identity_refresh');
      });
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
          scheduleProbe('visibility_identity_refresh');
        }
      });
    }

    window.setInterval(() => {
      scheduleProbe('interval');
    }, 3000);

    window.setInterval(() => {
      scheduleWhatsAppUnreadCountProbe('unread_interval');
    }, 1000);

    scheduleProbe('bootstrap');
    scheduleWhatsAppUnreadCountProbe('unread_bootstrap');
    await bridge.log('info', 'whatsapp artifact runtime bootstrapped', {
      pluginId: args.plugin && args.plugin.pluginId,
      viewId: target.viewId,
      accountId: target.accountId
    });
  }
});
`;

const whatsappAdapterStyles = String.raw`
.kt4-whatsapp-page-runtime {
  display: contents;
}

.kt4-whatsapp-message-display-translation {
  display: block !important;
  margin: 0 !important;
  padding: 0 !important;
  color: rgba(255, 255, 255, 0.98) !important;
  pointer-events: none;
  user-select: none;
  box-sizing: border-box !important;
  background: transparent !important;
  overflow: visible !important;
}

.kt4-whatsapp-message-display-translation[hidden],
.kt4-whatsapp-message-display-translation[data-kt4-state="skipped"] {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  min-width: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  overflow: hidden !important;
}

.kt4-whatsapp-message-display-translation[hidden] > [data-kt4-message-display-host="true"],
.kt4-whatsapp-message-display-translation[data-kt4-state="skipped"] > [data-kt4-message-display-host="true"] {
  display: none !important;
  background: transparent !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-state="failed"] {
  opacity: 0.84;
}

.kt4-whatsapp-message-display-translation > [data-kt4-message-display-host="true"] {
  display: block !important;
  position: relative !important;
  min-width: 200px !important;
  width: 100% !important;
  max-width: 100% !important;
  margin: 0 !important;
  padding: 6px 40px 6px 10px !important;
  background: rgb(0, 204, 94) !important;
  border-radius: 0 0 6px 6px !important;
  color: rgba(255, 255, 255, 0.98) !important;
  box-sizing: border-box !important;
  box-shadow: none !important;
  overflow: visible !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-direction="outgoing"] > [data-kt4-message-display-host="true"] {
  margin-left: auto !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-state="failed"] > [data-kt4-message-display-host="true"] {
  background: rgba(204, 93, 93, 0.92) !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-retranslate-pending="true"] > [data-kt4-message-display-host="true"] {
  background: rgba(0, 204, 94, 0.82) !important;
  animation: kt4-whatsapp-ai-retranslate-pulse 900ms ease-in-out infinite alternate !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-retranslate-pending="true"] > [data-kt4-message-display-host="true"]::after {
  content: "" !important;
  position: absolute !important;
  right: 34px !important;
  bottom: 9px !important;
  width: 12px !important;
  height: 12px !important;
  border: 2px solid rgba(255, 255, 255, 0.72) !important;
  border-top-color: transparent !important;
  border-radius: 999px !important;
  box-sizing: border-box !important;
  animation: kt4-whatsapp-ai-spin 700ms linear infinite !important;
  z-index: 3 !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-retranslate-pending="true"] [data-kt4-message-display-text="true"] {
  opacity: 0.98 !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-text="true"] {
  display: block !important;
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
  color: inherit !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"] {
  position: absolute !important;
  right: 8px !important;
  bottom: 6px !important;
  width: 20px !important;
  height: 20px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 6px !important;
  background: rgba(99, 102, 241, 0.94) !important;
  color: rgba(255, 255, 255, 0.96) !important;
  border: 1px solid rgba(255, 255, 255, 0.28) !important;
  box-shadow: 0 6px 16px rgba(79, 70, 229, 0.28) !important;
  opacity: 0.9 !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  user-select: none !important;
  overflow: hidden !important;
  transition: opacity 120ms ease, background-color 120ms ease, box-shadow 120ms ease, transform 120ms ease !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"]:hover,
.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"]:focus-visible,
.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"][data-kt4-retranslate-pending="true"] {
  opacity: 1 !important;
  outline: none !important;
  background: rgba(79, 70, 229, 1) !important;
  box-shadow: 0 8px 20px rgba(79, 70, 229, 0.36) !important;
  transform: translateY(-1px) !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"][data-kt4-disabled="true"] {
  opacity: 0.45 !important;
  cursor: not-allowed !important;
  pointer-events: auto !important;
  box-shadow: 0 4px 10px rgba(79, 70, 229, 0.16) !important;
  transform: none !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-notice="true"] {
  position: absolute !important;
  right: 6px !important;
  bottom: 32px !important;
  max-width: min(240px, calc(100% - 12px)) !important;
  padding: 5px 8px !important;
  border-radius: 8px !important;
  background: rgba(17, 24, 39, 0.92) !important;
  color: rgba(255, 255, 255, 0.96) !important;
  font-size: 12px !important;
  font-weight: 650 !important;
  line-height: 1.35 !important;
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.28) !important;
  opacity: 0 !important;
  pointer-events: none !important;
  transform: translateY(4px) !important;
  transition: opacity 120ms ease, transform 120ms ease !important;
  z-index: 3 !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-notice="true"][data-kt4-visible="true"] {
  opacity: 1 !important;
  transform: translateY(0) !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"] svg {
  width: 14px !important;
  height: 14px !important;
  display: block !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-ai-action="true"] path {
  fill: currentColor !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"] {
  position: absolute !important;
  left: -28px !important;
  bottom: 4px !important;
  width: 20px !important;
  height: 20px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 6px !important;
  background: rgba(255, 255, 255, 0.96) !important;
  color: #1f2937 !important;
  border: none !important;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18) !important;
  opacity: 0.72 !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  user-select: none !important;
  overflow: hidden !important;
  z-index: 2 !important;
  transition: opacity 120ms ease, box-shadow 120ms ease, transform 120ms ease !important;
}

.kt4-whatsapp-message-display-translation[data-kt4-direction="incoming"] [data-kt4-message-display-provider="true"] {
  left: auto !important;
  right: -28px !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"]:hover,
.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"]:focus-visible,
.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-retranslate-pending="true"] {
  opacity: 1 !important;
  outline: none !important;
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.24) !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"] svg {
  width: 12px !important;
  height: 12px !important;
  display: block !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="google"] {
  color: #5f6368 !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="google"] path {
  fill: currentColor !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="ai"] rect {
  fill: transparent !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="ai"] text {
  fill: #186356 !important;
  font-family: Arial, sans-serif !important;
  font-weight: 1000 !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"][data-kt4-provider-kind="generic"] {
  background: rgba(255, 255, 255, 0.92) !important;
  color: #374151 !important;
  font-size: 11px !important;
  font-weight: 700 !important;
  letter-spacing: 0 !important;
}

.kt4-whatsapp-message-display-translation [data-kt4-message-display-provider="true"] [data-kt4-message-display-provider-text="true"] {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  max-width: 100% !important;
  line-height: 1 !important;
}

@keyframes kt4-whatsapp-ai-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes kt4-whatsapp-ai-retranslate-pulse {
  from {
    filter: brightness(1);
  }
  to {
    filter: brightness(1.12);
  }
}

@keyframes kt4-whatsapp-ai-composer-button-breathe {
  0%, 100% {
    filter: brightness(1);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.16), 0 0 12px rgba(122, 92, 255, 0.34);
  }
  50% {
    filter: brightness(1.16);
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.28), 0 0 22px rgba(34, 211, 238, 0.54);
  }
}

@keyframes kt4-whatsapp-ai-composer-ring {
  0% {
    opacity: 0.72;
    transform: scale(0.88);
  }
  100% {
    opacity: 0;
    transform: scale(1.28);
  }
}

@keyframes kt4-whatsapp-ai-composer-dot {
  0%, 100% {
    opacity: 0.62;
    transform: scale(0.82);
  }
  50% {
    opacity: 1;
    transform: scale(1.18);
  }
}

@keyframes kt4-whatsapp-ai-composer-panel-sweep {
  0% {
    transform: translateX(-72%);
  }
  100% {
    transform: translateX(72%);
  }
}

@keyframes kt4-whatsapp-ai-composer-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes kt4-whatsapp-ai-composer-text-pulse {
  0%, 100% {
    opacity: 0.78;
  }
  50% {
    opacity: 1;
  }
}

.kt4-whatsapp-conversation-edit-button-host {
  position: relative;
}

.kt4-whatsapp-conversation-edit-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  inset-inline-end: auto;
  inset-block-start: auto;
  transform: none;
  z-index: auto;
  margin-left: 0;
  margin-top: 0;
  width: 0;
  min-width: 0;
  max-width: 0;
  height: auto;
  padding: 2px 0;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--secondary-text-color, rgba(255, 255, 255, 0.74));
  font-size: 13px;
  font-weight: 400;
  line-height: 1.2;
  box-shadow: none;
  white-space: nowrap;
  cursor: pointer;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
  flex: 0 0 0;
  transition: opacity 120ms ease, background-color 120ms ease, color 120ms ease, max-width 120ms ease;
}

.kt4-whatsapp-conversation-edit-row:hover .kt4-whatsapp-conversation-edit-button,
.kt4-whatsapp-conversation-edit-row:focus-within .kt4-whatsapp-conversation-edit-button {
  width: auto;
  max-width: 64px;
  margin-left: 10px;
  margin-top: 3px;
  padding: 2px 8px;
  opacity: 1;
  overflow: visible;
  pointer-events: auto;
  flex: 0 0 auto;
}

.kt4-whatsapp-conversation-edit-button:hover {
  background: rgba(148, 163, 184, 0.18);
  color: var(--primary-text-color, rgba(255, 255, 255, 0.96));
}

.kt4-whatsapp-conversation-edit-button:focus-visible {
  outline: none;
  width: auto;
  max-width: 64px;
  margin-left: 10px;
  margin-top: 3px;
  padding: 2px 8px;
  opacity: 1;
  overflow: visible;
  pointer-events: auto;
  flex: 0 0 auto;
  background: rgba(148, 163, 184, 0.22);
  color: var(--primary-text-color, rgba(255, 255, 255, 0.98));
}

.kt4-whatsapp-conversation-tag-slot {
  display: flex;
  align-items: center;
  min-height: 22px;
  min-width: 0;
  padding-inline-end: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.kt4-whatsapp-conversation-tag-strip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
}

.kt4-whatsapp-conversation-tag-chip {
  max-width: 84px;
  min-width: 0;
  height: 18px;
  padding: 0 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.16);
  color: rgba(255, 255, 255, 0.94);
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  box-shadow: none;
}

.kt4-whatsapp-conversation-tag-chip--overflow {
  max-width: none;
  background: rgba(255, 255, 255, 0.14) !important;
  color: rgba(255, 255, 255, 0.78) !important;
}

.kt4-whatsapp-header-host {
  overflow: visible !important;
}

.kt4-whatsapp-header-tags {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -32px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  height: 24px;
  padding: 0;
  margin: 0;
  overflow: hidden;
  white-space: nowrap;
  pointer-events: auto;
  text-align: center;
}

.kt4-whatsapp-header-tag-chip {
  flex: 0 0 auto;
  max-width: 168px;
  height: 20px;
  font-size: 11px;
  line-height: 20px;
}

.kt4-whatsapp-translation-preview-footer {
  margin-top: 80px !important;
  overflow: visible !important;
}

.kt4-whatsapp-managed-composer-footer {
  position: relative !important;
}

.kt4-whatsapp-managed-composer-shell {
  position: absolute !important;
  left: 96px !important;
  top: auto !important;
  right: auto !important;
  bottom: auto !important;
  width: min(520px, calc(100% - 160px)) !important;
  z-index: 2147483500 !important;
  min-height: 44px !important;
  display: block !important;
  box-sizing: border-box !important;
  pointer-events: none !important;
}

.kt4-whatsapp-managed-composer-input {
  display: block !important;
  box-sizing: border-box !important;
  width: 100% !important;
  min-height: 44px !important;
  pointer-events: auto !important;
  max-height: 124px !important;
  resize: none !important;
  overflow-y: auto !important;
  padding: 11px 14px !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-radius: 22px !important;
  outline: none !important;
  background: #2f3437 !important;
  color: rgba(255, 255, 255, 0.96) !important;
  caret-color: rgba(255, 255, 255, 0.96) !important;
  font: inherit !important;
  font-size: 15px !important;
  line-height: 20px !important;
  letter-spacing: 0 !important;
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18) !important;
}

.kt4-whatsapp-managed-composer-input:focus {
  border-color: rgba(122, 92, 255, 0.56) !important;
  box-shadow: 0 0 0 2px rgba(122, 92, 255, 0.16) !important;
}

.kt4-whatsapp-managed-composer-send {
  position: absolute !important;
  left: var(--kt4-managed-send-left, calc(100% + 8px)) !important;
  top: 2px !important;
  width: 40px !important;
  height: 40px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  box-sizing: border-box !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 20px !important;
  outline: none !important;
  background: #00a884 !important;
  color: #ffffff !important;
  cursor: pointer !important;
  pointer-events: auto !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22) !important;
}

.kt4-whatsapp-managed-composer-send[hidden] {
  display: none !important;
}

.kt4-whatsapp-managed-composer-send:disabled {
  cursor: default !important;
  opacity: 0.62 !important;
}

.kt4-whatsapp-managed-composer-send-icon {
  width: 20px !important;
  height: 20px !important;
  fill: currentColor !important;
  pointer-events: none !important;
}

.kt4-whatsapp-native-composer-proxied {
  opacity: 0.01 !important;
  color: transparent !important;
  caret-color: transparent !important;
}

.kt4-actions.kt4-whatsapp-translation-preview-shell {
  position: absolute;
  left: 64px;
  right: 64px;
  top: -48px;
  z-index: 4;
  display: block;
  min-height: min-content;
  padding-left: 0;
  background: transparent !important;
  box-shadow: none !important;
  border-radius: 0;
  pointer-events: auto !important;
}

.kt4-whatsapp-translation-preview-toolbar {
  position: absolute;
  top: -30px;
  right: 8px;
  z-index: 2147483600;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 8px);
  flex-wrap: nowrap;
  overflow: visible;
  pointer-events: auto;
}

.kt4-whatsapp-translation-preview-toolbar [hidden] {
  display: none !important;
}

.kt4-whatsapp-translation-preview-overflow-menu {
  position: absolute;
  top: auto;
  bottom: calc(100% + 6px);
  right: 0;
  min-width: 148px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 8px;
  background: rgba(34, 34, 34, 0.98);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.36);
  pointer-events: auto;
}

.kt4-whatsapp-translation-preview-overflow-menu[hidden] {
  display: none !important;
}

.kt4-whatsapp-translation-preview-provider-menu {
  position: absolute;
  top: auto;
  bottom: calc(100% + 6px);
  right: 0;
  min-width: 132px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 8px;
  background: rgba(34, 34, 34, 0.98);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.36);
  pointer-events: auto;
}

.kt4-whatsapp-translation-preview-provider-menu[hidden] {
  display: none !important;
}

.kt4-whatsapp-translation-preview-provider-option {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
  padding: 7px 10px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.kt4-whatsapp-translation-preview-overflow-option {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.02);
  color: rgba(255, 255, 255, 0.9);
  text-align: left;
  padding: 7px 10px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.kt4-whatsapp-translation-preview-provider-option:hover,
.kt4-whatsapp-translation-preview-provider-option:focus-visible,
.kt4-whatsapp-translation-preview-overflow-option:hover,
.kt4-whatsapp-translation-preview-overflow-option:focus-visible {
  outline: none;
  border-color: rgba(122, 92, 255, 0.6);
  background: rgba(122, 92, 255, 0.12);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-whatsapp-translation-preview-provider-option.is-active,
.kt4-whatsapp-translation-preview-overflow-option.is-active {
  border-color: rgba(122, 92, 255, 0.94);
  background: rgba(122, 92, 255, 0.18);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-whatsapp-translation-preview-source-toggle {
  display: inline-flex;
  align-items: center;
  min-height: 26px;
  padding: 2px;
  border: 1px solid rgba(255, 255, 255, 0.34);
  border-radius: 8px;
  background: rgba(51, 51, 51, 0.82);
  box-sizing: border-box;
  pointer-events: auto;
  flex: 0 0 auto;
  white-space: nowrap;
}

.kt4-whatsapp-translation-preview-source-option {
  appearance: none;
  min-height: 20px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgba(255, 255, 255, 0.66);
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  white-space: nowrap;
  flex: 0 0 auto;
  writing-mode: horizontal-tb;
  text-orientation: mixed;
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.kt4-whatsapp-translation-preview-source-option:hover,
.kt4-whatsapp-translation-preview-source-option:focus-visible {
  outline: none;
  color: rgba(255, 255, 255, 0.96);
}

.kt4-whatsapp-translation-preview-source-option.is-active {
  background: rgba(122, 92, 255, 0.94);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-whatsapp-translation-preview-tab,
.kt4-whatsapp-translation-preview-pill,
.kt4-whatsapp-translation-preview-overflow-trigger {
  appearance: none;
  position: relative;
  z-index: 1;
  border: 1px solid rgba(255, 255, 255, 0.48);
  border-radius: 999px;
  background: rgba(51, 51, 51, 0.8);
  color: rgba(255, 255, 255, 0.88);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 26px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  padding: 0 12px;
  cursor: pointer;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
  flex: 0 0 auto;
  min-width: max-content;
  box-sizing: border-box;
  white-space: nowrap;
  writing-mode: horizontal-tb;
  text-orientation: mixed;
}

.kt4-whatsapp-translation-preview-tab:hover,
.kt4-whatsapp-translation-preview-tab:focus-visible,
.kt4-whatsapp-translation-preview-overflow-trigger:hover,
.kt4-whatsapp-translation-preview-overflow-trigger:focus-visible {
  outline: none;
  border-color: rgba(122, 92, 255, 0.85);
  color: rgba(255, 255, 255, 0.96);
}

.kt4-whatsapp-translation-preview-tab.is-active {
  border-color: rgba(122, 92, 255, 0.94);
  background: rgba(122, 92, 255, 0.94);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-whatsapp-translation-preview-tab-provider {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  min-width: 14px;
  margin-right: 5px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.94);
  color: #5f6368;
  overflow: hidden;
}

.kt4-whatsapp-translation-preview-tab-provider svg {
  width: 10px;
  height: 10px;
  display: block;
}

.kt4-whatsapp-translation-preview-tab-provider path {
  fill: currentColor;
}

.kt4-whatsapp-translation-preview-tab-provider[data-kt4-provider-kind="ai"] rect {
  fill: transparent;
}

.kt4-whatsapp-translation-preview-tab-provider[data-kt4-provider-kind="ai"] text {
  fill: currentColor;
  font-family: Arial, sans-serif;
  font-weight: 1000;
}

.kt4-whatsapp-translation-preview-tab-provider[data-kt4-provider-kind="generic"] {
  font-size: 9px;
  font-weight: 800;
  line-height: 1;
}

.kt4-whatsapp-translation-preview-pill {
  border-color: rgba(255, 255, 255, 0.34);
  color: rgba(255, 255, 255, 0.84);
  font-weight: 500;
  white-space: nowrap;
  pointer-events: auto;
  background-color: #333;
}

.kt4-whatsapp-translation-preview-overflow-trigger {
  min-width: 34px;
  padding: 0 10px;
  white-space: nowrap;
  pointer-events: auto;
  background-color: #333;
}

.kt4-whatsapp-translation-preview-pill.is-disabled {
  color: rgba(255, 255, 255, 0.52);
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(51, 51, 51, 0.8);
  pointer-events: none;
  cursor: default;
}

.kt4-whatsapp-translation-preview-pill[data-kt4-preview-role="language"].is-disabled {
  pointer-events: auto;
  cursor: pointer;
}

.kt4-whatsapp-translation-preview-panel {
  min-height: 48px;
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) 34px;
  align-items: center;
  gap: 10px;
  padding: 0 12px;
  font-size: 14px;
  background-color: #333;
  border-radius: 28px;
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  box-shadow: none !important;
  pointer-events: auto;
}

.kt4-whatsapp-translation-preview-panel-provider,
.kt4-whatsapp-translation-preview-panel-ai {
  appearance: none;
  width: 30px;
  height: 30px;
  min-width: 30px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  color: rgba(255, 255, 255, 0.84);
  background: rgba(255, 255, 255, 0.08);
  font: inherit;
  font-size: 12px;
  line-height: 1;
  font-weight: 700;
  cursor: pointer;
  pointer-events: auto;
  position: relative;
  overflow: visible;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease, transform 120ms ease, box-shadow 120ms ease;
}

.kt4-whatsapp-translation-preview-panel-provider:hover,
.kt4-whatsapp-translation-preview-panel-provider:focus-visible,
.kt4-whatsapp-translation-preview-panel-ai:hover,
.kt4-whatsapp-translation-preview-panel-ai:focus-visible {
  outline: none;
  border-color: rgba(122, 92, 255, 0.72);
  background: rgba(122, 92, 255, 0.2);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-whatsapp-translation-preview-panel-provider.is-active {
  border-color: rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.12);
}

.kt4-whatsapp-translation-preview-panel-provider[data-kt4-provider-kind="google"] {
  background: rgba(255, 255, 255, 0.96);
  color: #5f6368;
  border-color: transparent;
}

.kt4-whatsapp-translation-preview-panel-provider[data-kt4-provider-kind="generic"] {
  background: rgba(255, 255, 255, 0.92);
  color: #374151;
  border-color: transparent;
}

.kt4-whatsapp-translation-preview-panel-provider svg,
.kt4-whatsapp-translation-preview-panel-ai svg {
  width: 16px;
  height: 16px;
  display: block;
}

.kt4-whatsapp-translation-preview-panel-provider path {
  fill: currentColor;
}

.kt4-whatsapp-translation-preview-panel-provider[data-kt4-provider-kind="ai"] rect {
  fill: transparent;
}

.kt4-whatsapp-translation-preview-panel-provider[data-kt4-provider-kind="ai"] text {
  fill: currentColor;
  font-family: Arial, sans-serif;
  font-weight: 1000;
}

.kt4-whatsapp-translation-preview-panel-provider [data-kt4-message-display-provider-text="true"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  line-height: 1;
}

.kt4-whatsapp-translation-preview-panel-ai.is-active {
  border-color: rgba(122, 92, 255, 0.9);
  background: rgba(122, 92, 255, 0.86);
  color: rgba(255, 255, 255, 0.98);
}

.kt4-whatsapp-translation-preview-panel-ai.is-send-ready {
  border-color: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.9));
  background: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.9));
  color: #fff;
  font-weight: 800;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18), 0 8px 18px rgba(122, 92, 255, 0.28);
}

.kt4-whatsapp-translation-preview-panel-ai.is-pending {
  opacity: 1;
  background: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.9)) !important;
  border-color: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.9)) !important;
  color: #ffffff !important;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.18), 0 0 18px rgba(122, 92, 255, 0.48) !important;
  transform: translateY(-1px) scale(1.04);
  animation: kt4-whatsapp-ai-composer-button-breathe 880ms ease-in-out infinite;
}

.kt4-whatsapp-translation-preview-panel-ai.is-pending::before {
  content: "";
  position: absolute;
  inset: -5px;
  border: 2px solid rgba(122, 92, 255, 0.5);
  border-radius: 14px;
  pointer-events: none;
  animation: kt4-whatsapp-ai-composer-ring 1100ms ease-out infinite;
}

.kt4-whatsapp-translation-preview-panel-ai.is-pending::after {
  content: "";
  position: absolute;
  top: -3px;
  right: -3px;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #22d3ee;
  box-shadow: 0 0 0 2px var(--kt4-wa-preview-panel-bg, #333333), 0 0 10px rgba(34, 211, 238, 0.9);
  pointer-events: none;
  animation: kt4-whatsapp-ai-composer-dot 760ms ease-in-out infinite;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-panel-ai.is-active,
.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-panel-ai.is-pending {
  animation: kt4-whatsapp-ai-composer-button-breathe 880ms ease-in-out infinite;
}

.kt4-whatsapp-translation-preview-text {
  min-width: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.96);
  white-space: pre-wrap;
  overflow: hidden;
  margin: 0;
  word-break: break-word;
  text-align: left;
  padding-left: 0;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="disabled"] .kt4-whatsapp-translation-preview-text,
.kt4-whatsapp-translation-preview-shell[data-kt4-state="idle"] .kt4-whatsapp-translation-preview-text {
  color: rgba(255, 255, 255, 0.72);
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-panel {
  position: relative;
  overflow: hidden;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-panel::after {
  content: "";
  position: absolute;
  left: 42px;
  right: 42px;
  top: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(122, 92, 255, 0.18), rgba(34, 211, 238, 0.72), rgba(122, 92, 255, 0.18), transparent);
  transform: translateX(-72%);
  animation: kt4-whatsapp-ai-composer-panel-sweep 1250ms ease-in-out infinite;
  pointer-events: none;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-text {
  position: relative;
  padding-left: 18px;
  color: rgba(255, 255, 255, 0.84);
  animation: kt4-whatsapp-ai-composer-text-pulse 920ms ease-in-out infinite;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-text::before {
  content: "";
  position: absolute;
  left: 0;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: 999px;
  border: 2px solid rgba(122, 92, 255, 0.34);
  border-top-color: rgba(34, 211, 238, 0.96);
  box-sizing: border-box;
  animation: kt4-whatsapp-ai-composer-spin 720ms linear infinite;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="error"] .kt4-whatsapp-translation-preview-text {
  color: rgba(255, 156, 156, 0.94);
}

:root[data-kt4-desktop-theme="light"],
body[data-kt4-desktop-theme="light"] {
  --kt4-wa-composer-bg: var(--compose-input-background, #ffffff);
  --kt4-wa-composer-fg: #111b21;
  --kt4-wa-composer-muted: rgba(17, 27, 33, 0.58);
  --kt4-wa-composer-border: rgba(17, 27, 33, 0.14);
  --kt4-wa-composer-shadow: 0 1px 2px rgba(17, 27, 33, 0.08);
  --kt4-wa-composer-focus-border: rgba(0, 168, 132, 0.48);
  --kt4-wa-composer-focus-shadow: 0 0 0 2px rgba(0, 168, 132, 0.14);
  --kt4-wa-preview-panel-bg: var(--compose-input-background, #ffffff);
  --kt4-wa-preview-panel-fg: #111b21;
  --kt4-wa-preview-panel-muted: rgba(17, 27, 33, 0.62);
  --kt4-wa-preview-panel-border: rgba(17, 27, 33, 0.1);
  --kt4-wa-preview-panel-shadow: inset 0 0 0 1px rgba(17, 27, 33, 0.08);
  --kt4-wa-preview-control-bg: rgba(255, 255, 255, 0.96);
  --kt4-wa-preview-control-fg: rgba(17, 27, 33, 0.78);
  --kt4-wa-preview-control-muted: rgba(17, 27, 33, 0.48);
  --kt4-wa-preview-control-border: rgba(17, 27, 33, 0.14);
  --kt4-wa-preview-control-hover-bg: rgba(0, 168, 132, 0.08);
  --kt4-wa-preview-menu-bg: rgba(255, 255, 255, 0.98);
  --kt4-wa-preview-menu-shadow: 0 10px 30px rgba(17, 27, 33, 0.16);
  --kt4-wa-preview-accent: #00a884;
  --kt4-wa-preview-accent-soft: rgba(0, 168, 132, 0.12);
  --kt4-wa-preview-accent-strong: #008f72;
  --kt4-wa-preview-error: #c24141;
}

:root[data-kt4-desktop-theme="dark"],
body[data-kt4-desktop-theme="dark"] {
  --kt4-wa-composer-bg: #2f3437;
  --kt4-wa-composer-fg: rgba(255, 255, 255, 0.96);
  --kt4-wa-composer-muted: rgba(255, 255, 255, 0.62);
  --kt4-wa-composer-border: rgba(255, 255, 255, 0.12);
  --kt4-wa-composer-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
  --kt4-wa-composer-focus-border: rgba(122, 92, 255, 0.56);
  --kt4-wa-composer-focus-shadow: 0 0 0 2px rgba(122, 92, 255, 0.16);
  --kt4-wa-preview-panel-bg: #333333;
  --kt4-wa-preview-panel-fg: rgba(255, 255, 255, 0.96);
  --kt4-wa-preview-panel-muted: rgba(255, 255, 255, 0.72);
  --kt4-wa-preview-panel-border: transparent;
  --kt4-wa-preview-panel-shadow: none;
  --kt4-wa-preview-control-bg: rgba(51, 51, 51, 0.86);
  --kt4-wa-preview-control-fg: rgba(255, 255, 255, 0.88);
  --kt4-wa-preview-control-muted: rgba(255, 255, 255, 0.58);
  --kt4-wa-preview-control-border: rgba(255, 255, 255, 0.34);
  --kt4-wa-preview-control-hover-bg: rgba(122, 92, 255, 0.12);
  --kt4-wa-preview-menu-bg: rgba(34, 34, 34, 0.98);
  --kt4-wa-preview-menu-shadow: 0 10px 30px rgba(0, 0, 0, 0.36);
  --kt4-wa-preview-accent: rgba(122, 92, 255, 0.94);
  --kt4-wa-preview-accent-soft: rgba(122, 92, 255, 0.18);
  --kt4-wa-preview-accent-strong: rgba(122, 92, 255, 0.94);
  --kt4-wa-preview-error: rgba(255, 156, 156, 0.94);
}

.kt4-whatsapp-managed-composer-input {
  border-color: var(--kt4-wa-composer-border, rgba(255, 255, 255, 0.12)) !important;
  background: var(--kt4-wa-composer-bg, #2f3437) !important;
  color: var(--kt4-wa-composer-fg, rgba(255, 255, 255, 0.96)) !important;
  caret-color: var(--kt4-wa-composer-fg, rgba(255, 255, 255, 0.96)) !important;
  box-shadow: var(--kt4-wa-composer-shadow, 0 1px 2px rgba(0, 0, 0, 0.18)) !important;
}

.kt4-whatsapp-managed-composer-input::placeholder {
  color: var(--kt4-wa-composer-muted, rgba(255, 255, 255, 0.62)) !important;
}

.kt4-whatsapp-managed-composer-input:focus {
  border-color: var(--kt4-wa-composer-focus-border, rgba(122, 92, 255, 0.56)) !important;
  box-shadow: var(--kt4-wa-composer-focus-shadow, 0 0 0 2px rgba(122, 92, 255, 0.16)) !important;
}

.kt4-whatsapp-translation-preview-overflow-menu,
.kt4-whatsapp-translation-preview-provider-menu {
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.18)) !important;
  background: var(--kt4-wa-preview-menu-bg, rgba(34, 34, 34, 0.98)) !important;
  box-shadow: var(--kt4-wa-preview-menu-shadow, 0 10px 30px rgba(0, 0, 0, 0.36)) !important;
}

.kt4-whatsapp-translation-preview-provider-option,
.kt4-whatsapp-translation-preview-overflow-option {
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.14)) !important;
  background: transparent !important;
  color: var(--kt4-wa-preview-control-fg, rgba(255, 255, 255, 0.9)) !important;
}

.kt4-whatsapp-translation-preview-provider-option:hover,
.kt4-whatsapp-translation-preview-provider-option:focus-visible,
.kt4-whatsapp-translation-preview-overflow-option:hover,
.kt4-whatsapp-translation-preview-overflow-option:focus-visible {
  border-color: var(--kt4-wa-preview-accent, rgba(122, 92, 255, 0.6)) !important;
  background: var(--kt4-wa-preview-control-hover-bg, rgba(122, 92, 255, 0.12)) !important;
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.98)) !important;
}

.kt4-whatsapp-translation-preview-provider-option.is-active,
.kt4-whatsapp-translation-preview-overflow-option.is-active {
  border-color: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.94)) !important;
  background: var(--kt4-wa-preview-accent-soft, rgba(122, 92, 255, 0.18)) !important;
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.98)) !important;
}

.kt4-whatsapp-translation-preview-source-toggle {
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.34)) !important;
  background: var(--kt4-wa-preview-control-bg, rgba(51, 51, 51, 0.82)) !important;
}

.kt4-whatsapp-translation-preview-source-option {
  color: var(--kt4-wa-preview-control-muted, rgba(255, 255, 255, 0.66)) !important;
}

.kt4-whatsapp-translation-preview-source-option:hover,
.kt4-whatsapp-translation-preview-source-option:focus-visible {
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.96)) !important;
}

.kt4-whatsapp-translation-preview-source-option.is-active {
  background: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.94)) !important;
  color: #ffffff !important;
}

.kt4-whatsapp-translation-preview-tab,
.kt4-whatsapp-translation-preview-pill,
.kt4-whatsapp-translation-preview-overflow-trigger {
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.48)) !important;
  background: var(--kt4-wa-preview-control-bg, rgba(51, 51, 51, 0.8)) !important;
  background-color: var(--kt4-wa-preview-control-bg, rgba(51, 51, 51, 0.8)) !important;
  color: var(--kt4-wa-preview-control-fg, rgba(255, 255, 255, 0.88)) !important;
}

.kt4-whatsapp-translation-preview-tab:hover,
.kt4-whatsapp-translation-preview-tab:focus-visible,
.kt4-whatsapp-translation-preview-overflow-trigger:hover,
.kt4-whatsapp-translation-preview-overflow-trigger:focus-visible {
  border-color: var(--kt4-wa-preview-accent, rgba(122, 92, 255, 0.85)) !important;
  background: var(--kt4-wa-preview-control-hover-bg, rgba(122, 92, 255, 0.12)) !important;
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.96)) !important;
}

.kt4-whatsapp-translation-preview-tab.is-active {
  border-color: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.94)) !important;
  background: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.94)) !important;
  color: #ffffff !important;
}

.kt4-whatsapp-translation-preview-pill.is-disabled {
  color: var(--kt4-wa-preview-control-muted, rgba(255, 255, 255, 0.52)) !important;
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.2)) !important;
  background: var(--kt4-wa-preview-control-bg, rgba(51, 51, 51, 0.8)) !important;
}

.kt4-whatsapp-translation-preview-panel {
  background-color: var(--kt4-wa-preview-panel-bg, #333333) !important;
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.96)) !important;
  box-shadow: var(--kt4-wa-preview-panel-shadow, none) !important;
}

.kt4-whatsapp-translation-preview-panel-provider,
.kt4-whatsapp-translation-preview-panel-ai {
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.16)) !important;
  color: var(--kt4-wa-preview-control-fg, rgba(255, 255, 255, 0.84)) !important;
  background: var(--kt4-wa-preview-control-bg, rgba(255, 255, 255, 0.08)) !important;
}

.kt4-whatsapp-translation-preview-panel-provider:hover,
.kt4-whatsapp-translation-preview-panel-provider:focus-visible,
.kt4-whatsapp-translation-preview-panel-ai:hover,
.kt4-whatsapp-translation-preview-panel-ai:focus-visible {
  border-color: var(--kt4-wa-preview-accent, rgba(122, 92, 255, 0.72)) !important;
  background: var(--kt4-wa-preview-control-hover-bg, rgba(122, 92, 255, 0.2)) !important;
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.98)) !important;
}

.kt4-whatsapp-translation-preview-panel-provider.is-active {
  border-color: var(--kt4-wa-preview-control-border, rgba(255, 255, 255, 0.22)) !important;
  background: var(--kt4-wa-preview-control-bg, rgba(255, 255, 255, 0.12)) !important;
}

.kt4-whatsapp-translation-preview-panel-provider[data-kt4-provider-kind="google"],
.kt4-whatsapp-translation-preview-panel-provider[data-kt4-provider-kind="generic"] {
  background: var(--kt4-wa-preview-control-bg, rgba(255, 255, 255, 0.96)) !important;
  color: var(--kt4-wa-preview-control-fg, #5f6368) !important;
  border-color: var(--kt4-wa-preview-control-border, transparent) !important;
}

.kt4-whatsapp-translation-preview-panel-ai.is-active {
  border-color: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.9)) !important;
  background: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.86)) !important;
  color: #ffffff !important;
}

.kt4-whatsapp-translation-preview-panel-ai.is-pending {
  opacity: 1 !important;
  border-color: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.9)) !important;
  background: var(--kt4-wa-preview-accent-strong, rgba(122, 92, 255, 0.86)) !important;
  color: #ffffff !important;
}

.kt4-whatsapp-translation-preview-text {
  color: var(--kt4-wa-preview-panel-fg, rgba(255, 255, 255, 0.96)) !important;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="disabled"] .kt4-whatsapp-translation-preview-text,
.kt4-whatsapp-translation-preview-shell[data-kt4-state="idle"] .kt4-whatsapp-translation-preview-text {
  color: var(--kt4-wa-preview-panel-muted, rgba(255, 255, 255, 0.72)) !important;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="loading"] .kt4-whatsapp-translation-preview-text {
  color: var(--kt4-wa-preview-control-fg, rgba(255, 255, 255, 0.84)) !important;
}

.kt4-whatsapp-translation-preview-shell[data-kt4-state="error"] .kt4-whatsapp-translation-preview-text {
  color: var(--kt4-wa-preview-error, rgba(255, 156, 156, 0.94)) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-panel,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-panel {
  background-color: #ffffff !important;
  color: #111b21 !important;
  box-shadow: inset 0 0 0 1px rgba(17, 27, 33, 0.08) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-panel-provider,
:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-panel-ai,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-panel-provider,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-panel-ai {
  background: rgba(255, 255, 255, 0.96) !important;
  color: rgba(17, 27, 33, 0.78) !important;
  border-color: rgba(17, 27, 33, 0.14) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-source-toggle,
:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-tab,
:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-pill,
:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-overflow-trigger,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-source-toggle,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-tab,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-pill,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-overflow-trigger {
  background: rgba(255, 255, 255, 0.96) !important;
  background-color: rgba(255, 255, 255, 0.96) !important;
  color: rgba(17, 27, 33, 0.78) !important;
  border-color: rgba(17, 27, 33, 0.14) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-text,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-text {
  color: #111b21 !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="disabled"] .kt4-whatsapp-translation-preview-text,
:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="idle"] .kt4-whatsapp-translation-preview-text,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="disabled"] .kt4-whatsapp-translation-preview-text,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="idle"] .kt4-whatsapp-translation-preview-text {
  color: rgba(17, 27, 33, 0.62) !important;
}

:root[data-kt4-desktop-theme="light"] .kt4-whatsapp-managed-composer-input,
body[data-kt4-desktop-theme="light"] .kt4-whatsapp-managed-composer-input {
  background: #ffffff !important;
  color: #111b21 !important;
  caret-color: #111b21 !important;
  border-color: rgba(17, 27, 33, 0.14) !important;
  box-shadow: 0 1px 2px rgba(17, 27, 33, 0.08) !important;
}

:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-panel,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-panel {
  background-color: #333333 !important;
  color: rgba(255, 255, 255, 0.96) !important;
  box-shadow: none !important;
}

:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-panel-provider,
:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-panel-ai,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-panel-provider,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-panel-ai {
  background: rgba(255, 255, 255, 0.08) !important;
  color: rgba(255, 255, 255, 0.84) !important;
  border-color: rgba(255, 255, 255, 0.16) !important;
}

:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-source-toggle,
:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-tab,
:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-pill,
:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-overflow-trigger,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-source-toggle,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-tab,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-pill,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-overflow-trigger {
  background: rgba(51, 51, 51, 0.86) !important;
  background-color: rgba(51, 51, 51, 0.86) !important;
  color: rgba(255, 255, 255, 0.88) !important;
  border-color: rgba(255, 255, 255, 0.34) !important;
}

:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-text,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-text {
  color: rgba(255, 255, 255, 0.96) !important;
}

:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="disabled"] .kt4-whatsapp-translation-preview-text,
:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="idle"] .kt4-whatsapp-translation-preview-text,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="disabled"] .kt4-whatsapp-translation-preview-text,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-translation-preview-shell[data-kt4-state="idle"] .kt4-whatsapp-translation-preview-text {
  color: rgba(255, 255, 255, 0.72) !important;
}

:root[data-kt4-desktop-theme="dark"] .kt4-whatsapp-managed-composer-input,
body[data-kt4-desktop-theme="dark"] .kt4-whatsapp-managed-composer-input {
  background: #2f3437 !important;
  color: rgba(255, 255, 255, 0.96) !important;
  caret-color: rgba(255, 255, 255, 0.96) !important;
  border-color: rgba(255, 255, 255, 0.12) !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.18) !important;
}
`;

export function createCommonRuntimeCorePilotPreparedArtifacts() {
  return createPreparedArtifacts(commonRuntimeCoreRuntime, '.kt4-common-runtime-core{}');
}

export function createTelegramPilotPreparedArtifacts() {
  return createPreparedArtifacts(telegramAdapterRuntime, telegramAdapterStyles);
}

export function createWhatsAppPilotPreparedArtifacts() {
  return createPreparedArtifacts(whatsappAdapterRuntime, whatsappAdapterStyles);
}
