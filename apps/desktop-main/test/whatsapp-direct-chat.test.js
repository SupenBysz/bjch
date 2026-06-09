const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function loadContractsSourceModule() {
  const sourcePath = path.join(__dirname, '../../../packages/contracts/src/whatsapp-direct-chat.ts');
  const source = fs.readFileSync(sourcePath, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    }
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(compiled, {
    module,
    exports: module.exports,
    require
  });
  return module.exports;
}

function readMainSource() {
  return fs.readFileSync(path.join(__dirname, '../src/index.ts'), 'utf8');
}

function readLocalPluginArtifactsSource() {
  return fs.readFileSync(path.join(__dirname, '../src/local-plugin-artifacts.ts'), 'utf8');
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test('whatsapp direct chat normalizes international and default-country phone input', () => {
  const { normalizeWhatsAppPhoneInput, buildWhatsAppDirectChatUrl, sanitizeWhatsAppDirectChatPhoneInput } = loadContractsSourceModule();

  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({ phoneInput: '+8613812345678' })), {
    ok: true,
    phone: '8613812345678'
  });
  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({ phoneInput: '008613812345678' })), {
    ok: true,
    phone: '8613812345678'
  });
  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({ phoneInput: '138 1234 5678', defaultCountryCode: '+86' })), {
    ok: true,
    phone: '8613812345678'
  });
  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({ phoneInput: '8613812345678' })), {
    ok: true,
    phone: '8613812345678'
  });
  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({ phoneInput: '852 5345 5977', defaultCountryCode: '+86' })), {
    ok: true,
    phone: '85253455977'
  });
  assert.equal(sanitizeWhatsAppDirectChatPhoneInput('‪+44 7355 574644‬'), '447355574644');
  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({
    phoneInput: '‪+44 7355 574644‬'
  })), {
    ok: true,
    phone: '447355574644'
  });
  assert.deepEqual(plain(normalizeWhatsAppPhoneInput({ phoneInput: 'abc' })), {
    ok: false,
    reason: 'invalid_phone'
  });
  assert.equal(
    buildWhatsAppDirectChatUrl('8613812345678'),
    'https://web.whatsapp.com/send?phone=8613812345678'
  );
});

test('whatsapp direct chat opens in-page without main-frame send-url navigation', () => {
  const source = readMainSource();
  const directChatStart = source.indexOf('async function openWorkspaceWhatsAppDirectChatByPhone');
  const directChatEnd = source.indexOf('function navigateWorkspaceBrowserView', directChatStart);
  const directChatSource = source.slice(directChatStart, directChatEnd);

  assert.match(source, /kt4-desktop:open-whatsapp-direct-chat-by-phone/);
  assert.match(source, /function redactWorkspaceUrlForLog/);
  assert.match(source, /normalizeWhatsAppPhoneInput\(\{ phoneInput \}\)/);
  assert.match(source, /buildWhatsAppDirectChatUrl\(phone\)/);
  assert.match(source, /openWorkspaceWhatsAppDirectChat\(handle, phone, targetUrl\)/);
  assert.match(source, /whatsapp direct chat in-page open failed without main-frame navigation/);
  assert.match(directChatSource, /__kt4OpenWhatsAppDirectChatByPhone/);
  assert.match(directChatSource, /runtime_only/);
  assert.doesNotMatch(source, /navigateWorkspaceWhatsAppDirectChatByOfficialUrl/);
  assert.doesNotMatch(source, /whatsapp direct chat falling back to official send url/);
  assert.doesNotMatch(directChatSource, /history\.pushState/);
  assert.doesNotMatch(directChatSource, /navigateWorkspaceWhatsAppDirectChatWithDebugger/);
  assert.doesNotMatch(directChatSource, /kt4-whatsapp-direct-chat-link/);
  assert.doesNotMatch(directChatSource, /Input\.dispatchMouseEvent/);
  assert.doesNotMatch(directChatSource, /Page\.navigate/);
  assert.doesNotMatch(source, /tryOpenWorkspaceWhatsAppDirectChatFromList/);
  assert.doesNotMatch(source, /#side input\[role="textbox"\]/);
  assert.doesNotMatch(source, /sourceUrl: existingHandle\.currentUrl/);
  assert.doesNotMatch(source, /openWorkspaceExternalLinkPopup\(targetUrl/);
});

test('whatsapp runtime exposes in-page direct chat opener', () => {
  const source = readLocalPluginArtifactsSource();

  assert.match(source, /window\.__kt4OpenWhatsAppDirectChatByPhone = openWhatsAppDirectChatByPhoneInPage/);
  assert.match(source, /function hasWhatsAppDirectChatOpenMethod/);
  assert.match(source, /WAWebFindChatAction/);
  assert.match(source, /findOrCreateLatestChat/);
  assert.match(source, /WAWebCmd\.Cmd/);
  assert.match(source, /openChatAt/);
  assert.match(source, /resolveWhatsAppDirectChatModel\(store, chatId\)/);
  assert.match(source, /function resolveWhatsAppActiveChatModel\(store\)/);
  assert.match(source, /getActive/);
  assert.match(source, /function rememberWhatsAppDirectChatResolvedChat\(phone, resolvedChatId, title, source\)/);
  assert.match(source, /__kt4WhatsAppDirectChatResolvedChatMap/);
  assert.match(source, /directOpenTargetChatId/);
  assert.match(source, /directOpenActiveChatId/);
  assert.match(source, /directOpenResolvedChatId/);
  assert.match(source, /function buildWhatsAppActiveChatSessionSnapshot\(visibleTitle\)/);
  assert.match(source, /function resolveWhatsAppInternalSendTargetChat\(store, input, conversationId, chatId\)/);
  assert.match(source, /sendResolvedChatId/);
  assert.match(source, /sendResolveSource/);
  assert.match(source, /sendResolveFailureReason/);
});
