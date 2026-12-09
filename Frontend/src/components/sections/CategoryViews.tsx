import { useEffect, useRef, useState } from "react";
import { AI_LAB_PROJECTS, CONTACT_ITEMS, INFO_ITEMS, WORK_PROJECTS } from "@/data/portfolioData";
import { TECH_STACK_LAYERS } from "@/data/techStack";
import { copyToClipboard } from "@/utils/clipboard";

interface CategoryViewsProps { onOpenChat: () => void }

const EMAIL_ADDRESS =
  CONTACT_ITEMS.find((item) => item.title === "Email")?.summary ?? "zinkokoyell@gmail.com";

function Section({ id, index, label, children }: { id: string; index: string; label: string; children: React.ReactNode }) {
  return <section id={id} className="editorial-section"><header className="editorial-section-header"><div className="section-index-label"><span className="section-index">{index}</span><span className="section-divider"/><span className="section-label">// {label}</span></div></header>{children}</section>;
}

export function CategoryViews({ onOpenChat }: CategoryViewsProps) {
  const work = WORK_PROJECTS[0];
  const education = INFO_ITEMS[0];
  const skills = INFO_ITEMS.slice(1);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    const ok = await copyToClipboard(EMAIL_ADDRESS);
    if (!ok) return;
    setCopiedEmail(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedEmail(false);
      copyTimerRef.current = null;
    }, 2000);
  };
  return <>
    <main className="portfolio-editorial-flow">
      <Section id="work" index="01" label="EXPERIENCE">
        <article className="spec-sheet-card">
          <div>
            <p className="spec-kicker">MICTDC // Full-Stack Web Developer Intern</p>
            <h2>{work.title}</h2>
            <p>{work.summary}</p>
            <ul>
              <li>E-Token authentication for transcript requests</li>
              <li>Document verification workflows</li>
              <li>RESTful API integration</li>
            </ul>
          </div>
          <div className="spec-table" aria-label="Technical specifications">
            {[
              ["Architecture", "Transcript request portal"],
              ["Security", "E-Token authentication"],
              ["Backend", "Java · Spring Boot · REST API"],
              ["Frontend", "React.js · TypeScript · Tailwind CSS"],
              ["Database", "MySQL"],
            ].map(([k, v]) => (
              <div className="spec-table-row" key={k}>
                <span>{k}</span>
                <strong>{v}</strong>
              </div>
            ))}
          </div>
        </article>
      </Section>
      <Section id="ai-lab" index="02" label="AI LAB">
        <div className="editorial-index-list">
          {AI_LAB_PROJECTS.map((p, i) => (
            <article className="editorial-index-row" key={p.id}>
              <span className="editorial-row-index">{String(i + 1).padStart(2, "0")}</span>
              <div><h3>{p.title}</h3><p>{p.summary}</p></div>
              <div className="editorial-row-tags">{p.stack.map((t) => <span key={t}>{t}</span>)}</div>
            </article>
          ))}
        </div>
      </Section>
      <Section id="info" index="03" label="PROFILE & STACK">
        <div className="info-matrix-grid">
          <article className="education-panel">
            <p className="spec-kicker">EDUCATION // {education.year}</p>
            <h3>{education.title}</h3>
            <p>{education.summary}</p>
            <div className="editorial-row-tags">{education.stack.map((t) => <span key={t}>{t}</span>)}</div>
          </article>
          <div className="capability-list">
            {skills.map((s) => (
              <div className="spec-table-row" key={s.id}>
                <strong>{s.title}</strong><span>{s.summary}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="tech-stack-sheet" aria-labelledby="tech-stack-heading">
          <p className="spec-kicker" id="tech-stack-heading">TECHNICAL STACK // LAYERED ARCHITECTURE</p>
          <div className="tech-stack-grid" role="table">
            {TECH_STACK_LAYERS.map((layer) => (
              <div className="tech-stack-row" key={layer.code} role="row">
                <div className="tech-layer-cell" role="rowheader">
                  <span className="tech-layer-code">{layer.code}</span>
                  <span className="tech-layer-label">{layer.label}</span>
                </div>
                <div className="tech-stack-cell" role="cell">
                  {layer.items.map((item, idx: number) => (
                    <span key={item} className="tech-stack-item">
                      {item}
                      {idx < layer.items.length - 1 && <span aria-hidden="true"> · </span>}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>
      <Section id="contact" index="04" label="CONTACT">
        <div className="contact-directory">
          <div>
            <div className="availability-status-strip" role="status">
              [ STATUS // OPEN TO AI &amp; FULL-STACK ROLES ]
            </div>
            <h3>Let’s build something thoughtful.</h3>
            <p>Interested in full-stack development, applied AI, and meaningful software.</p>
            <div className="contact-actions-stack">
              <button className="contact-ai-button" onClick={onOpenChat} type="button">
                Ask AI Twin →
              </button>
              <div className="contact-copy-strip">
                <span className="contact-copy-email">{EMAIL_ADDRESS}</span>
                <button
                  aria-live="polite"
                  className={copiedEmail ? "contact-copy-button is-copied" : "contact-copy-button"}
                  onClick={() => void handleCopyEmail()}
                  type="button"
                >
                  {copiedEmail ? "COPIED ✓" : "COPY EMAIL"}
                </button>
              </div>
            </div>
          </div>
          <div className="contact-directory-list">
            {CONTACT_ITEMS.map((c) => {
              const href = c.title === "Email" ? `mailto:${c.summary}` : c.title === "Phone" ? `tel:${c.summary}` : c.summary;
              return (
                <a className="contact-directory-row" key={c.id} href={href} target="_blank" rel="noopener noreferrer">
                  <span>{c.title}</span><strong>{c.summary}</strong><span aria-hidden="true">↗</span>
                </a>
              );
            })}
          </div>
        </div>
      </Section>
    </main>
  </>;
}
