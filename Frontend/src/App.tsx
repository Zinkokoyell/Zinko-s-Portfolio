import { AiTwinChatDrawer } from "@/components/chat/AiTwinChatDrawer";
import { CommandPalette } from "@/components/CommandPalette";
import { AtmosphericBackground } from "@/components/layout/AtmosphericBackground";
import { TopGlassNav } from "@/components/layout/TopGlassNav";
import { CategoryViews } from "@/components/sections/CategoryViews";
import { HeroEditorialOverlay } from "@/components/sections/HeroEditorialOverlay";
import { TurntableStageViewport } from "@/components/stage/TurntableStageViewport";
import { NAV_ITEMS } from "@/data/portfolioData";
import type { NavTab } from "@/types/portfolio";
import { useCallback, useEffect, useRef, useState } from "react";

export default function App() {
  const [activeSection, setActiveSection] = useState<NavTab>("Index");
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isHeroOffscreen, setIsHeroOffscreen] = useState(false);

  const observerRef = useRef<IntersectionObserver | null>(null);

  const handleOpenChat = useCallback(() => setIsChatOpen(true), []);
  const handleCloseChat = useCallback(() => setIsChatOpen(false), []);
  const handleOpenCommandPalette = useCallback(() => setIsCommandPaletteOpen(true), []);
  const handleCloseCommandPalette = useCallback(() => setIsCommandPaletteOpen(false), []);
  const handleToggleCommandPalette = useCallback(
    () => setIsCommandPaletteOpen((prev) => !prev),
    [],
  );

  const isScrollLocked = isChatOpen || isCommandPaletteOpen;

  useEffect(() => {
    if (!isScrollLocked) return;

    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;

    const prevHtmlOverflow = html.style.overflow;
    const prevHtmlScrollBehavior = html.style.scrollBehavior;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;
    const prevBodyOverflow = body.style.overflow;

    html.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      body.style.overflow = prevBodyOverflow;

      html.style.scrollBehavior = "auto";
      window.scrollTo({ top: scrollY, behavior: "instant" as ScrollBehavior });
      html.style.scrollBehavior = prevHtmlScrollBehavior;
    };
  }, [isScrollLocked]);

  const scrollToSection = useCallback((sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handleNavigateFromPalette = useCallback(
    (sectionId: string, navTab: NavTab) => {
      setActiveSection(navTab);
      window.requestAnimationFrame(() => {
        scrollToSection(sectionId);
      });
    },
    [scrollToSection],
  );

  const handleNavSelect = (tab: NavTab) => {
    setActiveSection(tab);
    if (tab !== "Index") {
      const sectionIdMap: Record<Exclude<NavTab, "Index">, string> = {
        Work: "work",
        "AI Lab": "ai-lab",
        Info: "info",
        Contact: "contact",
      };
      scrollToSection(sectionIdMap[tab]);
    } else {
      scrollToSection("hero");
    }
  };

  useEffect(() => {
    const sectionsToObserve = ["hero", "work", "ai-lab", "info", "contact"];
    const elements = sectionsToObserve.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (id === "hero") {
              setActiveSection("Index");
              setIsHeroOffscreen(false);
            } else {
              setIsHeroOffscreen(true);
              const sectionMap: Record<string, NavTab> = {
                work: "Work",
                "ai-lab": "AI Lab",
                info: "Info",
                contact: "Contact",
              };
              if (sectionMap[id]) {
                setActiveSection(sectionMap[id]);
              }
            }
          }
        });
      },
      {
        rootMargin: "-25% 0px -55% 0px",
        threshold: 0,
      }
    );

    elements.forEach((el) => observerRef.current?.observe(el));

    return () => {
      observerRef.current?.disconnect();
    };
  }, []);

  return (
    <>
      <AtmosphericBackground />
      <div className="app-shell">
        <TopGlassNav
          activeNav={activeSection}
          navItems={NAV_ITEMS}
          onSelectNav={handleNavSelect}
          onScrollToSection={scrollToSection}
          onOpenCommandPalette={handleOpenCommandPalette}
        />
        <section id="hero" aria-label="Hero" className="hero-stage">
          <TurntableStageViewport
            onTriggerChat={handleOpenChat}
            isChatOpen={isChatOpen}
            isOffscreen={isHeroOffscreen}
          />
          <HeroEditorialOverlay />
        </section>
        <CategoryViews onOpenChat={handleOpenChat} />
        <AiTwinChatDrawer
          isOpen={isChatOpen}
          quickQueries={[]}
          onClose={handleCloseChat}
        />
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={handleCloseCommandPalette}
          onNavigateSection={handleNavigateFromPalette}
          onOpen={handleOpenCommandPalette}
          onOpenChat={handleOpenChat}
          onToggle={handleToggleCommandPalette}
        />
      </div>
    </>
  );
}
