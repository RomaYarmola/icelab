import { mergeTiers } from "@/lib/featured";
import { formatPrice } from "@/utils/pricing";

// Таблиця цін за обсягом: тарифна сітка сухого льоду (Price Settings у
// Sanity → fallback константи) + термобокси. ЄДИНЕ джерело цифр — ті самі
// налаштування, що рахують ціну в кошику, тож таблиця не розійдеться з
// картками. Використовується на гео-лендингах і в категорії «Сухий лід».
//
// labels: { headVolume, headPrice, over, negotiable, box, boxUnit, kgUnit,
// rental, rentalUnit } (рядки з {max} / {size} / {tons} / {wholesale} /
// {deposit} — підставляються тут).
//
// З 23.11.2026 сітки немає: один рядок роздрібної ціни, рядок опту за
// договором (wholesale) і оренда бокса (rental) поруч із покупкою.
export default function PriceTiersTable({
  tiers = [],
  boxes = [],
  wholesale = null,
  rental = null,
  labels,
  caption,
  className = "",
}) {
  const merged = mergeTiers(tiers);
  if (!merged.length) return null;
  const maxTier = merged[merged.length - 1].max;
  const tons = wholesale?.minMonthlyKg ? wholesale.minMonthlyKg / 1000 : 1;
  const fill = (s, vars) =>
    String(s || "").replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

  const cell = "px-4 py-3 not-italic font-e-ukraine text-[15px] md:text-[16px]";

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="w-full min-w-[420px] border-collapse rounded-[14px] overflow-hidden border border-commonBlue/15">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="bg-commonBlue/[0.06] text-left">
            <th className={`${cell} font-medium text-commonBlue`}>
              {labels.headVolume}
            </th>
            <th className={`${cell} font-medium text-commonBlue`}>
              {labels.headPrice}
            </th>
          </tr>
        </thead>
        <tbody>
          {merged.map((t) => (
            <tr key={t.min} className="border-t border-commonBlue/10">
              <td className={`${cell} font-thin text-black/80`}>
                {t.min}–{t.max} кг
              </td>
              <td className={`${cell} font-medium text-black`}>
                {t.price} {labels.kgUnit}
              </td>
            </tr>
          ))}
          <tr className="border-t border-commonBlue/10">
            <td className={`${cell} font-thin text-black/80`}>
              {fill(labels.over, { max: maxTier, tons })}
            </td>
            <td className={`${cell} font-medium text-black`}>
              {fill(labels.negotiable, { wholesale: wholesale?.price ?? "" })}
            </td>
          </tr>
          {boxes.map((b) => (
            <tr key={b.size} className="border-t border-commonBlue/10">
              <td className={`${cell} font-thin text-black/80`}>
                {fill(labels.box, { size: b.size })}
              </td>
              <td className={`${cell} font-medium text-black`}>
                {formatPrice(b.price)} {labels.boxUnit}
              </td>
            </tr>
          ))}
          {rental && labels.rental && (
            <tr className="border-t border-commonBlue/10">
              <td className={`${cell} font-thin text-black/80`}>
                {fill(labels.rental, { deposit: rental.deposit })}
              </td>
              <td className={`${cell} font-medium text-black`}>
                {formatPrice(rental.rent)} {labels.rentalUnit}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
