import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { AvatarModel } from "@/components/stage/AvatarModel";
import { TurntablePlinth } from "@/components/stage/TurntablePlinth";

interface TurntableStageViewportProps {
  onTriggerChat: () => void;
  isChatOpen: boolean;
  isOffscreen?: boolean;
}

const IDLE_SPIN_RAD_PER_SEC = 0.5;
const HOVER_SPIN_RAD_PER_SEC = 0.25;

function StageLoadingFallback({ paused }: { paused: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (paused || !ringRef.current) return;
    ringRef.current.rotation.z += delta * 1.2;
  });

  return (
    <mesh ref={ringRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.72, 0.76, 48]} />
      <meshBasicMaterial color="#38bdf8" opacity={0.45} transparent wireframe />
    </mesh>
  );
}

function StageRotation({ isHovered, paused, onSelectRobot, onRobotHover }: { isHovered: boolean; paused: boolean; onSelectRobot: () => void; onRobotHover: (hovered: boolean) => void }) {
  const stageRef = useRef<THREE.Group>(null);
  const currentSpeedRef = useRef(IDLE_SPIN_RAD_PER_SEC);

  useFrame((_, delta) => {
    if (paused || !stageRef.current) return;
    const targetSpeed = isHovered ? HOVER_SPIN_RAD_PER_SEC : IDLE_SPIN_RAD_PER_SEC;
    currentSpeedRef.current += (targetSpeed - currentSpeedRef.current) * Math.min(1, delta * 6);
    stageRef.current.rotation.y += Math.min(delta, 0.1) * currentSpeedRef.current;
  });

  return (
    <group ref={stageRef}>
      <TurntablePlinth />
      <Suspense fallback={<StageLoadingFallback paused={paused} />}>
        <AvatarModel
          paused={paused}
          onSelectRobot={onSelectRobot}
          onOpenChat={onSelectRobot}
          onRobotHover={onRobotHover}
        />
      </Suspense>
    </group>
  );
}

type ViewportTier = "mobile" | "tablet" | "desktop";

function getViewportTier(): ViewportTier {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  if (width >= 900) return "desktop";
  if (width >= 768) return "tablet";
  return "mobile";
}

function CameraRig({ viewportTier }: { viewportTier: ViewportTier }) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls> | null>(null);

  useEffect(() => {
    gl.domElement.style.touchAction = "pan-y";
  }, [gl]);

  useEffect(() => {
    const isDesktop = viewportTier === "desktop";
    const isMobile = viewportTier === "mobile";
    const targetX = isDesktop ? -1.35 : 0;
    const targetY = isMobile ? 1.24 : isDesktop ? 1.05 : 1.1;
    const targetZ = isMobile ? 9.4 : isDesktop ? 8.8 : 9.4;
    const cameraY = isMobile ? 1.76 : isDesktop ? 1.78 : 1.72;
    const fov = isMobile ? 38 : 36;

    camera.position.set(targetX, cameraY, targetZ);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    controlsRef.current?.target.set(targetX, targetY, 0);
    controlsRef.current?.update();
  }, [viewportTier, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={Math.PI / 2.35}
      maxPolarAngle={Math.PI / 2.15}
    />
  );
}

function TurntableScene({ isHovered, paused, onSelectRobot, onRobotHover }: { isHovered: boolean; paused: boolean; onSelectRobot: () => void; onRobotHover: (hovered: boolean) => void }) {
  return (
    <>
      <Environment resolution={256}>
        {/* Overhead softbox */}
        <Lightformer
          color="#ffffff"
          form="rect"
          intensity={1.6}
          position={[0, 4.5, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[4, 4, 1]}
        />
        {/* Front-left warm-neutral face key panel */}
        <Lightformer
          color="#fff7ed"
          form="rect"
          intensity={1.4}
          position={[-2.5, 1.8, 3.2]}
          rotation={[0, Math.PI / 5, 0]}
          scale={[3, 3.5, 1]}
        />
        {/* Right-rear cerulean rim light */}
        <Lightformer
          color="#38BDF8"
          form="rect"
          intensity={1.8}
          position={[2.8, 2.2, -2.8]}
          rotation={[0, -Math.PI * 0.75, 0]}
          scale={[3, 4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.45} />
      <hemisphereLight args={["#cce7f5", "#0c1622", 0.7]} />

      {/* Overhead gallery key light with shadows */}
      <directionalLight
        castShadow
        color="#f3f8fc"
        intensity={1.9}
        position={[2.8, 5.2, 3.6]}
        shadow-bias={-0.0004}
        shadow-mapSize={[1024, 1024]}
      />
      {/* Soft front-3/4 key light for facial features and PBR materials */}
      <directionalLight color="#fffaf2" intensity={1.6} position={[-1.8, 2.6, 3.8]} />
      {/* Cool cerulean rim light */}
      <directionalLight color="#38BDF8" intensity={1.85} position={[-3.2, 3.0, -2.8]} />
      <pointLight color="#24638A" intensity={1.2} position={[2.4, 1.4, -2.5]} />

      <StageRotation isHovered={isHovered} paused={paused} onSelectRobot={onSelectRobot} onRobotHover={onRobotHover} />

      <ContactShadows
        blur={2.1}
        color="#02060b"
        far={1.8}
        opacity={0.62}
        position={[0, 0.002, 0]}
        resolution={256}
        scale={2.4}
      />
    </>
  );
}

/**
 * Isolated centerpiece 3D turntable stage and avatar viewport.
 * Features pure automatic 360° rotation and click-to-open AI Twin Chat.
 */
export function TurntableStageViewport({
  onTriggerChat,
  isChatOpen,
  isOffscreen = false,
}: TurntableStageViewportProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [viewportTier, setViewportTier] = useState<ViewportTier>(() => getViewportTier());

  useEffect(() => {
    const onResize = () => setViewportTier(getViewportTier());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <section
      aria-label="Interactive 360 degree figure"
      className="figure-stage"
      data-chat-open={isChatOpen}
      style={{ touchAction: "pan-y" }}
    >
      <Canvas
        camera={{
          fov: 36,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 1.75]}
        frameloop={isChatOpen || isOffscreen ? "demand" : "always"}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.18,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.domElement.style.touchAction = "pan-y";
        }}
        shadows
        style={{
          background: "transparent",
          width: "100%",
          height: "100%",
          pointerEvents: "auto",
          touchAction: "pan-y",
        }}
      >
        <CameraRig viewportTier={viewportTier} />
        <TurntableScene isHovered={isHovered} paused={isChatOpen || isOffscreen} onSelectRobot={onTriggerChat} onRobotHover={setIsHovered} />
      </Canvas>

      <div className="stage-label" aria-hidden="true">
        [ 360° STAGE // DRAG TO ROTATE ]
      </div>
    </section>
  );
}
