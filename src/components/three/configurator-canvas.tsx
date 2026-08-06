"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const BraceletScene = dynamic(() => import("./bracelet-scene").then((mod) => mod.BraceletScene), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      กำลังโหลด 3D...
    </div>
  ),
});

function isWebglSupported(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")),
    );
  } catch {
    return false;
  }
}

interface ConfiguratorCanvasProps {
  beads: { id: string; color: string; modelUrl: string | null }[];
  cords: { id: string; color: string; modelUrl: string | null }[];
  selectedBeadIndex: number | null;
  onSelectBead?: (index: number) => void;
  fallbackImageUrl?: string;
  fallbackImageAlt?: string;
  // The product itself doesn't require a 3D model (Product.requiresModel === false) — always
  // show the static fallback image, skip WebGL detection entirely rather than briefly probing
  // support for a canvas we'd never render anyway.
  forceFallback?: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function ConfiguratorCanvas({
  beads,
  cords,
  selectedBeadIndex,
  onSelectBead,
  fallbackImageUrl,
  fallbackImageAlt,
  forceFallback,
  onCanvasReady,
}: ConfiguratorCanvasProps) {
  const t = useTranslations("configurator");
  const [supportsWebgl, setSupportsWebgl] = useState<boolean | null>(null);
  const [showDragHint, setShowDragHint] = useState(true);

  useEffect(() => {
    if (forceFallback) return;
    setSupportsWebgl(isWebglSupported());
  }, [forceFallback]);

  useEffect(() => {
    const timer = setTimeout(() => setShowDragHint(false), 4000);
    return () => clearTimeout(timer);
  }, []);

  if (!forceFallback && supportsWebgl === null) {
    return <div className="h-full w-full animate-pulse bg-muted" />;
  }

  if (forceFallback || !supportsWebgl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        {fallbackImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fallbackImageUrl} alt={fallbackImageAlt ?? ""} className="h-full w-full object-cover" />
        ) : (
          <p className="p-4 text-center text-sm text-muted-foreground">อุปกรณ์นี้ไม่รองรับการแสดงผล 3D</p>
        )}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full" onPointerDown={() => setShowDragHint(false)}>
      <BraceletScene
        beads={beads}
        cords={cords}
        selectedBeadIndex={selectedBeadIndex}
        onSelectBead={onSelectBead}
        onCanvasReady={onCanvasReady}
      />
      {showDragHint && (
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-background/80 px-3 py-1 text-xs text-muted-foreground shadow-sm transition-opacity">
          {t("dragHint")}
        </span>
      )}
    </div>
  );
}
