"use client";
import { useEffect, useRef } from "react";
import type { Map as LMap, LayerGroup, TileLayer } from "leaflet";
import type { Hospital } from "@/lib/routing";

export type MapIncident = { id: string; lat: number; lon: number; severity: string; status: string; hospital: string | null };

const TILES = {
  // Standard OpenStreetMap tiles (no key). Dark mode re-colours them with a CSS filter (globals.css).
  light: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  dark: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
};

export default function LiveMap({ incidents, hospitals, selected, onSelect, theme }: {
  incidents: MapIncident[]; hospitals: Hospital[]; selected: string | null; onSelect: (id: string) => void; theme: "light" | "dark";
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const tiles = useRef<TileLayer | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((mod) => {
      if (cancelled || !el.current || map.current) return;
      L.current = mod;
      // Wheel zoom off so scrolling the dashboard page doesn't zoom the map (use +/- or ctrl-drag).
      map.current = mod.map(el.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([12.66, 79.97], 12);
      layer.current = mod.layerGroup().addTo(map.current);
      setTiles();
      draw();
      // Leaflet measures its box once; re-measure whenever the card resizes (flex layout, sidebar, window).
      ro = new ResizeObserver(() => map.current?.invalidateSize());
      ro.observe(el.current);
    });
    let ro: ResizeObserver | null = null;
    return () => { cancelled = true; ro?.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setTiles() {
    if (!map.current || !L.current) return;
    tiles.current?.remove();
    tiles.current = L.current.tileLayer(TILES[theme], {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map.current);
  }
  useEffect(setTiles, [theme]);  

  // Frame all hospitals and incidents once, when data first arrives.
  const framed = useRef(false);
  useEffect(() => {
    if (framed.current || !map.current || !L.current || !hospitals.length) return;
    const pts: [number, number][] = [...hospitals.map((h) => [h.lat, h.lon] as [number, number]), ...incidents.map((i) => [i.lat, i.lon] as [number, number])];
    map.current.fitBounds(L.current.latLngBounds(pts), { padding: [28, 28] });
    framed.current = true;
  });

  useEffect(draw, [incidents, hospitals, selected]); // eslint-disable-line react-hooks/exhaustive-deps

  function draw() {
    const Lf = L.current, lg = layer.current;
    if (!Lf || !lg) return;
    lg.clearLayers();
    const css = getComputedStyle(document.documentElement);
    const c = (v: string) => css.getPropertyValue(v).trim();
    for (const h of hospitals) {
      const trauma = h.ct && h.trauma_surgeon;
      Lf.marker([h.lat, h.lon], {
        icon: Lf.divIcon({
          className: "",
          html: `<div style="width:24px;height:24px;border-radius:4px;display:grid;place-items:center;font:800 16px 'Barlow Condensed',var(--font-display),sans-serif;
            background:${trauma ? "#1a56c4" : "#ffffff"};color:${trauma ? "#ffffff" : "#77736a"};
            border:2px solid ${trauma ? "#ffffff" : "#c4c0b5"};box-shadow:0 2px 6px rgba(0,0,0,.3)">H</div>`,
          iconSize: [24, 24], iconAnchor: [12, 12],
        }),
      }).bindTooltip(`${h.name} · ${h.level}${trauma ? " · trauma capable" : ""}`).addTo(lg);
    }
    for (const i of incidents) {
      const col = i.status === "in_care" ? c("--ok") : i.severity === "critical" ? c("--crit") : c("--warn");
      const sel = i.id === selected;
      const m = Lf.circleMarker([i.lat, i.lon], {
        radius: sel ? 10 : 7, color: sel ? c("--text") : "#fff", weight: sel ? 3 : 2, fillColor: col, fillOpacity: 1,
      }).bindTooltip(i.id).addTo(lg);
      m.on("click", () => onSelect(i.id));
      const h = hospitals.find((x) => x.id === i.hospital);
      if (h && i.status !== "in_care")
        Lf.polyline([[i.lat, i.lon], [h.lat, h.lon]], { color: col, weight: sel ? 3 : 2, dashArray: "6 6", opacity: 0.8 }).addTo(lg);
    }
  }

  return <div ref={el} style={{ width: "100%", height: "100%", borderRadius: "0 0 6px 6px" }} />;
}
