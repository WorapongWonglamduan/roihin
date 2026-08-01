"use client";

import { useMemo } from "react";
import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

interface Bead {
  id: string;
  color: string;
}

interface Cord {
  id: string;
  color: string;
}

interface BraceletSceneProps {
  beads: Bead[];
  cords: Cord[];
  selectedBeadIndex: number | null;
  onSelectBead?: (index: number) => void;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

const BEAD_RADIUS = 2;

function BeadRing({
  beads,
  selectedBeadIndex,
  onSelectBead,
}: {
  beads: Bead[];
  selectedBeadIndex: number | null;
  onSelectBead?: (index: number) => void;
}) {
  const positions = useMemo(() => {
    const count = beads.length || 1;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return [Math.cos(angle) * BEAD_RADIUS, Math.sin(angle) * BEAD_RADIUS, 0] as [number, number, number];
    });
  }, [beads.length]);

  function handleClick(event: ThreeEvent<MouseEvent>, index: number) {
    event.stopPropagation();
    onSelectBead?.(index);
  }

  return (
    <>
      {beads.map((bead, i) => {
        const isSelected = i === selectedBeadIndex;
        return (
          <mesh
            key={i}
            position={positions[i]}
            scale={isSelected ? 1.25 : 1}
            onClick={(event) => handleClick(event, i)}
            onPointerOver={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "auto";
            }}
          >
            <sphereGeometry args={[0.35, 32, 32]} />
            <meshStandardMaterial
              color={bead.color}
              roughness={0.4}
              metalness={0.1}
              emissive={isSelected ? bead.color : "#000000"}
              emissiveIntensity={isSelected ? 0.35 : 0}
            />
          </mesh>
        );
      })}
    </>
  );
}

// Threads through the bead ring — one thin ring per whole-piece selection (typically just the
// cord/สาย itself; if a product has more than one WHOLE_PIECE group, each gets its own ring at
// a slightly different radius so they don't z-fight). Sits at the same radius as the beads so it
// reads as a string/chain peeking out between them, rather than a separate floating shape.
function CordRings({ cords }: { cords: Cord[] }) {
  return (
    <>
      {cords.map((cord, i) => {
        const radius = BEAD_RADIUS - 0.08 + i * 0.06;
        return (
          <mesh key={cord.id}>
            <torusGeometry args={[radius, 0.06, 16, 64]} />
            <meshStandardMaterial color={cord.color} roughness={0.5} metalness={0.3} />
          </mesh>
        );
      })}
    </>
  );
}

export function BraceletScene({ beads, cords, selectedBeadIndex, onSelectBead, onCanvasReady }: BraceletSceneProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 45 }}
      gl={{ preserveDrawingBuffer: true }}
      onCreated={(state) => onCanvasReady?.(state.gl.domElement)}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 5, 5]} intensity={3} />
      <directionalLight position={[-5, -3, 4]} intensity={1.5} />
      <group rotation={[Math.PI / 2.5, 0, 0]}>
        <CordRings cords={cords} />
        <BeadRing beads={beads} selectedBeadIndex={selectedBeadIndex} onSelectBead={onSelectBead} />
      </group>
      <OrbitControls enablePan={false} />
    </Canvas>
  );
}
