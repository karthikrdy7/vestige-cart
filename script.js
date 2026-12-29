import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;

const authScreen = document.getElementById("authScreen");
const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginSubmit = document.getElementById("loginSubmit");
const authMessage = document.getElementById("authMessage");
const appShell = document.getElementById("appShell");
const appMessage = document.getElementById("appMessage");
const profileEmail = document.getElementById("profileEmail");
const signOutButton = document.getElementById("signOutButton");
const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");
const overlay = document.getElementById("overlay");
const pageTitle = document.getElementById("pageTitle");
const navItems = [...document.querySelectorAll(".nav-item")];
const dashboardView = document.getElementById("dashboardView");
const dynamicBillView = document.getElementById("dynamicBillView");
const extraStockView = document.getElementById("extraStockView");
const stockForm = document.getElementById("addStockForm");
const stockName = document.getElementById("stockName");
const stockPrice = document.getElementById("stockPrice");
const stockImage = document.getElementById("stockImage");
const stockMessage = document.getElementById("stockMessage");
const stockCategory = document.getElementById("stockCategory");
const stockCategoryNav = document.getElementById("stockCategoryNav");
const stockCategoryForm = document.getElementById("stockCategoryForm");
const stockCategoryName = document.getElementById("stockCategoryName");
const stockCategoryMessage = document.getElementById("stockCategoryMessage");
const cancelStockCategory = document.getElementById("cancelStockCategory");
const stockGrid = document.getElementById("stockGrid");
const stockEmpty = document.getElementById("stockEmpty");
const stockSearch = document.getElementById("stockSearch");
const stockSearchCount = document.getElementById("stockSearchCount");
const invoiceForm = document.getElementById("invoiceForm");
const invoiceDate = document.getElementById("invoiceDate");
const customerName = document.getElementById("customerName");
const invoiceLines = document.getElementById("invoiceLines");
const addInvoiceLineButton = document.getElementById("addInvoiceLine");
const invoiceTax = document.getElementById("invoiceTax");
const invoiceSubtotal = document.getElementById("invoiceSubtotal");
const invoiceTotal = document.getElementById("invoiceTotal");
const saveInvoiceButton = document.getElementById("saveInvoiceButton");
const invoiceMessage = document.getElementById("invoiceMessage");
const invoiceList = document.getElementById("invoiceList");
const invoiceEmpty = document.getElementById("invoiceEmpty");
const invoicePanel = document.getElementById("invoicePanel");
const notepadPanel = document.getElementById("notepadPanel");
const billPanelTabs = [...document.querySelectorAll("[data-bill-panel]")];
const billNotes = document.getElementById("billNotes");
const notepadTabs = document.getElementById("notepadTabs");
const addNotepad = document.getElementById("addNotepad");
const notepadTitle = document.getElementById("notepadTitle");
const saveNotepadToComputer = document.getElementById("saveNotepadToComputer");
const deleteNotepad = document.getElementById("deleteNotepad");
const stockItemsStorageBucket = "product-images";
const defaultStockCategories = [
  "Health",
  "Nutrition",
  "Hair Care",
  "Skin & Body Care",
  "Oral Care",
  "Home Care",
  "Agriculture",
  "Makeup",
  "Personal Hygiene",
  "Apparel",
  "Electronics"
];
const notepadsStorageKey = "vestige-dynamic-bill-notepads";
const legacyNotesStorageKey = "vestige-dynamic-bill-notes";
const notepadsExpiryStorageKey = "vestige-dynamic-bill-notepads-expires-at";
const notepadsRetentionMs = 30 * 24 * 60 * 60 * 1000;
const maxTimeoutMs = 2_147_483_647;

let currentUser = null;
let stockItems = [];
let stockCategories = [];
let selectedStockCategory = "All";
let invoices = [];
let notepads = [];
let activeNotepadId = "";
let notepadsExpiryTimer;

function setMessage(element, message, kind = "error") {
  element.textContent = message;
  element.classList.toggle("success", kind === "success");
  element.hidden = !message;
}

function displayError(error) {
  if (error instanceof Error) return error.message;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return String(error);
}

function localDateString() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(Number(value) || 0);
}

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

function getActiveNotepad() {
  return notepads.find((notepad) => notepad.id === activeNotepadId) || notepads[0];
}

function saveNotepads() {
  localStorage.setItem(notepadsStorageKey, JSON.stringify(notepads));
  localStorage.removeItem(legacyNotesStorageKey);
  localStorage.setItem(notepadsExpiryStorageKey, String(Date.now() + notepadsRetentionMs));
  scheduleNotepadsExpiry();
}

function renderNotepads() {
  notepadTabs.replaceChildren();

  notepads.forEach((notepad) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = `notepad-tab${notepad.id === activeNotepadId ? " active" : ""}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(notepad.id === activeNotepadId));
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

function initializeNotepads() {
  const expired = clearExpiredNotepads();
  try {
    notepads = JSON.parse(localStorage.getItem(notepadsStorageKey)) || [];
  } catch {
    notepads = [];
  }

  if (!Array.isArray(notepads) || notepads.length === 0) {
    const legacyText = expired ? "" : localStorage.getItem(legacyNotesStorageKey) || "";
    notepads = [createDefaultNotepad(legacyText)];
  }

  activeNotepadId = notepads[0].id;
  if (localStorage.getItem(notepadsExpiryStorageKey)) {
    scheduleNotepadsExpiry();
  } else {
    saveNotepads();
  }
  renderNotepads();
}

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

function showBillPanel(name) {
  const showInvoices = name === "invoices";
  invoicePanel.hidden = !showInvoices;
  notepadPanel.hidden = showInvoices;
  billPanelTabs.forEach((tab) => {
    const active = tab.dataset.billPanel === name;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
}

function bindNavigation() {
  menuToggle.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    overlay.classList.toggle("visible", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  overlay.addEventListener("click", closeMenu);

  document.querySelectorAll("[data-page]").forEach((item) => {
    item.addEventListener("click", () => selectPage(item.dataset.page));
  });

  billPanelTabs.forEach((tab) => {
    tab.addEventListener("click", () => showBillPanel(tab.dataset.billPanel));
  });
}

function bindNotepad() {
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
}

function updateInvoiceTotals() {
  const subtotal = [...invoiceLines.querySelectorAll(".invoice-line")].reduce((total, row) => {
    const quantity = Number(row.querySelector(".invoice-item-quantity").value) || 0;
    const price = Number(row.querySelector(".invoice-item-price").value) || 0;
    return total + Math.round((quantity * price + Number.EPSILON) * 100) / 100;
  }, 0);
  const tax = Number(invoiceTax.value) || 0;
  const roundedSubtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
  const roundedTotal = Math.round((roundedSubtotal + tax + Number.EPSILON) * 100) / 100;

  invoiceSubtotal.textContent = formatCurrency(roundedSubtotal);
  invoiceTotal.textContent = formatCurrency(roundedTotal);
}

function createInvoiceField(labelText, control, className = "") {
  const label = document.createElement("label");
  if (className) label.className = className;
  const caption = document.createElement("span");
  caption.textContent = labelText;
  label.append(caption, control);
  return label;
}

function refreshProductSelect(select) {
  const selectedId = select.value;
  select.replaceChildren();

  const customOption = document.createElement("option");
  customOption.value = "";
  customOption.textContent = "Custom item";
  select.appendChild(customOption);

  stockItems.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    select.appendChild(option);
  });

  if (stockItems.some((item) => item.id === selectedId)) {
    select.value = selectedId;
  }
}

function refreshInvoiceProductOptions() {
  invoiceLines.querySelectorAll(".invoice-product").forEach(refreshProductSelect);
}

function updateInvoiceLineButtons() {
  const rows = [...invoiceLines.querySelectorAll(".invoice-line")];
  rows.forEach((row) => {
    row.querySelector(".remove-invoice-line").disabled = rows.length === 1;
  });
}

function addInvoiceLine(item = {}) {
  const row = document.createElement("div");
  row.className = "invoice-line";

  const productSelect = document.createElement("select");
  productSelect.className = "invoice-product";
  productSelect.setAttribute("aria-label", "Choose stock item");
  refreshProductSelect(productSelect);

  const nameInput = document.createElement("input");
  nameInput.className = "invoice-item-name";
  nameInput.type = "text";
  nameInput.required = true;
  nameInput.value = item.item_name || "";

  const quantityInput = document.createElement("input");
  quantityInput.className = "invoice-item-quantity";
  quantityInput.type = "number";
  quantityInput.min = "0.001";
  quantityInput.step = "0.001";
  quantityInput.value = String(item.quantity ?? 1);
  quantityInput.required = true;

  const priceInput = document.createElement("input");
  priceInput.className = "invoice-item-price";
  priceInput.type = "number";
  priceInput.min = "0";
  priceInput.step = "0.01";
  priceInput.value = String(item.unit_price ?? 0);
  priceInput.required = true;

  const nameLabel = createInvoiceField("Item description", nameInput, "invoice-item-name-field");
  const quantityLabel = createInvoiceField("Quantity", quantityInput);
  const priceLabel = createInvoiceField("Unit price", priceInput);

  const removeButton = document.createElement("button");
  removeButton.className = "remove-invoice-line";
  removeButton.type = "button";
  removeButton.setAttribute("aria-label", "Remove item");
  removeButton.textContent = "×";

  productSelect.addEventListener("change", () => {
    const product = stockItems.find((stockItem) => stockItem.id === productSelect.value);
    if (!product) return;
    nameInput.value = product.name;
    priceInput.value = String(product.unit_price ?? 0);
    updateInvoiceTotals();
  });
  quantityInput.addEventListener("input", updateInvoiceTotals);
  priceInput.addEventListener("input", updateInvoiceTotals);
  removeButton.addEventListener("click", () => {
    row.remove();
    updateInvoiceLineButtons();
    updateInvoiceTotals();
  });

  row.append(
    productSelect,
    nameLabel,
    quantityLabel,
    priceLabel,
    removeButton
  );

  if (item.product_id && stockItems.some((stockItem) => stockItem.id === item.product_id)) {
    productSelect.value = item.product_id;
  }
  invoiceLines.appendChild(row);
  updateInvoiceLineButtons();
  updateInvoiceTotals();
}

function renderInvoices() {
  invoiceList.replaceChildren();
  invoiceEmpty.hidden = invoices.length > 0;

  invoices.forEach((invoice) => {
    const card = document.createElement("article");
    card.className = "invoice-card";

    const heading = document.createElement("div");
    heading.className = "invoice-card-heading";
    const number = document.createElement("strong");
    number.textContent = invoice.invoice_number;
    const status = document.createElement("span");
    status.className = "invoice-status";
    status.textContent = invoice.status;
    heading.append(number, status);

    const customer = document.createElement("p");
    customer.textContent = invoice.customer_name;
    const date = document.createElement("p");
    date.textContent = new Date(`${invoice.invoice_date}T00:00:00`).toLocaleDateString();
    const total = document.createElement("p");
    total.className = "invoice-card-total";
    total.textContent = formatCurrency(invoice.total_amount);

    const itemList = document.createElement("ul");
    itemList.className = "invoice-card-items";
    (invoice.invoice_items || []).forEach((item) => {
      const line = document.createElement("li");
      line.textContent = `${item.item_name} · ${item.quantity} × ${formatCurrency(item.unit_price)} = ${formatCurrency(item.line_total)}`;
      itemList.appendChild(line);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-invoice";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete bill";
    deleteButton.addEventListener("click", () => {
      void deleteInvoice(invoice);
    });

    card.append(heading, customer, date, itemList, total, deleteButton);
    invoiceList.appendChild(card);
  });
}

async function loadInvoices() {
  const { data, error } = await supabase
    .from("invoices")
    .select("id, invoice_number, customer_name, invoice_date, status, subtotal, tax_amount, total_amount, created_at, invoice_items(id, item_name, quantity, unit_price, line_total)")
    .order("created_at", { ascending: false });
  if (error) throw error;

  invoices = data || [];
  renderInvoices();
  const statValues = document.querySelectorAll(".stat-value");
  if (statValues[2]) statValues[2].textContent = String(invoices.length);
}

async function deleteInvoice(invoice) {
  if (!window.confirm(`Delete bill ${invoice.invoice_number}? This cannot be undone.`)) return;

  const { error } = await supabase.from("invoices").delete().eq("id", invoice.id);
  if (error) {
    setMessage(invoiceMessage, `Could not delete bill: ${error.message}`);
    return;
  }

  invoices = invoices.filter((item) => item.id !== invoice.id);
  renderInvoices();
  setMessage(invoiceMessage, "Bill deleted.", "success");
}

function getInvoiceLineValues() {
  return [...invoiceLines.querySelectorAll(".invoice-line")].map((row) => {
    const quantity = Number(row.querySelector(".invoice-item-quantity").value);
    const unitPrice = Number(row.querySelector(".invoice-item-price").value);
    const itemName = row.querySelector(".invoice-item-name").value.trim();
    return {
      product_id: row.querySelector(".invoice-product").value || null,
      item_name: itemName,
      quantity,
      unit_price: unitPrice
    };
  });
}

async function saveInvoice(event) {
  event.preventDefault();
  if (!invoiceForm.reportValidity()) return;

  const items = getInvoiceLineValues();
  if (items.length === 0 || items.some((item) =>
    !item.item_name || !Number.isFinite(item.quantity) || item.quantity <= 0 ||
    !Number.isFinite(item.unit_price) || item.unit_price < 0
  )) {
    setMessage(invoiceMessage, "Enter a description, quantity, and valid price for every item.");
    return;
  }

  const taxAmount = Number(invoiceTax.value);
  if (!Number.isFinite(taxAmount) || taxAmount < 0) {
    setMessage(invoiceMessage, "Tax amount must be zero or greater.");
    return;
  }

  const subtotal = items.reduce((sum, item) =>
    sum + Math.round((item.quantity * item.unit_price + Number.EPSILON) * 100) / 100, 0);
  const roundedTax = Math.round(taxAmount * 100) / 100;
  const invoiceNumber = `DB-${localDateString().replaceAll("-", "")}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  saveInvoiceButton.disabled = true;
  setMessage(invoiceMessage, "Saving bill...", "success");

  try {
    const { data: invoice, error: invoiceError } = await supabase
      .from("invoices")
      .insert({
        invoice_number: invoiceNumber,
        customer_name: customerName.value.trim(),
        invoice_date: invoiceDate.value,
        status: "issued",
        subtotal,
        tax_amount: roundedTax,
        total_amount: subtotal + roundedTax
      })
      .select("id")
      .single();
    if (invoiceError) throw invoiceError;

    const { error: itemsError } = await supabase
      .from("invoice_items")
      .insert(items.map((item) => ({ ...item, invoice_id: invoice.id })));

    if (itemsError) {
      const { error: cleanupError } = await supabase
        .from("invoices")
        .delete()
        .eq("id", invoice.id);
      if (cleanupError) {
        throw new Error(`${itemsError.message}. The empty bill could not be removed: ${cleanupError.message}`);
      }
      throw itemsError;
    }

    invoiceForm.reset();
    invoiceLines.replaceChildren();
    invoiceDate.value = localDateString();
    addInvoiceLine();
    try {
      await loadInvoices();
      setMessage(invoiceMessage, `Bill ${invoiceNumber} saved.`, "success");
    } catch (error) {
      setMessage(invoiceMessage, `Bill ${invoiceNumber} was saved, but the list could not refresh: ${displayError(error)}`, "success");
    }
  } catch (error) {
    setMessage(invoiceMessage, `Could not save bill: ${displayError(error)}`);
  } finally {
    saveInvoiceButton.disabled = false;
  }
}

function bindInvoiceForm() {
  invoiceDate.value = localDateString();
  addInvoiceLine();
  addInvoiceLineButton.addEventListener("click", () => addInvoiceLine());
  invoiceTax.addEventListener("input", updateInvoiceTotals);
  invoiceForm.addEventListener("submit", (event) => {
    void saveInvoice(event);
  });
}

function placeholderIcon() {
  const icon = document.createElement("span");
  icon.className = "stock-placeholder";
  icon.textContent = "Image unavailable";
  return icon;
}

function renderStockImage(container, item) {
  if (!item.imageUrl) {
    container.replaceChildren(placeholderIcon());
    return;
  }

  const image = document.createElement("img");
  image.src = item.imageUrl;
  image.alt = item.name;
  image.addEventListener("error", () => container.replaceChildren(placeholderIcon()));
  container.replaceChildren(image);
}

function availableStockCategories() {
  const seen = new Set(defaultStockCategories.map((category) => category.toLocaleLowerCase()));
  const customCategories = stockCategories.filter((category) => {
    const key = category.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  stockItems.forEach((item) => {
    const category = item.category.trim();
    const key = category.toLocaleLowerCase();
    if (category && !seen.has(key)) {
      seen.add(key);
      customCategories.push(category);
    }
  });
  return [...defaultStockCategories, ...customCategories];
}

function refreshStockCategoryControls() {
  const categories = availableStockCategories();
  const currentValue = stockCategory.value;
  stockCategory.replaceChildren(new Option("Choose a category", ""));
  stockCategory.options[0].disabled = true;
  categories.forEach((category) => stockCategory.add(new Option(category, category)));
  stockCategory.value = categories.includes(currentValue) ? currentValue : "";

  stockCategoryNav.replaceChildren();
  const categoryFilters = ["Most used", ...categories, "Uncategorized", "All"];
  categoryFilters.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stock-category-tab";
    button.textContent = category;
    button.setAttribute("aria-pressed", String(selectedStockCategory === category));
    button.addEventListener("click", () => {
      selectedStockCategory = category;
      renderStockItems();
    });
    stockCategoryNav.appendChild(button);
  });
  const addButton = document.createElement("button");
  addButton.type = "button";
  addButton.className = "stock-category-add";
  addButton.textContent = "+ Add category";
  addButton.addEventListener("click", () => {
    stockCategoryForm.hidden = false;
    stockCategoryName.focus();
  });
  stockCategoryNav.appendChild(addButton);
}

function renderStockItems() {
  stockGrid.replaceChildren();

  const query = stockSearch.value.trim().toLocaleLowerCase();
  const sortedItems = [...stockItems].sort((first, second) => second.count - first.count);
  const categoryItems = selectedStockCategory === "Most used"
    ? sortedItems.filter((item) => item.count > 0)
    : selectedStockCategory === "All"
      ? sortedItems
      : selectedStockCategory === "Uncategorized"
        ? sortedItems.filter((item) => !item.category)
        : sortedItems.filter((item) => item.category === selectedStockCategory);
  const filteredItems = query
    ? categoryItems.filter((item) => item.name.toLocaleLowerCase().includes(query))
    : categoryItems;

  stockEmpty.classList.toggle("hidden", filteredItems.length > 0);
  stockSearchCount.textContent = query
    ? `${filteredItems.length} of ${categoryItems.length} items`
    : `${categoryItems.length} ${categoryItems.length === 1 ? "item" : "items"}`;

  if (filteredItems.length === 0) {
    const emptyTitle = stockEmpty.querySelector("h3");
    const emptyDescription = stockEmpty.querySelector("p");
    if (query) {
      emptyTitle.textContent = "No matching stock items";
      emptyDescription.textContent = `No items match "${stockSearch.value.trim()}".`;
    } else if (selectedStockCategory === "Most used") {
      emptyTitle.textContent = "No most used items yet";
      emptyDescription.textContent = "Items appear here when their quantity is at least 1.";
    } else {
      emptyTitle.textContent = selectedStockCategory === "All"
        ? "No stock items yet"
        : `No items in ${selectedStockCategory}`;
      emptyDescription.textContent = selectedStockCategory === "All"
        ? "Add your first extra stock item above."
        : "Choose another category or add an item to this category.";
    }
  }

  refreshStockCategoryControls();
  filteredItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "stock-item";

    const removeButton = document.createElement("button");
    removeButton.className = "remove-stock-item";
    removeButton.type = "button";
    removeButton.setAttribute("aria-label", `Remove ${item.name}`);
    removeButton.textContent = "×";
    removeButton.addEventListener("click", () => {
      void deleteStockItem(item);
    });

    const image = document.createElement("div");
    image.className = "stock-item-image";
    image.dataset.stockImageId = item.id;
    renderStockImage(image, item);

    const name = document.createElement("h3");
    name.className = "stock-item-name";
    name.title = item.name;
    name.textContent = item.name;

    const price = document.createElement("p");
    price.className = "stock-unit-price";
    price.textContent = formatCurrency(item.unit_price);

    const categorySelect = document.createElement("select");
    categorySelect.className = "stock-item-category";
    categorySelect.setAttribute("aria-label", `Category for ${item.name}`);
    categorySelect.add(new Option("Uncategorized", ""));
    availableStockCategories().forEach((category) => {
      categorySelect.add(new Option(category, category));
    });
    categorySelect.value = item.category;
    categorySelect.addEventListener("change", () => {
      void changeStockCategory(item, categorySelect.value);
    });

    const counter = document.createElement("div");
    counter.className = "stock-counter";
    const decrement = document.createElement("button");
    decrement.className = "decrement";
    decrement.type = "button";
    decrement.textContent = "−";
    decrement.setAttribute("aria-label", `Decrease ${item.name}`);
    decrement.disabled = item.count === 0 || item.isUpdatingCount;
    decrement.addEventListener("click", () => {
      void changeStockCount(item, Math.max(0, item.count - 1));
    });

    const count = document.createElement("div");
    count.className = "stock-count";
    count.textContent = String(item.count);

    const increment = document.createElement("button");
    increment.className = "increment";
    increment.type = "button";
    increment.textContent = "+";
    increment.setAttribute("aria-label", `Increase ${item.name}`);
    increment.disabled = item.isUpdatingCount;
    increment.addEventListener("click", () => {
      void changeStockCount(item, item.count + 1);
    });

    counter.append(decrement, count, increment);
    card.append(removeButton, image, name, categorySelect, price, counter);
    stockGrid.appendChild(card);
  });

  stockCategoryNav.querySelectorAll(".stock-category-tab").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.textContent === selectedStockCategory));
  });
  const statValues = document.querySelectorAll(".stat-value");
  if (statValues[1]) statValues[1].textContent = String(stockItems.length);
  refreshInvoiceProductOptions();
}

async function loadStockItems() {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, image_path, quantity, unit_price, category, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;

  stockItems = (data || []).map((item) => ({
    id: item.id,
    name: item.name,
    count: item.quantity,
    unit_price: item.unit_price,
    category: item.category || "",
    imagePath: item.image_path,
    imageUrl: ""
  }));
  renderStockItems();

  const itemsWithImages = stockItems.filter((item) => item.imagePath);
  if (itemsWithImages.length === 0) return;

  const { data: signedImages, error: imageError } = await supabase.storage
    .from(stockItemsStorageBucket)
    .createSignedUrls(itemsWithImages.map((item) => item.imagePath), 3600);
  if (imageError) {
    setMessage(appMessage, `Items loaded, but product images could not be loaded: ${imageError.message}`);
    return;
  }

  const signedUrls = new Map(
    (signedImages || []).map((image) => [image.path, image.signedUrl])
  );
  itemsWithImages.forEach((item) => {
    item.imageUrl = signedUrls.get(item.imagePath) || "";
    const imageContainer = stockGrid.querySelector(`[data-stock-image-id="${CSS.escape(item.id)}"]`);
    if (imageContainer) renderStockImage(imageContainer, item);
  });
}

async function loadStockCategories() {
  const { data, error } = await supabase
    .from("stock_categories")
    .select("name")
    .order("name");
  if (error) throw error;
  stockCategories = (data || []).map((category) => category.name);
  renderStockItems();
}

async function changeStockCount(item, count) {
  if (item.isUpdatingCount) return;

  const previousCount = item.count;
  item.count = count;
  item.isUpdatingCount = true;
  renderStockItems();

  try {
    const { error } = await supabase
      .from("products")
      .update({ quantity: count })
      .eq("id", item.id);
    if (error) throw error;
  } catch (error) {
    item.count = previousCount;
    setMessage(appMessage, `Could not update ${item.name}: ${displayError(error)}`);
  } finally {
    item.isUpdatingCount = false;
    renderStockItems();
  }
}

async function changeStockCategory(item, category) {
  const { error } = await supabase
    .from("products")
    .update({ category: category || null })
    .eq("id", item.id);
  if (error) {
    setMessage(appMessage, `Could not update ${item.name}'s category: ${error.message}`);
    renderStockItems();
    return;
  }
  item.category = category;
  renderStockItems();
}

async function addStockCategory(event) {
  event.preventDefault();
  const name = stockCategoryName.value.trim();
  if (!name) return;
  if ([...defaultStockCategories, ...stockCategories].some((category) =>
    category.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    setMessage(stockCategoryMessage, "That category already exists.");
    return;
  }

  const submitButton = stockCategoryForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const { error } = await supabase.from("stock_categories").insert({
      user_id: currentUser.id,
      name
    });
    if (error) throw error;
    stockCategories.push(name);
    stockCategoryName.value = "";
    stockCategoryForm.hidden = true;
    setMessage(stockCategoryMessage, "");
    refreshStockCategoryControls();
    stockCategory.value = name;
    selectedStockCategory = name;
    renderStockItems();
  } catch (error) {
    setMessage(stockCategoryMessage, `Could not add category: ${displayError(error)}`);
  } finally {
    submitButton.disabled = false;
  }
}

async function deleteStockItem(item) {
  if (!window.confirm(`Remove ${item.name} from extra stock?`)) return;

  const { error } = await supabase.from("products").delete().eq("id", item.id);
  if (error) {
    setMessage(appMessage, `Could not remove ${item.name}: ${error.message}`);
    return;
  }

  stockItems = stockItems.filter((stockItem) => stockItem.id !== item.id);
  renderStockItems();
  if (item.imagePath) {
    const { error: imageError } = await supabase.storage
      .from(stockItemsStorageBucket)
      .remove([item.imagePath]);
    if (imageError) {
      setMessage(appMessage, `${item.name} was removed, but its image could not be deleted: ${imageError.message}`);
      return;
    }
  }
  setMessage(appMessage, `${item.name} removed.`, "success");
}

async function addStockItem(event) {
  event.preventDefault();
  const name = stockName.value.trim();
  const category = stockCategory.value;
  const unitPrice = Number(stockPrice.value);
  const imageFile = stockImage.files[0];
  const submitButton = stockForm.querySelector('button[type="submit"]');
  if (!name) return;
  if (!category) {
    setMessage(stockMessage, "Choose a category for this item.");
    return;
  }
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    setMessage(stockMessage, "Unit price must be zero or greater.");
    return;
  }
  if (imageFile && !imageFile.type.startsWith("image/")) {
    setMessage(stockMessage, "Choose a valid image file.");
    return;
  }
  if (imageFile && imageFile.size > 5 * 1024 * 1024) {
    setMessage(stockMessage, "Choose an image smaller than 5 MB.");
    return;
  }

  submitButton.disabled = true;
  setMessage(stockMessage, "Saving stock item...", "success");
  let imagePath = null;

  try {
    if (imageFile) {
      const safeFilename = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      imagePath = `${currentUser.id}/${crypto.randomUUID()}-${safeFilename}`;
      const { error: uploadError } = await supabase.storage
        .from(stockItemsStorageBucket)
        .upload(imagePath, imageFile, { contentType: imageFile.type, upsert: false });
      if (uploadError) throw uploadError;
    }

    const { error: insertError } = await supabase.from("products").insert({
      name,
      image_path: imagePath,
      category,
      unit_price: unitPrice,
      quantity: 0
    });
    if (insertError) {
      if (imagePath) {
        const { error: cleanupError } = await supabase.storage
          .from(stockItemsStorageBucket)
          .remove([imagePath]);
        if (cleanupError) {
          throw new Error(`${insertError.message}. The uploaded image could not be removed: ${cleanupError.message}`);
        }
      }
      throw insertError;
    }

    await loadStockItems();
    stockName.value = "";
    stockForm.reset();
    setMessage(stockMessage, "Stock item saved.", "success");
  } catch (error) {
    setMessage(stockMessage, `Could not save stock item: ${displayError(error)}`);
  } finally {
    submitButton.disabled = false;
  }
}

async function loadAppData() {
  setMessage(appMessage, "");
  const results = await Promise.allSettled([loadStockItems(), loadStockCategories(), loadInvoices()]);
  const errors = results
    .filter((result) => result.status === "rejected")
    .map((result) => displayError(result.reason));
  if (errors.length > 0) {
    setMessage(appMessage, `Some data could not be loaded: ${errors.join(" | ")}`);
  }
}

async function handleSession(session) {
  const nextUser = session?.user || null;
  const userChanged = nextUser?.id !== currentUser?.id;
  currentUser = nextUser;

  authScreen.hidden = Boolean(currentUser);
  appShell.hidden = !currentUser;

  if (!currentUser) {
    stockItems = [];
    stockCategories = [];
    selectedStockCategory = "All";
    invoices = [];
    renderStockItems();
    return;
  }

  setMessage(authMessage, "");
  profileEmail.textContent = currentUser.email || "Admin";
  if (userChanged) await loadAppData();
}

function bindAuthentication() {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!supabase) return;

    loginSubmit.disabled = true;
    setMessage(authMessage, "Signing in...", "success");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail.value.trim(),
        password: loginPassword.value
      });
      if (error) throw error;
      loginPassword.value = "";
    } catch (error) {
      setMessage(authMessage, `Sign-in failed: ${displayError(error)}`);
    } finally {
      loginSubmit.disabled = false;
    }
  });

  signOutButton.addEventListener("click", async () => {
    signOutButton.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setMessage(authMessage, "You have signed out.", "success");
    } catch (error) {
      setMessage(appMessage, `Could not sign out: ${displayError(error)}`);
    } finally {
      signOutButton.disabled = false;
    }
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => {
      void handleSession(session).catch((error) => {
        setMessage(appMessage, `Could not load account data: ${displayError(error)}`);
      });
    }, 0);
  });

  void supabase.auth.getSession().then(({ data, error }) => {
    if (error) throw error;
    return handleSession(data.session);
  }).catch((error) => {
    setMessage(authMessage, `Could not check sign-in status: ${displayError(error)}`);
  });
}

initializeNotepads();
bindNavigation();
bindNotepad();
bindInvoiceForm();
stockForm.addEventListener("submit", (event) => {
  void addStockItem(event);
});
stockCategoryForm.addEventListener("submit", (event) => {
  void addStockCategory(event);
});
cancelStockCategory.addEventListener("click", () => {
  stockCategoryForm.reset();
  stockCategoryForm.hidden = true;
  setMessage(stockCategoryMessage, "");
});
stockSearch.addEventListener("input", () => renderStockItems());

if (!supabase) {
  loginSubmit.disabled = true;
  setMessage(
    authMessage,
    "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your local environment or Vercel settings."
  );
} else {
  bindAuthentication();
}
