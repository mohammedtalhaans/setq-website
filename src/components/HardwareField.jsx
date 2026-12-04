import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Minus,
  Plus,
  Radio,
  Unplug,
} from "lucide-react";
import "../styles/hardware-field.css";

const hardwareAsset = (name) =>
  `${import.meta.env.BASE_URL}field-hardware/${name}.webp`;

function Plate({ y, top = false, pin = false }) {
  return (
    <g
      transform={`translate(0 ${y})`}
      stroke="#263e32"
      strokeLinejoin="round"
      strokeWidth="1.7"
    >
      <path
        d="M126 0 303-43 437-6 260 39Z"
        fill={top ? "#dce6b8" : "#adc29c"}
      />
      <path d="M126 0 260 39V54L126 15Z" fill="#879a7c" />
      <path d="M260 39 437-6V9L260 54Z" fill={top ? "#bdcc9f" : "#a4b296"} />
      {pin && (
        <g>
          <path
            d="m358 26 35 10"
            stroke="#263e32"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="m358 24 36 10"
            stroke="#c8d0b6"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="m389 29 12-3 13 4v7l-13 4-12-5Z" fill="#e7ff70" />
        </g>
      )}
    </g>
  );
}

// A movement schematic. The dot and sightline show positions, without depicting a logger enclosure.
function StackDiagram({ raised }) {
  return (
    <svg
      className={`hwf-stack${raised ? " is-raised" : ""}`}
      viewBox="0 0 600 400"
      role="img"
      aria-label={
        raised
          ? "The selected weight plates are raised. The sensor on the top plate is closer to the fixed overhead target."
          : "The selected weight plates are at rest, with the sensor on the top plate below the fixed overhead target."
      }
    >
      <defs>
        <pattern
          id="hwf-hatch"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 5 5 0" stroke="#698676" strokeWidth="0.9" />
        </pattern>
      </defs>
      <g fill="none" strokeLinejoin="round">
        <path
          d="m103 323 163 49 202-51-165-47Z"
          fill="url(#hwf-hatch)"
          stroke="#527363"
        />
        <path d="m109 318 158 46 195-48" stroke="#698676" strokeWidth="1.5" />
        <path
          d="M218 50v250m-5-249v249M360 48v246m5-247v246"
          stroke="#6d8675"
          strokeWidth="2"
        />
        <path
          d="m188 42 104-25 103 30-101 25Z"
          fill="#668571"
          stroke="#173d30"
        />
        <path d="m188 42 106 30v8L188 50Z" fill="#78927d" />
        <path d="m294 72 101-25v8l-101 25Z" fill="#425e4e" />
        <path d="m318 65 20-5 13 4-20 5Z" fill="#eff4cc" />
      </g>
      {[282, 266, 250, 234].map((y) => (
        <Plate y={y} key={y} />
      ))}
      <g className="hwf-lift">
        <Plate y={218} pin />
        <Plate y={202} />
        <Plate y={186} top />
        <path d="m273 183 9-2 8 2-9 3Z" fill="#395849" />
        <ellipse
          cx="332"
          cy="171"
          rx="12"
          ry="5"
          fill="#d6fc62"
          stroke="#2f553b"
          strokeWidth="2.4"
        />
        <circle cx="332" cy="171" r="2.7" fill="#334a2e" />
      </g>
      <path
        className="hwf-cable"
        d="M281 71V183"
        fill="none"
        stroke="#697e64"
        strokeWidth="3"
      />
      <path
        className="hwf-beam"
        d="M332 69V165"
        stroke="#e6ff9b"
        strokeWidth="2"
        strokeDasharray="3 6"
      />
      <g className="hwf-diagram-key" fill="#f4f2dc">
        <path d="m347 62 82-25h18" fill="none" stroke="#adbda5" />
        <text x="451" y="42">
          Fixed target
        </text>
        <g className="hwf-lift">
          <path d="m345 171 72-18h28" fill="none" stroke="#d6fc62" />
          <text x="451" y="159" fill="#dcfa88">
            Sensor
          </text>
        </g>
      </g>
    </svg>
  );
}

function HardwareInspector() {
  const [part, setPart] = useState("machine");
  const [raised, setRaised] = useState(true);
  const [exploded, setExploded] = useState(false);
  const machine = part === "machine";
  const ActionIcon = machine
    ? raised
      ? ArrowDown
      : ArrowUp
    : exploded
      ? Minus
      : Plus;
  const actionLabel = machine
    ? raised
      ? "Lower the stack"
      : "Raise the stack"
    : exploded
      ? "Close the case"
      : "See inside";

  return (
    <div className="hwf-inspector">
      <div className="hwf-choice" role="group" aria-label="Hardware to inspect">
        <button
          type="button"
          onClick={() => setPart("machine")}
          aria-pressed={machine}
        >
          <Layers size={17} aria-hidden="true" /> Machine sensor
        </button>
        <button
          type="button"
          onClick={() => setPart("gateway")}
          aria-pressed={!machine}
        >
          <Radio size={17} aria-hidden="true" /> Gym gateway
        </button>
      </div>
      <div className="hwf-spread">
        <figure className="hwf-figure">
          <div className="hwf-drawing">
            {machine ? (
              <StackDiagram raised={raised} />
            ) : (
              <img
                className={`hwf-gateway${exploded ? " is-open" : ""}`}
                src={hardwareAsset(
                  exploded ? "gateway-open" : "gateway-closed",
                )}
                alt={
                  exploded
                    ? "Engineering illustration with the planned gateway case, board assembly and lid separated."
                    : "Engineering illustration of the planned gateway enclosure with its lid closed."
                }
                width={exploded ? 374 : 600}
                height={exploded ? 470 : 444}
                decoding="async"
              />
            )}
          </div>
          <figcaption>
            <span>
              {machine ? "Movement schematic" : "SetQ enclosure design"}
            </span>
            <button
              type="button"
              className="hwf-action"
              onClick={() =>
                machine ? setRaised(!raised) : setExploded(!exploded)
              }
            >
              <ActionIcon size={16} aria-hidden="true" /> {actionLabel}
            </button>
          </figcaption>
        </figure>
        <div className="hwf-notes" key={part}>
          <h3>{machine ? "The moving sensor" : "The local gateway"}</h3>
          {machine ? (
            <>
              <p>
                On a pin-loaded machine, the sensor rides on the top plate
                beside the cable. It tracks motion and measures the changing
                distance to a fixed target above the stack.
              </p>
              <div className="hwf-evidence">
                <h4>On the bench</h4>
                <p>
                  A prototype combined motion and infrared distance readings and
                  sent them over Bluetooth. The compact P5 board still needs
                  assembly and testing on a machine.
                </p>
              </div>
            </>
          ) : (
            <>
              <p>
                A nearby gateway picks up Bluetooth signals from the machines
                and passes them on over the gym’s Wi-Fi. It needs a powered spot
                within reach of the pilot machines.
              </p>
              <div className="hwf-evidence">
                <h4>On the bench</h4>
                <p>
                  A test gateway carried sensor readings to a local dashboard.
                  The illustration shows the planned enclosure. The final
                  gateway hardware still needs testing.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HardwareField() {
  return (
    <section
      id="hardware"
      className="field-hardware"
      aria-labelledby="hardware-heading"
    >
      <div className="hwf-inner">
        <header className="hwf-header">
          <div>
            <p className="hwf-eyebrow">Hardware &amp; pilot fit</p>
            <h2 id="hardware-heading">
              It moves with
              <br />
              <em>the stack.</em>
            </h2>
          </div>
          <p className="hwf-intro">
            A sensor on the machine and a gateway on the floor. Here’s how the
            two work together, and what we look for at your gym.
          </p>
        </header>
        <HardwareInspector />
        <div className="hwf-fit">
          <h3>On the pilot walkthrough</h3>
          <dl>
            <div>
              <dt>
                <Layers aria-hidden="true" /> Machine clearance
              </dt>
              <dd>
                Check the full lift for cable clearance and a clear line from
                the sensor to its target.
              </dd>
            </div>
            <div>
              <dt>
                <Unplug aria-hidden="true" /> Charging access
              </dt>
              <dd>
                Plan where staff can unclip the sensor and recharge it over
                USB-C. The time between charges still needs measuring.
              </dd>
            </div>
            <div>
              <dt>
                <Radio aria-hidden="true" /> Gateway coverage
              </dt>
              <dd>
                Find a powered spot with gym Wi-Fi and check Bluetooth reach to
                each proposed machine.
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
