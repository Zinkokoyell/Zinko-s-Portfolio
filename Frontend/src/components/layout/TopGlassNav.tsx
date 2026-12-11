import { GlassPillButton } from "@/components/ui/LiquidGlassPrimitives";
import type { NavTab } from "@/types/portfolio";
import { CV_FILENAME, CV_URL, triggerCvDownload } from "@/utils/cv";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

interface TopGlassNavProps {
  navItems: readonly NavTab[];
  activeNav: NavTab;
  onSelectNav: (tab: NavTab) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenCommandPalette?: () => void;
}

function ExternalArrow() {
  return (
    <svg aria-hidden="true" fill="none" height="13" viewBox="0 0 20 20" width="13">
      <path d="M6 14 14 6M7 6h7v7" stroke="currentColor" strokeLinecap="square" strokeWidth="1.4" />
    </svg>
  );
}

interface TabMeasurement {
  tab: NavTab;
  left: number;
  width: number;
  center: number;
}

/**
 * Top floating iOS Liquid Glass navigation bar with identity badge, section dock, and CV pill.
 */
export function TopGlassNav({
  navItems,
  activeNav,
  onSelectNav,
  onScrollToSection,
  onOpenCommandPalette,
}: TopGlassNavProps) {
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef(new Map<NavTab, HTMLButtonElement>());
  const tabMeasurementsRef = useRef<TabMeasurement[]>([]);
  const pointerStartRef = useRef<{ pointerId: number; clientX: number } | null>(null);
  const isScrubbingRef = useRef(false);
  const scrubTargetRef = useRef<NavTab>(activeNav);
  const suppressClickRef = useRef(false);
  const [scrubTargetId, setScrubTargetId] = useState<NavTab>(activeNav);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const applyIndicatorPosition = (left: number, width: number) => {
    const indicator = indicatorRef.current;
    if (!indicator) return;
    indicator.style.transform = `translate3d(${left}px, 0, 0)`;
    indicator.style.width = `${width}px`;
  };

  useLayoutEffect(() => {
    const track = navRef.current;
    if (!track) return;

    let isMounted = true;
    const measureTabs = () => {
      const measurements = navItems.flatMap((tab) => {
        const element = tabRefs.current.get(tab);
        if (!element) return [];
        return [{
          tab,
          left: element.offsetLeft,
          width: element.offsetWidth,
          center: element.offsetLeft + element.offsetWidth / 2,
        }];
      });
      tabMeasurementsRef.current = measurements;

      if (!isScrubbingRef.current) {
        const selected = measurements.find(({ tab }) => tab === activeNav);
        if (selected) applyIndicatorPosition(selected.left, selected.width);
      }
    };

    measureTabs();
    const resizeObserver = new ResizeObserver(measureTabs);
    resizeObserver.observe(track);
    tabRefs.current.forEach((element) => resizeObserver.observe(element));
    void document.fonts.ready.then(() => {
      if (isMounted) measureTabs();
    });

    return () => {
      isMounted = false;
      resizeObserver.disconnect();
    };
  }, [activeNav, navItems]);

  useLayoutEffect(() => {
    if (isScrubbingRef.current) return;
    const selected = tabMeasurementsRef.current.find(({ tab }) => tab === activeNav);
    if (selected) applyIndicatorPosition(selected.left, selected.width);
  }, [activeNav]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = 0;
    let target = 0;
    let animationFrame: number | null = null;
    let previousTimestamp: number | null = null;

    const writeProgress = () => {
      header.style.setProperty("--nav-p", current.toFixed(3));
    };

    const animate = (timestamp: number) => {
      animationFrame = null;
      if (document.body.style.position === "fixed") {
        previousTimestamp = null;
        return;
      }

      const elapsed = previousTimestamp === null
        ? 1000 / 60
        : Math.min(timestamp - previousTimestamp, 50);
      previousTimestamp = timestamp;

      const frameDamping = 1 - Math.pow(1 - 0.14, elapsed / (1000 / 60));
      current += (target - current) * frameDamping;

      if (Math.abs(target - current) < 0.0005) {
        current = target;
        writeProgress();
        previousTimestamp = null;
        return;
      }

      writeProgress();
      animationFrame = window.requestAnimationFrame(animate);
    };

    const stopAnimation = () => {
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
      previousTimestamp = null;
    };

    const scheduleAnimation = () => {
      if (reducedMotion.matches) {
        stopAnimation();
        current = target;
        writeProgress();
        return;
      }
      if (animationFrame === null) {
        previousTimestamp = null;
        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    const updateTarget = () => {
      if (document.body.style.position === "fixed") return;
      target = Math.min(1, Math.max(0, window.scrollY / 110));
      scheduleAnimation();
    };

    const handleMotionPreferenceChange = () => {
      if (document.body.style.position === "fixed") {
        if (reducedMotion.matches) stopAnimation();
        return;
      }
      updateTarget();
      if (reducedMotion.matches) {
        stopAnimation();
        current = target;
        writeProgress();
      }
    };

    updateTarget();
    const bodyObserver = new MutationObserver(() => {
      if (document.body.style.position === "fixed") {
        stopAnimation();
      } else {
        updateTarget();
      }
    });
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    window.addEventListener("scroll", updateTarget, { passive: true });
    reducedMotion.addEventListener("change", handleMotionPreferenceChange);

    return () => {
      bodyObserver.disconnect();
      window.removeEventListener("scroll", updateTarget);
      reducedMotion.removeEventListener("change", handleMotionPreferenceChange);
      stopAnimation();
    };
  }, []);

  const sectionIdMap: Record<Exclude<NavTab, "Index">, string> = {
    Work: "work",
    "AI Lab": "ai-lab",
    Info: "info",
    Contact: "contact",
  };

  const handleNavClick = (tab: NavTab) => {
    onSelectNav(tab);
    if (tab !== "Index") {
      onScrollToSection(sectionIdMap[tab]);
    } else {
      onScrollToSection("hero");
    }
  };

  const updateScrubPosition = (clientX: number): NavTab | null => {
    const track = navRef.current;
    const measurements = tabMeasurementsRef.current;
    if (!track || measurements.length === 0) return null;

    const rect = track.getBoundingClientRect();
    if (rect.width === 0) return null;
    const localX = ((clientX - rect.left) / rect.width) * track.offsetWidth;

    let lower = measurements[0];
    let upper = measurements[measurements.length - 1];
    if (localX <= lower.center) {
      upper = lower;
    } else if (localX >= upper.center) {
      lower = upper;
    } else {
      for (let index = 0; index < measurements.length - 1; index += 1) {
        const current = measurements[index];
        const next = measurements[index + 1];
        if (localX >= current.center && localX <= next.center) {
          lower = current;
          upper = next;
          break;
        }
      }
    }

    const range = upper.center - lower.center;
    const progress = range === 0
      ? 0
      : Math.min(1, Math.max(0, (localX - lower.center) / range));
    const minLeft = measurements[0].left;
    const maxRight = measurements[measurements.length - 1].left
      + measurements[measurements.length - 1].width;
    const width = Math.min(
      maxRight - minLeft,
      Math.max(0, lower.width + (upper.width - lower.width) * progress),
    );
    const left = Math.min(
      maxRight - width,
      Math.max(minLeft, lower.left + (upper.left - lower.left) * progress),
    );

    const nearest = measurements.reduce((closest, measurement) =>
      Math.abs(measurement.center - localX) < Math.abs(closest.center - localX)
        ? measurement
        : closest,
    );
    applyIndicatorPosition(left, width);
    const target = nearest.tab;
    if (scrubTargetRef.current !== target) {
      scrubTargetRef.current = target;
      setScrubTargetId(target);
    }
    return target;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    pointerStartRef.current = { pointerId: event.pointerId, clientX: event.clientX };
    scrubTargetRef.current = activeNav;
    setScrubTargetId(activeNav);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const pointerStart = pointerStartRef.current;
    if (!pointerStart || pointerStart.pointerId !== event.pointerId) return;

    if (!isScrubbingRef.current) {
      if (Math.abs(event.clientX - pointerStart.clientX) <= 5) return;
      isScrubbingRef.current = true;
      setIsScrubbing(true);
      const track = navRef.current;
      if (track) track.setPointerCapture(event.pointerId);
      if (indicatorRef.current) indicatorRef.current.style.transition = "none";
    }

    event.preventDefault();
    updateScrubPosition(event.clientX);
  };

  const finishScrubbing = (
    event: React.PointerEvent<HTMLElement>,
    wasCancelled = false,
  ) => {
    const pointerStart = pointerStartRef.current;
    if (!pointerStart || pointerStart.pointerId !== event.pointerId) return;
    pointerStartRef.current = null;
    if (!isScrubbingRef.current) return;

    updateScrubPosition(event.clientX);
    const target = scrubTargetRef.current;
    isScrubbingRef.current = false;
    setIsScrubbing(false);

    const selected = tabMeasurementsRef.current.find(({ tab }) => tab === target);
    if (indicatorRef.current) indicatorRef.current.style.transition = "";
    if (selected) applyIndicatorPosition(selected.left, selected.width);
    if (wasCancelled) {
      handleNavClick(target);
      return;
    }

    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
    handleNavClick(target);
  };

  return (
    <header className="topbar" ref={headerRef}>
      <GlassPillButton className="identity" onClick={() => handleNavClick("Index")}>
        <span className="identity-mark">
          <span className="identity-code">ZK</span>
          <span className="identity-rule identity-code-rule" />
          <span className="identity-code">23</span>
        </span>
        <span className="identity-rule" />
        <span className="identity-label">Full-Stack</span>
        <span className="identity-rule" />
        <span className="identity-label">AI</span>
      </GlassPillButton>

      <nav
        aria-label="Portfolio sections"
        className="liquid-glass nav-dock"
        onPointerCancel={(event) => finishScrubbing(event, true)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishScrubbing}
        ref={navRef}
      >
        <span aria-hidden="true" className="nav-indicator" ref={indicatorRef} />
        {navItems.map((item) => (
          <button
            aria-current={(isScrubbing ? scrubTargetId : activeNav) === item ? "page" : undefined}
            className={(isScrubbing ? scrubTargetId : activeNav) === item
              ? "nav-button active"
              : "nav-button"}
            key={item}
            onClick={() => {
              if (suppressClickRef.current) {
                suppressClickRef.current = false;
                return;
              }
              handleNavClick(item);
            }}
            ref={(element) => {
              if (element) tabRefs.current.set(item, element);
              else tabRefs.current.delete(item);
            }}
            type="button"
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="topbar-actions">
        {onOpenCommandPalette && (
          <button
            aria-label="Open command palette (Ctrl+K or Cmd+K)"
            className="liquid-glass cmd-trigger-button"
            onClick={onOpenCommandPalette}
            type="button"
          >
            ⌘K
          </button>
        )}
        <a
          aria-label="Open and download CV PDF"
          className="liquid-glass cv-button"
          href={CV_URL}
          onClick={() => triggerCvDownload(CV_URL, CV_FILENAME)}
          rel="noopener noreferrer"
          target="_blank"
        >
          CV.PDF <ExternalArrow />
        </a>
      </div>
    </header>
  );
}
