import React from "react";

/** Minimal, safe renderer for the assistant's light markdown. */
export function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1.5" />;
        const quote = line.startsWith("> ");
        const bullet = line.startsWith("• ") || line.startsWith("- ");
        const content = quote ? line.slice(2) : bullet ? line.slice(2) : line;
        return (
          <p
            key={i}
            className={
              quote
                ? "border-l-2 border-brand/40 pl-3 text-[12.5px] italic text-muted"
                : bullet
                  ? "flex gap-2 text-[13px] leading-relaxed"
                  : "text-[13px] leading-relaxed"
            }
          >
            {bullet && <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand" />}
            <span>{inline(content)}</span>
          </p>
        );
      })}
    </div>
  );
}

function inline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.filter(Boolean).map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**"))
      return (
        <strong key={i} className="font-semibold text-ink">
          {p.slice(2, -2)}
        </strong>
      );
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2)
      return (
        <em key={i} className="italic">
          {p.slice(1, -1)}
        </em>
      );
    if (p.startsWith("`") && p.endsWith("`"))
      return (
        <code key={i} className="rounded bg-bg px-1 py-0.5 font-mono text-[12px]">
          {p.slice(1, -1)}
        </code>
      );
    return <React.Fragment key={i}>{p}</React.Fragment>;
  });
}
