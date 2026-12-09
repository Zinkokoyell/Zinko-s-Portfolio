import { useEffect, useMemo, useRef, useState } from "react";
import { CONTACT_ITEMS } from "@/data/portfolioData";
import type { NavTab } from "@/types/portfolio";
import { copyToClipboard } from "@/utils/clipboard";
import { openAndDownloadCv } from "@/utils/cv";

export interface CommandPaletteProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onToggle: () => void;
  onOpenChat: () => void;
  onNavigateSection: (sectionId: string, navTab: NavTab) => void;
}

interface CommandItem {
  id: string;
  group: "ACTIONS" | "SECTIONS" | "LINKS";
  label: string;
  hint: string;
  keywords: string;
  run: () => void | Promise<void>;
}

const EMAIL_ADDRESS =
  CONTACT_ITEMS.find((item) => item.title === "Email")?.summary ?? "zinkokoyell@gmail.com";
const GITHUB_URL =
  CONTACT_ITEMS.find((item) => item.title === "GitHub")?.summary ?? "https://github.com/Zinkokoyell";
const LINKEDIN_URL =
  CONTACT_ITEMS.find((item) => item.title === "LinkedIn")?.summary ??
  "https://www.linkedin.com/in/zinkokoyell";

/**
 * Smoked-obsidian Liquid Glass command palette (Ctrl+K / Cmd+K) mapped strictly
 * to existing portfolio navigation, AI Twin drawer, CV.PDF, email copy, and links.
 */
export function CommandPalette({
  isOpen,
  onClose,
  onToggle,
  onOpenChat,
  onNavigateSection,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const clearCopyTimer = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearCopyTimer();
    };
  }, []);

  // Global Ctrl+K / Cmd+K toggle (does not interfere with normal keystrokes)
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onToggle();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [onToggle]);

  // Body scroll lock & input focus management while open
  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setCopiedFeedback(false);
      clearCopyTimer();
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusRaf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(focusRaf);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const commands = useMemo<CommandItem[]>(
    () => [
      {
        id: "ask-ai-twin",
        group: "ACTIONS",
        label: "Ask Zin Ko's AI Twin",
        hint: "RAG CHAT",
        keywords: "ai twin chat rag assistant ask",
        run: () => {
          onClose();
          window.requestAnimationFrame(() => {
            onOpenChat();
          });
        },
      },
      {
        id: "open-cv",
        group: "ACTIONS",
        label: "Open & Download CV.PDF",
        hint: "PDF",
        keywords: "cv resume pdf download",
        run: () => {
          openAndDownloadCv();
          onClose();
        },
      },
      {
        id: "copy-email",
        group: "ACTIONS",
        label: copiedFeedback ? "Email Copied to Clipboard" : "Copy Email Address",
        hint: copiedFeedback ? "COPIED ✓" : EMAIL_ADDRESS,
        keywords: `email mail copy ${EMAIL_ADDRESS}`,
        run: async () => {
          const ok = await copyToClipboard(EMAIL_ADDRESS);
          if (!ok) return;
          setCopiedFeedback(true);
          clearCopyTimer();
          copyTimerRef.current = window.setTimeout(() => {
            setCopiedFeedback(false);
            copyTimerRef.current = null;
            onClose();
          }, 1100);
        },
      },
      {
        id: "nav-hero",
        group: "SECTIONS",
        label: "Hero / Stage",
        hint: "00 // INDEX",
        keywords: "hero stage index home 3d robot",
        run: () => {
          onClose();
          onNavigateSection("hero", "Index");
        },
      },
      {
        id: "nav-work",
        group: "SECTIONS",
        label: "Work / Projects",
        hint: "01 // EXPERIENCE",
        keywords: "work projects mictdc e-token transcript",
        run: () => {
          onClose();
          onNavigateSection("work", "Work");
        },
      },
      {
        id: "nav-ai-lab",
        group: "SECTIONS",
        label: "AI Lab",
        hint: "02 // AI LAB",
        keywords: "ai lab yolo water quality summarizer ml",
        run: () => {
          onClose();
          onNavigateSection("ai-lab", "AI Lab");
        },
      },
      {
        id: "nav-about",
        group: "SECTIONS",
        label: "About",
        hint: "03 // PROFILE",
        keywords: "about info profile stack education ucstgi",
        run: () => {
          onClose();
          onNavigateSection("info", "Info");
        },
      },
      {
        id: "nav-contact",
        group: "SECTIONS",
        label: "Contact",
        hint: "04 // CONTACT",
        keywords: "contact email phone reach",
        run: () => {
          onClose();
          onNavigateSection("contact", "Contact");
        },
      },
      {
        id: "link-github",
        group: "LINKS",
        label: "GitHub",
        hint: "EXTERNAL ↗",
        keywords: "github code repos open source",
        run: () => {
          window.open(GITHUB_URL, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
      {
        id: "link-linkedin",
        group: "LINKS",
        label: "LinkedIn",
        hint: "EXTERNAL ↗",
        keywords: "linkedin profile career network",
        run: () => {
          window.open(LINKEDIN_URL, "_blank", "noopener,noreferrer");
          onClose();
        },
      },
    ],
    [copiedFeedback, onClose, onNavigateSection, onOpenChat],
  );

  const filteredCommands = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(normalized) ||
        item.hint.toLowerCase().includes(normalized) ||
        item.keywords.toLowerCase().includes(normalized),
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (selectedIndex >= filteredCommands.length && filteredCommands.length > 0) {
      setSelectedIndex(filteredCommands.length - 1);
    }
  }, [filteredCommands.length, selectedIndex]);

  // Scoped keyboard navigation while palette is open
  useEffect(() => {
    if (!isOpen) return;

    const handlePaletteKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (filteredCommands.length === 0) return;
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (filteredCommands.length === 0) return;
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
        return;
      }

      if (event.key === "Enter") {
        const active = filteredCommands[selectedIndex];
        if (!active) return;
        event.preventDefault();
        void active.run();
      }
    };

    window.addEventListener("keydown", handlePaletteKeyDown, true);
    return () => {
      window.removeEventListener("keydown", handlePaletteKeyDown, true);
    };
  }, [filteredCommands, isOpen, onClose, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      aria-label="Command palette"
      aria-modal="true"
      className="cmd-palette-overlay"
      onClick={onClose}
      role="dialog"
    >
      <div
        className="cmd-palette-dialog"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="cmd-palette-search">
          <span aria-hidden="true" className="cmd-palette-prompt">
            &gt;_
          </span>
          <input
            ref={inputRef}
            aria-label="Search commands, sections, or actions"
            autoComplete="off"
            className="cmd-palette-input"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Jump to section, open AI Twin, or run action..."
            spellCheck={false}
            type="text"
            value={query}
          />
          <button
            aria-label="Close command palette"
            className="cmd-palette-keycap cmd-palette-esc-btn"
            onClick={onClose}
            type="button"
          >
            ESC
          </button>
        </div>

        <div className="cmd-palette-list" role="listbox">
          {filteredCommands.length === 0 ? (
            <div className="cmd-palette-empty">
              No matching commands for &ldquo;{query.trim()}&rdquo;
            </div>
          ) : (
            filteredCommands.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const isCopiedRow = item.id === "copy-email" && copiedFeedback;

              return (
                <button
                  aria-selected={isSelected}
                  className={isSelected ? "cmd-palette-item is-selected" : "cmd-palette-item"}
                  key={item.id}
                  onClick={() => void item.run()}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  role="option"
                  type="button"
                >
                  <span className="cmd-palette-item-left">
                    <span className="cmd-palette-item-group">{item.group}</span>
                    <span className="cmd-palette-item-label">{item.label}</span>
                  </span>
                  <span
                    className={
                      isCopiedRow ? "cmd-palette-item-hint is-copied" : "cmd-palette-item-hint"
                    }
                  >
                    {item.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <footer className="cmd-palette-footer">
          <div className="cmd-palette-hints">
            <span>
              <kbd className="cmd-palette-keycap">↑↓</kbd> Navigate
            </span>
            <span>
              <kbd className="cmd-palette-keycap">↵</kbd> Execute
            </span>
            <span>
              <kbd className="cmd-palette-keycap">ESC</kbd> Close
            </span>
          </div>
          <span className="cmd-palette-status">ZK // COMMAND INDEX</span>
        </footer>
      </div>
    </div>
  );
}
