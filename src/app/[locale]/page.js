import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { getPriceSettings } from "@/lib/priceSettings";
import { mergeTiers } from "@/lib/featured";
import NoCompromises from "../components/common/NoCompromises/NoCompromises";
import About from "../components/main/Home/About/About";
import Faq from "../components/main/Home/Faq/Faq";
import Hero from "../components/main/Home/Hero/Hero";
import Products from "../components/main/Home/Products.jsx/Products";
import CatalogCategories from "../components/main/Home/CatalogCategories/CatalogCategories";
import TopProducts from "../components/main/Home/TopProducts/TopProducts";
import CityPickup from "../components/main/Home/CityPickup/CityPickup";
import HomeNiches from "../components/main/Home/HomeNiches/HomeNiches";
import Reviews from "../components/main/Home/Reviews/Reviews";

// ISR: товари на головній оновлюються з CMS без ребілду (як у каталозі).
export const revalidate = 21600; // 6 год: ліміт ISR Writes на Hobby; зміни з Sanity приходять вебхуком

// Метадані головної — з неймспейсу Meta (для кожної мови окремо).
//
// Опис головної несе ціну (роздріб і опт), бо в грудні 2026 головна стоїть
// на 2–5 місці за «сухий лід (купити)», а CTR упав з ~7 % до ~4 %: у сніпеті
// не було жодної причини клікнути саме сюди. Ціни беремо з Price Settings
// (Sanity) — тим самим джерелом, що й кошик, тому опис не застаріє, коли
// тариф зміниться. Логіку цін тут не чіпаємо, лише читаємо.
export async function generateMetadata({ params }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  const settings = await getPriceSettings();
  const retail = Math.min(
    ...mergeTiers(settings.dryIceTiers).map((tier) => tier.price)
  );
  const wholesale = settings.wholesale?.price;
  const description =
    Number.isFinite(retail) && Number(wholesale) > 0
      ? t("homeDescription", { retail, wholesale })
      : t("description");
  const url = locale === routing.defaultLocale ? "/" : `/${locale}`;

  return {
    title: t("title"),
    description,
    // OG/Twitter перевизначаємо цілком: Next не зливає вкладені об'єкти з
    // layout, а без цього в прев'ю лишився б старий опис без ціни.
    openGraph: {
      type: "website",
      siteName: "IceLab",
      locale: locale === "ru" ? "ru_RU" : "uk_UA",
      url,
      title: t("title"),
      description,
      images: [
        { url: "/og-icelab.jpg", width: 600, height: 600, alt: "IceLab" },
      ],
    },
    twitter: {
      card: "summary",
      title: t("title"),
      description,
      images: ["/og-icelab.jpg"],
    },
    alternates: {
      canonical: locale === routing.defaultLocale ? "/" : `/${locale}`,
      languages: { uk: "/", ru: "/ru", "x-default": "/" },
    },
  };
}

// Серверна головна сторінка: увесь контент секцій потрапляє в SSR-HTML
// (клієнтські секції теж рендеряться на сервері). Лоадер прибрано, щоб
// краулери без JS бачили H1, FAQ і назви продуктів.
export default async function Home({ params }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Hero />
      <Products />
      {/* Секції нижче першого екрана браузер не малює, поки до них не дійшли
          (content-visibility: auto, клас cv-auto): менше роботи зі стилями й
          розкладкою до першого кадру і на кожен тап угорі сторінки (INP на
          слабких телефонах). У HTML усе лишається, пошуковики бачать повний
          текст.

          cv-auto — саме на корені секції, НЕ на обгортці. content-visibility
          робить елемент окремим stacking context; обгортка без z-index
          «з'їдала» z-10/z-20 секцій, і декор сусідів малювався поверх них:
          темний градієнт Products (z-3) лягав на заголовок «Каталог за
          категоріями», декор і градієнти About — на відгуки, градієнти
          NoCompromises — на FAQ (27.09.2026). На корені z-index секції
          і контейнер власного шару збігаються. */}
      <CatalogCategories locale={locale} className="cv-auto" />
      <TopProducts locale={locale} className="cv-auto" />
      <HomeNiches locale={locale} className="cv-auto" />
      <CityPickup locale={locale} className="cv-auto" />
      {/* About — без cv-auto: content-visibility обрізає все за межами блока,
          а його хмари, декор і градієнти виходять за межі секції. */}
      <About />
      <Reviews locale={locale} className="cv-auto" />
      <Faq className="cv-auto" />
      {/* NoCompromises — теж без cv-auto: його фон і хмари виходять угору
          за межі секції (top: −165…−667 px). */}
      <NoCompromises />
    </>
  );
}
