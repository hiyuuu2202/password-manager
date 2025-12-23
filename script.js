/* =========================
   Local Password Vault
   Crypto: PBKDF2(SHA-256) -> AES-256-GCM
   Storage: localStorage (meta + encrypted vault), sessionStorage (master TEMP)
   ========================= */

const LS_META = "vault_meta_v1";
const LS_DATA = "vault_data_v1";
const SS_MASTER = "vault_session_master";
const VAULT_VERSION = 1;

const KDF_DEFAULT = {
  name: "PBKDF2",
  hash: "SHA-256",
  iterations: 310000,
  saltBytes: 16
};

const AES = {
  name: "AES-GCM",
  keyLength: 256,
  ivBytes: 12
};

const TEXT = new TextEncoder();
const TEXT_DEC = new TextDecoder();

function $(id) { return document.getElementById(id); }

function toB64(bytes) {
  let bin = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin);
}

function fromB64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function randBytes(n) {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}

/* =========================
   Toast Notification System - Enhanced
   ========================= */

function showToast(message, type = 'info', duration = 3000) {
  const toast = $('toast');
  if (!toast) return;

  // Icon mapping
  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
  };

  const titles = {
    success: 'Thành công',
    error: 'Lỗi',
    info: 'Thông báo'
  };

  // Create toast structure
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div class="toast-icon">${icons[type] || 'ℹ'}</div>
    <div class="toast-content">
      <div class="toast-title">${titles[type] || 'Thông báo'}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close" onclick="this.parentElement.classList.remove('show')">×</button>
  `;
  
  // Trigger reflow for animation
  void toast.offsetWidth;
  
  toast.classList.add('show');

  // Auto hide
  setTimeout(() => {
    toast.classList.remove('show');
  }, duration);
}

function showSuccess(message) {
  showToast(message, 'success');
}

function showError(message) {
  showToast(message, 'error');
}

function showInfo(message) {
  showToast(message, 'info');
}

/* =========================
   Crypto Functions
   ========================= */

async function deriveKey(master, saltBytes, iterations) {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    TEXT.encode(master),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256"
    },
    baseKey,
    { name: "AES-GCM", length: AES.keyLength },
    false,
    ["encrypt", "decrypt"]
  );
}

async function aesEncrypt(key, plaintextBytes) {
  const iv = randBytes(AES.ivBytes);
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    plaintextBytes
  );
  return { iv: toB64(iv), ciphertext: toB64(new Uint8Array(ct)) };
}

async function aesDecrypt(key, ivB64, ctB64) {
  const iv = fromB64(ivB64);
  const ct = fromB64(ctB64);
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ct
  );
  return new Uint8Array(pt);
}

function loadMeta() {
  const raw = localStorage.getItem(LS_META);
  return raw ? JSON.parse(raw) : null;
}

function saveMeta(meta) {
  localStorage.setItem(LS_META, JSON.stringify(meta));
}

function loadData() {
  const raw = localStorage.getItem(LS_DATA);
  return raw ? JSON.parse(raw) : null;
}

function saveData(data) {
  localStorage.setItem(LS_DATA, JSON.stringify(data));
}

function vaultExists() {
  return !!(localStorage.getItem(LS_META) && localStorage.getItem(LS_DATA));
}

function clearVaultEverywhere() {
  localStorage.removeItem(LS_META);
  localStorage.removeItem(LS_DATA);
  sessionStorage.removeItem(SS_MASTER);
}

function nowISO() { return new Date().toISOString(); }

function softLock() {
  sessionStorage.removeItem(SS_MASTER);
}

async function createNewVault(master) {
  if (master.length < 10) throw new Error("Master key nên ít nhất 10 ký tự (khuyên dài hơn).");

  const salt = randBytes(KDF_DEFAULT.saltBytes);
  const key = await deriveKey(master, salt, KDF_DEFAULT.iterations);

  const verifierPlain = TEXT.encode("vault_verifier_v1");
  const verifier = await aesEncrypt(key, verifierPlain);

  const emptyVault = {
    version: VAULT_VERSION,
    entries: []
  };
  const vaultBytes = TEXT.encode(JSON.stringify(emptyVault));
  const encryptedVault = await aesEncrypt(key, vaultBytes);

  const meta = {
    version: VAULT_VERSION,
    kdf: "PBKDF2",
    hash: "SHA-256",
    iterations: KDF_DEFAULT.iterations,
    salt: toB64(salt),
    verifier,
    createdAt: nowISO(),
    updatedAt: nowISO()
  };

  saveMeta(meta);
  saveData(encryptedVault);
}

async function unlockWithMaster(master) {
  const meta = loadMeta();
  const data = loadData();
  if (!meta || !data) throw new Error("Chưa có vault trên thiết bị này.");

  const salt = fromB64(meta.salt);
  const key = await deriveKey(master, salt, meta.iterations);

  try {
    const pt = await aesDecrypt(key, meta.verifier.iv, meta.verifier.ciphertext);
    const s = TEXT_DEC.decode(pt);
    if (s !== "vault_verifier_v1") throw new Error("Verifier mismatch");
  } catch (e) {
    throw new Error("Master key sai.");
  }

  return key;
}

async function decryptVault(key) {
  const enc = loadData();
  if (!enc) throw new Error("Không tìm thấy vault data.");

  const pt = await aesDecrypt(key, enc.iv, enc.ciphertext);
  const obj = JSON.parse(TEXT_DEC.decode(pt));
  if (!obj || obj.version !== VAULT_VERSION || !Array.isArray(obj.entries)) {
    throw new Error("Vault format không hợp lệ.");
  }
  return obj;
}

async function encryptAndSaveVault(key, vaultObj) {
  const bytes = TEXT.encode(JSON.stringify(vaultObj));
  const enc = await aesEncrypt(key, bytes);
  saveData(enc);

  const meta = loadMeta();
  if (meta) {
    meta.updatedAt = nowISO();
    saveMeta(meta);
  }
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/* =========================
   Helper: Get app icon
   ========================= */

function getAppIcon(appName) {
  const name = (appName || "").toLowerCase();
  const iconMap = {
    'gmail': '📧',
    'google': '🔍',
    'facebook': '👥',
    'instagram': '📷',
    'twitter': '🐦',
    'x': '❌',
    'linkedin': '💼',
    'github': '🐙',
    'slack': '💬',
    'discord': '🎮',
    'netflix': '🎬',
    'spotify': '🎵',
    'youtube': '📺',
    'amazon': '🛒',
    'apple': '🍎',
    'microsoft': '🪟',
    'dropbox': '📦',
    'trello': '📋',
    'zoom': '📹',
    'paypal': '💰',
    'banking': '🏦',
    'bank': '🏦',
    'email': '✉️',
    'olm': '📚'
  };

  for (const [key, icon] of Object.entries(iconMap)) {
    if (name.includes(key)) return icon;
  }

  return '🔐';
}

/* =========================
   Page: index.html
   ========================= */

async function initIndexPage() {
  const firstTimeBox = $("firstTimeBox");
  const loginBox = $("loginBox");
  if (!firstTimeBox || !loginBox) return;

  if (!vaultExists()) {
    firstTimeBox.classList.remove("hidden");
  } else {
    loginBox.classList.remove("hidden");
  }

  const createForm = $("createForm");
  const loginForm = $("loginForm");
  const wipeBtn = $("wipeBtn");

  createForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const m1 = $("newMaster").value;
    const m2 = $("newMaster2").value;
    if (m1 !== m2) {
      showError("Nhập lại master key không khớp");
      return;
    }
    try {
      showInfo("Đang tạo vault...");
      await createNewVault(m1);
      sessionStorage.setItem(SS_MASTER, m1);
      showSuccess("Vault đã được tạo!");
      setTimeout(() => {
        location.href = "./home.html";
      }, 800);
    } catch (err) {
      showError(err.message || String(err));
    }
  });

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const master = $("master").value;
    try {
      showInfo("Đang mở khóa...");
      await unlockWithMaster(master);
      sessionStorage.setItem(SS_MASTER, master);
      showSuccess("Đăng nhập thành công!");
      setTimeout(() => {
        location.href = "./home.html";
      }, 800);
    } catch (err) {
      showError(err.message || String(err));
    }
  });

  wipeBtn?.addEventListener("click", () => {
    const ok = confirm("Bạn chắc chắn muốn xóa sạch vault trên thiết bị này?\n\n⚠️ CẢNH BÁO: Không thể khôi phục nếu không có backup!");
    if (!ok) return;
    clearVaultEverywhere();
    showSuccess("Đã xóa vault");
    setTimeout(() => location.reload(), 1000);
  });
}

/* =========================
   Page: home.html
   ========================= */

async function initHomePage() {
  const vaultGrid = $("vaultGrid");
  const emptyState = $("emptyState");
  if (!vaultGrid) return;

  const statusText = $("statusText");
  const statusBadge = $("statusBadge");
  const search = $("search");
  const refreshBtn = $("refreshBtn");
  const addBtn = $("addBtn");
  const importFile = $("importFile");
  const exportBtn = $("exportBtn");
  const lockBtn = $("lockBtn");

  const master = sessionStorage.getItem(SS_MASTER);
  if (!master) {
    showError("Bạn chưa đăng nhập hoặc phiên đã hết");
    setTimeout(() => {
      location.href = "./index.html";
    }, 2000);
    return;
  }

  // Auto-lock after 10 minutes idle
  const IDLE_MS = 10 * 60 * 1000;
  let idleTimer = null;
  const bumpIdle = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      softLock();
      showInfo("Đã tự khóa do không hoạt động");
      setTimeout(() => {
        location.href = "./index.html";
      }, 2000);
    }, IDLE_MS);
  };
  ["click", "keydown", "mousemove", "touchstart"].forEach(evt => 
    window.addEventListener(evt, bumpIdle, { passive: true })
  );
  bumpIdle();

  let key;
  let vault;

  async function loadAndRender() {
    statusText.textContent = "Đang giải mã...";
    key = await unlockWithMaster(master);
    vault = await decryptVault(key);
    statusText.textContent = `${vault.entries.length} mục`;
    renderCards();
  }

  function maskPassword(pw) {
    if (!pw) return "";
    return "•".repeat(Math.min(12, Math.max(6, pw.length)));
  }

  async function copyToClipboard(text, type = 'password') {
    try {
      await navigator.clipboard.writeText(text || "");
      showSuccess(`Đã copy ${type}!`);
    } catch {
      showError("Không copy được. Vui lòng thử lại.");
    }
  }

  function renderCards() {
    const q = (search?.value || "").trim().toLowerCase();
    const entries = vault.entries
      .slice()
      .sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt))
      .filter(e => {
        if (!q) return true;
        return [e.app, e.username, e.note].some(x => (x || "").toLowerCase().includes(q));
      });

    vaultGrid.innerHTML = "";

    if (entries.length === 0) {
      vaultGrid.classList.add('hidden');
      emptyState?.classList.remove('hidden');
      return;
    }

    vaultGrid.classList.remove('hidden');
    emptyState?.classList.add('hidden');

    entries.forEach((entry, idx) => {
      const card = document.createElement('div');
      card.className = 'vault-card';
      card.style.animationDelay = `${idx * 0.05}s`;

      const icon = getAppIcon(entry.app);

      card.innerHTML = `
        <div class="card-header-row">
          <div class="card-app-icon">${icon}</div>
          <div class="card-app-info">
            <div class="card-app-name" title="${entry.app || ''}">${entry.app || 'Không rõ'}</div>
            <div class="card-username" title="${entry.username || ''}">${entry.username || 'Không có username'}</div>
          </div>
          <div class="card-actions-quick">
            <button class="btn btn-icon btn-secondary" title="Sửa" data-action="edit">
              ✏️
            </button>
            <button class="btn btn-icon btn-danger-outline" title="Xóa" data-action="delete">
              🗑️
            </button>
          </div>
        </div>

        <div class="card-body">
          <div class="card-field">
            <div class="card-field-label">Username</div>
            <div class="card-field-value">
              <span class="field-text">${entry.username || ''}</span>
              <button class="field-copy-btn" title="Copy username" data-copy="username">📋</button>
            </div>
          </div>

          <div class="card-field">
            <div class="card-field-label">Password</div>
            <div class="card-field-value" data-field="password">
              <span class="field-text field-hidden" data-pw-text>${maskPassword(entry.password)}</span>
              <button class="field-copy-btn" title="Copy password" data-copy="password">📋</button>
            </div>
          </div>
        </div>

        ${entry.note ? `
          <div class="card-note">
            💬 ${entry.note}
          </div>
        ` : ''}

        <div class="card-footer">
          <button class="btn btn-secondary" data-action="show-password">
            <span>👁️</span>
            <span>Hiện/Ẩn</span>
          </button>
        </div>
      `;

      // Event listeners
      const editBtn = card.querySelector('[data-action="edit"]');
      const deleteBtn = card.querySelector('[data-action="delete"]');
      const showPwBtn = card.querySelector('[data-action="show-password"]');
      const copyUsernameBtn = card.querySelector('[data-copy="username"]');
      const copyPasswordBtn = card.querySelector('[data-copy="password"]');
      const pwField = card.querySelector('[data-field="password"]');
      const pwText = card.querySelector('[data-pw-text]');

      let pwVisible = false;

      editBtn?.addEventListener('click', () => openModal(entry));

      deleteBtn?.addEventListener('click', async () => {
        const ok = confirm(`Xóa tài khoản "${entry.app}"?\n\nHành động này không thể hoàn tác.`);
        if (!ok) return;
        vault.entries = vault.entries.filter(x => x.id !== entry.id);
        await encryptAndSaveVault(key, vault);
        showSuccess("Đã xóa mục");
        await loadAndRender();
      });

      showPwBtn?.addEventListener('click', () => {
        pwVisible = !pwVisible;
        if (pwVisible) {
          pwText.textContent = entry.password || '';
          pwText.classList.remove('field-hidden');
        } else {
          pwText.textContent = maskPassword(entry.password);
          pwText.classList.add('field-hidden');
        }
      });

      copyUsernameBtn?.addEventListener('click', () => {
        copyToClipboard(entry.username, 'username');
      });

      copyPasswordBtn?.addEventListener('click', () => {
        copyToClipboard(entry.password, 'password');
      });

      vaultGrid.appendChild(card);
    });
  }

  search?.addEventListener("input", renderCards);
  
  refreshBtn?.addEventListener("click", async () => {
    showInfo("Đang tải lại...");
    await loadAndRender();
    showSuccess("Đã tải lại");
  });

  // Modal add/edit
  const modal = $("modal");
  const modalTitle = $("modalTitle");
  const entryForm = $("entryForm");
  const cancelBtn = $("cancelBtn");
  const modalClose = $("modalClose");
  const togglePw = $("togglePw");

  function openModal(entry = null) {
    $("entryId").value = entry?.id || "";
    $("appName").value = entry?.app || "";
    $("username").value = entry?.username || "";
    $("password").value = entry?.password || "";
    $("note").value = entry?.note || "";
    modalTitle.textContent = entry ? "✏️ Sửa tài khoản" : "➕ Thêm tài khoản";
    $("password").type = "password";
    togglePw.innerHTML = "👁️";
    modal.classList.remove("hidden");
    setTimeout(() => $("appName").focus(), 100);
  }

  function closeModal() {
    modal.classList.add("hidden");
    entryForm.reset();
    $("entryId").value = "";
  }

  addBtn?.addEventListener("click", () => openModal(null));
  cancelBtn?.addEventListener("click", closeModal);
  modalClose?.addEventListener("click", closeModal);
  
  modal?.addEventListener("click", (e) => {
    if (e.target === modal || e.target.classList.contains('modal-backdrop')) {
      closeModal();
    }
  });

  togglePw?.addEventListener("click", () => {
    const pw = $("password");
    const isHidden = pw.type === "password";
    pw.type = isHidden ? "text" : "password";
    togglePw.innerHTML = isHidden ? "🙈" : "👁️";
  });

  entryForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("entryId").value || uid();
    const now = nowISO();

    const entry = {
      id,
      app: $("appName").value.trim(),
      username: $("username").value.trim(),
      password: $("password").value,
      note: ($("note").value || "").trim(),
      createdAt: now,
      updatedAt: now
    };

    const idx = vault.entries.findIndex(x => x.id === id);
    if (idx >= 0) {
      entry.createdAt = vault.entries[idx].createdAt || now;
      vault.entries[idx] = entry;
      showSuccess("Đã cập nhật!");
    } else {
      vault.entries.push(entry);
      showSuccess("Đã thêm mục mới!");
    }

    await encryptAndSaveVault(key, vault);
    closeModal();
    await loadAndRender();
  });

  // Export backup
  exportBtn?.addEventListener("click", async () => {
    const meta = loadMeta();
    const data = loadData();
    if (!meta || !data) {
      showError("Không có dữ liệu để export");
      return;
    }

    const backup = {
      kind: "local-password-vault-backup",
      formatVersion: 1,
      exportedAt: nowISO(),
      meta,
      data
    };

    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const filename = `vault-backup-${new Date().toISOString().slice(0, 10)}.json`;

    try {
      const file = new File([blob], filename, { type: "application/json" });

      const canShareFiles =
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        (typeof navigator.canShare !== "function" || navigator.canShare({ files: [file] }));

      if (canShareFiles) {
        await navigator.share({
          title: "Vault Backup",
          text: "Backup vault (đã mã hóa). Hãy lưu vào Files/iCloud/Drive.",
          files: [file],
        });
        showSuccess("Đã mở chia sẻ backup");
        return;
      }
    } catch (e) {
      // Fall through to download
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    showSuccess("Đã export backup");
  });

  // Import from file
  importFile?.addEventListener("change", async () => {
    const file = importFile.files?.[0];
    importFile.value = "";
    if (!file) return;

    try {
      showInfo("Đang đọc file...");
      const text = await file.text();
      const backup = JSON.parse(text);

      if (backup?.kind !== "local-password-vault-backup" || !backup?.meta || !backup?.data) {
        showError("File backup không đúng định dạng");
        return;
      }

      const ok = confirm(
        "⚠️ Import sẽ ghi đè vault hiện tại trên thiết bị này.\n\nMẹo an toàn: hãy Export backup hiện tại trước khi Import.\n\nTiếp tục?"
      );
      if (!ok) return;

      saveMeta(backup.meta);
      saveData(backup.data);

      softLock();
      showSuccess("Import xong! Vui lòng đăng nhập lại.");
      setTimeout(() => {
        location.href = "./index.html";
      }, 2000);
    } catch (err) {
      showError("Không import được: " + (err.message || String(err)));
    }
  });

  // Lock
  lockBtn?.addEventListener("click", () => {
    softLock();
    showInfo("Đã khóa vault");
    setTimeout(() => {
      location.href = "./index.html";
    }, 1000);
  });

  // Initial load
  try {
    await loadAndRender();
    showSuccess("Vault đã mở");
  } catch (err) {
    showError(err.message || String(err));
    softLock();
    setTimeout(() => {
      location.href = "./index.html";
    }, 2000);
  }
}

/* =========================
   Boot
   ========================= */

(function boot() {
  initIndexPage();
  initHomePage();
})();