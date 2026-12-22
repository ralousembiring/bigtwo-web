import React from "react";

/*
 * Gunakan file PNG/WebP yang memang memiliki alpha channel (background transparan).
 * Fallback Wikipedia sengaja dihilangkan karena foto thumbnail biasa masih memiliki background.
 */
export default function PlayerPhoto({
  card,
  style = {},
  fallback = "⚽",
  objectFit = "contain",
  objectPosition = "center center",
  background = "transparent",
}) {
  const photo = card?.photo;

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
      {photo ? (
        <img
          src={photo}
          alt={card?.name || "Player"}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit,
            objectPosition,
            display: "block",
            background: "transparent",
          }}
        />
      ) : (
        fallback
      )}
    </div>
  );
}
