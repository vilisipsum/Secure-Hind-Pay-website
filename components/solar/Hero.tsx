"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Box,
  Calculator,
  ImageIcon,
  Moon,
  Pause,
  Play,
  Plus,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import Link from "next/link";
import { RooftopImage } from "./RooftopImage";
import { Boundary, Scene, useScene, type Time } from "./useScene";
import "./hero.css";

const modes = [
  ["day", "Day", Sun],
  ["solar-house", "Sunset", Sunset],
  ["night", "Night", Moon],
] as const;
const spots = [
  [
    "Solar panels",
    "Cells in the panels convert sunlight into direct current. Output varies with shade, weather and the angle of the roof.",
  ],
  [
    "Power for the home",
    "An inverter converts direct current into alternating current for appliances. After sunset, power comes from the grid or compatible storage.",
  ],
];
export function Hero() {
  const { node, capable, active, fail } = useScene();
  const [time, setTime] = useState<Time>("solar-house");
  const [model, setModel] = useState(false);
  const [angle, setAngle] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [spot, setSpot] = useState(-1);
  const plate = useRef<HTMLDivElement>(null);
  const showModel = capable && model;
  useEffect(() => {
    const el = plate.current;
    if (!el || paused || showModel || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = (x: number, y: number) => {
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    };
    function mouse(e: PointerEvent) {
      if (e.pointerType === "mouse")
        move(8 * (0.5 - e.clientX / window.innerWidth), 7 * (0.5 - e.clientY / window.innerHeight));
    }
    function tilt(e: DeviceOrientationEvent) {
      if (e.gamma !== null) move(Math.min(5, Math.max(-5, e.gamma / 5)), 0);
    }
    window.addEventListener("pointermove", mouse, { passive: true });
    window.addEventListener("deviceorientation", tilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", mouse);
      window.removeEventListener("deviceorientation", tilt);
      move(0, 0);
    };
  }, [paused, showModel]);
  return (
    <section
      className={"hero" + (showModel ? " model-open" : "") + (paused ? " still" : "")}
      aria-label="Rooftop solar"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setSpot(-1);
          setModel(false);
        }
      }}
      ref={node}
    >
      <div className="stage" ref={plate}>
        <div className="art">
          <RooftopImage
            view="solar-house"
            alt="Illustration of solar panels on a hillside home at sunset"
            loading="eager"
            fetchPriority="high"
          />
          {time !== "solar-house" && (
            <RooftopImage key={time} className="alt-art" view={time} alt="" loading="eager" />
          )}
          {active &&
            !showModel &&
            !paused &&
            time !== "night" &&
            (interactive || !window.matchMedia("(max-width:760px)").matches) && (
              <div className="sun-pass">
                <Boundary failed={fail}>
                  <Scene mode="light" time={time} failed={fail} />
                </Boundary>
              </div>
            )}
          {!showModel && (
            <div className="points">
              {spots.map(([title, body], i) => (
                <div
                  className={"spot spot-" + i}
                  key={title}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget) && spot === i) setSpot(-1);
                  }}
                >
                  <button
                    className="spot-btn"
                    onClick={() => setSpot(spot === i ? -1 : i)}
                    aria-label={"Explain " + title.toLowerCase()}
                    aria-expanded={spot === i}
                  >
                    {spot === i ? <X /> : <Plus />}
                  </button>
                  {spot === i && (
                    <div className="spot-info">
                      <strong>{title}</strong>
                      <p>{body}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="veil" />
      {showModel && (
        <div
          className="hero-model"
          role="group"
          aria-label="Rotate the house with the left and right arrow keys"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              setAngle((a) => a + (e.key === "ArrowLeft" ? -0.35 : 0.35));
            }
          }}
        >
          {active && (
            <Boundary failed={fail}>
              <Scene mode="house" time={time} paused={paused} turn={angle} failed={fail} />
            </Boundary>
          )}
          <div className="model-tip">Drag or use arrow keys to rotate</div>
        </div>
      )}
      <div className="bound hero-body">
        <div className="hero-copy">
          <h1>
            Power Your Future.
            <br />
            <span>Switch to Solar.</span>
          </h1>
          <p>
            See how much power your rooftop could generate and what it could mean for your electricity bill.
          </p>
          <div className="actions">
            <Link className="btn gold" href="/contact#consultation">
              Get a Free Solar Consultation <ArrowRight size={19} />
            </Link>
            <Link className="btn ghost" href="/solar-savings-calculator">
              <Calculator size={18} />
              Calculate Your Solar Savings
            </Link>
          </div>
        </div>
      </div>
      <div className="bound hero-controls" onClickCapture={() => setInteractive(true)}>
        <div className="time-switch" role="group" aria-label="Time of day">
          {modes.map(([val, label, Icon]) => (
            <button
              type="button"
              key={val}
              aria-label={label}
              aria-pressed={val === time}
              onClick={() => {
                setTime(val);
                setSpot(-1);
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <a href="#why-solar" className="scroll-link">
          <ArrowDown size={17} />
          Scroll to explore
        </a>
        <div className="view-controls">
          {capable ? (
            <button
              type="button"
              className="mode-link"
              aria-pressed={showModel}
              onClick={() => {
                setModel(!model);
                setSpot(-1);
              }}
            >
              {showModel ? <ImageIcon /> : <Box />}
              {showModel ? "Photo view" : "View in 3D"}
            </button>
          ) : (
            <a href="#roof" className="mode-link">
              <Box />
              Explore roof
            </a>
          )}
          <button
            className="pause"
            aria-label={paused ? "Play motion" : "Pause motion"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={15} /> : <Pause size={15} />}
          </button>
        </div>
      </div>
    </section>
  );
}
