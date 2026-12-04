// The production document is static. Show the same notice in Vite's dev server.
if (import.meta.env.DEV) {
  const [{ createElement }, { createRoot }, { SitePrivacyContent }] =
    await Promise.all([
      import("react"),
      import("react-dom/client"),
      import("./components/SitePrivacy.jsx"),
    ]);
  createRoot(document.getElementById("website-privacy")).render(
    createElement(SitePrivacyContent, { headingAs: "h2" }),
  );
}
