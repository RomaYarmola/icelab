// Тарифна сітка сухого льоду (fallback, якщо Price Settings у Sanity
// порожні). З 23.11.2026 клієнт прибрав сітку: одна ціна на будь-який обсяг
// замовлення на сайті. Нижча ціна (WHOLESALE) — лише за договором.
export const DRY_ICE_PRICING = [{ min: 5, max: 500, price: 80 }];

// Опт: від 60 грн/кг лише при регулярних закупівлях від 1 т на місяць.
// На сайті в кошику не рахується — це умова договору, її тільки показуємо.
export const WHOLESALE = { price: 60, minMonthlyKg: 1000 };

// Оренда термобокса: 200 грн оренда + 300 грн застава (повертається, коли
// бокс повертається). Доставку бокса в обидва боки оплачує покупець.
export const BOX_RENTAL = { rent: 200, deposit: 300 };

// Дискретні ваги сухого льоду для каталогу (штучні фасування).
// Ціна кожного НЕ зберігається окремо, а рахується існуючою функцією
// calculateTotalPrice за цією ж тарифною сіткою DRY_ICE_PRICING.
export const CATALOG_DRY_ICE_WEIGHTS = [5, 10, 20, 50];

// export const PRICE_PER_5 = 250;

export const PRICE_PER_15 = 500;

export const PRICE_PER_30 = 650;

// export const PRICE_PER_50 = 350;
