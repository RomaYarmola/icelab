import { create } from "zustand";
import { persist } from "zustand/middleware";
import { calculateTotalPrice } from "@/utils/pricing";
import { track } from "@/utils/analytics";
import { buildAutoBoxLines } from "@/lib/autoBoxes";
import { getFallbackPriceSettings } from "@/lib/priceSettings";

// Після кожної зміни кошика перебудовуємо автоматичні бокси (lib/autoBoxes):
// ручні товари лишаються як є, auto-рядки рахуються заново під вагу льоду.
const withAutoBoxes = (state, products) => {
  const manual = products.filter((p) => !p.auto);
  const auto = buildAutoBoxLines(manual, {
    mode: state.boxMode,
    ownOption: state.ownOption,
    config: state.boxConfig,
  });
  return [...manual, ...auto];
};

const useProductStore = create(
  persist(
    (set) => ({
      products: [],

      // rent | buy | own — див. lib/autoBoxes.
      boxMode: "rent",
      // ship | pickup — лише для boxMode "own".
      ownOption: null,
      // Ціни боксів і оренди з Price Settings (оновлює AutoBoxSync).
      boxConfig: (() => {
        const fb = getFallbackPriceSettings();
        return { boxPrices: fb.boxPrices, boxRental: fb.boxRental };
      })(),

      addProductToCart: (product) => {
        // Конверсія «додав у кошик» — тут, а не в кожній кнопці: так її не
        // пропустить жодне джерело (каталог, модалка головної, допродаж).
        track(
          "add_to_cart",
          {
            currency: "UAH",
            value: Number(product.totalPrice) || undefined,
            item_name: product.name || product.iceVariant,
            item_variant: product.size || undefined,
          },
          { tags: { cart_item: product.slug || product.iceVariantEnglish } }
        );
        set((state) => ({
          products: withAutoBoxes(state, [...state.products, product]),
        }));
      },

      // Після оформлення замовлення — і бокс знову типовий (оренда).
      clearProducts: () =>
        set({ products: [], boxMode: "rent", ownOption: null }),

      updateProductQuantity: (index, quantity) =>
        set((state) => {
          const updatedProducts = [...state.products];
          const product = updatedProducts[index];
          if (product && !product.auto) {
            product.quantity = quantity;

            if (product.type === "catalog") {
              // Узагальнений товар каталогу: проста ціна = ціна × кількість.
              product.totalPrice = (product.price * quantity).toFixed(0);
            } else {
              // Наявна логіка розрахунку для сухого льоду / боксів.
              // tiers (з Price Settings) прокидуються, щоб джерело цін було одне.
              const { size, iceVariantEnglish, pricePerUnit, tiers } = product;
              product.totalPrice = calculateTotalPrice(
                quantity,
                size,
                iceVariantEnglish,
                pricePerUnit,
                tiers
              );
            }
          }
          return { products: withAutoBoxes(state, updatedProducts) };
        }),

      deleteProduct: (index) =>
        set((state) => ({
          products: withAutoBoxes(
            state,
            state.products.filter((_, i) => i !== index)
          ),
        })),

      // Оренда / покупка / свій бокс. Для "own" потрібен ownOption.
      setBoxMode: (boxMode, ownOption = null) =>
        set((state) => {
          const next = { ...state, boxMode, ownOption };
          return {
            boxMode,
            ownOption,
            products: withAutoBoxes(next, state.products),
          };
        }),

      setBoxConfig: (boxConfig) =>
        set((state) => {
          const next = { ...state, boxConfig };
          return { boxConfig, products: withAutoBoxes(next, state.products) };
        }),
    }),
    {
      name: "product-storage",
      // Кошики, збережені до появи автобоксів, теж отримують бокси.
      onRehydrateStorage: () => (state) => {
        state?.setBoxConfig?.(state.boxConfig);
      },
    }
  )
);

export default useProductStore;
