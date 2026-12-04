import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChartNoAxesColumnIncreasing,
  Check,
  ChevronRight,
  Inbox,
  Layers3,
  MapPin,
  SlidersHorizontal,
  Smartphone,
} from "lucide-react";
import { MACHINE_DATA } from "../data/machines.js";
import "../styles/floor-tour.css";

const roles = [
  {
    name: "Member",
    product: "Member app",
    title: "Find a free machine.",
    copy: "Check the strength floor before walking over. Open Chest Press 1 to see its location and save it for your next visit.",
    art: "arrival",
    icon: Smartphone,
  },
  {
    name: "Staff",
    product: "Control · Reports",
    title: "Close the loop at reception.",
    copy: "A member left a note about Chest Press 1. Read the report, check the team’s update and mark it resolved.",
    art: "machine-guide",
    icon: Inbox,
  },
  {
    name: "Owner",
    product: "Analytics",
    title: "Compare equipment use.",
    copy: "See how much the chest press moved across a week. Add the lat pulldown to compare the two machines over the same days.",
    art: "selector-pin",
    icon: ChartNoAxesColumnIncreasing,
  },
];
const stations = [
  {
    name: "Chest Press 1",
    code: "CP-01",
    state: "Free now",
    location: "Beside the strength entrance",
    available: true,
  },
  {
    name: "Lat Pulldown 1",
    code: "LD-01",
    state: "In use",
    location: "Along the back wall",
    available: false,
  },
  {
    name: "Dual Cable 1",
    code: "CS-01",
    state: "Between sets",
    location: "Centre of the strength floor",
    available: false,
  },
];
const week = MACHINE_DATA["chest-press"].sparkline;
const comparison = MACHINE_DATA["lat-pulldown"].sparkline;
const sumMinutes = (values) =>
  values.reduce((total, minutes) => total + minutes, 0);
function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return (
    [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(" ") || "0m"
  );
}

function PanelHeader({ product, title, headingRef }) {
  return (
    <header className="ft-panel-heading">
      <p className="ft-overline">{product}</p>
      <div className="ft-panel-title">
        <h4 ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
          {title}
        </h4>
      </div>
    </header>
  );
}

function MemberView() {
  const [freeOnly, setFreeOnly] = useState(false);
  const [selected, setSelected] = useState(null);
  const [saved, setSaved] = useState([]);
  const detailHeading = useRef(null);
  const stationButtons = useRef({});
  const previousStation = useRef(null);
  const [announcement, setAnnouncement] = useState("");
  useEffect(() => {
    if (selected) detailHeading.current?.focus({ preventScroll: true });
    else if (previousStation.current)
      stationButtons.current[previousStation.current]?.focus({
        preventScroll: true,
      });
  }, [selected]);
  function openStation(station) {
    previousStation.current = station.code;
    setSelected(station);
  }
  function toggleSaved() {
    const added = !saved.includes(selected.code);
    setSaved(
      added
        ? [...saved, selected.code]
        : saved.filter((id) => id !== selected.code),
    );
    setAnnouncement(
      `${selected.name} ${added ? "saved to" : "removed from"} Home.`,
    );
  }

  return (
    <div className="ft-panel ft-member-panel">
      {selected ? (
        <>
          <button
            type="button"
            className="ft-back"
            onClick={() => {
              setSelected(null);
              setAnnouncement("");
            }}
          >
            <ArrowLeft size={14} /> Floor list
          </button>
          <div className="ft-station-detail">
            <div className="ft-locator" aria-hidden="true">
              <span className="ft-plan-room">
                <i />
                <i />
                <i />
              </span>
              <span className={`ft-plan-pin ft-pin-${selected.code}`}>
                <MapPin size={22} fill="currentColor" />
              </span>
            </div>
            <p className="ft-overline">Ground floor · Strength</p>
            <h4 tabIndex={-1} ref={detailHeading}>
              {selected.name}
            </h4>
            <p className="ft-detail-location">
              <MapPin size={16} />
              {selected.location}
            </p>
          </div>
          <div className="ft-foot-action">
            <span
              className={`ft-status ${selected.available ? "ft-free" : ""}`}
            >
              <i />
              {selected.state}
            </span>
            <button
              type="button"
              className="ft-primary"
              aria-pressed={saved.includes(selected.code)}
              onClick={toggleSaved}
            >
              {saved.includes(selected.code) ? (
                <Check size={16} />
              ) : (
                <Bookmark size={16} />
              )}
              {saved.includes(selected.code) ? "Saved to Home" : "Save to Home"}
            </button>
          </div>
        </>
      ) : (
        <>
          <PanelHeader product="Northside / Member app" title="Ground floor" />
          <div className="ft-list-toolbar">
            <strong>Strength</strong>
            <button
              type="button"
              className="ft-filter"
              role="switch"
              aria-checked={freeOnly}
              onClick={() => setFreeOnly(!freeOnly)}
            >
              {freeOnly ? <Check size={14} /> : <SlidersHorizontal size={14} />}
              Free now
            </button>
          </div>
          <ul className="ft-stations" aria-label="Strength floor machines">
            {stations
              .filter((station) => !freeOnly || station.available)
              .map((station) => (
                <li key={station.code}>
                  <button
                    type="button"
                    ref={(el) => {
                      stationButtons.current[station.code] = el;
                    }}
                    className="ft-station-row"
                    onClick={() => openStation(station)}
                  >
                    <span className="ft-station-code">{station.code}</span>
                    <span className="ft-station-name">
                      {station.name}
                      <small className={station.available ? "ft-free" : ""}>
                        <i />
                        {station.state}
                      </small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                </li>
              ))}
          </ul>
          <p className="ft-list-count" aria-live="polite">
            {freeOnly ? "1 free machine" : "3 machines · 1 free"}
          </p>
        </>
      )}
      <p role="status" className="ft-sr">
        {announcement}
      </p>
    </div>
  );
}

function StaffView() {
  const [inspecting, setInspecting] = useState(false);
  const [resolved, setResolved] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const opened = useRef(false);
  const heading = useRef(null);
  const reportButton = useRef(null);
  useEffect(() => {
    if (inspecting) heading.current?.focus({ preventScroll: true });
    else if (opened.current)
      reportButton.current?.focus({ preventScroll: true });
  }, [inspecting]);
  return (
    <div className="ft-panel ft-staff-panel">
      {inspecting ? (
        <>
          <button
            type="button"
            className="ft-back"
            onClick={() => setInspecting(false)}
          >
            <ArrowLeft size={14} />
            All reports
          </button>
          <PanelHeader
            product="Member report / Needs cleaning"
            title="Chest Press 1"
            headingRef={heading}
          />
          <p className="ft-report-note">
            “The wipe dispenser beside the chest press is empty.”
          </p>
          <div className="ft-staff-note">
            <strong>Staff note</strong>
            <p>Wipes restocked during the floor check.</p>
          </div>
          <div className="ft-foot-action">
            <span
              className={`ft-status ${resolved ? "ft-free" : "ft-waiting"}`}
            >
              <i />
              {resolved ? "Resolved" : "In progress"}
            </span>
            <button
              type="button"
              className="ft-primary"
              onClick={() => {
                setResolved(!resolved);
                setAnnouncement(
                  resolved
                    ? "Report reopened."
                    : "Chest Press 1 report resolved.",
                );
              }}
            >
              {resolved ? <Inbox size={15} /> : <Check size={15} />}
              {resolved ? "Reopen report" : "Mark resolved"}
            </button>
          </div>
        </>
      ) : (
        <>
          <PanelHeader product="Northside / Control" title="Problem reports" />
          <div className="ft-report-inbox">
            <p className="ft-inbox-label">
              <Inbox size={17} />
              {resolved ? "Resolved" : "In progress"}
              <span>1</span>
            </p>
            <button
              className="ft-report-row"
              type="button"
              onClick={() => {
                opened.current = true;
                setInspecting(true);
              }}
              ref={reportButton}
            >
              <span className="ft-report-info">
                <span className="ft-station-code">CP-01</span>
                <strong>Chest Press 1</strong>
                <span>Needs cleaning</span>
              </span>
              <ChevronRight size={19} />
            </button>
          </div>
          <p className="ft-list-count">Member reports are anonymous.</p>
        </>
      )}
      <p role="status" className="ft-sr">
        {announcement}
      </p>
    </div>
  );
}

function OwnerView() {
  const [compare, setCompare] = useState(false);
  const difference = sumMinutes(comparison) - sumMinutes(week);
  return (
    <div className="ft-panel ft-owner-panel">
      <PanelHeader product="Northside / Analytics" title="Time in use" />
      <div className="ft-chart-period">
        <span>1–7 October 2026</span>
        <span>Daily minutes</span>
      </div>
      <div className="ft-chart" aria-hidden="true">
        <div className="ft-chart-scale">
          <span>300</span>
          <span>150</span>
          <span>0</span>
        </div>
        <div className="ft-chart-days">
          {week.map((minutes, i) => (
            <div className="ft-chart-day" key={i}>
              <div className="ft-chart-bars">
                <i style={{ height: `${minutes / 3}%` }} />
                {compare && <b style={{ height: `${comparison[i] / 3}%` }} />}
              </div>
              <small>{i + 1}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="ft-chart-keys">
        <p>
          <i />
          Chest Press 1 <strong>{duration(sumMinutes(week))}</strong>
        </p>
        {compare && (
          <p>
            <i />
            Lat Pulldown 1 <strong>{duration(sumMinutes(comparison))}</strong>
          </p>
        )}
      </div>
      <button
        type="button"
        className="ft-compare"
        aria-pressed={compare}
        onClick={() => setCompare(!compare)}
      >
        <Layers3 size={15} />
        {compare ? "Remove comparison" : "Compare Lat Pulldown 1"}
      </button>
      <p className="ft-compare-note" aria-live="polite">
        {compare
          ? `The lat pulldown recorded ${duration(difference)} more use this week.`
          : ""}
      </p>
      <details className="ft-data">
        <summary>Daily figures</summary>
        <table>
          <caption className="ft-sr">
            Time in use, in minutes, 1–7 October 2026
          </caption>
          <thead>
            <tr>
              <th scope="col">October</th>
              <th scope="col">Chest Press 1</th>
              {compare && <th scope="col">Lat Pulldown 1</th>}
            </tr>
          </thead>
          <tbody>
            {week.map((minutes, i) => (
              <tr key={i}>
                <th scope="row">{i + 1} Oct</th>
                <td>{minutes} min</td>
                {compare && <td>{comparison[i]} min</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

const views = [MemberView, StaffView, OwnerView];

export default function FloorTour() {
  const [selected, setSelected] = useState(0);
  const tabs = useRef([]);
  const uid = useId();
  function navigate(event, index) {
    const to = {
      ArrowRight: (index + 1) % roles.length,
      ArrowLeft: (index + roles.length - 1) % roles.length,
      Home: 0,
      End: roles.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setSelected(to);
    tabs.current[to]?.focus();
  }

  return (
    <section id="platform" className="ft-tour" aria-labelledby={`${uid}-title`}>
      <div className="ft-wrap">
        <div className="ft-heading">
          <div>
            <p className="ft-kicker">The product tour</p>
            <h2 id={`${uid}-title`}>
              One machine.
              <br />
              <em>Three perspectives.</em>
            </h2>
          </div>
          <p>
            Follow Chest Press 1 from the gym floor to the front desk and into
            the weekly equipment review.
          </p>
        </div>
        <div className="ft-canvas">
          <div className="ft-canvas-bar">
            <div
              className="ft-tabs"
              role="tablist"
              aria-label="Tour perspective"
            >
              {roles.map(({ name, icon: Icon }, i) => (
                <button
                  type="button"
                  key={name}
                  role="tab"
                  id={`${uid}-tab-${i}`}
                  aria-selected={i === selected}
                  tabIndex={i === selected ? 0 : -1}
                  aria-controls={`${uid}-panel-${i}`}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  onClick={() => setSelected(i)}
                  onKeyDown={(event) => navigate(event, i)}
                >
                  <Icon size={16} aria-hidden="true" />
                  {name}
                </button>
              ))}
            </div>
            <span className="ft-sim-label">Simulated gym</span>
          </div>
          {roles.map((role, i) => {
            const View = views[i];
            return (
              <div
                key={role.name}
                role="tabpanel"
                hidden={selected !== i}
                id={`${uid}-panel-${i}`}
                aria-labelledby={`${uid}-tab-${i}`}
                className="ft-story"
              >
                <div className="ft-story-text">
                  <span className="ft-overline">{role.product}</span>
                  <h3>{role.title}</h3>
                  <p>{role.copy}</p>
                  <div className="ft-art">
                    <img
                      aria-hidden="true"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      src={`${import.meta.env.BASE_URL}field-tour/${role.art}.webp`}
                    />
                    <span>
                      CP–01 <i /> STRENGTH
                    </span>
                  </div>
                </div>
                <div className="ft-stage">
                  <View />
                </div>
              </div>
            );
          })}
        </div>
        <div className="ft-more">
          <a href="./lab.html#floor">
            Explore the full demo <ArrowRight aria-hidden="true" size={17} />
          </a>
        </div>
        <noscript>
          <p>
            The member app shows available equipment, gym staff can follow up on
            machine reports, and owners can compare activity across a week.
            Enable JavaScript to try these three perspectives.
          </p>
        </noscript>
      </div>
    </section>
  );
}
