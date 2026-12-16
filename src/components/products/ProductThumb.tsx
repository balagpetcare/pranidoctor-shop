"use client";

import { useState } from "react";

import IconifyIcon from "@/components/wrappers/IconifyIcon";

/** The link to show for an image: the hosted copy when there is one, otherwise the original source link. */
export const imageSrc = (im: { publicUrl: string | null; sourceUrl: string } | undefined | null): string | null =>
  im ? (im.publicUrl ?? im.sourceUrl) : null;

/**
 * Product picture that really loads from the source site (no referrer sent, so most shops allow it)
 * and falls back to a neutral placeholder when the link is missing or the site refuses it.
 */
export function ProductThumb({
  src,
  size = 56,
  fit = "cover",
  title,
}: Readonly<{ src: string | null; size?: number; fit?: "cover" | "contain"; title?: string }>) {
  const [failed, setFailed] = useState<string | null>(null);
  const ok = src !== null && failed !== src;
  return (
    <div
      className="rounded bg-light border d-flex align-items-center justify-content-center overflow-hidden flex-shrink-0"
      style={{ width: size, height: size }}
      title={title}
    >
      {ok ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          width={size}
          height={size}
          style={{ width: "100%", height: "100%", objectFit: fit }}
          onError={() => setFailed(src)}
        />
      ) : (
        <IconifyIcon icon="solar:gallery-bold-duotone" className="text-muted" style={{ fontSize: Math.max(16, size / 3) }} />
      )}
    </div>
  );
}

/** Fills its parent box (use inside a `ratio` wrapper). Shows the source link when the picture cannot load. */
export function ImagePreview({ src, openHref, failText }: Readonly<{ src: string | null; openHref: string; failText: string }>) {
  const [failed, setFailed] = useState<string | null>(null);
  const ok = src !== null && failed !== src;
  if (ok) {
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="p-2"
        style={{ objectFit: "contain" }}
        onError={() => setFailed(src)}
      />
    );
  }
  return (
    <div className="text-center text-muted fs-13 px-3">
      <IconifyIcon icon="solar:gallery-bold-duotone" className="fs-24 d-block mb-1" />
      {failText}
      <a href={openHref} target="_blank" rel="noopener noreferrer" className="d-block text-truncate fs-12">
        {(() => {
          try {
            return new URL(openHref).hostname.replace(/^www\./, "");
          } catch {
            return openHref;
          }
        })()}
      </a>
    </div>
  );
}
