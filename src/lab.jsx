import React, {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft,
  ChartNoAxesColumnIncreasing,
  Layers3,
  MessageCircle,
  Pause,
  Play,
} from "lucide-react";
import "./styles/fonts.css";
import "./styles/site.css";
import "./styles/refinements.css";
import "./styles/product-lab.css";

const GymScene = lazy(() => import("./components/GymScene.jsx"));
const DemoDashboard = lazy(() => import("./components/DemoDashboard.jsx"));
const ClaudeDemo = lazy(() => import("./components/ClaudeDemo.jsx"));

const panels = [
  {
    id: "floor",
    label: "Gym floor",
    Icon: Layers3,
    title: "Inspect the gym floor.",
    detail:
      "Select one of 12 stations in this model. Three weight-stack machines include example activity readings. The other nine show equipment records.",
    source: "Illustrative floor · Northside",
  },
  {
    id: "workspace",
    label: "Workspace",
    Icon: ChartNoAxesColumnIncreasing,
    title: "Read a week on the floor.",
    detail:
      "Explore a separate sample week at Northside Club. Select a machine, rank equipment by active time or compare three example locations.",
    source: "Sample workspace · Northside Club",
  },
  {
    id: "assistant",
    label: "Assistant",
    Icon: MessageCircle,
    title: "Work through a floor decision.",
    detail:
      "Choose a prompt or type a question to explore three prepared briefings. Questions and review selections stay in this browser.",
    source: "Guided assistant concept · Prepared answers",
  },
];

function currentPanel() {
  return (
    panels.find((panel) => `#${panel.id}` === window.location.hash)?.id ??
    "floor"
  );
}

function subscribeHash(callback) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribeMotion(callback) {
  reducedMotion.addEventListener("change", callback);
  return () => reducedMotion.removeEventListener("change", callback);
}

function Floor() {
  const [zone, setZone] = useState("strength");
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem("setq-motion-paused") === "true";
    } catch {
      return false;
    }
  });
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => reducedMotion.matches,
  );
  return (
    <div className="lab-floor-stage">
      <GymScene
        activeZone={zone}
        onZoneChange={setZone}
        reducedMotion={reduced || paused}
      />
      {!reduced && (
        <button
          type="button"
          className="lab-motion"
          aria-pressed={paused}
          onClick={() => {
            try {
              localStorage.setItem("setq-motion-paused", String(!paused));
            } catch {
              /* Current session still works. */
            }
            setPaused(!paused);
          }}
        >
          {paused ? (
            <Play aria-hidden size={14} />
          ) : (
            <Pause aria-hidden size={14} />
          )}
          {paused ? "Resume motion" : "Pause motion"}
        </button>
      )}
    </div>
  );
}

class PreviewBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="lab-load" role="alert">
        <p>This view couldn’t open in your browser.</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload this view
        </button>
      </div>
    );
  }
}

function Tour() {
  const selected = useSyncExternalStore(subscribeHash, currentPanel);
  const links = useRef([]);
  const [visited, setVisited] = useState(() => new Set([selected]));
  const active = panels.find((panel) => panel.id === selected);
  useEffect(() => {
    document.title = `${active.label} · SetQ product tour`;
    setVisited((previous) =>
      previous.has(active.id) ? previous : new Set([...previous, active.id]),
    );
  }, [active]);

  function move(event, index) {
    const last = panels.length - 1;
    const target = {
      ArrowRight: (index + 1) % panels.length,
      ArrowLeft: (index + last) % panels.length,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    links.current[target].focus();
    links.current[target].click();
  }

  return (
    <div className="product-lab">
      <a
        className="lab-skip"
        href="#tour-views"
        onClick={(event) => {
          event.preventDefault();
          links.current[panels.indexOf(active)].focus();
        }}
      >
        Skip to tour views
      </a>
      <header className="lab-mast">
        <div className="lab-mast-inner">
          <a className="lab-wordmark" href="./" aria-label="SetQ home">
            Set
            <svg viewBox="0 0 47 48" aria-hidden="true">
              <path
                fill="currentColor"
                d="M22.5 4C11.7 4 3 12.7 3 23.5S11.7 43 22.5 43c3.7 0 7.1-1 10-2.8l8 7.8 6.5-6.6-7.9-7.8a19.4 19.4 0 0 0 2.9-10.1C42 12.7 33.3 4 22.5 4Zm0 9a10.5 10.5 0 1 1 0 21 10.5 10.5 0 0 1 0-21Z"
              />
            </svg>
          </a>
          <span className="lab-mast-name">Product tour</span>
          <a className="lab-back" href="./#platform">
            <ArrowLeft size={17} aria-hidden /> Back to the platform
          </a>
        </div>
      </header>
      <main className="lab-body">
        <div
          className="lab-tabs"
          id="tour-views"
          role="tablist"
          aria-label="Product tour views"
        >
          {panels.map(({ id, label, Icon }, index) => (
            <a
              key={id}
              id={`tab-view-${id}`}
              href={`#${id}`}
              role="tab"
              aria-selected={selected === id}
              aria-controls={`view-${id}`}
              tabIndex={selected === id ? 0 : -1}
              ref={(link) => {
                links.current[index] = link;
              }}
              onKeyDown={(event) => move(event, index)}
            >
              <Icon size={17} strokeWidth={1.7} aria-hidden /> {label}
            </a>
          ))}
        </div>
        {panels.map((panel) => (
          <section
            key={panel.id}
            id={`view-${panel.id}`}
            role="tabpanel"
            aria-labelledby={`tab-view-${panel.id}`}
            tabIndex={0}
            hidden={selected !== panel.id}
          >
            {(selected === panel.id ||
              (panel.id !== "floor" && visited.has(panel.id))) && (
              <>
                <div className="lab-intro">
                  <div>
                    <p className="lab-source">{panel.source}</p>
                    <h1>{panel.title}</h1>
                  </div>
                  <p className="lab-detail">{panel.detail}</p>
                </div>
                <PreviewBoundary>
                  <Suspense
                    fallback={
                      <p className="lab-load" role="status">
                        Opening {panel.label.toLowerCase()}…
                      </p>
                    }
                  >
                    {panel.id === "floor" ? (
                      <Floor />
                    ) : panel.id === "workspace" ? (
                      <DemoDashboard />
                    ) : (
                      <ClaudeDemo />
                    )}
                  </Suspense>
                </PreviewBoundary>
              </>
            )}
          </section>
        ))}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<Tour />);
