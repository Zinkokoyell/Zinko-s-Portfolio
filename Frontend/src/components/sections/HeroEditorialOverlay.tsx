import { useEffect, useState } from "react";
import { HERO_EDITORIAL_SLIDES } from "@/data/portfolioData";

const ROTATION_INTERVAL_MS = 6000;

/**
 * Industrial-editorial hero typography overlay with 6s rotating showcase
 * and bottom-left coordinate stamp.
 */
export function HeroEditorialOverlay() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false,
  );

  const isPaused = isHoverPaused || isTabHidden;

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (isPaused) return;

    const intervalId = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_EDITORIAL_SLIDES.length);
    }, ROTATION_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isPaused, activeIndex]);

  const handleSelectSlide = (nextIndex: number) => {
    if (nextIndex === activeIndex) return;
    setActiveIndex(nextIndex);
  };

  const activeSlide = HERO_EDITORIAL_SLIDES[activeIndex];

  return (
    <>
      <section
        className="editorial-copy"
        aria-labelledby="hero-title"
        onMouseEnter={() => setIsHoverPaused(true)}
        onMouseLeave={() => setIsHoverPaused(false)}
      >
        <div className="editorial-slide-stack">
          <div key={activeIndex} className="editorial-slide">
            <p className="micro-tag">
              <span className="micro-tag-index">{activeSlide.indexLabel}</span>
              <span className="micro-tag-label">{activeSlide.microTag}</span>
            </p>
            <div className="title-rule" />
            <h1 id="hero-title">
              {activeSlide.headlineLines[0]}
              <br />
              {activeSlide.headlineLines[1]}
            </h1>
            <p className="sub-spec">{activeSlide.subSpec}</p>
          </div>
        </div>

        <div
          className={`editorial-progress${isPaused ? " is-paused" : ""}`}
          role="tablist"
          aria-label="Hero editorial slides"
        >
          {HERO_EDITORIAL_SLIDES.map((slide, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show slide ${slide.indexLabel}: ${slide.headlineLines.join(" ")}`}
                className={`editorial-progress-item${isActive ? " is-active" : ""}`}
                onClick={() => handleSelectSlide(index)}
              >
                <span className="editorial-progress-index">{slide.indexLabel}</span>
                <span className="editorial-progress-track" aria-hidden="true">
                  {isActive && (
                    <span key={activeIndex} className="editorial-progress-fill" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="coordinate-stamp">
        <span className="coordinate-line" />
        16.84° N, 96.17° E&nbsp;&nbsp;—&nbsp;&nbsp;OPEN TO ROLES
      </div>

      <div className="scroll-cue" aria-hidden="true">
        <span className="scroll-cue-rule" />
        <span>Scroll to explore</span>
      </div>
    </>
  );
}
