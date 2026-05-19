/* ===========================================================
   EXTRA pages — 404 + 500.
   =========================================================== */
import React from "react";
import { Icons } from "@/lib/icons";

function NotFoundPage() {
  return (
    <div className="container offline-page" style={{ padding: "120px 24px" }}>
      <div className="offline-art"><Icons.Search size={56} stroke={1.4} /></div>
      <div className="kicker" style={{ marginBottom: 14 }}>404 · PAGE NOT FOUND</div>
      <h1 className="offline-title">We couldn't find that page.</h1>
      <p className="offline-desc">It may have been moved, renamed, or never existed. Try the catalog or get in touch with support.</p>
      <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap", justifyContent: "center" }}>
        <a href="/" className="btn btn-primary">Go home <Icons.ArrowR size={14} stroke={2} /></a>
        <a href="/pages/storefront/products.html" className="btn btn-outline">Browse catalog</a>
        <a href="/pages/storefront/search.html" className="btn btn-ghost">Search</a>
      </div>
    </div>
  );
}

function GlobalErrorPage() {
  return (
    <div className="container offline-page" style={{ padding: "120px 24px" }}>
      <div className="offline-art" style={{ background: "var(--rose-bg)", borderColor: "var(--rose)", color: "var(--rose)" }}>
        <Icons.X size={56} stroke={1.6} />
      </div>
      <div className="kicker" style={{ marginBottom: 14, color: "var(--rose)" }}>500 · SOMETHING WENT WRONG</div>
      <h1 className="offline-title">An unexpected error occurred.</h1>
      <p className="offline-desc">We've logged it with our engineering team. Try refreshing the page, or reach out if it persists.</p>
      <div style={{ marginTop: 16, padding: "10px 14px", background: "var(--paper-3)", borderRadius: 8, fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-3)" }}>
        Trace ID: <strong>err_NS-2026-05-16-a8k29x</strong>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 22, flexWrap: "wrap", justifyContent: "center" }}>
        <button onClick={() => window.location.reload()} className="btn btn-primary"><Icons.ArrowR size={14} stroke={2} style={{ transform: "rotate(180deg)" }} /> Try again</button>
        <a href="/" className="btn btn-outline">Go home</a>
      </div>
    </div>
  );
}

export { NotFoundPage, GlobalErrorPage };
