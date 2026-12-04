"use strict";

const byId = (id) => document.getElementById(id);
const categories = {
  income: ["Sueldo", "Trabajo independiente", "Inversiones", "Regalos", "Otros ingresos"],
  expense: ["Alimentación", "Vivienda", "Transporte", "Servicios", "Salud", "Educación", "Ocio", "Compras", "Otros gastos"]
};
const typeNames = { income: "Ingreso", expense: "Gasto", deposit: "Depósito", withdrawal: "Retiro", buyUsd: "Compra de dólares", sellUsd: "Venta de dólares" };
const palette = ["#22856c", "#4783bb", "#775bd4", "#d48e28", "#c65c76", "#277c87", "#798f36", "#af6546", "#69788d"];
const storageKey = "mis-finanzas.v1";
const themeKey = "mis-finanzas.theme";
const money = Object.fromEntries(["ARS", "USD"].map((currency) => [
  currency, new Intl.NumberFormat("es-AR", { style: "currency", currency, currencyDisplay: "code" })
]));
const formatMoney = (cents, currency = "ARS") => money[currency].format(cents / 100);
const transferCategory = "Transferencias";
const isTransfer = (type) => type === "buyUsd" || type === "sellUsd";
const isPeso = (type) => Object.hasOwn(categories, type) || isTransfer(type);
const validCents = (cents) => Number.isSafeInteger(cents) && cents > 0 && cents <= 99_999_999_999_999;

function signed(entry, currency = "ARS") {
  if (isTransfer(entry.type)) {
    return currency === "USD"
      ? (entry.type === "buyUsd" ? entry.usdCents : -entry.usdCents)
      : (entry.type === "buyUsd" ? -entry.cents : entry.cents);
  }
  return ["expense", "withdrawal"].includes(entry.type) ? -entry.cents : entry.cents;
}

function savingsEntries() {
  return entries.filter((entry) => !isPeso(entry.type) || isTransfer(entry.type))
    .sort((a, b) => b.date.localeCompare(a.date));
}
const formatDate = (date) => date.split("-").reverse().join("/");
const month = byId("month");
const filter = byId("category-filter");
const dialog = byId("editor");
const form = byId("entry-form");
const field = (name) => form.elements.namedItem(name);
let editingId = null;
let entries = [];
let canOverwrite = true;

function localDate() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

function storageWarning(message) {
  const warning = byId("storage-warning");
  warning.textContent = message;
  warning.hidden = false;
}

try {
  const raw = localStorage.getItem(storageKey);
  if (raw !== null) {
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || !saved.every((entry) => entry && typeof entry.id === "string"
      && Object.hasOwn(typeNames, entry.type) && Number.isSafeInteger(entry.cents) && entry.cents > 0
      && typeof entry.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
      && typeof entry.description === "string" && typeof entry.category === "string"
      && (!isTransfer(entry.type) || validCents(entry.usdCents)))) {
      throw new Error("Formato inválido");
    }
    entries = saved;
  }
} catch {
  canOverwrite = false;
  storageWarning("No se pudieron leer los datos guardados. Los cambios de esta sesión quedarán solo en memoria.");
}

function save(next, message) {
  entries = next;
  if (canOverwrite) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(entries));
      byId("storage-warning").hidden = true;
    } catch {
      storageWarning("El navegador no pudo guardar los datos. Los cambios siguen visibles en esta sesión.");
    }
  }
  render();
  byId("status").textContent = message;
}

function options(select, values) {
  select.replaceChildren(...values.map(([value, label]) => new Option(label, value)));
}

function selectedEntries() {
  return entries
    .filter((entry) => isPeso(entry.type) && entry.date.slice(0, 7) === month.value)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function filteredEntries(monthly = selectedEntries()) {
  return monthly.filter((entry) => !filter.value || entry.category === filter.value);
}

function actions(entry) {
  const group = document.createElement("div");
  group.className = "row-actions";
  for (const [label, handler] of [
    ["Editar", () => openEditor(entry.type, entry)],
    ["Eliminar", () => {
      const message = isTransfer(entry.type)
        ? `¿Eliminar «${entry.description}» de los saldos en pesos y dólares?`
        : `¿Eliminar el registro «${entry.description}»?`;
      if (confirm(message)) {
        save(entries.filter((item) => item.id !== entry.id), "Registro eliminado.");
      }
    }]
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.textContent = label;
    button.setAttribute("aria-label", `${label}: ${entry.description}`);
    button.addEventListener("click", handler);
    group.append(button);
  }
  return group;
}

function renderChart(expenses, total) {
  const totals = new Map();
  for (const entry of expenses) {
    totals.set(entry.category, (totals.get(entry.category) || 0) + entry.cents);
  }
  const legend = byId("legend");
  const segments = [];
  let start = 0;
  legend.replaceChildren();
  for (const [category, cents] of [...totals].sort((a, b) => b[1] - a[1])) {
    const color = palette[segments.length % palette.length];
    const end = start + cents / total * 100;
    segments.push(`${color} ${start}% ${Math.min(end, 100)}%`);
    start = end;
    const item = document.createElement("li");
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = color;
    swatch.setAttribute("aria-hidden", "true");
    item.append(swatch, `${category} · ${formatMoney(cents)}`);
    legend.append(item);
  }
  byId("donut").style.background = segments.length ? `conic-gradient(${segments.join(", ")})` : "";
  byId("chart-empty").hidden = segments.length > 0;
}

function render() {
  const monthly = selectedEntries();
  const expenses = monthly.filter((entry) => entry.type === "expense");
  const income = monthly.reduce((total, entry) => total + (entry.type === "income" ? entry.cents : 0), 0);
  const expense = expenses.reduce((total, entry) => total + entry.cents, 0);
  byId("income").textContent = formatMoney(income);
  byId("expense").textContent = formatMoney(expense);
  byId("balance").textContent = formatMoney(monthly.reduce((total, entry) => total + signed(entry), 0));
  renderChart(expenses, expense);

  const savings = savingsEntries();
  byId("usd-balance").textContent = formatMoney(savings.reduce((total, entry) => total + signed(entry, "USD"), 0), "USD");
  byId("export-savings").disabled = savings.length === 0;
  const history = byId("savings-list");
  history.replaceChildren();
  if (!savings.length) {
    const item = document.createElement("li");
    item.textContent = "Todavía no registraste ahorros.";
    history.append(item);
  }
  for (const entry of savings) {
    const item = document.createElement("li");
    item.append(`${formatDate(entry.date)} · ${entry.description} · ${formatMoney(signed(entry, "USD"), "USD")}`, actions(entry));
    history.append(item);
  }

  const rows = filteredEntries(monthly);
  const body = byId("movement-list");
  body.replaceChildren();
  for (const entry of rows) {
    const row = body.insertRow();
    for (const value of [formatDate(entry.date), entry.description, entry.category, formatMoney(signed(entry))]) {
      row.insertCell().textContent = value;
    }
    row.cells[3].className = entry.type;
    row.insertCell().append(actions(entry));
  }
  byId("table-empty").hidden = rows.length > 0;
  byId("table-empty").textContent = "No hay movimientos para estos filtros.";
  body.closest(".table-wrap").hidden = rows.length === 0;
  byId("export").disabled = rows.length === 0;
}

function syncForm(category) {
  const type = field("type").value;
  const pesos = isPeso(type);
  const transfer = isTransfer(type);
  byId("category-field").hidden = !pesos || transfer;
  field("category").disabled = !pesos || transfer;
  byId("usd-field").hidden = !transfer;
  field("usdAmount").disabled = !transfer;
  if (transfer) {
    const buying = type === "buyUsd";
    byId("amount-label").textContent = buying ? "Pesos pagados (ARS)" : "Pesos recibidos (ARS)";
    byId("usd-label").textContent = buying ? "Dólares recibidos (USD)" : "Dólares vendidos (USD)";
  } else {
    byId("amount-label").textContent = pesos ? "Monto en pesos (ARS)" : "Monto en dólares (USD)";
  }
  options(field("category"), (categories[type] || []).map((value) => [value, value]));
  if (category && categories[type]?.includes(category)) field("category").value = category;
}

function openEditor(type, entry) {
  form.reset();
  editingId = entry?.id ?? null;
  byId("editor-title").textContent = entry ? "Editar registro" : isPeso(type) ? "Nuevo movimiento" : "Registrar ahorro";
  for (const option of field("type").options) {
    option.hidden = option.disabled = isPeso(option.value) !== isPeso(type);
  }
  field("type").value = type;
  const today = localDate();
  field("date").value = entry?.date ?? (isPeso(type) && month.value && month.value !== today.slice(0, 7)
    ? `${month.value}-01` : today);
  field("description").value = entry?.description ?? "";
  field("amount").value = entry ? (entry.cents / 100).toFixed(2).replace(".", ",") : "";
  field("usdAmount").value = entry?.usdCents ? (entry.usdCents / 100).toFixed(2).replace(".", ",") : "";
  syncForm(entry?.category);
  byId("form-error").hidden = true;
  dialog.showModal();
}

function parseCents(text) {
  const value = text.trim();
  const grouped = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(value);
  if (!grouped && !/^\d+(?:[.,]\d{1,2})?$/.test(value)) return NaN;
  const normalized = grouped ? value.replaceAll(".", "") : value;
  const [integer, decimal = ""] = normalized.split(/[.,]/);
  return Number(integer) * 100 + Number(decimal.padEnd(2, "0"));
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const type = field("type").value;
  const date = field("date").value;
  const description = field("description").value.trim();
  const cents = parseCents(field("amount").value);
  const transfer = isTransfer(type);
  const usdCents = transfer ? parseCents(field("usdAmount").value) : null;
  const error = byId("form-error");
  if (!description || !validCents(cents) || (transfer && !validCents(usdCents))) {
    error.textContent = transfer
      ? "Ingresá una descripción y montos positivos en ambas monedas, con hasta 12 cifras enteras y 2 decimales."
      : "Ingresá una descripción y un monto positivo de hasta 12 cifras enteras y 2 decimales.";
    error.hidden = false;
    return;
  }
  const entry = {
    id: editingId ?? (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`),
    type, date, description, cents, category: field("category").disabled ? "" : field("category").value
  };
  if (transfer) {
    entry.usdCents = usdCents;
    entry.category = transferCategory;
  }
  if (isPeso(type)) {
    month.value = date.slice(0, 7);
    if (filter.value && filter.value !== entry.category) filter.value = "";
  }
  save(editingId ? entries.map((item) => item.id === editingId ? entry : item) : [...entries, entry], "Registro actualizado.");
  dialog.close();
});

function csvCell(value, isText = true) {
  let text = String(value);
  if (isText && /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

function downloadCsv(records, currency, filename) {
  const header = ["Fecha", "Tipo", "Descripción", "Categoría", "Monto", "Moneda"].map((value) => csvCell(value)).join(";");
  const rows = records.map((entry) => [
    formatDate(entry.date), typeNames[entry.type], entry.description, entry.category,
    (signed(entry, currency) / 100).toFixed(2).replace(".", ","), currency
  ].map((value, index) => csvCell(value, index !== 4)).join(";"));
  const url = URL.createObjectURL(new Blob(["\uFEFF", [header, ...rows].join("\r\n"), "\r\n"], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId("export").addEventListener("click", () => {
  downloadCsv(filteredEntries(), "ARS", `mis-finanzas-${month.value}.csv`);
});
byId("export-savings").addEventListener("click", () => {
  const savings = savingsEntries();
  downloadCsv(savings, "USD", "mis-finanzas-ahorros-usd.csv");
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  byId("theme").textContent = theme === "dark" ? "☀ Modo claro" : "☾ Modo oscuro";
}

let initialTheme;
try { initialTheme = localStorage.getItem(themeKey); } catch { /* Usar la preferencia del sistema. */ }
applyTheme(["light", "dark"].includes(initialTheme) ? initialTheme
  : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

byId("theme").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  try { localStorage.setItem(themeKey, theme); } catch { /* Mantener la selección de esta sesión. */ }
});

function updateNavigation() {
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === (location.hash || "#resumen")) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

window.addEventListener("hashchange", updateNavigation);
updateNavigation();
field("type").addEventListener("change", () => syncForm(field("category").value));
byId("close-editor").addEventListener("click", () => dialog.close());
byId("cancel").addEventListener("click", () => dialog.close());
byId("add-movement").addEventListener("click", () => openEditor("expense"));
byId("add-saving").addEventListener("click", () => {
  byId("savings-list").closest("details").open = true;
  openEditor("deposit");
});
month.value = localDate().slice(0, 7);
month.addEventListener("change", () => {
  if (!month.value) month.value = localDate().slice(0, 7);
  render();
});
filter.addEventListener("change", render);
options(filter, [["", "Todas"], ...[...Object.values(categories).flat(), transferCategory].map((value) => [value, value])]);
render();
