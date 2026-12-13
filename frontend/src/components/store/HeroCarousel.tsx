import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageCircle,
  Percent,
  Printer,
  UploadCloud,
} from 'lucide-react';

const WHATSAPP_ENQUIRY_URL =
  'https://wa.me/917386480520?text=Hello%21%20I%20would%20like%20to%20enquire%20about%20your%20stationery%20products%20and%20services.';

interface HeroCarouselProps {
  onShopNow?: () => void;
}

const SLIDE_DURATION_MS = 3000;
const TRANSITION_DURATION_MS = 700;
const SWIPE_THRESHOLD_PX = 40;

interface MaaTariniSlideProps {
  isClone?: boolean;
  isActive: boolean;
}

const MaaTariniSlide: React.FC<MaaTariniSlideProps> = ({
  isClone = false,
  isActive,
}) => {
  const HeadingTag = isClone ? 'div' : 'h1';

  return (
    <div
      aria-hidden={isClone || !isActive}
      style={{
        backgroundImage: "url('/images/maa-tarini-hero-bg.jpg')",
        backgroundSize: 'cover',
      }}
      className="relative w-full shrink-0 overflow-hidden bg-[#082B59] bg-center bg-no-repeat text-white px-3.5 py-4 sm:px-6 sm:py-5 md:px-8 md:py-7 lg:px-10 lg:py-6 min-h-[195px] sm:min-h-[230px] md:min-h-[360px] lg:min-h-[400px] flex items-center"
    >
      {/* Subtle text-side gradient only for crisp text legibility without obscuring the temple artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(6,29,64,0.42)_0%,rgba(6,29,64,0.16)_46%,transparent_66%)]"
      />

      <div className="relative z-10 w-full flex flex-row items-center gap-2 sm:gap-4 md:gap-6 lg:gap-8">
        {/* Left Side (49% on mobile, 55% on tablet/desktop): Welcome Copy, Heading, Description, Shop Now CTA */}
        <div className="w-[49%] sm:w-[48%] md:w-[55%] min-w-0 space-y-1.5 sm:space-y-2.5 md:space-y-4 text-left">
          <div className="inline-flex items-center gap-1.5 md:px-3 md:py-1 md:rounded-full md:bg-[#061D40]/75 md:border md:border-[#F4B942]/55 text-[#F4B942] text-[9px] sm:text-[10px] md:text-[11px] font-bold uppercase tracking-[0.14em] md:tracking-[0.2em]">
            <span className="h-px w-3.5 md:hidden bg-[#F4B942]/65 shrink-0" />
            <span>WELCOME TO</span>
            <span className="h-px w-3.5 md:hidden bg-[#F4B942]/65 shrink-0" />
          </div>

          <div className="space-y-0.5 md:space-y-1">
            <HeadingTag
              id={isClone ? undefined : 'hero-heading'}
              className="font-serif text-[21px] min-[390px]:text-[23px] min-[430px]:text-[25px] sm:text-3xl md:text-4xl lg:text-[40px] xl:text-[44px] font-bold tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_10px_rgba(6,29,64,0.55)]"
            >
              Maa Tarini
              <span className="block text-[13px] min-[390px]:text-[14px] min-[430px]:text-[15px] sm:text-lg md:text-2xl lg:text-[24px] xl:text-[28px] font-semibold text-white/95 mt-0.5 md:mt-1 leading-[1.15]">
                Stationery &amp; Book House
              </span>
            </HeadingTag>
            <span
              aria-hidden="true"
              className="hidden md:block w-16 h-[2px] bg-gradient-to-r from-[#F4B942] via-[#F4B942]/80 to-transparent rounded-full mt-2.5"
            />
          </div>

          <p className="text-white/90 text-[10.5px] min-[390px]:text-[11px] min-[430px]:text-[11.5px] sm:text-xs md:text-sm lg:text-[15px] max-w-xl leading-[1.35] md:leading-relaxed drop-shadow-[0_1px_6px_rgba(6,29,64,0.55)]">
            Your trusted destination for stationery, books and printing services in Medchal.
          </p>

          {/* Hero CTA Buttons: Upload & Order (Primary) & WhatsApp Us (Secondary) */}
          <div className="pt-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-2.5">
            <Link
              to="/printing-binding"
              tabIndex={isActive && !isClone ? 0 : -1}
              className="inline-flex items-center justify-center gap-1.5 md:gap-2 min-h-[36px] sm:min-h-[40px] md:min-h-[44px] bg-[#F4B942] hover:bg-[#F6C863] text-[#061D40] border border-[#F4B942] font-bold text-[11px] sm:text-xs md:text-sm px-4 py-1.5 sm:px-5 sm:py-2 md:px-6 md:py-2.5 rounded-full shadow-[0_6px_20px_rgba(244,185,66,0.35)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#082B59] whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4 md:w-[18px] md:h-[18px] text-[#061D40] shrink-0" />
              <span>Upload &amp; Order</span>
            </Link>

            <a
              href={WHATSAPP_ENQUIRY_URL}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={isActive && !isClone ? 0 : -1}
              className="inline-flex items-center justify-center gap-1.5 md:gap-2 min-h-[36px] sm:min-h-[40px] md:min-h-[44px] bg-[#16A34A] hover:bg-[#15803D] text-white border border-[#25D366]/70 font-semibold text-[11px] sm:text-xs md:text-sm px-4 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-full shadow-md transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2 focus:ring-offset-[#082B59] whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 md:w-4 md:h-4 text-white shrink-0" />
              <span>WhatsApp Us</span>
            </a>
          </div>
        </div>

        {/* Right Side (51% on mobile, 45% on tablet/desktop): Maa Tarini Goddess Artwork over glowing golden area */}
        <div className="w-[51%] sm:w-[52%] md:w-[45%] flex items-center justify-center">
          <div className="relative flex items-center justify-center w-full">
            <img
              src="/images/maa-tarini-hero.png"
              alt="Maa Tarini Goddess sacred artwork with crown, horses, and flower decorations"
              loading="eager"
              className="relative z-10 block w-auto h-auto max-w-full max-h-[168px] min-[390px]:max-h-[182px] min-[430px]:max-h-[200px] sm:max-h-[225px] md:max-h-[310px] lg:max-h-[352px] object-contain object-center select-none drop-shadow-[0_0_24px_rgba(244,185,66,0.45)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

interface BulkDiscountSlideProps {
  isActive: boolean;
}

const BulkDiscountSlide: React.FC<BulkDiscountSlideProps> = ({ isActive }) => {
  return (
    <div
      aria-hidden={!isActive}
      className="relative w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white px-3.5 py-4 sm:px-6 sm:py-5 md:px-8 md:py-7 lg:px-10 lg:py-6 min-h-[195px] sm:min-h-[230px] md:min-h-[360px] lg:min-h-[400px] flex items-center"
    >
      {/* Decorative radial gold & royal navy highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 sm:w-80 sm:h-80 md:w-[420px] md:h-[420px] rounded-full bg-[radial-gradient(circle,rgba(244,185,66,0.22)_0%,rgba(244,185,66,0.06)_48%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 w-60 h-60 md:w-80 md:h-80 rounded-full bg-[radial-gradient(circle,rgba(244,185,66,0.12)_0%,transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F4B942]/50 to-transparent"
      />

      <div className="relative z-10 w-full flex flex-row items-center justify-between gap-3 sm:gap-6 md:gap-8">
        {/* Left Side: Bulk Discount Promotional Copy */}
        <div className="w-[62%] sm:w-[60%] md:w-[58%] min-w-0 space-y-1.5 sm:space-y-2.5 md:space-y-4 text-left">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 md:px-3.5 md:py-1 rounded-full bg-[#061D40]/75 border border-[#F4B942]/60 text-[#F4B942] text-[9px] sm:text-[10px] md:text-[11px] font-bold uppercase tracking-[0.16em] md:tracking-[0.2em]">
            <Printer className="w-3 h-3 md:w-3.5 md:h-3.5 shrink-0" />
            <span>BULK DISCOUNT</span>
          </div>

          <div className="space-y-1 md:space-y-2">
            <p className="font-serif text-[26px] min-[390px]:text-[30px] sm:text-4xl md:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.02] drop-shadow-[0_2px_12px_rgba(6,29,64,0.6)]">
              <span className="text-[#F4B942]">10%</span>{' '}
              <span className="text-white">OFF</span>
            </p>
            <span
              aria-hidden="true"
              className="hidden md:block w-20 h-[2px] bg-gradient-to-r from-[#F4B942] via-[#F4B942]/80 to-transparent rounded-full"
            />
          </div>

          <p className="font-serif text-[12px] min-[390px]:text-[13px] sm:text-base md:text-xl lg:text-2xl font-semibold text-white leading-[1.3] md:leading-snug max-w-xl">
            Orders of 100+ pages receive 10% off automatically.
          </p>

          <p className="text-[10px] min-[390px]:text-[10.5px] sm:text-xs md:text-sm lg:text-[15px] text-white/85 leading-[1.35] md:leading-relaxed max-w-lg">
            Applies automatically to eligible page-based printing orders.
          </p>
        </div>

        {/* Right Side: Large, Attractive Percentage Icon Emblem */}
        <div className="w-[38%] sm:w-[40%] md:w-[42%] flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            {/* Outer subtle glowing halo */}
            <div
              aria-hidden="true"
              className="absolute inset-0 scale-110 rounded-full border border-[#F4B942]/25 bg-[#F4B942]/10 blur-md"
            />

            {/* Main Navy & Gold Percentage Medallion */}
            <div className="relative flex flex-col items-center justify-center w-24 h-24 min-[390px]:w-28 min-[390px]:h-28 sm:w-36 sm:h-36 md:w-56 md:h-56 lg:w-64 lg:h-64 rounded-full bg-gradient-to-br from-[#F4B942] via-[#F6C863] to-[#D99B26] p-[3px] md:p-1 shadow-[0_14px_40px_rgba(244,185,66,0.3)]">
              <div className="w-full h-full rounded-full bg-gradient-to-b from-[#0D4380] via-[#082B59] to-[#061D40] flex flex-col items-center justify-center border border-white/15">
                <div className="w-12 h-12 min-[390px]:w-14 min-[390px]:h-14 sm:w-18 sm:h-18 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-2xl md:rounded-3xl bg-[#F4B942] text-[#061D40] flex items-center justify-center shadow-[0_8px_24px_rgba(244,185,66,0.4)]">
                  <Percent
                    className="w-7 h-7 min-[390px]:w-8 min-[390px]:h-8 sm:w-10 sm:h-10 md:w-16 md:h-16 lg:w-[72px] lg:h-[72px] stroke-[2.75]"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-1.5 sm:mt-2 md:mt-3 text-[8px] sm:text-[10px] md:text-xs font-bold uppercase tracking-[0.16em] text-[#F4B942]">
                  100+ Pages
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HeroCarousel: React.FC<HeroCarouselProps> = () => {
  // Track index 0 = Slide 1, 1 = Slide 2, 2 = Cloned Slide 1 (for continuous left-slide wrap)
  const [trackIndex, setTrackIndex] = useState<0 | 1 | 2>(0);
  const [isTransitionDisabled, setIsTransitionDisabled] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [manualNavTick, setManualNavTick] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const trackRef = useRef<HTMLDivElement | null>(null);
  const snapTimeoutRef = useRef<number | null>(null);
  const rafIdsRef = useRef<number[]>([]);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const activeSlide: 0 | 1 = trackIndex === 1 ? 1 : 0;
  const effectiveTrackIndex: 0 | 1 | 2 = prefersReducedMotion ? activeSlide : trackIndex;

  const clearPendingSnap = useCallback(() => {
    if (snapTimeoutRef.current !== null) {
      window.clearTimeout(snapTimeoutRef.current);
      snapTimeoutRef.current = null;
    }
    rafIdsRef.current.forEach((id) => window.cancelAnimationFrame(id));
    rafIdsRef.current = [];
  }, []);

  const snapFromCloneToStart = useCallback(() => {
    clearPendingSnap();
    setIsTransitionDisabled(true);
    setTrackIndex(0);
    const id1 = window.requestAnimationFrame(() => {
      const id2 = window.requestAnimationFrame(() => {
        setIsTransitionDisabled(false);
      });
      rafIdsRef.current.push(id2);
    });
    rafIdsRef.current.push(id1);
  }, [clearPendingSnap]);

  // Listen to prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
      if (event.matches) {
        clearPendingSnap();
        setTrackIndex((prev) => (prev === 2 ? 0 : prev));
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [clearPendingSnap]);

  const advanceSlide = useCallback(() => {
    if (prefersReducedMotion) {
      setTrackIndex((prev) => (prev === 0 ? 1 : 0));
      return;
    }
    clearPendingSnap();
    setIsTransitionDisabled(false);
    setTrackIndex((prev) => {
      if (prev === 0) return 1;
      return 2;
    });
  }, [clearPendingSnap, prefersReducedMotion]);

  // Snap silently from cloned Slide 1 (index 2) back to real Slide 1 (index 0)
  useEffect(() => {
    if (trackIndex !== 2 || prefersReducedMotion) return;
    snapTimeoutRef.current = window.setTimeout(() => {
      snapFromCloneToStart();
    }, TRANSITION_DURATION_MS + 40);

    return () => {
      clearPendingSnap();
    };
  }, [trackIndex, prefersReducedMotion, snapFromCloneToStart, clearPendingSnap]);

  // Automatic 3-second rotation (pauses on desktop hover or reduced motion, resets on manual navigation)
  useEffect(() => {
    if (isHovered || prefersReducedMotion) return;

    const intervalId = window.setInterval(() => {
      advanceSlide();
    }, SLIDE_DURATION_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isHovered, prefersReducedMotion, manualNavTick, advanceSlide]);

  // Clean up any timers or animation frames on unmount
  useEffect(() => {
    return () => {
      clearPendingSnap();
    };
  }, [clearPendingSnap]);

  const handleTrackTransitionEnd = (event: React.TransitionEvent<HTMLDivElement>) => {
    if (event.target !== trackRef.current || event.propertyName !== 'transform') {
      return;
    }
    if (trackIndex === 2) {
      snapFromCloneToStart();
    }
  };

  const handleSelectSlide = (targetSlide: 0 | 1) => {
    setManualNavTick((tick) => tick + 1);

    if (targetSlide === activeSlide) {
      return;
    }

    if (prefersReducedMotion) {
      setTrackIndex(targetSlide);
      return;
    }

    clearPendingSnap();
    setIsTransitionDisabled(false);

    if (trackIndex === 0 && targetSlide === 1) {
      setTrackIndex(1);
    } else if (trackIndex === 1 && targetSlide === 0) {
      // Slide 2 exits left, Slide 1 enters from right
      setTrackIndex(2);
    } else if (trackIndex === 2 && targetSlide === 1) {
      snapFromCloneToStart();
      const id = window.requestAnimationFrame(() => {
        const id2 = window.requestAnimationFrame(() => {
          setIsTransitionDisabled(false);
          setTrackIndex(1);
        });
        rafIdsRef.current.push(id2);
      });
      rafIdsRef.current.push(id);
    }
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      setIsHovered(true);
    }
  };

  const handlePointerLeave = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      setIsHovered(false);
    }
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;

    if (Math.abs(deltaX) > SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
      const nextSlide: 0 | 1 = activeSlide === 0 ? 1 : 0;
      handleSelectSlide(nextSlide);
    }
  };

  return (
    <section
      id="hero-section"
      aria-labelledby="hero-heading"
      aria-roledescription="carousel"
      aria-label="Store highlights"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-2.5 sm:pt-5 lg:pt-6 scroll-mt-[114px] md:scroll-mt-[106px]"
    >
      {/* Hero Viewport */}
      <div
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative overflow-hidden rounded-[16px] bg-[#082B59] border border-[#F4B942]/30 shadow-[0_14px_40px_rgba(6,29,64,0.24)] touch-pan-y"
      >
        <div
          ref={trackRef}
          onTransitionEnd={handleTrackTransitionEnd}
          style={{
            transform: `translate3d(-${effectiveTrackIndex * 100}%, 0, 0)`,
          }}
          className={
            isTransitionDisabled || prefersReducedMotion
              ? 'flex w-full transition-none'
              : 'flex w-full transition-transform duration-700 ease-in-out will-change-transform'
          }
        >
          <MaaTariniSlide isActive={activeSlide === 0} />
          <BulkDiscountSlide isActive={activeSlide === 1} />
          <MaaTariniSlide isClone isActive={false} />
        </div>
      </div>

      {/* Pagination Dots Below Hero Banner */}
      <div
        role="group"
        aria-label="Hero banner slide controls"
        className="mt-2.5 sm:mt-3 flex items-center justify-center gap-1"
      >
        <button
          type="button"
          onClick={() => handleSelectSlide(0)}
          aria-label="Show Maa Tarini Stationery & Book House banner"
          aria-pressed={activeSlide === 0}
          className="p-2 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#082B59]"
        >
          <span
            aria-hidden="true"
            className={`block h-2 rounded-full transition-all duration-300 ${
              activeSlide === 0
                ? 'w-6 bg-[#082B59] ring-1 ring-[#F4B942]/80'
                : 'w-2 bg-[#082B59]/25 hover:bg-[#082B59]/50'
            }`}
          />
        </button>
        <button
          type="button"
          onClick={() => handleSelectSlide(1)}
          aria-label="Show Bulk Discount 10% Off banner"
          aria-pressed={activeSlide === 1}
          className="p-2 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#082B59]"
        >
          <span
            aria-hidden="true"
            className={`block h-2 rounded-full transition-all duration-300 ${
              activeSlide === 1
                ? 'w-6 bg-[#082B59] ring-1 ring-[#F4B942]/80'
                : 'w-2 bg-[#082B59]/25 hover:bg-[#082B59]/50'
            }`}
          />
        </button>
      </div>
    </section>
  );
};
