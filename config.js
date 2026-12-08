const CONFIG_STORAGE_KEY = 'taxi_mini_config_v1';

function getAppConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return { GAS_URL: '', SECRET_KEY: '' };
    const obj = JSON.parse(raw);
    return {
      GAS_URL: String(obj.GAS_URL || '').trim(),
      SECRET_KEY: String(obj.SECRET_KEY || '').trim()
    };
  } catch (e) {
    return { GAS_URL: '', SECRET_KEY: '' };
  }
}

function hasValidConfig() {
  const cfg = getAppConfig();
  return Boolean(cfg.GAS_URL && cfg.SECRET_KEY);
}

function saveAppConfig(url, key) {
  const clean = {
    GAS_URL: String(url || '').trim(),
    SECRET_KEY: String(key || '').trim()
  };
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(clean));
  return clean;
}

function openSettingsModal(onSaved) {
  const existing = document.getElementById('cfgOverlay');
  if (existing) existing.remove();

  const current = getAppConfig();
  const canClose = hasValidConfig();

  const overlay = document.createElement('div');
  overlay.id = 'cfgOverlay';
  overlay.style.cssText = [
    'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);',
    'display:flex;align-items:center;justify-content:center;padding:16px;',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;'
  ].join('');

  overlay.innerHTML = `
    <div style="width:100%;max-width:420px;background:#1f2937;color:#fff;border-radius:16px;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,0.5);border:1px solid #374151;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div style="font-size:17px;font-weight:800;">⚙️ 接続設定（端末内に保存）</div>
        ${canClose ? '<button id="cfgCloseBtn" style="background:none;border:none;color:#9ca3af;font-size:22px;cursor:pointer;padding:0 4px;">×</button>' : ''}
      </div>
      <div style="font-size:12px;color:#d1d5db;line-height:1.5;margin-bottom:12px;">
        入力したURLと合言葉はこのスマホ内だけに保存され、GitHub上には残りません。
      </div>

      <label style="display:block;font-size:12px;font-weight:700;color:#e5e7eb;margin-bottom:4px;">GAS ウェブアプリ URL（末尾が /exec）</label>
      <input id="cfgUrlInput" type="url" autocomplete="off" placeholder="https://script.google.com/macros/s/.../exec"
        style="width:100%;padding:10px;border-radius:8px;border:1px solid #4b5563;background:#111827;color:#fff;font-size:13px;margin-bottom:12px;box-sizing:border-box;">

      <label style="display:block;font-size:12px;font-weight:700;color:#e5e7eb;margin-bottom:4px;">合言葉（GASの SECRET_KEY）</label>
      <input id="cfgKeyInput" type="text" autocomplete="off" placeholder="GASに設定した合言葉"
        style="width:100%;padding:10px;border-radius:8px;border:1px solid #4b5563;background:#111827;color:#fff;font-size:14px;margin-bottom:10px;box-sizing:border-box;">

      <div id="cfgMsg" style="min-height:20px;font-size:12px;line-height:1.4;margin-bottom:12px;color:#93c5fd;"></div>

      <div style="display:flex;gap:8px;">
        <button id="cfgTestBtn" style="flex:1;padding:11px;border-radius:10px;border:1px solid #6b7280;background:#374151;color:#fff;font-size:13px;font-weight:700;cursor:pointer;">
          接続テスト
        </button>
        <button id="cfgSaveBtn" style="flex:1.3;padding:11px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-size:14px;font-weight:800;cursor:pointer;">
          保存して使う
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const urlInput = document.getElementById('cfgUrlInput');
  const keyInput = document.getElementById('cfgKeyInput');
  const msgEl = document.getElementById('cfgMsg');
  const testBtn = document.getElementById('cfgTestBtn');
  const saveBtn = document.getElementById('cfgSaveBtn');
  const closeBtn = document.getElementById('cfgCloseBtn');

  urlInput.value = current.GAS_URL;
  keyInput.value = current.SECRET_KEY;

  if (closeBtn) {
    closeBtn.onclick = () => overlay.remove();
  }

  testBtn.onclick = async () => {
    const u = urlInput.value.trim();
    const k = keyInput.value.trim();
    if (!u || !k) {
      msgEl.style.color = '#fca5a5';
      msgEl.textContent = 'URLと合言葉の両方を入力してください。';
      return;
    }
    testBtn.disabled = true;
    msgEl.style.color = '#fde68a';
    msgEl.textContent = '接続を確認中…';
    try {
      const res = await fetch(u + '?key=' + encodeURIComponent(k) + '&action=ping');
      const data = await res.json();
      if (data.status === 'success') {
        msgEl.style.color = '#86efac';
        msgEl.textContent = '✅ 接続成功！このまま「保存して使う」を押してください。';
      } else {
        msgEl.style.color = '#fca5a5';
        msgEl.textContent = '❌ 接続エラー: ' + (data.message || '合言葉を確認してください');
      }
    } catch (e) {
      msgEl.style.color = '#fca5a5';
      msgEl.textContent = '❌ 通信失敗: URL（末尾/exec）や公開設定「全員」を確認してください。';
    } finally {
      testBtn.disabled = false;
    }
  };

  saveBtn.onclick = () => {
    const u = urlInput.value.trim();
    const k = keyInput.value.trim();
    if (!u || !k) {
      msgEl.style.color = '#fca5a5';
      msgEl.textContent = 'URLと合言葉の両方を入力してください。';
      return;
    }
    saveAppConfig(u, k);
    overlay.remove();
    if (typeof onSaved === 'function') onSaved();
  };
}
