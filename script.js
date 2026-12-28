const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const overlay = document.getElementById("overlay");
const pageTitle = document.getElementById("pageTitle");
const navItems = [...document.querySelectorAll(".nav-item")];
const dashboardView = document.getElementById("dashboardView");
const dynamicBillView = document.getElementById("dynamicBillView");
const extraStockView = document.getElementById("extraStockView");
const billNotes = document.getElementById("billNotes");
const notepadTabs = document.getElementById("notepadTabs");
const addNotepad = document.getElementById("addNotepad");
const notepadTitle = document.getElementById("notepadTitle");
const saveNotepadToComputer = document.getElementById("saveNotepadToComputer");
const deleteNotepad = document.getElementById("deleteNotepad");
const addStockForm = document.getElementById("addStockForm");
const stockName = document.getElementById("stockName");
const stockImage = document.getElementById("stockImage");
const stockGrid = document.getElementById("stockGrid");
const stockEmpty = document.getElementById("stockEmpty");
const notepadsStorageKey = "vestige-dynamic-bill-notepads";
const legacyNotesStorageKey = "vestige-dynamic-bill-notes";
const notepadsExpiryStorageKey = "vestige-dynamic-bill-notepads-expires-at";
const notepadsRetentionMs = 30 * 24 * 60 * 60 * 1000;
const maxTimeoutMs = 2_147_483_647;

let stockItems = [];
let notepads = [];
let activeNotepadId = "";
let saveTimer;
let notepadsExpiryTimer;
let cloudReady = false;

function createDefaultNotepad(text = "") {
  return {
    id: crypto.randomUUID(),
    title: "Notepad 1",
    text
  };
}

function clearExpiredNotepads() {
  const storedExpiry = localStorage.getItem(notepadsExpiryStorageKey);
  if (storedExpiry === null) return false;

  const expiresAt = Number(storedExpiry);
  if (!Number.isFinite(expiresAt)) {
    localStorage.removeItem(notepadsExpiryStorageKey);
    return false;
  }
  if (expiresAt > Date.now()) return false;

  localStorage.removeItem(notepadsStorageKey);
  localStorage.removeItem(legacyNotesStorageKey);
  localStorage.removeItem(notepadsExpiryStorageKey);
  return true;
}

function scheduleNotepadsExpiry() {
  clearTimeout(notepadsExpiryTimer);
  const storedExpiry = localStorage.getItem(notepadsExpiryStorageKey);
  if (storedExpiry === null) return;

  const expiresAt = Number(storedExpiry);
  if (!Number.isFinite(expiresAt)) return;

  notepadsExpiryTimer = setTimeout(() => {
    if (clearExpiredNotepads()) {
      notepads = [createDefaultNotepad()];
      activeNotepadId = notepads[0].id;
      saveNotepads();
      renderNotepads();
      return;
    }
    scheduleNotepadsExpiry();
  }, Math.min(expiresAt - Date.now(), maxTimeoutMs));
}

const expiredNotepads = clearExpiredNotepads();
try {
  notepads = JSON.parse(localStorage.getItem(notepadsStorageKey)) || [];
} catch {
  notepads = [];
}

if (notepads.length === 0) {
  notepads = [createDefaultNotepad(
    expiredNotepads ? "" : localStorage.getItem(legacyNotesStorageKey) || ""
  )];
}

activeNotepadId = notepads[0].id;

function saveNotepads() {
  localStorage.setItem(notepadsStorageKey, JSON.stringify(notepads));
  localStorage.removeItem(legacyNotesStorageKey);
  localStorage.setItem(notepadsExpiryStorageKey, String(Date.now() + notepadsRetentionMs));
  scheduleNotepadsExpiry();
  queueCloudSave();
}

async function loadCloudData() {
  try {
    const response = await fetch("/api/data");
    if (!response.ok) return;

    const data = await response.json();
    cloudReady = true;

    if (Array.isArray(data.notepads) && data.notepads.length > 0) {
      notepads = data.notepads;
      if (!notepads.some((notepad) => notepad.id === activeNotepadId)) {
        activeNotepadId = notepads[0].id;
      }
      saveNotepads();
      renderNotepads();
    }

    if (Array.isArray(data.stockItems)) {
      stockItems = data.stockItems;
      saveStockItems(false);
      renderStockItems();
      loadCloudData();
      loadCloudData();
    }
  } catch {
    cloudReady = false;
  }
}

function queueCloudSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      const response = await fetch("/api/data", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockItems, notepads })
      });
      cloudReady = response.ok;
    } catch {
      cloudReady = false;
    }
  }, 400);
}

function getActiveNotepad() {
  return notepads.find((notepad) => notepad.id === activeNotepadId) || notepads[0];
}

function renderNotepads() {
  notepadTabs.innerHTML = "";

  notepads.forEach((notepad) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `notepad-tab${notepad.id === activeNotepadId ? " active" : ""}`;
    tab.setAttribute("role", "tab");
    tab.textContent = notepad.title;
    tab.addEventListener("click", () => {
      activeNotepadId = notepad.id;
      renderNotepads();
    });
    notepadTabs.appendChild(tab);
  });

  const active = getActiveNotepad();
  notepadTitle.value = active.title;
  billNotes.value = active.text;
  deleteNotepad.disabled = notepads.length === 1;
}

billNotes.addEventListener("input", () => {
  getActiveNotepad().text = billNotes.value;
  saveNotepads();
});

notepadTitle.addEventListener("input", () => {
  const active = getActiveNotepad();
  active.title = notepadTitle.value.trim() || "Untitled";
  saveNotepads();

  const activeTab = notepadTabs.querySelector(".notepad-tab.active");
  if (activeTab) activeTab.textContent = active.title;
});

saveNotepadToComputer.addEventListener("click", () => {
  const active = getActiveNotepad();
  const filename = active.title
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "") || "Notepad";
  const downloadUrl = URL.createObjectURL(
    new Blob([active.text], { type: "text/plain;charset=utf-8" })
  );
  const downloadLink = document.createElement("a");
  downloadLink.href = downloadUrl;
  downloadLink.download = `${filename}.txt`;
  downloadLink.click();
  setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
});

addNotepad.addEventListener("click", () => {
  const notepad = {
    id: crypto.randomUUID(),
    title: `Notepad ${notepads.length + 1}`,
    text: ""
  };
  notepads.push(notepad);
  activeNotepadId = notepad.id;
  saveNotepads();
  renderNotepads();
  notepadTitle.select();
});

deleteNotepad.addEventListener("click", () => {
  if (notepads.length === 1) return;

  const currentIndex = notepads.findIndex((notepad) => notepad.id === activeNotepadId);
  notepads = notepads.filter((notepad) => notepad.id !== activeNotepadId);
  activeNotepadId = notepads[Math.max(0, currentIndex - 1)].id;
  saveNotepads();
  renderNotepads();
});

try {
  stockItems = JSON.parse(localStorage.getItem("vestige-extra-stock")) || [];
} catch {
  stockItems = [];
}
if (localStorage.getItem(notepadsExpiryStorageKey)) {
  scheduleNotepadsExpiry();
} else {
  saveNotepads();
}
renderNotepads();

function closeMenu() {
  sidebar.classList.remove("open");
  overlay.classList.remove("visible");
  menuToggle.setAttribute("aria-expanded", "false");
}

function selectPage(name) {
  pageTitle.textContent = name;
  const showDynamicBill = name === "Dynamic Bill";
  const showExtraStock = name === "Extra Stock";

  dashboardView.hidden = showDynamicBill || showExtraStock;
  dynamicBillView.hidden = !showDynamicBill;
  extraStockView.hidden = !showExtraStock;

  navItems.forEach((item) => {
    item.classList.toggle("active", item.dataset.page === name);
  });

  closeMenu();
}

menuToggle.addEventListener("click", () => {
  const isOpen = sidebar.classList.toggle("open");
  overlay.classList.toggle("visible", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

overlay.addEventListener("click", closeMenu);

document.querySelectorAll("[data-page]").forEach((item) => {
  item.addEventListener("click", () => selectPage(item.dataset.page));
});

function saveStockItems(syncCloud = true) {
  try {
    localStorage.setItem("vestige-extra-stock", JSON.stringify(stockItems));
  } catch {
    alert("The image is too large to save in this browser.");
  }

  if (syncCloud) queueCloudSave();
}

function placeholderIcon() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4V5Zm2 2v10h12V7H6Zm1.5 8 2.5-3 2 2.2 2.5-3.2 3.5 4H7.5Z"/></svg>';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderStockItems() {
  stockGrid.innerHTML = "";
  stockEmpty.classList.toggle("hidden", stockItems.length > 0);

  stockItems.forEach((item) => {
    const safeName = escapeHtml(item.name);
    const card = document.createElement("article");
    card.className = "stock-item";
    card.innerHTML = `
      <button class="remove-stock-item" type="button" aria-label="Remove ${safeName}">
        <svg viewBox="0 0 24 24"><path d="M7 7h10l-1 12H8L7 7Zm3-3h4l1 1H9l1-1ZM6 6h12v2H6V6Z"/></svg>
      </button>
      <div class="stock-item-image">
        ${item.image ? `<img src="${item.image}" alt="${safeName}" />` : placeholderIcon()}
      </div>
      <h3 class="stock-item-name" title="${safeName}">${safeName}</h3>
      <div class="stock-counter">
        <button type="button" class="decrement" aria-label="Decrease ${safeName}" ${item.count === 0 ? "disabled" : ""}>-</button>
        <div class="stock-count">${item.count}</div>
        <button type="button" class="increment" aria-label="Increase ${safeName}">+</button>
      </div>
    `;

    card.querySelector(".decrement").addEventListener("click", () => {
      item.count = Math.max(0, item.count - 1);
      saveStockItems();
      renderStockItems();
    });

    card.querySelector(".increment").addEventListener("click", () => {
      item.count += 1;
      saveStockItems();
      renderStockItems();
    });

    card.querySelector(".remove-stock-item").addEventListener("click", () => {
      stockItems = stockItems.filter((stockItem) => stockItem.id !== item.id);
      saveStockItems();
      renderStockItems();
    });

    stockGrid.appendChild(card);
  });
}

addStockForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = stockName.value.trim();
  if (!name) return;

  const imageFile = stockImage.files[0];
  if (!imageFile) {
    stockItems.push({ id: crypto.randomUUID(), name, image: "", count: 0 });
    stockName.value = "";
    addStockForm.reset();
    saveStockItems();
    renderStockItems();
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    stockItems.push({ id: crypto.randomUUID(), name, image: reader.result, count: 0 });
    stockName.value = "";
    addStockForm.reset();
    saveStockItems();
    renderStockItems();
  };
  reader.readAsDataURL(imageFile);
});

renderStockItems();
