import React, { useEffect, useRef, useState } from "react";

// Local player artwork always wins. Wikipedia is only a fallback for Rare+ cards
// that do not have a local image or whose local image cannot be loaded.
const photoCache = new Map();

function normalizeName(value = "") {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\([^)]*\)/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim();
}

async function getWikipediaPhoto(playerName) {
  const key = normalizeName(playerName);
  if (!key) return null;
  if (photoCache.has(key)) return photoCache.get(key);

  const request = (async () => {
    const summaryUrl = "https://en.wikipedia.org/api/rest_v1/page/summary/" +
      encodeURIComponent(playerName.trim().replace(/\s+/g, "_"));
    try {
      const response = await fetch(summaryUrl, { headers: { Accept: "application/json" } });
      if (response.ok) {
        const data = await response.json();
        const image = data.thumbnail?.source || data.originalimage?.source;
        if (normalizeName(data.title) === key && image) return image;
      }
    } catch { /* try exact-title search below */ }

    try {
      const searchUrl = "https://en.wikipedia.org/w/api.php?action=query&list=search" +
        "&srnamespace=0&srlimit=8&format=json&origin=*&srsearch=" +
        encodeURIComponent(`"${playerName}" footballer`);
      const response = await fetch(searchUrl);
      if (!response.ok) return null;
      const data = await response.json();
      const match = (data.query?.search || []).find(item => normalizeName(item.title) === key);
      if (!match) return null;
      const pageUrl = "https://en.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(match.title.replace(/\s+/g, "_"));
      const pageResponse = await fetch(pageUrl);
      if (!pageResponse.ok) return null;
      const page = await pageResponse.json();
      return page.thumbnail?.source || page.originalimage?.source || null;
    } catch { return null; }
  })();
  photoCache.set(key, request);
  return request;
}

export default function PlayerPhoto({
  card,
  style = {},
  fallback = "⚽",
  objectFit = "contain",
  objectPosition = "center center",
  background = "transparent",
}) {
  const eligible = Boolean(card && ["Rare", "Epic", "Legendary"].includes(card.rarity));
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [localFailed, setLocalFailed] = useState(false);
  const [remotePhoto, setRemotePhoto] = useState(null);
  const [remoteFailed, setRemoteFailed] = useState(false);

  useEffect(() => {
    setVisible(false); setLocalFailed(false); setRemotePhoto(null); setRemoteFailed(false);
    if (!eligible) return undefined;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") { setVisible(true); return undefined; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "180px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [card?.id, card?.name, card?.rarity, card?.photo, eligible]);

  useEffect(() => {
    if (!eligible || !visible || (card.photo && !localFailed)) return undefined;
    let active = true;
    getWikipediaPhoto(card.name).then(url => { if (active && url) setRemotePhoto(url); });
    return () => { active = false; };
  }, [eligible, visible, localFailed, card?.id, card?.name, card?.photo]);

  const source = eligible ? (!localFailed && card.photo ? card.photo : remotePhoto) : null;
  return (
    <div ref={containerRef} style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", background: "transparent", ...style }}>
      {source && !remoteFailed ? (
        <img
          src={source}
          alt={card.name}
          loading="lazy"
          draggable={false}
          onDragStart={(event) => event.preventDefault()}
          onError={() => {
            if (card.photo && !localFailed) setLocalFailed(true);
            else setRemoteFailed(true);
          }}
          style={{ width: "100%", height: "100%", objectFit, objectPosition, display: "block" }}
        />
      ) : fallback}
    </div>
  );
}
