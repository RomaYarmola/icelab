"use client";
import { createContext, useContext, useEffect } from "react";
import { getFallbackPriceSettings } from "@/lib/priceSettings";
import useProductStore from "@/zustand/store/productStore";

// Контекст налаштувань цін для клієнтських компонентів (калькулятор головної).
// Значення приходить із сервера (layout), дефолт — константи сайту (fallback),
// тож калькулятор працює навіть без Sanity.
const PriceSettingsContext = createContext(getFallbackPriceSettings());

export function PriceSettingsProvider({ value, children }) {
  // Ціни боксів і оренди з Sanity — у стор кошика, щоб автоматичні бокси
  // рахувалися за актуальними цінами, а не за константами.
  useEffect(() => {
    if (!value) return;
    useProductStore.getState().setBoxConfig({
      boxPrices: value.boxPrices,
      boxRental: value.boxRental,
    });
  }, [value]);

  return (
    <PriceSettingsContext.Provider value={value || getFallbackPriceSettings()}>
      {children}
    </PriceSettingsContext.Provider>
  );
}

export function usePriceSettings() {
  return useContext(PriceSettingsContext);
}
