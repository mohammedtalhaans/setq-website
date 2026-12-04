import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, Copy, Pencil, X } from "lucide-react";
import "../styles/site-dialogs.css";

const recipient = "founder@setq.com.au";
const initialValues = {
  name: "",
  email: "",
  gym: "",
  locations: "",
  focus: "",
};

function enquiryDraft(values) {
  const subject = `SetQ demo request | ${values.gym.trim()}`;
  const body = [
    "Hello SetQ,",
    "",
    `I’d like a demo of SetQ for ${values.gym.trim()} and to discuss whether a pilot would suit our floor.`,
    "",
    `Name: ${values.name.trim()}`,
    `Work email: ${values.email.trim()}`,
    `Gym: ${values.gym.trim()}`,
    ...(values.locations ? [`Locations: ${values.locations}`] : []),
    ...(values.focus.trim()
      ? ["", `I’d like to explore: ${values.focus.trim()}`]
      : []),
  ].join("\r\n");
  return {
    href: `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    text: `To: ${recipient}\r\nSubject: ${subject}\r\n\r\n${body}`,
  };
}

/** Controlled native modal shared with the website privacy notice. */
export function SiteDialog({
  open,
  onClose,
  title,
  label,
  className,
  children,
}) {
  const element = useRef(null);
  const opener = useRef(null);
  const heading = useRef(null);
  const backdropDown = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = element.current;
    if (!open || !dialog) return;
    opener.current = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (opener.current?.isConnected)
        opener.current.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      heading.current?.focus({ preventScroll: true });
      element.current?.scrollTo(0, 0);
    }
  }, [open, title]);

  function keepTabInside(event) {
    if (event.key !== "Tab") return;
    const controls = [
      ...element.current.querySelectorAll(
        "button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)",
      ),
    ];
    const first = controls[0],
      last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <dialog
      ref={element}
      className={`sq-site-dialog ${className}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={keepTabInside}
      onPointerDown={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        backdropDown.current =
          event.target === event.currentTarget &&
          (event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom);
      }}
      onClick={(event) => {
        if (backdropDown.current && event.target === element.current) onClose();
      }}
    >
      <div className="sq-site-dialog__panel">
        <div className="sq-site-dialog__top">
          <span className="sq-site-dialog__wordmark">SetQ</span>
          <button
            type="button"
            className="sq-site-dialog__close"
            aria-label={label}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="sq-site-dialog__content">
          <h2 id={titleId} ref={heading} tabIndex={-1}>
            {title}
          </h2>
          {children}
        </div>
      </div>
    </dialog>
  );
}

export default function EnquiryDialog({ open, onClose }) {
  const [values, setValues] = useState(initialValues);
  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [copyStatus, setCopyStatus] = useState("");
  const draftText = useRef(null);
  const formId = useId();

  function update(key, value) {
    setValues((previous) => ({ ...previous, [key]: value }));
    if (errors[key])
      setErrors((previous) => ({ ...previous, [key]: undefined }));
  }

  function submit(event) {
    event.preventDefault();
    const fields = event.currentTarget.elements;
    const nextErrors = {};
    if (!values.name.trim()) nextErrors.name = "Enter your name.";
    if (!values.email.trim() || !fields.namedItem("email").validity.valid)
      nextErrors.email = "Enter a valid email address.";
    if (!values.gym.trim()) nextErrors.gym = "Enter your gym’s name.";
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      requestAnimationFrame(() => fields.namedItem(firstError)?.focus());
      return;
    }
    const prepared = enquiryDraft(values);
    setCopyStatus("");
    setDraft(prepared);
    // Only an explicit form submission invokes the visitor's mail handler.
    try {
      window.location.href = prepared.href;
    } catch {
      setCopyStatus("Copy the draft below and paste it into your email app.");
    }
  }

  async function copyDraft() {
    const field = draftText.current;
    if (!field) return;
    try {
      await navigator.clipboard.writeText(draft.text);
      if (draftText.current === field) setCopyStatus("Draft copied.");
    } catch {
      if (draftText.current !== field) return;
      field.focus();
      field.select();
      setCopyStatus(
        "Select and copy the draft above, then paste it into a new email.",
      );
    }
  }

  function close() {
    setDraft(null);
    setCopyStatus("");
    setErrors({});
    onClose();
  }

  function textField(key, text, attributes) {
    const id = `${formId}-${key}`;
    return (
      <div className="sq-site-dialog__field">
        <label htmlFor={id}>{text}</label>
        <input
          {...attributes}
          id={id}
          name={key}
          value={values[key]}
          required
          aria-invalid={errors[key] ? true : undefined}
          aria-describedby={errors[key] ? `${id}-error` : undefined}
          onChange={(event) => update(key, event.target.value)}
        />
        {errors[key] && (
          <span id={`${id}-error`} className="sq-site-dialog__error">
            {errors[key]}
          </span>
        )}
      </div>
    );
  }

  return (
    <SiteDialog
      open={open}
      onClose={close}
      title={draft ? "Your email draft" : "Request a demo"}
      label="Close demo enquiry"
      className="contact-dialog"
    >
      {draft ? (
        <>
          <p className="sq-site-dialog__intro">
            Send this draft from your email app when you’re ready. You can also
            copy it into a new message.
          </p>
          <textarea
            ref={draftText}
            className="sq-site-dialog__draft"
            aria-label="Email draft to copy"
            readOnly
            value={draft.text}
            rows={8}
          />
          <div className="sq-site-dialog__actions">
            <a className="sq-site-dialog__primary" href={draft.href}>
              Open email app <ArrowUpRight size={17} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="sq-site-dialog__secondary"
              onClick={copyDraft}
            >
              <Copy size={16} aria-hidden="true" /> Copy draft
            </button>
          </div>
          <p className="sq-site-dialog__status" role="status">
            {copyStatus}
          </p>
          <button
            className="sq-site-dialog__link"
            type="button"
            onClick={() => {
              setDraft(null);
              setCopyStatus("");
            }}
          >
            <Pencil size={15} aria-hidden="true" /> Edit details
          </button>
        </>
      ) : (
        <>
          <p className="sq-site-dialog__intro">
            Tell us about your Australian gym and what you’d like to see in a
            demo. We can also discuss whether your equipment suits a pilot.
          </p>
          <form className="sq-site-dialog__form" onSubmit={submit} noValidate>
            <div className="sq-site-dialog__row">
              {textField("name", "Your name", {
                autoComplete: "name",
                maxLength: 90,
              })}
              {textField("email", "Work email", {
                autoComplete: "email",
                type: "email",
                inputMode: "email",
                autoCapitalize: "none",
                spellCheck: false,
                maxLength: 254,
              })}
            </div>
            <div className="sq-site-dialog__row">
              {textField("gym", "Gym name", {
                autoComplete: "organization",
                maxLength: 100,
              })}
              <div className="sq-site-dialog__field">
                <label htmlFor={`${formId}-locations`}>
                  Number of locations <span>(optional)</span>
                </label>
                <select
                  id={`${formId}-locations`}
                  value={values.locations}
                  onChange={(event) => update("locations", event.target.value)}
                >
                  <option value="">Select an option</option>
                  <option>1 location</option>
                  <option>2–5 locations</option>
                  <option>6+ locations</option>
                  <option>Planning a new gym</option>
                </select>
              </div>
            </div>
            <div className="sq-site-dialog__field">
              <label htmlFor={`${formId}-focus`}>
                What would you like to see? <span>(optional)</span>
              </label>
              <textarea
                id={`${formId}-focus`}
                rows={2}
                maxLength={500}
                value={values.focus}
                onChange={(event) => update("focus", event.target.value)}
                placeholder="For example, finding free machines at peak times."
              />
            </div>
            <div className="sq-site-dialog__handoff">
              <p>
                Opens a draft to <strong>{recipient}</strong>. You send it from
                your email app.
              </p>
              <button className="sq-site-dialog__primary" type="submit">
                Open email draft <ArrowUpRight size={17} aria-hidden="true" />
              </button>
            </div>
          </form>
        </>
      )}
    </SiteDialog>
  );
}
