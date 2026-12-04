import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Menu,
  X,
  Pause,
  Play,
  RotateCcw,
  Plus,
} from "lucide-react";
import FloorTour from "./components/FloorTour.jsx";
import HardwareField from "./components/HardwareField.jsx";
import EnquiryDialog from "./components/EnquiryDialog.jsx";
import SitePrivacy from "./components/SitePrivacy.jsx";
import { benchSeconds, rangeChange } from "./data/bench-trace.js";
import { MACHINE_DATA } from "./data/machines.js";

const enquiryEmail = "mailto:founder@setq.com.au?subject=SetQ%20demo%20request";
const navigation = [
  ["Product tour", "#platform"],
  ["Hardware", "#hardware"],
  ["Pilot", "#approach"],
];
const press = MACHINE_DATA["chest-press"];
const tracePath = rangeChange
  .map(
    (sample, i) =>
      `${i ? "L" : "M"}${((i / (rangeChange.length - 1)) * 204).toFixed(1)} ${(31 - sample / 17).toFixed(1)}`,
  )
  .join(" ");

function Brand({ home = "#top" }) {
  return (
    <a className="sq-brand" href={home} aria-label="SetQ home">
      <img src="./brand/setq-symbol.svg" width="34" height="34" alt="" />
      <span>SetQ</span>
    </a>
  );
}

function DemoLink({ onOpen, className = "", children = "Request a demo" }) {
  return (
    <a
      href={enquiryEmail}
      className={`sq-button ${className}`}
      onClick={(event) => {
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        )
          return;
        event.preventDefault();
        onOpen();
      }}
    >
      {children}
      <ArrowUpRight size={17} aria-hidden="true" />
    </a>
  );
}

function Header({ onDemo }) {
  const menu = useRef(null);
  useEffect(() => {
    const closeOutside = (event) => {
      if (!menu.current?.contains(event.target)) menu.current.open = false;
    };
    const escape = (event) => {
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector("summary").focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 760px)");
    const resized = () => {
      if (desktop.matches && menu.current) menu.current.open = false;
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    desktop.addEventListener("change", resized);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", resized);
    };
  }, []);
  const links = navigation.map(([label, href]) => (
    <a
      key={href}
      href={href}
      onClick={() => {
        if (menu.current) menu.current.open = false;
      }}
    >
      {label}
    </a>
  ));
  return (
    <header className="sq-mast">
      <div className="sq-mast-inner">
        <Brand />
        <nav className="sq-desktop-nav" aria-label="Main navigation">
          {links}
        </nav>
        <div className="sq-header-actions">
          <DemoLink className="sq-button-dark sq-header-demo" onOpen={onDemo} />
          <details className="sq-mobile-menu" ref={menu}>
            <summary aria-label="Navigation menu">
              <Menu size={22} />
              <X size={22} />
            </summary>
            <nav aria-label="Mobile navigation">{links}</nav>
          </details>
        </div>
      </div>
    </header>
  );
}

function BenchTrace() {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const chart = useRef(null);
  const readout = useRef(null);
  const offset = useRef(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  function paint(value) {
    offset.current = value;
    chart.current?.style.setProperty("--played", `${value * 100}%`);
    if (readout.current)
      readout.current.textContent = `${String(Math.round(value * benchSeconds)).padStart(2, "0")} s`;
  }
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    function changed() {
      setReducedMotion(query.matches);
      if (query.matches) setPlaying(false);
    }
    changed();
    query.addEventListener("change", changed);
    const leave = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", leave);
    return () => {
      query.removeEventListener("change", changed);
      document.removeEventListener("visibilitychange", leave);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const start = performance.now(),
      initial = offset.current;
    let frame;
    const step = (time) => {
      const value = Math.min(
        1,
        initial + (((time - start) / 1000) * 5) / benchSeconds,
      );
      paint(value);
      if (value < 1) frame = requestAnimationFrame(step);
      else {
        setProgress(1);
        setPlaying(false);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const finished = progress === 1;
  function activate() {
    if (finished) {
      paint(0);
      setProgress(0);
    }
    setPlaying(!playing);
  }
  return (
    <div className="sq-trace">
      <div className="sq-trace-caption">
        <span>
          <i />
          Bench recording
        </span>
        <span ref={readout} hidden={reducedMotion}>
          00 s
        </span>
      </div>
      <div className="sq-trace-body">
        <div>
          <strong>Four hand lifts</strong>
          <span>Prototype sensor · 43 seconds</span>
        </div>
        <svg
          ref={chart}
          className="sq-trace-plot"
          viewBox="0 0 205 38"
          preserveAspectRatio="none"
          role="img"
          aria-label="Measured distance changes during four hand lifts in a bench test."
        >
          <path className="sq-graph-base" d={tracePath} />
          <path className="sq-graph-played" d={tracePath} />
        </svg>
        <button
          type="button"
          className="sq-trace-button"
          hidden={reducedMotion}
          onClick={activate}
          aria-label={
            playing
              ? "Pause bench recording"
              : finished
                ? "Replay bench recording"
                : "Play bench recording at five times speed"
          }
          title={playing ? "Pause" : finished ? "Replay" : "Play at 5×"}
        >
          {playing ? (
            <Pause size={15} />
          ) : finished ? (
            <RotateCcw size={16} />
          ) : (
            <Play size={15} />
          )}
        </button>
      </div>
    </div>
  );
}

function Hero({ onDemo }) {
  return (
    <section className="sq-hero" aria-labelledby="sq-hero-title">
      <div className="sq-hero-layout">
        <div className="sq-hero-copy">
          <p className="sq-tag">
            <span className="sq-signal-mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            Gym floor intelligence
          </p>
          <h1 id="sq-hero-title">
            Your floor,
            <br />
            <em>in focus.</em>
          </h1>
          <p className="sq-lede">
            Show members what’s free, help staff resolve issues, and see which
            machines carry the evening rush.
          </p>
          <div className="sq-actions">
            <a className="sq-button sq-button-lime" href="#platform">
              Try the product tour
              <ArrowDown size={17} aria-hidden="true" />
            </a>
            <DemoLink className="sq-quiet-link" onOpen={onDemo} />
          </div>
        </div>
        <figure className="sq-hero-photo">
          <img
            src="./field/weight-stack-1000.webp"
            srcSet="./field/weight-stack-640.webp 640w, ./field/weight-stack-1000.webp 1000w, ./field/weight-stack-1536.webp 1536w"
            sizes="(max-width: 759px) 100vw, 56vw"
            fetchPriority="high"
            width="1536"
            height="1024"
            alt="A hand adjusting the selector pin on a cast-iron weight stack."
          />
          <BenchTrace />
        </figure>
      </div>
    </section>
  );
}

function OwnerNote() {
  return (
    <section className="sq-note" id="intelligence" aria-labelledby="note-title">
      <div className="sq-wrap sq-note-layout">
        <div className="sq-note-copy">
          <p className="sq-tag">Equipment planning</p>
          <h2 id="note-title">
            Before you buy
            <br />
            <em>another machine.</em>
          </h2>
          <p>
            Is that chest press busy all day, or just after work? Compare
            activity over the same hours, then take the question to the people
            on your floor.
          </p>
          <a className="sq-text-link" href="./lab.html#workspace">
            Explore the sample workspace
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div className="sq-paper-record">
          <div className="sq-sheet-line">
            <span>Floor review</span>
            <span>07 Oct 2026</span>
          </div>
          <p className="sq-record-question">
            When does the chest press see the most activity?
          </p>
          <div className="sq-record-answer">
            <span className="sq-record-time">{press.peakWindow}</span>
            <span>Peak window · Chest Press 1</span>
          </div>
          <div className="sq-record-hours" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i className={i >= 16 && i < 19 ? "peak" : ""} key={i} />
            ))}
          </div>
          <div className="sq-sheet-ticks" aria-hidden="true">
            <span>00:00</span>
            <span>12:00</span>
            <span>24:00</span>
          </div>
          <div className="sq-record-foot">
            Simulated gym <span>CP–01</span>
          </div>
        </div>
      </div>
    </section>
  );
}

const questions = [
  [
    "Which gyms are a good fit?",
    "Australian gyms with pin-loaded strength machines are the starting point. We’ll review your equipment list, stack clearance and floor layout together.",
  ],
  [
    "What can the sensor tell me?",
    "It measures equipment movement. Staff and owners can review time in use alongside observation coverage. A pause can mean someone is resting between sets. The sensor alone cannot identify the person, their selected weight, or anyone waiting.",
  ],
  [
    "Can my team try the software first?",
    "Yes. The product tour lets you find a machine as a member, resolve a report as staff and compare equipment use as an owner. The full demo includes a sample floor, workspace and guided assistant examples.",
  ],
  [
    "What does a pilot involve?",
    "We start with your operating question and a fit review. Before installation, we agree which stations to include, who on staff will use the tools, how pilot data will be handled and what evidence would make the trial worthwhile.",
  ],
];

function Pilot({ onDemo }) {
  return (
    <section id="approach" className="sq-pilot" aria-labelledby="pilot-title">
      <div className="sq-wrap">
        <div className="sq-pilot-lead">
          <div className="sq-pilot-photo">
            <img
              src="./field/floor-walk-1200.webp"
              srcSet="./field/floor-walk-640.webp 640w, ./field/floor-walk-1200.webp 1200w"
              sizes="(max-width: 759px) 90vw, 48vw"
              width="1200"
              height="800"
              loading="lazy"
              alt="Daylight across rows of strength equipment on a gym floor."
            />
          </div>
          <div className="sq-pilot-copy">
            <p className="sq-tag">Australian gym pilots</p>
            <h2 id="pilot-title">
              Let’s walk
              <br />
              <em>your floor.</em>
            </h2>
            <p>
              Bring a floor plan, an equipment list, or just the question your
              front desk hears every evening. We’ll use it to shape your demo.
            </p>
            <DemoLink className="sq-button-dark" onOpen={onDemo} />
          </div>
        </div>
        <div className="sq-questions">
          <h2>Before the pilot</h2>
          <div>
            {questions.map(([question, answer]) => (
              <details className="sq-faq" key={question}>
                <summary>
                  {question}
                  <Plus size={19} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [dialog, setDialog] = useState(null);
  return (
    <div className="sq-site" id="top">
      <a className="sq-skip" href="#main">
        Skip to content
      </a>
      <Header onDemo={() => setDialog("demo")} />
      <main id="main" tabIndex={-1}>
        <Hero onDemo={() => setDialog("demo")} />
        <FloorTour />
        <OwnerNote />
        <HardwareField />
        <Pilot onDemo={() => setDialog("demo")} />
      </main>
      <footer className="sq-footer">
        <div className="sq-wrap sq-footer-inner">
          <Brand />
          <span className="sq-footer-copy">© SetQ</span>
          <a href="mailto:support@setq.com.au">Support</a>
          <a
            href="./website-privacy.html"
            onClick={(event) => {
              if (
                !event.metaKey &&
                !event.ctrlKey &&
                !event.altKey &&
                !event.shiftKey
              ) {
                event.preventDefault();
                setDialog("privacy");
              }
            }}
          >
            Website privacy
          </a>
          <a className="sq-to-top" href="#top">
            Back to top
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </div>
      </footer>
      <EnquiryDialog open={dialog === "demo"} onClose={() => setDialog(null)} />
      <SitePrivacy
        open={dialog === "privacy"}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
