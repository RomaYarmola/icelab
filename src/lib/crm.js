// Дубль замовлення з сайту в IceLab CRM: там воно стає чернеткою, яку менеджер
// перевіряє й підтверджує (контракт — docs/site-leads.md у репозиторії CRM).
//
// У CRM ідуть ЛИШЕ замовлення: оформлення кошика й «Швидке замовлення».
// Консультації, прайс, оренда й форма «Контакти» лишаються тільки в Telegram
// і Google Таблиці.
//
// Поки у змінних середовища немає CRM_URL і LEAD_SITE_SECRET, нічого не
// надсилається. Помилка CRM форму не ламає: Telegram на цей момент уже пішов.

// Стільки ж, скільки CRM дає собі на відповідь; покупець цього не чекає.
const TIMEOUT_MS = 10000;

// Межі CRM: заявку з довшим полем вона відхиляє цілком, тому обрізаємо тут.
const LIMITS = {
  name: 200,
  phone: 40,
  messenger: 60,
  delivery: 300,
  comment: 2000,
  message: 4000,
  title: 300,
  unit: 30,
  items: 30,
};

function text(value, max) {
  return String(value ?? "").trim().slice(0, max) || undefined;
}

function positive(value) {
  const n = Number(String(value ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function isOrder(lead) {
  return lead?.type === "order" || Boolean(lead?.quickOrder);
}

// CRM рахує лід у кілограмах, а товари каталогу лежать у кошику упаковками,
// тому для льоду кошик передає iceKg. Бокси описує box (оренда, купівля, свій).
function crmItem(item) {
  const iceKg = positive(item?.iceKg);
  return {
    title: text(item?.crmTitle ?? item?.title, LIMITS.title),
    quantity: iceKg ?? positive(item?.quantity),
    unit: iceKg ? "кг" : text(item?.unit, LIMITS.unit),
    price: positive(item?.price),
    box: item?.box,
  };
}

// Коментар замовлення в CRM бачить і цех, тому цін тут не буває.
export function buildCrmBody(message, lead, now = new Date()) {
  const quick = lead.quickOrder ? `Швидке замовлення: ${lead.quickOrder}.` : "";
  // CRM визначає спосіб доставки за словами, а кошик шле лише місто й відділення.
  const delivery = lead.byNovaPoshta ? `Нова Пошта: ${lead.delivery ?? ""}` : lead.delivery;
  // У «Швидкому замовленні» кошика немає: передаємо сам товар, одну упаковку.
  const items = lead.items ?? (lead.quickOrderItem ? [lead.quickOrderItem] : undefined);
  return {
    lead: {
      type: "замовлення",
      name: text(lead.name, LIMITS.name),
      phone: text(lead.phone, LIMITS.phone),
      messenger: text(lead.telegram, LIMITS.messenger),
      delivery: text(delivery, LIMITS.delivery),
      comment: text([quick, lead.comment].filter(Boolean).join(" "), LIMITS.comment),
      items: Array.isArray(items) ? items.slice(0, LIMITS.items).map(crmItem) : undefined,
      // Сума, яку бачив покупець: CRM порівнює її зі своєю й попереджає.
      // У «Швидкому замовленні» це ціна однієї упаковки з картки товару.
      total: positive(lead.total ?? lead.quickOrderItem?.price),
      quickOrder: lead.quickOrder ? true : undefined,
    },
    message: text(message, LIMITS.message),
    receivedAt: now.toISOString(),
  };
}

export async function sendOrderToCrm(
  message,
  lead,
  { env = process.env, fetchImpl = fetch } = {}
) {
  const url = env.CRM_URL?.trim().replace(/\/+$/, "");
  const secret = env.LEAD_SITE_SECRET?.trim();
  if (!url || !secret || !isOrder(lead)) return;

  try {
    const response = await fetchImpl(`${url}/api/leads/site`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Lead-Secret": secret },
      body: JSON.stringify(buildCrmBody(message, lead)),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    // Саму заявку не логуємо: там ім'я й телефон клієнта.
    if (!response.ok) {
      console.error("[crm] замовлення не прийнято, код", response.status);
    }
  } catch (error) {
    console.error("[crm] замовлення не надіслано:", error?.name || "помилка");
  }
}
