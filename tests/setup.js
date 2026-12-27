import { vi } from 'vitest';

globalThis.GM_info = {
  scriptHandler: 'Tampermonkey',
  version: '5.3.2',
  script: { version: '1.36.2.13' },
};

globalThis.GM_getValue = vi.fn((key, fallback) => fallback);
globalThis.GM_setValue = vi.fn();
globalThis.GM_xmlhttpRequest = vi.fn(() => ({ abort: vi.fn() }));
globalThis.GM = {
  info: globalThis.GM_info,
  getValue: vi.fn(async (key, fallback) => fallback),
  setValue: vi.fn(async () => {}),
  xmlHttpRequest: globalThis.GM_xmlhttpRequest,
};
globalThis.unsafeWindow = globalThis.window;

if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = vi.fn(() => 'blob:mock');
}
if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = vi.fn();
}
if (typeof globalThis.showSaveFilePicker !== 'function') {
  globalThis.showSaveFilePicker = vi.fn();
}
