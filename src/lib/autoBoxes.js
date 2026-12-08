// Автоматичні термобокси в кошику.
//
// Сухий лід без термобокса не відправляємо, тож сайт сам додає в кошик
// стільки боксів, скільки потрібно під вагу льоду. Рядки боксів живуть у
// тому ж масиві products, що й товари (позначка auto: true), — тому
// оформлення, повідомлення в Telegram і Google Таблиця бачать їх без змін.
//
// Режими (boxMode у сторі):
//   rent — оренда: rent грн + deposit грн застави за кожен бокс (типово);
//   buy  — покупка бокса за ціною з Price Settings;
//   own  — свій бокс клієнта: ownOption "ship" (надішле нам) або "pickup"
//          (приїде на самовивіз зі своїм боксом). Рядок із ціною 0, щоб
//          менеджер бачив це в замовленні.

// Місткість бокса, кг льоду.
export const BOX_SIZES = [15, 30];

// Бокс із льодом (korobka-*) і набір для свята (nabir-*) уже мають бокс у
// комплекті: під ICE_SLUG вони не підпадають, тож окремий бокс не потрібен.
const BOX_ONLY = /termoboks/;
const DRY_ICE_SLUG = /^sukhyi-lid-.*?(\d+)kg$/;
// Лід, який треба пакувати в бокс: сухий (і харчовий, якщо з'явиться в
// каталозі). Решта товарів (апарат для чистки тощо) має вагу, але це не лід.
const ICE_SLUG = /^(sukhyi|harchovyi|kharchovyi)-lid-/;

/** Скільки кг сухого льоду в одному рядку кошика (0, якщо це не лід на вагу). */
export function iceKgOfLine(p) {
  if (p.auto) return 0;
  const qty = Number(p.quantity) || 0;
  // Калькулятор головної: quantity — це кілограми.
  if (p.iceVariantEnglish === "dryIce") return qty;
  if (p.type !== "catalog") return 0;
  const slug = p.slug || "";
  if (!ICE_SLUG.test(slug)) return 0;
  const weight = Number(p.weight) || Number(DRY_ICE_SLUG.exec(slug)?.[1]) || 0;
  return weight * qty;
}

/** Вага сухого льоду в кошику, яку треба упакувати в бокси (кг). */
export function dryIceKg(products = []) {
  return products.reduce((kg, p) => kg + iceKgOfLine(p), 0);
}

/**
 * Дані про бокс у рядку кошика для CRM (lib/crm.js): орендують, купують чи
 * покупець зі своїм. undefined, якщо рядок не про бокс.
 */
export function boxInfoOfLine(p) {
  if (p.auto) {
    if (p.boxMode === "own") return { mode: "own" };
    return { mode: p.boxMode, sizeKg: p.boxSize, rent: p.rent, deposit: p.deposit };
  }
  if (p.iceVariantEnglish === "iceBox") {
    return { mode: "buy", sizeKg: parseInt(p.size, 10) || undefined };
  }
  if (p.type === "catalog" && BOX_ONLY.test(p.slug || "")) {
    const sizeKg = Number(p.weight) || parseInt(/(\d+)kg/.exec(p.slug)?.[1], 10);
    return { mode: "buy", sizeKg: sizeKg || undefined };
  }
  return undefined;
}

/** Місткість боксів, які клієнт додав у кошик сам (кг). */
export function manualBoxCapacity(products = []) {
  let kg = 0;
  for (const p of products) {
    if (p.auto) continue;
    const qty = Number(p.quantity) || 0;
    if (p.iceVariantEnglish === "iceBox") {
      kg += (parseInt(p.size, 10) || 0) * qty;
    } else if (p.type === "catalog" && BOX_ONLY.test(p.slug || "")) {
      kg += (Number(p.weight) || parseInt(/(\d+)kg/.exec(p.slug)?.[1], 10) || 0) * qty;
    }
  }
  return kg;
}

/**
 * Скільки боксів якого розміру потрібно під kg льоду.
 * До 15 кг — один бокс на 15 кг; далі по боксу на 30 кг, залишок до 15 кг
 * — у бокс на 15 кг. Напр. 50 кг → 2 × 30, 45 кг → 30 + 15.
 */
export function planBoxes(kg) {
  if (!(kg > 0)) return [];
  if (kg <= 15) return [{ size: 15, count: 1 }];
  let big = Math.floor(kg / 30);
  const rest = kg - big * 30;
  let small = 0;
  if (rest > 15) big += 1;
  else if (rest > 0) small = 1;
  return [
    big > 0 && { size: 30, count: big },
    small > 0 && { size: 15, count: small },
  ].filter(Boolean);
}

/** Рядки автоматичних боксів для поточного кошика. */
export function buildAutoBoxLines(products, { mode = "rent", ownOption = null, config }) {
  const need = Math.max(0, dryIceKg(products) - manualBoxCapacity(products));
  const plan = planBoxes(need);
  if (!plan.length) return [];

  const rental = config?.boxRental || { rent: 200, deposit: 300 };
  const boxPrice = (size) =>
    Number((config?.boxPrices || []).find((b) => Number(b.size) === size)?.price) || 0;

  if (mode === "own") {
    const count = plan.reduce((a, b) => a + b.count, 0);
    return [
      {
        auto: true,
        type: "autoBox",
        boxMode: "own",
        ownOption,
        iceVariantEnglish: "autoBox",
        iceVariant:
          ownOption === "pickup"
            ? "Без бокса IceLab: самовивіз зі своїм боксом"
            : "Без бокса IceLab: клієнт надішле свій термобокс",
        size: plan.map((b) => `${b.count} × ${b.size} кг`).join(" + "),
        boxCount: count,
        quantity: count,
        totalPrice: "0",
      },
    ];
  }

  return plan.map(({ size, count }) => {
    const unit = mode === "buy" ? boxPrice(size) : rental.rent + rental.deposit;
    return {
      auto: true,
      type: "autoBox",
      boxMode: mode,
      boxSize: size,
      iceVariantEnglish: "autoBox",
      // Назва йде в Telegram і таблицю, тому повна, з умовами оренди.
      iceVariant:
        mode === "buy"
          ? `Термобокс ${size} кг (покупка)`
          : `Термобокс ${size} кг, оренда ${rental.rent} грн + застава ${rental.deposit} грн`,
      size: `${size} кг`,
      quantity: count,
      unitPrice: unit,
      rent: mode === "rent" ? rental.rent : undefined,
      deposit: mode === "rent" ? rental.deposit : undefined,
      totalPrice: String(unit * count),
    };
  });
}
