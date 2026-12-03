"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, AlertCircle, Loader2, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CalculatedRoute } from "@/types";

export interface MapStop {
  id: string;
  name: string;
  address?: string | null;
  latitude: number;
  longitude: number;
  category: string;
  orderIndex: number;
}

interface TripMapProps {
  stops: MapStop[];
  route: CalculatedRoute | null;
  selectedStopId: string | null;
  onSelectStop?: (id: string) => void;
  isCalculatingRoute?: boolean;
  routeError?: string | null;
  className?: string;
}

export function TripMap({
  stops,
  route,
  selectedStopId,
  onSelectStop,
  isCalculatingRoute = false,
  routeError = null,
  className = "h-[460px] lg:h-full",
}: TripMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      stops.length > 0 ? [stops[0].latitude, stops[0].longitude] : [20.5937, 78.9629];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: stops.length > 0 ? 7 : 5,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function fitToRoute() {
    const map = mapRef.current;
    if (!map) return;

    const points: [number, number][] =
      route && route.geometry.length > 0
        ? route.geometry
        : stops.map((s) => [s.latitude, s.longitude]);

    if (points.length === 1) {
      map.setView(points[0], 11, { animate: true });
    } else if (points.length > 1) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [48, 48], animate: true });
    }
  }

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (route && route.geometry.length > 1) {
      L.polyline(route.geometry, {
        color: "#173F35",
        weight: 4.5,
        opacity: 0.85,
        lineJoin: "round",
      }).addTo(layerGroup);
    }

    stops.forEach((stop, index) => {
      const isSelected = stop.id === selectedStopId;
      const isStart = index === 0;
      const bgColor = isSelected
        ? "#D9A86C"
        : isStart
        ? "#327D8B"
        : "#173F35";
      const textColor = isSelected ? "#1C2925" : "#FFFFFF";

      const icon = L.divIcon({
        className: "tripme-marker",
        html: `<div style="width:30px;height:30px;border-radius:9999px;background:${bgColor};color:${textColor};border:2.5px solid #FFFFFF;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 4px 12px rgba(0,0,0,0.22);">${
          index + 1
        }</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([stop.latitude, stop.longitude], { icon }).addTo(
        layerGroup
      );

      marker.bindPopup(
        `<div style="min-width:160px;">
          <div style="font-weight:700;color:#173F35;font-size:13px;">${index + 1}. ${
          stop.name
        }</div>
          <div style="color:#51635D;font-size:11px;margin-top:2px;text-transform:capitalize;">${stop.category.replace(
            "_",
            " "
          )}</div>
          ${
            stop.address
              ? `<div style="color:#73857F;font-size:11px;margin-top:4px;">${stop.address}</div>`
              : ""
          }
        </div>`
      );

      marker.on("click", () => {
        onSelectStop?.(stop.id);
      });
    });

    fitToRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops, route, selectedStopId]);

  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border border-forest/15 bg-cream-200 ${className}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Top Overlay: Route summary & Fit Button */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-[400] flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-forest/10 bg-white/95 px-3 py-1.5 text-xs shadow-soft backdrop-blur-sm">
          {isCalculatingRoute ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-ocean" />
              <span className="font-medium text-ink">Calculating road route...</span>
            </>
          ) : route ? (
            <>
              <Route className="h-3.5 w-3.5 text-forest" />
              <span className="font-semibold text-forest">
                {route.totalDistanceKm} km
              </span>
              <span className="text-ink-subtle">•</span>
              <span className="text-ink-muted">
                {Math.floor(route.totalDurationMinutes / 60)}h{" "}
                {route.totalDurationMinutes % 60}m drive
              </span>
              <span className="hidden rounded bg-cream px-1.5 py-0.5 text-[10px] uppercase text-ink-subtle sm:inline">
                {route.provider}
              </span>
            </>
          ) : (
            <span className="text-ink-muted">
              {stops.length < 2
                ? "Add at least 2 stops to draw the driving route"
                : `${stops.length} stops mapped`}
            </span>
          )}
        </div>

        {stops.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={fitToRoute}
            className="pointer-events-auto h-8 bg-white/95 text-xs shadow-soft backdrop-blur-sm"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            Fit Route
          </Button>
        )}
      </div>

      {routeError && (
        <div className="absolute bottom-3 left-3 right-14 z-[400] flex items-center gap-2 rounded-xl border border-sand-600/30 bg-white/95 px-3 py-2 text-xs text-ink shadow-soft backdrop-blur-sm">
          <AlertCircle className="h-4 w-4 shrink-0 text-sand-600" />
          <span>{routeError}</span>
        </div>
      )}
    </div>
  );
}
