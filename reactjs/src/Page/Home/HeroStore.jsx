import * as React from "react";
import { AnimatePresence, motion } from "motion/react";

// Featured product content is provided by the Home catalog.

const SLIDE_STYLES = [
  {
    bg: "bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-700",
    text: "text-white",
    sub: "text-zinc-300",
    btn: "bg-white text-zinc-900 hover:bg-zinc-100",
  },
  {
    bg: "bg-gradient-to-br from-orange-100 via-amber-50 to-white",
    text: "text-zinc-900",
    sub: "text-zinc-600",
    btn: "bg-zinc-900 text-white hover:bg-zinc-800",
  },
  {
    bg: "bg-gradient-to-br from-sky-100 via-blue-50 to-white",
    text: "text-zinc-900",
    sub: "text-zinc-600",
    btn: "bg-blue-600 text-white hover:bg-blue-700",
  },
];

const SIDE_BANNER_STYLES = [
  "bg-gradient-to-br from-rose-100 to-rose-50",
  "bg-gradient-to-br from-emerald-100 to-emerald-50",
];

function getProductTitle(product) {
  return product.name || product.title || "Explore our products";
}

function getProductImage(product) {
  return Array.isArray(product.images) ? product.images[0] : product.images;
}

function getProductPrice(product) {
  const price = Number(product.price);
  return Number.isFinite(price) ? `$${price.toFixed(2)}` : "";
}

function createSlides(products) {
  return products.slice(0, 3).map((product, index) => ({
    id: product.id ?? `${getProductTitle(product)}-${index}`,
    badge: product.category || "Featured product",
    title: getProductTitle(product),
    subtitle: product.description || getProductPrice(product),
    cta: "Shop Now",
    href: product.id != null ? `/Description/${encodeURIComponent(product.id)}` : "#products",
    image: getProductImage(product),
    ...SLIDE_STYLES[index % SLIDE_STYLES.length],
  }));
}

function createSideBanners(products) {
  return products.slice(3, 5).map((product, index) => ({
    title: getProductTitle(product),
    subtitle: product.category || getProductPrice(product),
    cta: "Explore product",
    href: product.id != null ? `/Description/${encodeURIComponent(product.id)}` : "#products",
    image: getProductImage(product),
    bg: SIDE_BANNER_STYLES[index % SIDE_BANNER_STYLES.length],
  }));
}

const CATEGORIES = [
  { label: "Sneakers", icon: "👟", href: "#sneakers" },
  { label: "Clothing", icon: "👕", href: "#clothing" },
  { label: "Bags", icon: "👜", href: "#bags" },
  { label: "Watches", icon: "⌚", href: "#watches" },
  { label: "Sunglasses", icon: "🕶️", href: "#sunglasses" },
  { label: "Audio", icon: "🎧", href: "#audio" },
  { label: "Beauty", icon: "💄", href: "#beauty" },
  { label: "Home", icon: "🏠", href: "#home" },
];

// =====================================================
//  Icons (SVG inline, bla library)
// =====================================================

const Icon = ({ children }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-6"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const TruckIcon = () => (
  <Icon>
    <path d="M3 7h11v9H3z" />
    <path d="M14 10h4l3 3v3h-7z" />
    <circle cx="7" cy="18" r="1.8" />
    <circle cx="17" cy="18" r="1.8" />
  </Icon>
);
const ReturnIcon = () => (
  <Icon>
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 4v5h5" />
  </Icon>
);
const ShieldIcon = () => (
  <Icon>
    <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </Icon>
);
const SupportIcon = () => (
  <Icon>
    <path d="M4 13v-1a8 8 0 0 1 16 0v1" />
    <rect x="3" y="13" width="4" height="6" rx="1.5" />
    <rect x="17" y="13" width="4" height="6" rx="1.5" />
  </Icon>
);
const ArrowIcon = ({ dir = "right" }) => (
  <svg
    viewBox="0 0 24 24"
    className="size-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {dir === "right" ? <path d="M9 6l6 6-6 6" /> : <path d="M15 6l-6 6 6 6" />}
  </svg>
);

const TRUST = [
  { icon: <TruckIcon />, title: "Free Shipping", text: "On orders over $50" },
  { icon: <ReturnIcon />, title: "Easy Returns", text: "30-day return policy" },
  { icon: <ShieldIcon />, title: "Secure Payment", text: "100% protected checkout" },
  { icon: <SupportIcon />, title: "24/7 Support", text: "We're here to help" },
];

// =====================================================
//  Helpers
// =====================================================

// Countdown 7ta l-lil (midnight)
function useCountdownToMidnight() {
  const calc = () => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((end - now) / 1000));
  };
  const [secs, setSecs] = React.useState(calc);

  React.useEffect(() => {
    const id = setInterval(() => setSecs(calc()), 1000);
    return () => clearInterval(id);
  }, []);

  const pad = (n) => String(n).padStart(2, "0");
  return {
    h: pad(Math.floor(secs / 3600)),
    m: pad(Math.floor((secs % 3600) / 60)),
    s: pad(secs % 60),
  };
}

// Image b fallback: ila ma-kaynach, kat-t5ba
const SafeImg = ({ className, ...props }) => {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;
  return <img className={className} onError={() => setFailed(true)} {...props} />;
};

// =====================================================
//  Main slider
// =====================================================

const MainSlider = ({ slides }) => {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  const go = (i) => setIndex((i + slides.length) % slides.length);

  React.useEffect(() => {
    if (paused || slides.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [paused, slides.length]);

  const slide = slides.length > 0 ? slides[index % slides.length] : null;

  if (!slide) {
    return (
      <div className="relative h-[360px] overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-700 sm:h-[420px] lg:h-[460px]" />
    );
  }

  return (
    <div
      className="group relative h-[360px] overflow-hidden rounded-3xl sm:h-[420px] lg:h-[460px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={slide.id}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className={`absolute inset-0 ${slide.bg}`}
        >
          <a
            href={slide.href}
            aria-label={`View ${slide.title}`}
            className="absolute right-0 bottom-0 h-full w-1/2"
          >
            <SafeImg
              src={slide.image}
              alt=""
              className="h-full w-full object-cover object-center opacity-90 [mask-image:linear-gradient(to_right,transparent,black_35%)]"
            />
          </a>

          <div className="relative z-10 flex h-full max-w-xl flex-col justify-center gap-4 px-6 sm:px-12">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="w-fit rounded-full bg-red-500 px-3 py-1 text-xs font-semibold tracking-wide text-white uppercase"
            >
              {slide.badge}
            </motion.span>

            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className={`text-3xl leading-tight font-extrabold tracking-tight whitespace-pre-line sm:text-5xl ${slide.text}`}
            >
              {slide.title}
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.26 }}
              className={`max-w-sm text-sm sm:text-base ${slide.sub}`}
            >
              {slide.subtitle}
            </motion.p>

            <motion.a
              href={slide.href}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34 }}
              className={`mt-2 w-fit rounded-full px-7 py-3 text-sm font-semibold shadow-lg transition-all hover:scale-105 active:scale-95 ${slide.btn}`}
            >
              {slide.cta}
            </motion.a>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Arrows */}
      <button
        aria-label="Previous slide"
        onClick={() => go(index - 1)}
        className="absolute top-1/2 left-3 z-20 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-zinc-800 opacity-0 shadow transition group-hover:opacity-100 hover:bg-white sm:block"
      >
        <ArrowIcon dir="left" />
      </button>
      <button
        aria-label="Next slide"
        onClick={() => go(index + 1)}
        className="absolute top-1/2 right-3 z-20 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-zinc-800 opacity-0 shadow transition group-hover:opacity-100 hover:bg-white sm:block"
      >
        <ArrowIcon dir="right" />
      </button>

      {/* Dots */}
      <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {slides.map((s, i) => (
          <button
            key={s.id}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all ${
              i === index ? "w-6 bg-zinc-900" : "w-2 bg-zinc-900/30"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

// =====================================================
//  Side banners
// =====================================================

const SideBanner = ({ banner, delay }) => (
  <motion.a
    href={banner.href}
    initial={{ opacity: 0, y: 24 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay }}
    className={`group relative flex h-[170px] flex-1 overflow-hidden rounded-3xl sm:h-[200px] lg:h-auto ${banner.bg}`}
  >
    <SafeImg
      src={banner.image}
      alt=""
      className="absolute right-0 bottom-0 h-full w-1/2 object-cover transition-transform duration-500 group-hover:scale-105 [mask-image:linear-gradient(to_right,transparent,black_40%)]"
    />
    <div className="relative z-10 flex flex-col justify-center gap-1 px-6">
      <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">
        {banner.subtitle}
      </p>
      <h3 className="text-xl font-bold text-zinc-900">{banner.title}</h3>
      <span className="mt-2 inline-flex w-fit items-center gap-1 text-sm font-semibold text-zinc-900 underline-offset-4 group-hover:underline">
        {banner.cta}
        <ArrowIcon />
      </span>
    </div>
  </motion.a>
);

// =====================================================
//  Flash sale strip
// =====================================================

const FlashSale = () => {
  const { h, m, s } = useCountdownToMidnight();

  const Box = ({ v }) => (
    <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-sm font-bold text-zinc-900 tabular-nums sm:h-10 sm:w-10 sm:text-base">
      {v}
    </span>
  );

  return (
    <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-zinc-900 px-5 py-4 text-white sm:flex-row sm:px-8">
      <div className="flex items-center gap-3">
        <span className="text-2xl">⚡</span>
        <div>
          <p className="font-bold">Flash Sale: up to 50% off</p>
          <p className="text-sm text-zinc-400">Ends tonight, don't miss it</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Box v={h} />
        <span className="font-bold">:</span>
        <Box v={m} />
        <span className="font-bold">:</span>
        <Box v={s} />
      </div>

      <a
        href="#sale"
        className="rounded-full bg-red-500 px-6 py-2.5 text-sm font-semibold transition-all hover:scale-105 hover:bg-red-600 active:scale-95"
      >
        Shop the Sale
      </a>
    </div>
  );
};

// =====================================================
//  Categories
// =====================================================

const Categories = () => (
  <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
    {CATEGORIES.map((c, i) => (
      <motion.a
        key={c.label}
        href={c.href}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 + i * 0.05 }}
        className="group flex flex-col items-center gap-2"
      >
        <span className="grid size-16 place-items-center rounded-full bg-zinc-100 text-2xl transition-all group-hover:scale-110 group-hover:bg-zinc-200 sm:size-20 sm:text-3xl">
          {c.icon}
        </span>
        <span className="text-xs font-medium text-zinc-700 sm:text-sm">{c.label}</span>
      </motion.a>
    ))}
  </div>
);

// =====================================================
//  Trust strip
// =====================================================

const TrustStrip = () => (
  <div className="grid grid-cols-2 gap-4 rounded-2xl border border-zinc-200 p-5 lg:grid-cols-4">
    {TRUST.map((t) => (
      <div key={t.title} className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-zinc-100 text-zinc-800">
          {t.icon}
        </span>
        <div>
          <p className="text-sm font-semibold text-zinc-900">{t.title}</p>
          <p className="text-xs text-zinc-500">{t.text}</p>
        </div>
      </div>
    ))}
  </div>
);

// =====================================================
//  Hero
// =====================================================

const HeroStore = ({ products = [] }) => {
  const slides = createSlides(products);
  const sideBanners = createSideBanners(products);

  return (
    <section className="w-full bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6">
        {/* Slider + side banners */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className={sideBanners.length > 0 ? "lg:col-span-2" : "lg:col-span-3"}>
            <MainSlider slides={slides} />
          </div>
          {sideBanners.length > 0 && (
            <div className="flex flex-col gap-4 sm:flex-row lg:flex-col">
              {sideBanners.map((banner, index) => (
                <SideBanner
                  key={banner.title}
                  banner={banner}
                  delay={0.2 + index * 0.12}
                />
              ))}
            </div>
          )}
        </div>
        <TrustStrip />
      </div>
    </section>
  );
};

export default HeroStore;