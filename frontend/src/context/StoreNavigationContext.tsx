import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

interface StoreNavigationContextValue {
  activeScrollTarget: string | null;
  setActiveScrollTarget: (target: string | null) => void;
  isScrollSpySuppressed: () => boolean;
  suppressScrollSpy: (durationMs?: number) => void;
  prefersReducedMotion: boolean;
}

interface ScopedScrollTarget {
  locationKey: string;
  target: string | null;
}

const StoreNavigationContext = createContext<StoreNavigationContextValue | null>(null);

export const StoreNavigationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [scopedTarget, setScopedTarget] = useState<ScopedScrollTarget>({
    locationKey: location.key,
    target: null,
  });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const suppressUntilRef = useRef<number>(0);
  const previousPathnameRef = useRef<string>(location.pathname);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  const suppressScrollSpy = useCallback((durationMs = 750) => {
    suppressUntilRef.current = Date.now() + durationMs;
  }, []);

  const isScrollSpySuppressed = useCallback(() => {
    return Date.now() < suppressUntilRef.current;
  }, []);

  const setActiveScrollTarget = useCallback(
    (target: string | null) => {
      setScopedTarget((prev) => {
        if (prev.locationKey === location.key && prev.target === target) {
          return prev;
        }
        return { locationKey: location.key, target };
      });
    },
    [location.key]
  );

  // Scroll cleanly to top on forward route transitions that do not target an in-page section
  useEffect(() => {
    const pathnameChanged = previousPathnameRef.current !== location.pathname;
    previousPathnameRef.current = location.pathname;

    if (navigationType !== 'POP' && pathnameChanged) {
      const hasTargetedScroll =
        location.pathname === '/' &&
        (location.search.includes('view=all') ||
          location.search.includes('view=categories') ||
          location.search.includes('category='));

      if (!hasTargetedScroll) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, [location.pathname, location.search, navigationType]);

  // Automatically clear any scroll-spy override when route/location changes or outside Home
  const activeScrollTarget =
    location.pathname === '/' && scopedTarget.locationKey === location.key
      ? scopedTarget.target
      : null;

  const value = useMemo<StoreNavigationContextValue>(
    () => ({
      activeScrollTarget,
      setActiveScrollTarget,
      isScrollSpySuppressed,
      suppressScrollSpy,
      prefersReducedMotion,
    }),
    [
      activeScrollTarget,
      setActiveScrollTarget,
      isScrollSpySuppressed,
      suppressScrollSpy,
      prefersReducedMotion,
    ]
  );

  return (
    <StoreNavigationContext.Provider value={value}>
      {children}
    </StoreNavigationContext.Provider>
  );
};

export function useStoreNavigation(): StoreNavigationContextValue {
  const ctx = useContext(StoreNavigationContext);
  if (!ctx) {
    throw new Error('useStoreNavigation must be used within a StoreNavigationProvider');
  }
  return ctx;
}
