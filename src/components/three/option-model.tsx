"use client";

import { Component, Suspense, type ReactNode } from "react";
import { useGLTF } from "@react-three/drei";

function LoadedModel({
  url,
  position,
  scale,
}: {
  url: string;
  position?: [number, number, number];
  scale?: number;
}) {
  const { scene } = useGLTF(url);
  // Clone since the same option's model may need several simultaneous instances (multiple bead
  // positions sharing one uploaded .glb) — sharing the raw loaded scene object across instances
  // would make them all move/animate together.
  return <primitive object={scene.clone()} position={position} scale={scale} />;
}

// Suspense only covers the loading state — a malformed or unreachable admin-uploaded .glb throws
// during load, which needs a real error boundary (no hook equivalent exists) so one bad model
// can't take down the whole 3D scene.
class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

interface OptionModelProps {
  url: string;
  position?: [number, number, number];
  scale?: number;
  // The existing procedural mesh (sphere/torus) — shown while the model loads, and permanently
  // if it fails to load. Must be valid react-three-fiber JSX (a scene-graph child), not arbitrary
  // HTML, since this renders inside the Canvas.
  fallback: ReactNode;
}

// Renders a real per-option .glb (CONFIGURATOR products' Option.modelUrl) in place of the
// procedural placeholder mesh. Additive to BeadRing/CordRings' existing rendering — callers pass
// their current procedural mesh as `fallback`, so VARIANT/SIMPLE products and any CONFIGURATOR
// option that simply hasn't had a model uploaded yet keep rendering exactly as before.
export function OptionModel({ url, position, scale, fallback }: OptionModelProps) {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedModel url={url} position={position} scale={scale} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
