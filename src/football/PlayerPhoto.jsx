import React, { useEffect, useRef, useState } from "react";

// Resolve a portrait only when its card becomes visible. Existing local assets
// are preferred; Wikipedia is used as an online fallback for Rare+ cards.
const photoCache = new Map();

function normalizeName(value = "") {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function getWikipediaPhoto(playerName) {
  const key = normalizeName(playerName);
  if (!key) return null;
  if (photoCache.has(key)) return photoCache.get(key);

  const request = (async () => {
    // First try the exact Wikipedia page title.
    const summaryUrl =
      "https://en.wikipedia.org/api/rest_v1/page/summary/" +
      encodeURIComponent(playerName.trim().replace(/\s+/g, "_"));

    try {
      const response = await fetch(summaryUrl, {
        headers: { Accept: "application/json" },
      });
      if (response.ok) {
        const data = await response.json();
        const titleMatches = normalizeName(data.title) === key;
        const image = data.thumbnail?.source || data.originalimage?.source;
        if (titleMatches && image) return image;
      }
    } catch {
      // Continue to the exact-name search fallback below.
    }

    // Some names need a search to resolve punctuation/diacritics. Only accept
    // a page whose title matches the player's name, avoiding loose name guesses.
    try {
      const searchUrl =
        "https://en.wikipedia.org/w/api.php?action=query&list=search" +
        "&srnamespace=0&srlimit=8&format=json&origin=*&srsearch=" +
        encodeURIComponent(`"${playerName}" footballer`);
      const response = await fetch(searchUrl);
      if (!response.ok) return null;
      const data = await response.json();
      const match = (data.query?.search || []).find(
        (item) => normalizeName(item.title) === key
      );
      if (!match) return null;

      const pageUrl =
        "https://en.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(match.title.replace(/\s+/g, "_"));
      const pageResponse = await fetch(pageUrl, {
        headers: { Accept: "application/json" },
      });
      if (!pageResponse.ok) return null;
      const page = await pageResponse.json();
      return page.thumbnail?.source || page.originalimage?.source || null;
    } catch {
      return null;
    }
  })();

  photoCache.set(key, request);
  return request;
}

export default function PlayerPhoto({ card, style = {}, fallback = "⚽" }) {
  const eligible = Boolean(card && ["Rare", "Epic", "Legendary"].includes(card.rarity));
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [localFailed, setLocalFailed] = useState(false);
  const [remotePhoto, setRemotePhoto] = useState(null);
  const [remoteFailed, setRemoteFailed] = useState(false);

  useEffect(() => {
    setVisible(false);
    setLocalFailed(false);
    setRemotePhoto(null);
    setRemoteFailed(false);

    if (!eligible) return undefined;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [card?.id, card?.name, card?.rarity, card?.photo, eligible]);

  useEffect(() => {
    if (!eligible || !visible || (card.photo && !localFailed)) return undefined;
    let active = true;
    getWikipediaPhoto(card.name).then((url) => {
      if (active && url) setRemotePhoto(url);
    });
    return () => {
      active = false;
    };
  }, [eligible, visible, localFailed, card?.id, card?.name, card?.photo]);

  const source = eligible
    ? (!localFailed && card.photo ? card.photo : remotePhoto)
    : null;

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        background: "linear-gradient(180deg, #403823, #211d16)",
        ...style,
      }}
    >
      {source && !remoteFailed ? (
        <img
          src={source}
          alt={card.name}
          loading="lazy"
          onError={() => {
            if (card.photo && !localFailed) setLocalFailed(true);
            else setRemoteFailed(true);
          }}
          style={{
            width: "100%",
            height: "100%",
            // Keep the complete portrait visible instead of enlarging/cropping
            // it to the short pitch-card photo window.
            objectFit: "contain",
            objectPosition: "center bottom",
          }}
        />
      ) : (
        fallback
      )}
    </div>
  );
}
