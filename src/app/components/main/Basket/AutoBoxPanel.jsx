"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Button, Modal, ModalContent } from "@nextui-org/react";
import { Link } from "@/i18n/navigation";
import useProductStore from "@/zustand/store/productStore";
import { dryIceKg, manualBoxCapacity } from "@/lib/autoBoxes";
import { formatPrice } from "@/utils/pricing";

// Блок «Додано автоматично» в кошику: термобокси під вагу сухого льоду.
//
// Сухий лід без бокса не відправляємо, тому сайт сам кладе в кошик потрібну
// кількість боксів (lib/autoBoxes). Тут клієнт може обрати оренду чи покупку
// або прибрати бокси — але лише підтвердивши в модалці, що в нього є свій
// бокс (надішле нам або приїде на самовивіз).
//
// compact — короткий підсумок у формі оформлення (без перемикачів).
export default function AutoBoxPanel({ compact = false }) {
  const t = useTranslations("Basket");
  const products = useProductStore((s) => s.products);
  const boxMode = useProductStore((s) => s.boxMode);
  const ownOption = useProductStore((s) => s.ownOption);
  const boxRental = useProductStore((s) => s.boxConfig?.boxRental);
  const setBoxMode = useProductStore((s) => s.setBoxMode);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [choice, setChoice] = useState(null);

  const lines = products.filter((p) => p.auto);
  const kg = dryIceKg(products);
  // Місткість боксів, які клієнт поклав у кошик сам: на неї автобоксів менше.
  const cap = manualBoxCapacity(products);
  if (!lines.length) {
    // Лід повністю вміщається у власні бокси клієнта: нічого не нав'язуємо,
    // але пояснюємо, чому автоматичного бокса немає.
    if (compact || !(kg > 0 && cap >= kg)) return null;
    return (
      <p className="mb-10 w-full rounded-xl border border-dashed border-commonBlue/30 bg-white px-5 l:px-16 py-4 not-italic font-e-ukraine font-thin text-commonBlue/80 text-sm md:text-[15px] leading-relaxed">
        {t("autoBoxCovered", { kg, cap })}
      </p>
    );
  }

  const rent = boxRental?.rent ?? 200;
  const deposit = boxRental?.deposit ?? 300;
  const count = lines.reduce((a, l) => a + (Number(l.quantity) || 0), 0);
  const isOwn = boxMode === "own";

  const closeConfirm = () => {
    setConfirmOpen(false);
    setChoice(null);
  };
  const confirmRemove = () => {
    if (!choice) return;
    setBoxMode("own", choice);
    closeConfirm();
  };

  if (compact) {
    return (
      <div className="mt-4 rounded-[10px] border border-dashed border-commonBlue/40 p-3 text-commonBlue">
        <p className="not-italic font-e-ukraine text-[12px] uppercase tracking-wide text-commonBlue/70">
          {t("autoBoxBadge")}
        </p>
        {isOwn ? (
          <p className="not-italic font-e-ukraine text-[14px] mt-1">
            {ownOption === "pickup" ? t("autoBoxOwnPickup") : t("autoBoxOwnShip")}
          </p>
        ) : (
          <ul className="mt-1">
            {lines.map((l) => (
              <li
                key={`${l.boxMode}-${l.boxSize}`}
                className="flex justify-between gap-3 not-italic font-e-ukraine text-[14px]"
              >
                <span>
                  {t("autoBoxLine", { size: l.boxSize, count: l.quantity })}
                  {l.boxMode === "rent" ? ` · ${t("autoBoxRentShort")}` : ""}
                </span>
                <span className="whitespace-nowrap font-medium">
                  {formatPrice(l.totalPrice)}&nbsp;грн
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/basket"
          className="inline-block mt-2 not-italic font-e-ukraine text-[13px] underline underline-offset-4 text-commonBlue/70 hover:text-commonBlue"
        >
          {t("autoBoxChange")}
        </Link>
      </div>
    );
  }

  const tab = (mode, label) => (
    <button
      type="button"
      onClick={() => setBoxMode(mode)}
      aria-pressed={boxMode === mode}
      className={`h-9 px-4 rounded-md not-italic font-e-ukraine text-[13px] md:text-[14px] cursor-pointer transition-colors ${
        boxMode === mode
          ? "bg-commonBlue text-white"
          : "bg-transparent text-commonBlue hover:bg-commonBlue/[0.06]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section
      aria-labelledby="auto-box-title"
      className="mb-10 px-5 l:px-16 py-6 l:py-8 rounded-xl basket-bg w-full bg-white text-commonBlue border-2 border-dashed border-commonBlue/30"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full bg-commonBlue/[0.08] px-3 py-1 not-italic font-e-ukraine text-[12px] md:text-[13px]">
            {t("autoBoxBadge")}
          </p>
          <h3
            id="auto-box-title"
            className="mt-3 text-[16px] md:text-[24px] font-bold leading-tight"
          >
            {t("autoBoxTitle")}
          </h3>
        </div>

        {!isOwn && (
          <Button
            isIconOnly
            onPress={() => setConfirmOpen(true)}
            aria-label={t("autoBoxRemove")}
            className="shrink-0 bg-transparent w-10 h-10 sm:w-[48px] sm:h-[48px]"
          >
            <Image
              src="/icons/close.svg"
              alt=""
              width={48}
              height={48}
              className="w-full h-auto"
            />
          </Button>
        )}
      </div>

      {isOwn ? (
        <div className="mt-3">
          <p className="not-italic font-e-ukraine text-[15px] md:text-[16px] leading-relaxed max-w-[62ch]">
            {ownOption === "pickup" ? t("autoBoxOwnPickup") : t("autoBoxOwnShip")}
          </p>
          {ownOption === "pickup" && (
            <ul className="mt-2 not-italic font-e-ukraine font-thin text-[14px] md:text-[15px] text-commonBlue/80 leading-relaxed">
              <li>{t("autoBoxPickupKyiv")}</li>
              <li>{t("autoBoxPickupLviv")}</li>
            </ul>
          )}
          <Button
            onPress={() => setBoxMode("rent")}
            className="mt-4 h-10 px-5 rounded-md bg-transparent border-[1.5px] border-solid border-commonBlue data-[hover=true]:bg-commonBlue/[0.06]"
          >
            <span className="not-italic font-e-ukraine font-medium text-[13px] text-commonBlue">
              {t("autoBoxRestore")}
            </span>
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-2 not-italic font-e-ukraine font-thin text-commonBlue/80 text-sm md:text-[15px] leading-relaxed max-w-[62ch]">
            {t("autoBoxHint", { kg, count })}
            {cap > 0 && ` ${t("autoBoxHintManual", { cap })}`}
          </p>

          <div
            role="group"
            aria-label={t("autoBoxModeLabel")}
            className="mt-4 inline-flex gap-1 rounded-lg border border-commonBlue/30 p-1"
          >
            {tab("rent", t("autoBoxRent"))}
            {tab("buy", t("autoBoxBuy"))}
          </div>

          {/* minmax(0,1fr): інакше рядок розтягується під найширше слово й
              ціну і на телефоні вилазить за рамку блока. */}
          <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3">
            {lines.map((l) => (
              <li
                key={`${l.boxMode}-${l.boxSize}`}
                className="min-w-0 flex items-center gap-3 sm:gap-4 rounded-[10px] border border-commonBlue/20 p-3 md:p-4"
              >
                <div className="w-[44px] h-[44px] sm:w-[56px] sm:h-[56px] md:w-[72px] md:h-[72px] shrink-0 overflow-hidden rounded-[8px] border border-commonBlue/20 p-1.5 sm:p-2">
                  <Image
                    src="/images/products/box.png"
                    alt=""
                    width={72}
                    height={72}
                    className="w-full h-auto"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] md:text-[17px] font-bold leading-tight [overflow-wrap:anywhere]">
                    {t("autoBoxLine", { size: l.boxSize, count: l.quantity })}
                  </p>
                  <p className="not-italic font-e-ukraine font-thin text-[13px] md:text-[14px] mt-1 text-commonBlue/80">
                    {l.boxMode === "rent"
                      ? t("autoBoxRentUnit", { rent, deposit })
                      : t("autoBoxBuyUnit", { price: formatPrice(l.unitPrice) })}
                  </p>
                  {/* На телефоні ціна — під назвою, а не третьою колонкою. */}
                  <p className="sm:hidden mt-1 text-[15px] font-medium whitespace-nowrap">
                    {formatPrice(l.totalPrice)}&nbsp;грн
                  </p>
                </div>
                <p className="hidden sm:block shrink-0 text-[15px] md:text-[20px] font-medium whitespace-nowrap">
                  {formatPrice(l.totalPrice)}&nbsp;грн
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-4 not-italic font-e-ukraine font-thin text-[13px] md:text-[14px] text-commonBlue/80 leading-relaxed max-w-[70ch]">
            {boxMode === "rent"
              ? t("autoBoxRentNote", { deposit })
              : t("autoBoxBuyNote")}
          </p>
        </>
      )}

      <Modal
        placement="center"
        isOpen={confirmOpen}
        onClose={closeConfirm}
        className="mx-4 rounded-lg shadow-modal"
        aria-labelledby="auto-box-confirm-title"
      >
        <ModalContent>
          <div className="p-5 md:p-8 text-commonBlue">
            <h3
              id="auto-box-confirm-title"
              className="text-[18px] md:text-[24px] font-bold leading-tight pr-8"
            >
              {t("autoBoxConfirmTitle")}
            </h3>
            <p className="mt-3 not-italic font-e-ukraine font-thin text-[14px] md:text-[15px] leading-relaxed">
              {t("autoBoxConfirmWhy")}
            </p>
            <p className="mt-4 not-italic font-e-ukraine font-medium text-[14px] md:text-[15px]">
              {t("autoBoxConfirmAsk")}
            </p>

            <fieldset className="mt-3 grid gap-3">
              <legend className="sr-only">{t("autoBoxConfirmAsk")}</legend>
              {[
                { id: "ship", label: t("autoBoxOptionShip") },
                { id: "pickup", label: t("autoBoxOptionPickup") },
              ].map((o) => (
                <label
                  key={o.id}
                  className={`flex items-start gap-3 rounded-[10px] border p-3 cursor-pointer transition-colors ${
                    choice === o.id
                      ? "border-commonBlue bg-commonBlue/[0.05]"
                      : "border-commonBlue/25 hover:border-commonBlue/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    name="own-box"
                    checked={choice === o.id}
                    onChange={() => setChoice(choice === o.id ? null : o.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-commonBlue cursor-pointer"
                  />
                  <span className="not-italic font-e-ukraine text-[14px] md:text-[15px] leading-snug">
                    {o.label}
                    {o.id === "pickup" && (
                      <span className="block mt-1 font-thin text-commonBlue/80">
                        {t("autoBoxPickupKyiv")}
                        <br />
                        {t("autoBoxPickupLviv")}
                      </span>
                    )}
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
              <Button
                onPress={confirmRemove}
                isDisabled={!choice}
                className="h-11 px-5 rounded-md bg-transparent border-[1.5px] border-solid border-commonBlue data-[hover=true]:bg-commonBlue/[0.06]"
              >
                <span className="not-italic font-e-ukraine font-medium text-[14px] text-commonBlue">
                  {t("autoBoxConfirmRemove")}
                </span>
              </Button>
              <Button
                onPress={closeConfirm}
                className="h-11 px-5 rounded-md bg-commonBlue data-[hover=true]:opacity-90"
              >
                <span className="not-italic font-e-ukraine font-medium text-[14px] text-white">
                  {t("autoBoxConfirmKeep")}
                </span>
              </Button>
            </div>
          </div>
        </ModalContent>
      </Modal>
    </section>
  );
}
