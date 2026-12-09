import { useEffect, useMemo } from "react";
import * as THREE from "three";

const PLINTH_RADIUS = 1.48;

interface PlinthTextures {
  dialTexture: THREE.CanvasTexture;
  bumpTexture: THREE.CanvasTexture;
}

/**
 * Generates a high-resolution 2048x2048 calibration dial CanvasTexture and matching bump map
 * with 72 Vernier ticks, 000°–315° numerals, and micro-engraved industrial markings.
 */
function createPlinthTextures(): PlinthTextures {
  const size = 2048;
  const cx = size / 2;
  const cy = size / 2;

  const dialCanvas = document.createElement("canvas");
  dialCanvas.width = size;
  dialCanvas.height = size;
  const ctx = dialCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (ctx && bCtx) {
    ctx.clearRect(0, 0, size, size);
    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, size, size);

    // Subtle radial brushed-anodized micro-grooves on bump map
    for (let r = size * 0.08; r < size * 0.48; r += 6) {
      bCtx.beginPath();
      bCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bCtx.strokeStyle = r % 12 === 0 ? "#8a8a8a" : "#767676";
      bCtx.lineWidth = 1.5;
      bCtx.stroke();
    }

    // Concentric precision rings
    const rings = [
      { radius: size * 0.448, color: "rgba(211, 235, 242, 0.24)", width: 2, dash: [10, 12] },
      { radius: size * 0.375, color: "rgba(167, 216, 232, 0.2)", width: 2, dash: [] },
      { radius: size * 0.29, color: "rgba(167, 216, 232, 0.12)", width: 1.5, dash: [4, 10] },
    ];

    for (const ring of rings) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width;
      if (ring.dash.length > 0) ctx.setLineDash(ring.dash);
      ctx.stroke();
      ctx.restore();
    }

    // 72 fine radial Vernier tick marks (every 5°)
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 45 === 0;
      const isMid = deg % 15 === 0;
      const rOuter = size * 0.432;
      const rInner = isMajor ? size * 0.382 : isMid ? size * 0.402 : size * 0.415;

      const x1 = cx + Math.cos(rad) * rInner;
      const y1 = cy + Math.sin(rad) * rInner;
      const x2 = cx + Math.cos(rad) * rOuter;
      const y2 = cy + Math.sin(rad) * rOuter;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = isMajor
        ? "rgba(226, 248, 253, 0.78)"
        : isMid
          ? "rgba(211, 235, 242, 0.45)"
          : "rgba(211, 235, 242, 0.24)";
      ctx.lineWidth = isMajor ? 4 : isMid ? 2.5 : 1.5;
      ctx.stroke();

      // Engraved groove on bump map
      bCtx.beginPath();
      bCtx.moveTo(x1, y1);
      bCtx.lineTo(x2, y2);
      bCtx.strokeStyle = "#484848";
      bCtx.lineWidth = isMajor ? 4 : 2;
      bCtx.stroke();
    }

    // Cardinal & intercardinal degree numerals (000° to 315°)
    const degreeAngles = [0, 45, 90, 135, 180, 225, 270, 315];
    ctx.font = '600 38px "JetBrains Mono", monospace';
    ctx.fillStyle = "rgba(220, 238, 245, 0.72)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const deg of degreeAngles) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const rLabel = size * 0.472;
      const x = cx + Math.cos(rad) * rLabel;
      const y = cy + Math.sin(rad) * rLabel;
      const label = `${String(deg).padStart(3, "0")}°`;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rad + Math.PI / 2);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }

    // Micro-engraved industrial markings
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillStyle = "rgba(182, 218, 234, 0.42)";
    ctx.fillText("SYS // TURNTABLE-01", cx, cy + size * 0.33);

    ctx.save();
    ctx.translate(cx, cy - size * 0.33);
    ctx.rotate(Math.PI);
    ctx.fillText("CAL // 360° PRECISION", 0, 0);
    ctx.restore();
  }

  const dialTexture = new THREE.CanvasTexture(dialCanvas);
  dialTexture.anisotropy = 8;
  dialTexture.needsUpdate = true;

  const bumpTexture = new THREE.CanvasTexture(bumpCanvas);
  bumpTexture.anisotropy = 8;
  bumpTexture.needsUpdate = true;

  return { dialTexture, bumpTexture };
}

/**
 * Multi-tiered industrial anodized-aluminum & smoked-glass turntable plinth
 * with recessed cerulean optical filament ring and 2048x2048 calibration dial.
 * Top platter surface sits flush at y = 0.
 */
export function TurntablePlinth() {
  const { dialTexture, bumpTexture } = useMemo(() => createPlinthTextures(), []);

  useEffect(() => {
    return () => {
      dialTexture.dispose();
      bumpTexture.dispose();
    };
  }, [dialTexture, bumpTexture]);

  return (
    <group name="turntable-plinth">
      {/* Lower stepped dark anodized-aluminum base ring */}
      <mesh position={[0, -0.105, 0]} receiveShadow>
        <cylinderGeometry args={[PLINTH_RADIUS * 1.03, PLINTH_RADIUS * 1.07, 0.055, 96]} />
        <meshStandardMaterial color="#0F172A" metalness={0.85} roughness={0.28} />
      </mesh>

      {/* Recessed cerulean optical filament ring */}
      <mesh position={[0, -0.074, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[PLINTH_RADIUS * 1.018, 0.0045, 16, 96]} />
        <meshStandardMaterial
          color="#38BDF8"
          emissive="#38BDF8"
          emissiveIntensity={0.65}
          metalness={0.4}
          roughness={0.2}
        />
      </mesh>

      {/* Chamfered mid-bevel anodized body */}
      <mesh position={[0, -0.042, 0]} receiveShadow>
        <cylinderGeometry args={[PLINTH_RADIUS * 0.99, PLINTH_RADIUS * 1.022, 0.058, 96]} />
        <meshStandardMaterial color="#1E293B" metalness={0.85} roughness={0.26} />
      </mesh>

      {/* Smoked-glass / matte-anodized top platter (top surface flush at y = 0) */}
      <mesh position={[0, -0.007, 0]} receiveShadow>
        <cylinderGeometry args={[PLINTH_RADIUS * 0.985, PLINTH_RADIUS * 0.992, 0.014, 96]} />
        <meshPhysicalMaterial
          bumpMap={bumpTexture}
          bumpScale={0.0025}
          clearcoat={0.88}
          clearcoatRoughness={0.14}
          color="#0d1926"
          metalness={0.32}
          opacity={0.95}
          roughness={0.22}
          roughnessMap={bumpTexture}
          transparent
        />
      </mesh>

      {/* Crisp top specular bevel rim */}
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[PLINTH_RADIUS * 0.972, PLINTH_RADIUS * 0.99, 96]} />
        <meshStandardMaterial
          color="#cfeef8"
          emissive="#38bdf8"
          emissiveIntensity={0.24}
          metalness={0.7}
          opacity={0.62}
          roughness={0.18}
          transparent
        />
      </mesh>

      {/* High-resolution 2048x2048 radial calibration dial */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[PLINTH_RADIUS * 0.965, 96]} />
        <meshBasicMaterial depthWrite={false} map={dialTexture} transparent />
      </mesh>
    </group>
  );
}
