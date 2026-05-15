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

test('whatsapp direct chat uses current workspace webview and isolates recovery navigation', () => {
  const source = readMainSource();

  assert.match(source, /kt4-desktop:open-whatsapp-direct-chat-by-phone/);
  assert.match(source, /function redactWorkspaceUrlForLog/);
  assert.match(source, /function markWorkspacePhoneDirectNavigation/);
  assert.match(source, /whatsapp_phone_direct_navigation_active/);
  assert.match(source, /normalizeWhatsAppPhoneInput\(\{ phoneInput \}\)/);
  assert.match(source, /buildWhatsAppDirectChatUrl\(phone\)/);
  assert.match(source, /navigateWorkspaceWhatsAppDirectChatWithDebugger\(handle, targetUrl\)/);
  assert.match(source, /kt4-whatsapp-direct-chat-link/);
  assert.match(source, /Input\.dispatchMouseEvent/);
  assert.match(source, /type: 'mousePressed'/);
  assert.match(source, /sendCommand\('Page\.navigate', \{ url: targetUrl \}\)/);
  assert.doesNotMatch(source, /tryOpenWorkspaceWhatsAppDirectChatFromList/);
  assert.doesNotMatch(source, /#side input\[role="textbox"\]/);
  assert.doesNotMatch(source, /handle\.binding\s*=\s*\{[\s\S]*?sourceUrl: targetUrl/);
  assert.doesNotMatch(source, /openWorkspaceExternalLinkPopup\(targetUrl/);
});
