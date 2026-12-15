"use client";
import { useState } from "react";
import { RooftopImage } from "./RooftopImage";
import { ArrowLeftRight, RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import { Boundary, Scene, useScene } from "./useScene";
import { panelLabels } from "@/config/site";

export function Showcase() {
  const [pos, setPos] = useState(49);
  const [turn, setTurn] = useState(0),
    [zoom, setZoom] = useState(1);
  const { node, capable, active, fail } = useScene();
  return (
    <div id="roof" className="showcase">
      <section>
        <h2>See the rooftop change</h2>
        <p>Slide to compare the same roof before and after solar.</p>
        <div className="comparison">
          <RooftopImage view="solar-house" alt="Illustration of a roof with panels" />
          <RooftopImage
            view="before"
            style={{ clipPath: "inset(0 " + (100 - pos) + "% 0 0)" }}
            alt="The same illustrated roof without panels"
          />
          <div className="markers">
            <span>Before</span>
            <span>After</span>
          </div>
          <span className="handle" style={{ left: pos + "%" }}>
            <ArrowLeftRight />
          </span>
          <input
            aria-label="Compare roof before and after solar"
            aria-valuetext={pos + " percent before"}
            type="range"
            min={0}
            max={100}
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
          />
        </div>
      </section>
      <section>
        <h2>Explore a solar panel</h2>
        <p>
          {capable
            ? "Drag to rotate the model, or use the controls below."
            : "An illustrated view of rooftop solar panels."}
        </p>
        <div className="viewer" ref={node}>
          {!active ? (
            <RooftopImage view="day" alt="Daylight reflecting off a grid of photovoltaic panels" />
          ) : (
            <div className="panel-stage">
              <Boundary failed={fail}>
                <Scene mode="panel" turn={turn} zoom={zoom} failed={fail} />
              </Boundary>
            </div>
          )}
          {capable && (
            <div className="rotate-controls">
              <button aria-label="Rotate left" onClick={() => setTurn(turn - 0.52)}>
                <RotateCcw />
              </button>
              <button aria-label="Rotate right" onClick={() => setTurn(turn + 0.52)}>
                <RotateCw />
              </button>
              <button aria-label="Zoom in" disabled={zoom >= 1.5} onClick={() => setZoom(zoom + 0.18)}>
                <ZoomIn />
              </button>
              <button aria-label="Zoom out" disabled={zoom <= 0.65} onClick={() => setZoom(zoom - 0.18)}>
                <ZoomOut />
              </button>
            </div>
          )}
        </div>
        {!!panelLabels.length && <p>Model features include {panelLabels.join(", ").toLowerCase()}.</p>}
      </section>
    </div>
  );
}
