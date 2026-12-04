import { ArrowUpRight } from "lucide-react";
import { SiteDialog } from "./EnquiryDialog.jsx";

export function SitePrivacyContent({ headingAs: Heading = "h3" } = {}) {
  return (
    <div className="sq-site-dialog__privacy">
      <section>
        <Heading>Browsing this site</Heading>
        <p>
          Cloudflare serves this website and provides aggregate visitor and
          page-performance statistics. Its Web Analytics measures usage without
          tracking cookies.
        </p>
        <p>The website respects your device’s reduced-motion setting.</p>
        <a
          className="sq-site-dialog__link"
          href="https://www.cloudflare.com/web-analytics/"
        >
          About Cloudflare Web Analytics{" "}
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </section>
      <section>
        <Heading>Demo enquiries</Heading>
        <p>
          The form holds your details in this browser tab while you prepare an
          email. You choose when to open the draft in your email app or copy it.
          If you send it, SetQ uses the information to respond and discuss your
          gym’s needs.
        </p>
      </section>
      <section>
        <Heading>Equipment pilots</Heading>
        <p>
          The proposed sensor measures movement of a machine’s weight stack
          without identifying members. Data handling for a pilot will be agreed
          before installation.
        </p>
      </section>
      <a
        className="sq-site-dialog__link sq-site-dialog__contact"
        href="mailto:founder@setq.com.au"
      >
        founder@setq.com.au <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </div>
  );
}

export default function SitePrivacy({ open, onClose }) {
  return (
    <SiteDialog
      open={open}
      onClose={onClose}
      title="Website privacy"
      label="Close privacy information"
      className="privacy-dialog"
    >
      <SitePrivacyContent />
    </SiteDialog>
  );
}
