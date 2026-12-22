import React, { useState } from "react";

/*
 * Player artwork:
 * - Prefer local assets from /public/players.
 * - Never silently fall back to Wikipedia thumbnails, because those photos
 *   contain stadiums/backgrounds and break the transparent-cutout design.
 * - If a local cutout is unavailable, show a neutral placeholder instead.
 */
export default function PlayerPhoto({
  card,
  style = {},
  fallback = "⚽",
  objectFit = "contain",
  objectPosition = "center center",
}) {
  const [failedSource, setFailedSource] = useState("");

  const photo = card?.photo || "";
  const source = photo && failedSource !== photo ? photo : "";

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        background: "transparent",
        ...style,
      }}
    >
      {source ? (
        <img
          src={source}
          alt={card?.name || "Player"}
          loading="lazy"
          draggable={false}
          onDragStart={(event) => event.preventDefault()}
          onError={() => setFailedSource(photo)}
          style={{
            width: "100%",
            height: "100%",
            objectFit,
            objectPosition,
            display: "block",
            background: "transparent",
            pointerEvents: "none",
            userSelect: "none",
          }}
        />
      ) : (
        fallback === "⚽" ? (
          // Siluet transparan: tidak ada latar, konsisten dengan foto cutout.
          <svg
            viewBox="0 0 100 100"
            role="img"
            aria-label="Foto pemain belum tersedia"
            style={{ width: "62%", height: "62%", color: "rgba(245,239,224,0.28)" }}
          >
            <circle cx="50" cy="32" r="17" fill="currentColor" />
            <path d="M12 94c0-23 17-36 38-36s38 13 38 36z" fill="currentColor" />
          </svg>
        ) : (
          <span aria-label="Foto pemain belum tersedia" style={{ opacity: 0.55 }}>
            {fallback}
          </span>
        )
      )}
    </div>
  );
}
