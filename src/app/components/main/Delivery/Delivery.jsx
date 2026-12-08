"use client";
import { useEffect, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import Container from "@/utils/Container";
import Order from "./Order";
import FormBlock from "./FormBlock";
import {
  validateField,
  validateTelegram,
  telegramLink,
  phoneLink,
} from "@/helpers/validation";
import { track, trackLead } from "@/utils/analytics";
import { sendMessage } from "@/utils/sendMessage";
import { boxInfoOfLine, iceKgOfLine } from "@/lib/autoBoxes";
import useProductStore from "@/zustand/store/productStore";
import { withLoader } from "@/helpers/withLoader";

function Delivery() {
  const router = useRouter();
  const tv = useTranslations("Validation");
  const products = useProductStore((state) => state.products);
  const clearProducts = useProductStore((state) => state.clearProducts);

  const totalValue = products.reduce((accumulator, product) => {
    return accumulator + parseFloat(product.totalPrice);
  }, 0);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    telegram: "",
    email: "",
    city: "",
    address: "",
  });

  const [formErrors, setFormErrors] = useState({
    phone: "",
    name: "",
    telegram: "",
    email: "",
    city: "",
    address: "",
  });

  const [touchedFields, setTouchedFields] = useState({
    phone: false,
    name: false,
    telegram: false,
    city: false,
    address: false,
  });

  const [isPickup, setIsPickup] = useState(false);

  const handlePickupChange = () => setIsPickup(!isPickup);
  // Клієнт прибрав наш бокс, бо приїде на самовивіз зі своїм, — одразу
  // вмикаємо самовивіз (після гідратації, щоб не розійтися з SSR).
  // Дивимось на сам рядок у кошику, а не лише на boxMode: якщо лід уже
  // вміщається в бокси, які клієнт додав сам, рядка немає, і самовивіз
  // нав'язувати не можна.
  const pickupWithOwnBox = products.some(
    (p) => p.auto && p.boxMode === "own" && p.ownOption === "pickup"
  );
  useEffect(() => {
    if (pickupWithOwnBox) setIsPickup(true);
  }, [pickupWithOwnBox]);

  const handleSubmit = () => {
    const errors = {
      phone: validateField("phone", formData.phone, tv),
      name: validateField("name", formData.name, tv),
      telegram: validateTelegram(formData.telegram, tv),
      city: !isPickup ? validateField("city", formData.city, tv) : "",
      address: !isPickup ? validateField("address", formData.address, tv) : "",
    };

    setFormErrors(errors);
    // Показуємо помилки навіть для «неторкнутих» полів при спробі сабміту.
    setTouchedFields({
      phone: true,
      name: true,
      telegram: true,
      city: !isPickup,
      address: !isPickup,
    });

    if (
      !errors.name &&
      !errors.phone &&
      !errors.telegram &&
      (isPickup || (!errors.city && !errors.address))
    ) {
      let productsMessage = products
        .map((product, index) => {
          return `
        Продукт ${index + 1}:
        - Варіант льоду: ${product.iceVariant || "не вказано"}
        - Розмір: ${product.size || "не вказано"}
        - Кількість: ${product.quantity || "не вказано"} ${
            product.iceVariantEnglish === "dryIce" ? "кг" : "шт"
          }
        - Ціна за товар: ${product.totalPrice || "не розрахована"} грн
      `;
        })
        .join("\n");
      const tgLink = telegramLink(formData.telegram);
      const message = `
      🧊 Замовлення:
      - Ім'я: ${formData.name}
      - Телефон: ${phoneLink(formData.phone)}
      ${tgLink ? `- Telegram: ${tgLink}` : ""}
      ${formData.email ? `- Email: ${formData.email}` : ""}
     ${
       isPickup
         ? " - Самовивіз"
         : ` - Місто: ${formData.city}\n      - Адреса: ${formData.address}`
     }
      Деталі замовлення:
      ${productsMessage}
      
      Загальна сума: ${totalValue || "не розрахована"} грн
  
    `;
      // Структуровані позиції для Google Таблиці: назва, кількість, одиниця,
      // сума. Маршрут по сайту й UTM у таблицю не йдуть — тільки в Telegram.
      sendMessage(message, {
        type: "order",
        name: formData.name,
        phone: phoneLink(formData.phone),
        telegram: tgLink,
        delivery: isPickup
          ? "Самовивіз"
          : [formData.city, formData.address].filter(Boolean).join(", "),
        total: totalValue,
        // Для CRM: без самовивозу форма завжди просить відділення Нової Пошти.
        byNovaPoshta: !isPickup,
        items: products.map((product) => ({
          title: [product.iceVariant, product.size].filter(Boolean).join(", "),
          quantity: product.quantity,
          unit: product.iceVariantEnglish === "dryIce" ? "кг" : "шт",
          price: product.totalPrice,
          // Для CRM: скільки це кілограмів льоду (у кошику каталогу — упаковки)
          // і що це за бокс.
          iceKg: iceKgOfLine(product) || undefined,
          box: boxInfoOfLine(product),
          // Для CRM: назву з позицій бачить цех, тому оренда бокса без цін.
          crmTitle:
            product.boxMode === "rent"
              ? `Термобокс ${product.boxSize} кг (оренда)`
              : undefined,
        })),
      });
      // Замовлення з кошика: і «покупка», і заявка — з сумою.
      track("purchase", { currency: "UAH", value: Number(totalValue) || undefined });
      trackLead("order", { form: "checkout", value: Number(totalValue) || undefined });
      clearProducts();
      router.push("/thanks");

      setFormData({
        phone: "",
        name: "",
        telegram: "",
        email: "",
        city: "",
        address: "",
      });
      setFormErrors({
        phone: "",
        name: "",
        telegram: "",
        city: "",
        address: "",
      });
      setTouchedFields({
        phone: false,
        name: false,
        telegram: false,
        city: false,
        address: false,
      });
      setIsPickup(false);
    } else {
      console.log("Помилки валідації:", errors);
    }
  };

  return (
    <Container>
      <div className="mt-[100px] md:mt-[238px] mb-10 l:mb-[138px] flex flex-col md:flex-row justify-between gap-10">
        <FormBlock
          handleSubmit={handleSubmit}
          formData={formData}
          formErrors={formErrors}
          setFormData={setFormData}
          setFormErrors={setFormErrors}
          touchedFields={touchedFields}
          setTouchedFields={setTouchedFields}
          products={products}
          isPickup={isPickup}
          handlePickupChange={handlePickupChange}
        />
        <Order
          handleSubmit={handleSubmit}
          totalValue={totalValue}
          products={products}
        />
      </div>
    </Container>
  );
}

export default withLoader(Delivery);
