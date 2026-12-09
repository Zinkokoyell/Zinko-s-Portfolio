import { Html, useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

const MODEL_PATH = "/models/pixellabs-robot-3332.glb";
const TARGET_HEIGHT = 2.65;
const CLICK_THRESHOLD_PX = 6;

const INITIAL_WAVE_DELAY_MS = 600;
const WAVE_DURATION_SEC = 2.6;
const GREETING_TAIL_SEC = 1.4;
const IDLE_WAVE_INTERVAL_SEC = 14;

interface AvatarModelProps {
  onSelectRobot: () => void;
  onOpenChat?: () => void;
  onRobotHover: (hovered: boolean) => void;
  paused?: boolean;
}

interface BoneRestPose {
  bone: THREE.Object3D;
  baseX: number;
  baseY: number;
  baseZ: number;
}

interface DetectedRig {
  spine?: BoneRestPose;
  head?: BoneRestPose;
  rightShoulder?: BoneRestPose;
  rightArm?: BoneRestPose;
  rightForearm?: BoneRestPose;
  rightHand?: BoneRestPose;
  leftShoulder?: BoneRestPose;
  leftArm?: BoneRestPose;
  fallbackArms: BoneRestPose[];
  hasArmRig: boolean;
}

function captureRestPose(bone: THREE.Object3D): BoneRestPose {
  return {
    bone,
    baseX: bone.rotation.x,
    baseY: bone.rotation.y,
    baseZ: bone.rotation.z,
  };
}

function smoothstep01(value: number): number {
  const x = THREE.MathUtils.clamp(value, 0, 1);
  return x * x * (3 - 2 * x);
}

function lerpBoneRotation(
  pose: BoneRestPose,
  targetX: number,
  targetY: number,
  targetZ: number,
  alpha: number,
) {
  pose.bone.rotation.x = THREE.MathUtils.lerp(pose.bone.rotation.x, targetX, alpha);
  pose.bone.rotation.y = THREE.MathUtils.lerp(pose.bone.rotation.y, targetY, alpha);
  pose.bone.rotation.z = THREE.MathUtils.lerp(pose.bone.rotation.z, targetZ, alpha);
}

/**
 * Loads /models/pixellabs-robot-3332.glb, auto-normalizes scale and foot-grounding at y = 0,
 * plays embedded animations if present, performs a friendly waving/nodding greeting gesture,
 * and renders an Apple visionOS-style spatial glass prompt beside the upper torso.
 */
export function AvatarModel({
  onSelectRobot,
  onOpenChat,
  onRobotHover,
  paused = false,
}: AvatarModelProps) {
  const { scene, animations } = useGLTF(MODEL_PATH);
  const rootRef = useRef<THREE.Group>(null);
  const breathGroupRef = useRef<THREE.Group>(null);
  const greetingPillRef = useRef<HTMLButtonElement>(null);

  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const clickAllowedRef = useRef(false);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const isHoveredRef = useRef(false);
  const isPillHoveredRef = useRef(false);
  const wasPillVisibleRef = useRef(false);

  const clockTimeRef = useRef(0);
  const waveStartRef = useRef<number | null>(null);
  const lastWaveEndRef = useRef(-Infinity);
  const idleAnchorRef = useRef(0);
  const pendingWaveRef = useRef(false);

  const handleOpenChat = useCallback(() => {
    (onOpenChat ?? onSelectRobot)();
  }, [onOpenChat, onSelectRobot]);

  const setGreetingVisible = useCallback((visible: boolean) => {
    if (wasPillVisibleRef.current === visible) return;
    wasPillVisibleRef.current = visible;
    greetingPillRef.current?.classList.toggle("is-visible", visible);
  }, []);

  useEffect(() => () => {
    document.body.style.cursor = "";
    onRobotHover(false);
  }, [onRobotHover]);

  const { clonedScene, normalization, rig } = useMemo(() => {
    const cloned = cloneSkinned(scene);

    cloned.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.envMapIntensity = 1.25;
        });
      }
    });

    // Measure raw bounds and compute uniform scale to TARGET_HEIGHT
    const rawBox = new THREE.Box3().setFromObject(cloned);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const scale = TARGET_HEIGHT / (rawSize.y || 1);

    cloned.scale.setScalar(scale);
    cloned.updateMatrixWorld(true);

    // Re-measure scaled bounds so feet sit flush at y = 0 and X/Z are centered
    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const center = scaledBox.getCenter(new THREE.Vector3());

    const position: [number, number, number] = [-center.x, -scaledBox.min.y, -center.z];

    // Traverse scene to detect spine/head and any arm/hand/shoulder/clavicle bones or meshes
    const detected: DetectedRig = {
      fallbackArms: [],
      hasArmRig: false,
    };

    cloned.traverse((obj) => {
      const name = obj.name || "";
      if (!name) return;

      if (!detected.spine && /spine/i.test(name)) {
        detected.spine = captureRestPose(obj);
      } else if (!detected.head && /head/i.test(name)) {
        detected.head = captureRestPose(obj);
      }

      if (/arm|hand|shoulder|clavicle/i.test(name)) {
        const pose = captureRestPose(obj);
        const isRight = /right|_r\b|\.r\b|r_/i.test(name);
        const isLeft = /left|_l\b|\.l\b|l_/i.test(name);

        if (isRight) {
          if (/shoulder|clavicle/i.test(name) && !detected.rightShoulder) {
            detected.rightShoulder = pose;
          } else if (/forearm|lowerarm|elbow/i.test(name) && !detected.rightForearm) {
            detected.rightForearm = pose;
          } else if (/hand|wrist/i.test(name) && !detected.rightHand) {
            detected.rightHand = pose;
          } else if (/arm/i.test(name) && !detected.rightArm) {
            detected.rightArm = pose;
          } else {
            detected.fallbackArms.push(pose);
          }
        } else if (isLeft) {
          if (/shoulder|clavicle/i.test(name) && !detected.leftShoulder) {
            detected.leftShoulder = pose;
          } else if (/arm/i.test(name) && !detected.leftArm) {
            detected.leftArm = pose;
          } else {
            detected.fallbackArms.push(pose);
          }
        } else {
          detected.fallbackArms.push(pose);
        }
      }
    });

    detected.hasArmRig = Boolean(
      detected.rightShoulder ||
        detected.rightArm ||
        detected.rightForearm ||
        detected.rightHand ||
        detected.leftShoulder ||
        detected.leftArm ||
        detected.fallbackArms.length > 0,
    );

    return {
      clonedScene: cloned,
      normalization: { position },
      rig: detected,
    };
  }, [scene]);

  const { actions, names } = useAnimations(animations, rootRef);
  const embeddedWaveClipName = useMemo(
    () => names.find((name) => /wave|greet|hello/i.test(name)),
    [names],
  );

  useEffect(() => {
    if (names.length === 0) return;
    const baseClipName = names.find((name) => name !== embeddedWaveClipName) ?? names[0];
    const firstAction = actions[baseClipName];
    firstAction?.reset().fadeIn(0.3).play();
    return () => {
      firstAction?.fadeOut(0.2);
    };
  }, [actions, names, embeddedWaveClipName]);

  // Trigger an automatic welcoming wave 600ms after mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!pausedRef.current) {
        pendingWaveRef.current = true;
      }
    }, INITIAL_WAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Play embedded wave clip if the GLB includes one whenever a wave begins
  const triggerEmbeddedWave = useCallback(() => {
    if (!embeddedWaveClipName) return;
    const waveAction = actions[embeddedWaveClipName];
    if (!waveAction) return;
    waveAction.reset();
    waveAction.setLoop(THREE.LoopOnce, 1);
    waveAction.clampWhenFinished = false;
    waveAction.fadeIn(0.2).play();
  }, [actions, embeddedWaveClipName]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    clockTimeRef.current = t;
    const dt = Math.min(delta, 0.1);

    if (paused) {
      setGreetingVisible(false);
      idleAnchorRef.current = t;
      return;
    }

    // Consume pending wave trigger (initial 600ms mount or hover)
    if (pendingWaveRef.current) {
      pendingWaveRef.current = false;
      if (waveStartRef.current === null) {
        waveStartRef.current = t;
        idleAnchorRef.current = t;
        triggerEmbeddedWave();
      }
    }

    // Periodic gentle idle wave every ~14s
    if (waveStartRef.current === null && t - idleAnchorRef.current >= IDLE_WAVE_INTERVAL_SEC) {
      waveStartRef.current = t;
      idleAnchorRef.current = t;
      triggerEmbeddedWave();
    }

    // Compute normalized wave progress [0..1] and smooth envelope
    let waveProgress = 0;
    let envelope = 0;
    if (waveStartRef.current !== null) {
      const elapsed = t - waveStartRef.current;
      if (elapsed >= WAVE_DURATION_SEC) {
        waveStartRef.current = null;
        lastWaveEndRef.current = t;
        idleAnchorRef.current = t;
      } else {
        waveProgress = elapsed / WAVE_DURATION_SEC;
        if (waveProgress < 0.2) {
          envelope = smoothstep01(waveProgress / 0.2);
        } else if (waveProgress > 0.8) {
          envelope = smoothstep01((1 - waveProgress) / 0.2);
        } else {
          envelope = 1;
        }
      }
    }

    // Update spatial glass greeting pill visibility (zero React state updates)
    const shouldShowPill =
      waveStartRef.current !== null ||
      t - lastWaveEndRef.current < GREETING_TAIL_SEC ||
      isHoveredRef.current ||
      isPillHoveredRef.current;
    setGreetingVisible(shouldShowPill);

    const isGreeting = envelope > 0.001;
    const waveOsc = Math.sin(waveProgress * Math.PI * 6); // 3 friendly back-and-forth waves
    const lerpAlpha = Math.min(1, dt * 10);

    // Subtle vertical breathing cadence while keeping soles grounded
    const breath = (Math.sin(t * 1.8) + 1) * 0.5;
    const baseBreathY = breath * 0.008;
    const baseBreathScaleY = 1 + Math.sin(t * 1.8) * 0.0025;

    if (rig.hasArmRig) {
      if (breathGroupRef.current) {
        breathGroupRef.current.position.y = THREE.MathUtils.lerp(
          breathGroupRef.current.position.y,
          baseBreathY + envelope * 0.012,
          lerpAlpha,
        );
        breathGroupRef.current.scale.y = baseBreathScaleY;
        breathGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          breathGroupRef.current.rotation.x,
          envelope * 0.03,
          lerpAlpha,
        );
        breathGroupRef.current.rotation.z = THREE.MathUtils.lerp(
          breathGroupRef.current.rotation.z,
          envelope * 0.02,
          lerpAlpha,
        );
      }

      if (rig.rightShoulder) {
        lerpBoneRotation(
          rig.rightShoulder,
          rig.rightShoulder.baseX - envelope * 0.22,
          rig.rightShoulder.baseY,
          rig.rightShoulder.baseZ - envelope * 0.35 + waveOsc * 0.08 * envelope,
          lerpAlpha,
        );
      }

      if (rig.rightArm) {
        lerpBoneRotation(
          rig.rightArm,
          rig.rightArm.baseX - envelope * 0.45,
          rig.rightArm.baseY + envelope * 0.12,
          rig.rightArm.baseZ - envelope * 1.15 + waveOsc * 0.26 * envelope,
          lerpAlpha,
        );
      }

      if (rig.rightForearm) {
        lerpBoneRotation(
          rig.rightForearm,
          rig.rightForearm.baseX - envelope * 0.32,
          rig.rightForearm.baseY,
          rig.rightForearm.baseZ - envelope * 0.55 + waveOsc * 0.36 * envelope,
          lerpAlpha,
        );
      }

      if (rig.rightHand) {
        lerpBoneRotation(
          rig.rightHand,
          rig.rightHand.baseX,
          rig.rightHand.baseY + waveOsc * 0.18 * envelope,
          rig.rightHand.baseZ + waveOsc * 0.42 * envelope,
          lerpAlpha,
        );
      }

      if (rig.leftShoulder) {
        lerpBoneRotation(
          rig.leftShoulder,
          rig.leftShoulder.baseX,
          rig.leftShoulder.baseY,
          rig.leftShoulder.baseZ + envelope * 0.06,
          lerpAlpha,
        );
      }

      if (rig.leftArm) {
        lerpBoneRotation(
          rig.leftArm,
          rig.leftArm.baseX + envelope * 0.05,
          rig.leftArm.baseY,
          rig.leftArm.baseZ + envelope * 0.08,
          lerpAlpha,
        );
      }

      // Animate any generic arm/hand/shoulder nodes when side wasn't explicitly right/left
      if (!rig.rightArm && !rig.rightForearm && !rig.rightHand && rig.fallbackArms.length > 0) {
        const primary = rig.fallbackArms[0];
        lerpBoneRotation(
          primary,
          primary.baseX - envelope * 0.35,
          primary.baseY,
          primary.baseZ - envelope * 0.95 + waveOsc * 0.3 * envelope,
          lerpAlpha,
        );
      }
    } else if (breathGroupRef.current) {
      // Unrigged merged GLB fallback: expressive welcoming forward lean + double-nod + subtle twist
      const forwardLean = isGreeting ? Math.sin(waveProgress * Math.PI) * 0.095 : 0;
      const doubleNod = isGreeting
        ? Math.max(0, Math.sin(waveProgress * Math.PI * 4)) * envelope * 0.085
        : 0;
      const welcomingSway = isGreeting
        ? Math.sin(waveProgress * Math.PI * 2) * envelope * 0.05
        : 0;
      const welcomingTwist = isGreeting
        ? Math.sin(waveProgress * Math.PI * 4) * envelope * 0.065
        : 0;
      const targetY = baseBreathY + envelope * 0.024;

      breathGroupRef.current.position.y = THREE.MathUtils.lerp(
        breathGroupRef.current.position.y,
        targetY,
        lerpAlpha,
      );
      breathGroupRef.current.scale.y = baseBreathScaleY;
      breathGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        breathGroupRef.current.rotation.x,
        forwardLean + doubleNod,
        lerpAlpha,
      );
      breathGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        breathGroupRef.current.rotation.y,
        welcomingTwist,
        lerpAlpha,
      );
      breathGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        breathGroupRef.current.rotation.z,
        welcomingSway,
        lerpAlpha,
      );
    }

    if (rig.spine) {
      const spineTargetX = rig.spine.baseX + Math.sin(t * 1.8) * 0.014 + envelope * 0.04;
      const spineTargetZ = rig.spine.baseZ + Math.sin(waveProgress * Math.PI * 2) * envelope * 0.025;
      lerpBoneRotation(rig.spine, spineTargetX, rig.spine.baseY, spineTargetZ, lerpAlpha);
    }

    if (rig.head) {
      const headNod = isGreeting ? Math.max(0, Math.sin(waveProgress * Math.PI * 4)) * envelope * 0.08 : 0;
      const headTargetX = rig.head.baseX + Math.sin(t * 1.8 - 0.5) * 0.01 + headNod;
      const headTargetZ = rig.head.baseZ + Math.sin(t * 0.9) * 0.008 - envelope * 0.05;
      lerpBoneRotation(rig.head, headTargetX, rig.head.baseY, headTargetZ, lerpAlpha);
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={breathGroupRef}>
        <primitive
          object={clonedScene}
          position={normalization.position}
          onPointerDown={(e: { stopPropagation: () => void; clientX: number; clientY: number }) => {
            e.stopPropagation();
            pointerDownRef.current = { x: e.clientX, y: e.clientY };
            clickAllowedRef.current = false;
          }}
          onPointerUp={(e: { stopPropagation: () => void; clientX: number; clientY: number }) => {
            e.stopPropagation();
            if (!pointerDownRef.current) return;
            clickAllowedRef.current =
              Math.hypot(e.clientX - pointerDownRef.current.x, e.clientY - pointerDownRef.current.y) <
              CLICK_THRESHOLD_PX;
            pointerDownRef.current = null;
          }}
          onClick={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            if (!clickAllowedRef.current) return;
            clickAllowedRef.current = false;
            onSelectRobot();
          }}
          onPointerOver={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
            isHoveredRef.current = true;
            if (!pausedRef.current && waveStartRef.current === null) {
              pendingWaveRef.current = true;
            }
            onRobotHover(true);
          }}
          onPointerOut={(e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            document.body.style.cursor = "";
            isHoveredRef.current = false;
            onRobotHover(false);
          }}
        />

        <Html position={[0, 2.04, 0]} zIndexRange={[15, 0]} style={{ pointerEvents: "none" }}>
          <button
            ref={greetingPillRef}
            type="button"
            className="robot-architectural-callout"
            onClick={(e) => {
              e.stopPropagation();
              handleOpenChat();
            }}
            onPointerEnter={() => {
              isPillHoveredRef.current = true;
            }}
            onPointerLeave={() => {
              isPillHoveredRef.current = false;
            }}
            aria-label="Ask Zin Ko’s Twin — open AI Twin chat"
          >
            <span className="robot-architectural-leader" aria-hidden="true">
              <span className="robot-architectural-tick" />
              <span className="robot-architectural-line" />
            </span>
            <span className="robot-architectural-copy">
              <span className="robot-architectural-title">Ask Zin Ko’s Twin ↗</span>
              <span className="robot-architectural-tag">SELECT FIGURE</span>
            </span>
          </button>
        </Html>
      </group>
    </group>
  );
}

useGLTF.preload(MODEL_PATH);
