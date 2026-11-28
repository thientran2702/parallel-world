"use client";

import { useMemo, useState, type ReactNode } from "react";
import { COVER_GRADIENTS, getContextualCoverImage, getContextualCoverTheme, type CoverContext } from "@/lib/coverImages";

interface ContextualCoverProps extends CoverContext {
  className?: string;
  alt?: string;
  children?: ReactNode;
  imageUrl?: string;
}

export default function ContextualCover({
  title,
  description,
  premise,
  genre,
  tone,
  existingUrl,
  id,
  locked_rules,
  rules,
  className = "",
  alt = "",
  children,
  imageUrl,
}: ContextualCoverProps) {
  const theme = getContextualCoverTheme({ title, description, premise, genre, tone, existingUrl, id, locked_rules, rules });
  const fallback = COVER_GRADIENTS[theme];
  const src = useMemo(
    () => imageUrl || (typeof existingUrl === "string" && existingUrl.trim()
      ? existingUrl
      : getContextualCoverImage({ title, description, premise, genre, tone, existingUrl, id, locked_rules, rules })),
    [imageUrl, title, description, premise, genre, tone, existingUrl, id, locked_rules, rules],
  );
  const [failed, setFailed] = useState(false);

  return (
    <div className={`contextual-cover ${className}`} style={!failed ? undefined : { background: fallback }}>
      {!failed && (
        <img
          className="contextual-cover-image"
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
      <span className="contextual-cover-shade" aria-hidden="true" />
      {children && <span className="contextual-cover-content">{children}</span>}
    </div>
  );
}
