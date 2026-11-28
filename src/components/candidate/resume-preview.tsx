// Print-ready resume preview. Renders on WHITE paper regardless of the app
// theme (that's what recruiters print). The browser's print dialog saves it
// as PDF — see the @media print rules in globals.css.

import type { ResumeContent, ResumeTemplate } from "@/lib/types";

function SectionTitle({ children, modern }: { children: React.ReactNode; modern?: boolean }) {
  return (
    <h2
      className={`mb-1.5 text-[11px] font-bold uppercase tracking-[0.14em] ${
        modern ? "border-b border-[#b77b54] pb-0.5 text-[#8a5233]" : "text-[#333]"
      }`}
    >
      {children}
    </h2>
  );
}

export function ResumePreview({ content, template }: { content: ResumeContent; template: ResumeTemplate }) {
  const modern = template === "MODERN";
  const compact = template === "COMPACT";
  const gap = compact ? "space-y-2" : "space-y-3";

  return (
    <div
      data-resume-print
      className={`mx-auto w-full max-w-[800px] bg-white p-8 text-[#1a1a1a] shadow-sm ${
        compact ? "text-[11px] leading-relaxed" : "text-[12.5px] leading-relaxed"
      }`}
      style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
    >
      {/* Header */}
      <header className={modern ? "mb-4 border-b-2 border-[#b77b54] pb-3" : "mb-4 border-b border-[#999] pb-2"}>
        <h1
          className={`font-bold tracking-tight ${modern ? "text-3xl" : "text-2xl"}`}
          style={{ fontFamily: modern ? "Georgia, serif" : "Georgia, serif" }}
        >
          {content.fullName || "Your Name"}
        </h1>
        <p className="mt-1 text-[11px] text-[#555]">
          {[content.email, content.phone, content.location].filter(Boolean).join(" · ")}
        </p>
        {content.links.length > 0 && (
          <p className="text-[11px] text-[#555]">
            {content.links.filter((l) => l.url).map((l) => `${l.label}: ${l.url}`).join(" · ")}
          </p>
        )}
      </header>

      <div className={gap}>
        {content.summary && (
          <section>
            <SectionTitle modern={modern}>Summary</SectionTitle>
            <p className="whitespace-pre-wrap">{content.summary}</p>
          </section>
        )}

        {content.experience.length > 0 && (
          <section>
            <SectionTitle modern={modern}>Experience</SectionTitle>
            <div className="space-y-2.5">
              {content.experience.map((e, i) => (
                <div key={i}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-bold">{e.role || "Role"}</p>
                    <p className="shrink-0 text-[11px] text-[#555]">
                      {e.start}
                      {e.start || e.end ? `–${e.end || "Present"}` : ""}
                    </p>
                  </div>
                  <p className="text-[11px] italic text-[#555]">
                    {[e.company, e.location].filter(Boolean).join(", ")}
                  </p>
                  {e.bullets.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-5">
                      {e.bullets.map((b, bi) => (
                        <li key={bi}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {content.projects.length > 0 && (
          <section>
            <SectionTitle modern={modern}>Projects</SectionTitle>
            <div className="space-y-1.5">
              {content.projects.map((p, i) => (
                <div key={i}>
                  <p className="font-bold">
                    {p.name || "Project"}
                    {p.tech ? <span className="ml-1 font-normal italic text-[#555]">[{p.tech}]</span> : null}
                  </p>
                  {p.description && <p>{p.description}</p>}
                  {p.url && <p className="text-[11px] text-[#555]">{p.url}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {content.education.length > 0 && (
          <section>
            <SectionTitle modern={modern}>Education</SectionTitle>
            <div className="space-y-1.5">
              {content.education.map((e, i) => (
                <div key={i} className="flex items-baseline justify-between gap-2">
                  <p>
                    <span className="font-bold">{e.degree || "Degree"}</span>
                    {e.institution ? <span className="text-[#555]"> — {e.institution}</span> : null}
                    {e.detail ? <span className="block text-[11px] text-[#555]">{e.detail}</span> : null}
                  </p>
                  <p className="shrink-0 text-[11px] text-[#555]">
                    {e.start}
                    {e.start || e.end ? `–${e.end}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {content.skills.length > 0 && (
          <section>
            <SectionTitle modern={modern}>Skills</SectionTitle>
            <p>{content.skills.join(" · ")}</p>
          </section>
        )}

        {content.certifications.length > 0 && (
          <section>
            <SectionTitle modern={modern}>Certifications</SectionTitle>
            <ul className="space-y-0.5">
              {content.certifications.map((c, i) => (
                <li key={i}>
                  {c.name}
                  {c.issuer ? <span className="text-[#555]"> — {c.issuer}</span> : null}
                  {c.year ? <span className="text-[#555]"> ({c.year})</span> : null}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}