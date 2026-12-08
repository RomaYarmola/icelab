"use client";
import { useDisclosure } from "@nextui-org/react";
import { useTranslations } from "next-intl";
import RequestModal from "@/app/components/common/LazyRequestModal";
import { formatPrice } from "@/utils/pricing";
import { boxInfoOfLine, iceKgOfLine } from "@/lib/autoBoxes";

// «Швидке замовлення» — друга кнопка в картці товару поруч із «У кошик».
//
// НАВІЩО. Частина покупців не хоче проходити кошик і оформлення: їм швидше
// лишити телефон і щоб передзвонили. Раніше такий сценарій був лише на
// головній (модалка калькулятора) і на сторінці товару (оптовий прайс), а в
// каталозі — ні: єдиною дією було «Додати в кошик».
//
// Назва товару й ціна йдуть у контекст заявки, тож менеджер одразу бачить,
// що саме замовляють (Telegram + Google Таблиця, див. RequestModal).
export default function QuickOrderButton({ product, tone = "dark", size = "sm" }) {
  const t = useTranslations("ProductPage");
  const { isOpen, onOpen, onOpenChange } = useDisclosure();

  const onDark = tone === "dark";
  const isLarge = size === "lg";
  const context = `${product.title} — ${formatPrice(product.price)} ${product.unit}`;
  // Для CRM: одна упаковка цього товару. Лід і бокси CRM впізнає за iceKg і
  // box, решту шукає у своєму довіднику товарів за назвою.
  const line = {
    type: "catalog",
    slug: product.slug,
    weight: product.weight,
    quantity: 1,
  };
  const quickOrderItem = {
    title: product.title,
    quantity: 1,
    unit: "шт",
    price: product.price,
    iceKg: iceKgOfLine(line) || undefined,
    box: boxInfoOfLine(line),
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen();
        }}
        className={`w-full rounded-md border-[1.5px] px-2 not-italic font-e-ukraine font-medium transition-colors ${
          isLarge ? "h-[54px] text-base" : "h-[40px] text-[11px]"
        } ${
          onDark
            ? "border-white/40 text-white hover:bg-white/10 active:bg-white/15"
            : "border-commonBlue text-commonBlue hover:bg-commonBlue/[0.06]"
        }`}
      >
        {t("quickOrder")}
      </button>

      <RequestModal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        title={t("quickOrderTitle")}
        context={context}
        quickOrderProduct={product.title}
        quickOrderItem={quickOrderItem}
      />
    </>
  );
}
