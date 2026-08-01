"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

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
  beads: { id: string; color: string }[];
  cords: { id: string; color: string }[];
  selectedBeadIndex: number | null;
  onSelectBead?: (index: number) => void;
  fallbackImageUrl?: string;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function ConfiguratorCanvas({
  beads,
  cords,
  selectedBeadIndex,
  onSelectBead,
  fallbackImageUrl,
  onCanvasReady,
}: ConfiguratorCanvasProps) {
  const [supportsWebgl, setSupportsWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    setSupportsWebgl(isWebglSupported());
  }, []);

  if (supportsWebgl === null) {
    return <div className="h-full w-full animate-pulse bg-muted" />;
  }

  if (!supportsWebgl) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        {fallbackImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fallbackImageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <p className="p-4 text-center text-sm text-muted-foreground">อุปกรณ์นี้ไม่รองรับการแสดงผล 3D</p>
        )}
      </div>
    );
  }

  return (
    <BraceletScene
      beads={beads}
      cords={cords}
      selectedBeadIndex={selectedBeadIndex}
      onSelectBead={onSelectBead}
      onCanvasReady={onCanvasReady}
    />
  );
}
