"use client";
import { useState } from "react";
import { Container } from "@/components/Layout";
import type { NativeRouteProps } from "./registry";
import { ContentSections } from "./Content";
import RichText from "./RichText";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";

// Contact: the form is where the eye lands, above anything else. It posts to
// the site's own Worker, which stores the message in D1 and answers with a
// status the visitor reads in the status line.

export default function ContactPage({ content, config, route }: NativeRouteProps) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setStatus("Sending…");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: (new FormData(form).get("email") as string) ?? "",
          message: (new FormData(form).get("message") as string) ?? "",
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      setStatus(data.ok ? "Thanks — your message is stored and we will reply to your email." : data.error ?? "Something went wrong. Please try again.");
      if (data.ok) form.reset();
    } catch {
      setStatus("Something went wrong. Please try again.");
    }
    setBusy(false);
  }

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main">
        <div className="hero">
          <Container>
            <h1>{content.h1}</h1>
            <RichText body={content.heroText} className="hero-lede" />
          </Container>
        </div>
        <Container className="page-body">
          <form data-shipsite-contact className="contact-form" onSubmit={submit}>
            <label htmlFor="contact-email">Your email</label>
            <input id="contact-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
            <label htmlFor="contact-message">Message</label>
            <textarea id="contact-message" name="message" required rows={7} placeholder="What is it about?" />
            <button type="submit" className="button-primary" disabled={busy} aria-busy={busy}>
              Send message
            </button>
            <p data-shipsite-status role="status" aria-live="polite" className="contact-status">
              {status}
            </p>
          </form>
          <ContentSections sections={content.sections} />
        </Container>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
