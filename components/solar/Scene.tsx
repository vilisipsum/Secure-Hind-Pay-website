"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, PerformanceMonitor, Html } from "@react-three/drei";
import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Group,
  DirectionalLight,
  Vector3,
  SRGBColorSpace,
  DoubleSide,
} from "three";
import type { Time } from "./useScene";
import { panelLabels } from "@/config/site";

type Mode = "house" | "light" | "panel";
type Props = { mode: Mode; time?: Time; paused?: boolean; failed: () => void; turn?: number; zoom?: number };
function Glow({ radius, color, opacity = 1 }: { radius: number; color: string; opacity?: number }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "white");
    grad.addColorStop(0.14, "rgba(255,255,255,.6)");
    grad.addColorStop(0.5, "rgba(255,255,255,.15)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new CanvasTexture(c);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <sprite scale={[radius, radius, 1]}>
      <spriteMaterial
        map={map}
        color={color}
        transparent
        opacity={opacity}
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}
function Power({ points, width, paused }: { points: number[][]; width: number; paused?: boolean }) {
  const path = useMemo(
    () =>
      new CatmullRomCurve3(
        points.map((p) => new Vector3(...p)),
        false,
        "catmullrom",
        0.08,
      ),
    [points],
  );
  const dots = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!paused)
      dots.current?.children.forEach((dot, i) =>
        path.getPointAt((clock.elapsedTime * 0.15 + i * 0.5) % 1, dot.position),
      );
  });
  return (
    <>
      <mesh>
        <tubeGeometry args={[path, 100, width, 6, false]} />
        <meshBasicMaterial color="#64baff" transparent opacity={0.62} blending={AdditiveBlending} />
      </mesh>
      <group ref={dots}>
        {[0, 1].map((i) => (
          <group key={i}>
            <Glow color="#5bc3ff" radius={width * 36} />
            <mesh>
              <sphereGeometry args={[width * 2.6, 10, 8]} />
              <meshBasicMaterial color="#e8fbff" />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}
function Reflections({ time }: { time: Time }) {
  const { width, height } = useThree((s) => s.viewport);
  const shine = useRef<Group>(null),
    motes = useRef<Group>(null);
  const specks = useMemo(
    () => Array.from({ length: 38 }, (_, i) => [Math.sin(77 * i) * 380 + 370, Math.cos(24 * i) * 170, 0]),
    [],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const x = 440 + Math.sin(t * 0.33) * 240;
    shine.current?.position.set(x, 50 + (x - 440) * 0.16, 1);
    motes.current?.children.forEach((p, i) => {
      p.position.y = specks[i][1] + Math.sin(i + t * 0.37) * 28;
      p.scale.setScalar(1.2 + 0.9 * Math.sin(i + t));
    });
  });
  // Coordinates are projected against the 1774 × 887 architectural plate.
  return (
    <group scale={[width / 1774, height / 887, 1]}>
      <group ref={shine}>
        <Glow color={time === "day" ? "#c1ecff" : "#ffd480"} radius={128} opacity={0.55} />
        <Glow color="#fff4ce" radius={30} />
      </group>
      <group ref={motes}>
        {specks.map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]}>
            <circleGeometry args={[0.88, 6]} />
            <meshBasicMaterial transparent color={i % 2 ? "#a5edff" : "#ffe2a8"} opacity={0.62} />
          </mesh>
        ))}
      </group>
      <Power
        points={[
          [595, 122, 1],
          [405, -2, 1],
          [250, -19, 1],
          [250, -179, 1],
          [408, -188, 1],
        ]}
        width={1.25}
      />
    </group>
  );
}

function Block({
  at,
  size,
  color,
  glow = false,
}: {
  at: number[];
  size: number[];
  color: string;
  glow?: boolean;
}) {
  return (
    <mesh position={[at[0], at[1], at[2]]} castShadow receiveShadow>
      <boxGeometry args={[size[0], size[1], size[2]]} />
      <meshStandardMaterial
        color={color}
        roughness={0.62}
        emissive={glow ? color : "#000"}
        emissiveIntensity={0.58}
      />
    </mesh>
  );
}
// All eight roof modules share one texture and GPU upload.
function useCellTexture() {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 1280;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#b3c6d8";
    ctx.fillRect(0, 0, 768, 1280);
    for (let i = 0; i < 60; i++) {
      const x = (i % 6) * 128,
        y = Math.floor(i / 6) * 128;
      const fill = ctx.createLinearGradient(x, y, x + 128, y + 128);
      fill.addColorStop(0, "#173a71");
      fill.addColorStop(0.6, "#082143");
      fill.addColorStop(1, "#0a295b");
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, y + 1.5, 125, 125, 7);
      ctx.fill();
      ctx.fillStyle = "#d5f5ff38";
      for (let j = 1; j < 41; j++) ctx.fillRect(x + 3, y + j * 3 + 2, 122, 0.8);
      ctx.fillStyle = "#ebf7ff77";
      for (let j = 1; j <= 4; j++) ctx.fillRect(x + j * 25.4, y + 2, 1.45, 124);
    }
    const texture = new CanvasTexture(c);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}
function PV({ map, detail = false }: { map: CanvasTexture; detail?: boolean }) {
  return (
    <group>
      <Block at={[0, 0, 0]} size={[1.86, 3.06, 0.088]} color="#b5c3ce" />
      <mesh position={[0, 0, 0.046]}>
        <planeGeometry args={[1.8, 3]} />
        <meshStandardMaterial map={map} metalness={0.16} roughness={0.33} side={DoubleSide} />
      </mesh>
      {detail && (
        <>
          <Block at={[0, 0.85, -0.095]} size={[0.46, 0.25, 0.12]} color="#172333" />
          {[-1, 1].map((dir) => (
            <mesh key={dir}>
              <tubeGeometry
                args={[
                  new CatmullRomCurve3([
                    new Vector3(dir * 0.1, 0.8, -0.14),
                    new Vector3(dir * 0.45, 0.42, -0.28),
                    new Vector3(dir * 0.32, -0.2, -0.1),
                  ]),
                  25,
                  0.017,
                  6,
                ]}
              />
              <meshStandardMaterial color="#172333" />
            </mesh>
          ))}
          {panelLabels.map((label) => (
            <Html
              center
              key={label}
              occlude
              position={
                label === "Cell"
                  ? [-0.44, 0.68, 0.08]
                  : label === "Frame"
                    ? [0.91, -0.78, 0.06]
                    : label === "Glass"
                      ? [0.22, -0.29, 0.08]
                      : [0, 0.83, -0.2]
              }
            >
              <span className="panel-tag">{label}</span>
            </Html>
          ))}
        </>
      )}
    </group>
  );
}
function Panel() {
  const map = useCellTexture();
  return <PV map={map} detail />;
}
function House({ time, paused }: { time: Time; paused: boolean }) {
  const light = useRef<DirectionalLight>(null);
  const map = useCellTexture();
  const aspect = useThree((s) => s.size.width / s.size.height);
  useFrame(({ clock }) => {
    if (light.current && !paused) light.current.position.x = 5 * Math.sin(clock.elapsedTime * 0.45);
  });
  const trim = "#ece7d8",
    timber = "#b67a4a",
    lit = time !== "day";
  return (
    <>
      <directionalLight
        ref={light}
        color={time === "day" ? "#fff8ee" : "#ffb76e"}
        position={[4, 7, 3]}
        intensity={time === "night" ? 0.45 : 3.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <group scale={Math.min(1, aspect)}>
        <group position={[0, -1.72, 0]}>
          <Block at={[0, -0.2, 0]} size={[7.8, 0.38, 5.95]} color="#526e63" />
          {[0, 1].map((f) => (
            <group key={f} position={[0, f * 1.54, 0]}>
              <Block at={[0, 0.05, 0]} size={[6.5, 0.16, 4.55]} color={trim} />
              <Block at={[0, 0.82, -0.28]} size={[5.72, 1.52, 3.2]} color="#c29e77" />
              <Block
                at={[0, 0.83, 1.36]}
                size={[5.54, 1.42, 0.1]}
                color={lit ? "#ffbd64" : "#4481ae"}
                glow={lit}
              />
              {[-2.8, -1.93, -1.03, 0, 1, 2, 2.8].map((x) => (
                <Block key={x} at={[x, 0.82, 1.45]} size={[0.068, 1.5, 0.095]} color="#182330" />
              ))}
              {Array.from({ length: 8 }, (_, i) => (
                <Block
                  key={i}
                  at={[f ? 1.75 + i * 0.15 : -2.9 + i * 0.15, 0.82, 1.55]}
                  size={[0.11, 1.48, 0.17]}
                  color={timber}
                />
              ))}
              <Block
                at={[2.88, 0.82, -0.07]}
                size={[0.05, 1.31, 2.16]}
                color={lit ? "#ffb766" : "#286089"}
                glow={lit}
              />
              {[-1.16, -0.58, 0, 0.58, 1.09].map((z) => (
                <Block key={z} at={[2.94, 0.82, z]} size={[0.09, 1.5, 0.07]} color="#182330" />
              ))}
              {f === 1 && (
                <mesh position={[0, 0.4, 2.24]}>
                  <boxGeometry args={[6.43, 0.61, 0.045]} />
                  <meshStandardMaterial color="#92cef8" transparent opacity={0.38} />
                </mesh>
              )}
              <Block
                at={[0, 1.47, 1.51]}
                size={[5.9, 0.038, 0.05]}
                color={lit ? "#ffcc66" : trim}
                glow={lit}
              />
            </group>
          ))}
          <Block at={[0, 3.15, 0]} size={[6.48, 0.17, 4.5]} color={trim} />
          <group position={[0, 3.8, 0]} rotation={[-1.29, 0, 0]}>
            <Block at={[0, 0, 0]} size={[6.64, 4.7, 0.16]} color="#899cb4" />
            {Array.from({ length: 8 }, (_, i) => (
              <group
                key={i}
                scale={[0.85, 0.74, 1]}
                position={[((i % 4) - 1.5) * 1.615, i < 4 ? -1.14 : 1.14, 0.13]}
              >
                <PV map={map} />
              </group>
            ))}
          </group>
          {time !== "night" && (
            <Power
              points={[
                [0.78, 4.13, -0.46],
                [0.78, 3.39, 2.32],
                [0.78, 1.65, 2.32],
                [2.35, 1.65, 2.32],
                [2.35, 0.6, 1.63],
              ]}
              width={0.021}
              paused={paused}
            />
          )}
          {[-2.82, -2.26, 2.38, 2.85].map((x) => (
            <mesh key={x} castShadow position={[x, 0.18, 2.56]}>
              <icosahedronGeometry args={[0.36, 1]} />
              <meshStandardMaterial flatShading color="#518057" />
            </mesh>
          ))}
        </group>
      </group>
    </>
  );
}
function ContextWatcher({ failed }: { failed: () => void }) {
  const { domElement } = useThree((s) => s.gl);
  useEffect(() => {
    domElement.addEventListener("webglcontextlost", failed);
    return () => domElement.removeEventListener("webglcontextlost", failed);
  }, [domElement, failed]);
  return null;
}
export default function Scene({
  mode,
  time = "solar-house",
  failed,
  paused = false,
  turn = 0,
  zoom = 1,
}: Props) {
  const small = matchMedia("(max-width: 760px)").matches;
  const cap = Math.min(window.devicePixelRatio, small ? 1.5 : 2);
  const [dpr, setDpr] = useState(Math.min(cap, 1.25));
  const light = mode === "light",
    house = mode === "house";
  return (
    <Canvas
      aria-label={
        light
          ? "Solar energy moving from the roof to the home"
          : house
            ? "Orbitable solar house"
            : "Orbitable solar panel"
      }
      role="img"
      dpr={light ? 1 : dpr}
      frameloop={paused || mode === "panel" ? "demand" : "always"}
      shadows={house && !small}
      gl={{ alpha: true, antialias: !light, powerPreference: "low-power" }}
      orthographic={light}
      camera={
        light
          ? { position: [0, 0, 5], zoom: 1 }
          : { position: house ? [7.8, 6.8, 11] : [1.92, 0.74, 5.5], fov: house ? 44 : 39 }
      }
      onCreated={({ gl }) => gl.setClearColor(new Color("#000000"), 0)}
      fallback={<span>3D unavailable</span>}
    >
      <ContextWatcher failed={failed} />
      <PerformanceMonitor
        onIncline={() => setDpr(cap)}
        onDecline={() => setDpr(1)}
        onFallback={() => setDpr(1)}
      />
      {light ? (
        <Reflections time={time} />
      ) : (
        <>
          <hemisphereLight args={["#f0f7ff", "#a2b0c5", house && time === "night" ? 0.85 : 1.95]} />
          <directionalLight position={[-3, 4, 4]} intensity={house ? 1 : 2.4} />
          {house ? (
            <group rotation={[0, turn, 0]}>
              <House time={time} paused={paused} />
            </group>
          ) : (
            <group rotation={[0, turn, 0]} scale={zoom}>
              <Panel />
            </group>
          )}
          <OrbitControls
            enablePan={false}
            enableZoom={!house}
            enableDamping={!paused}
            maxPolarAngle={house ? Math.PI * 0.49 : Math.PI}
            minDistance={3.2}
            maxDistance={house ? Infinity : 9}
            makeDefault
          />
        </>
      )}
    </Canvas>
  );
}
