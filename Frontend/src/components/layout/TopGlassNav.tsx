import { GlassPillButton } from "@/components/ui/LiquidGlassPrimitives";
import type { NavTab } from "@/types/portfolio";
import { CV_FILENAME, CV_URL, triggerCvDownload } from "@/utils/cv";
import { useEffect, useRef } from "react";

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

  return (
    <header className="topbar" ref={headerRef}>
      <GlassPillButton className="identity" onClick={() => handleNavClick("Index")}>
        <span className="identity-code">ZK</span>
        <span className="identity-rule" />
        <span className="identity-code">23</span>
        <span className="identity-rule" />
        <span className="identity-label">Full-Stack</span>
        <span className="identity-rule" />
        <span className="identity-label">AI</span>
      </GlassPillButton>

      <nav aria-label="Portfolio sections" className="liquid-glass nav-dock">
        {navItems.map((item) => (
          <button
            aria-current={activeNav === item ? "page" : undefined}
            className={activeNav === item ? "nav-button active" : "nav-button"}
            key={item}
            onClick={() => handleNavClick(item)}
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
