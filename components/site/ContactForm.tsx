"use client";

import { useState } from "react";
import type { FormEvent as ReactFormEvent } from "react";
import { taskError } from "@/lib/analytics";
import { uiStringsFor } from "@/lib/ui-strings";

// The site's own contact form: posts to the site's Worker (/api/_site/contact),
// which stores the message in D1. The status line says whether it was stored.

export default function ContactForm({ language }: { language?: string }) {
  const strings = uiStringsFor(language);
  const [status, setStatus] = useState<{ tone: "ok" | "bad" | "busy"; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  async function onSubmit(event: ReactFormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name || !email || !message) {
      setStatus({ tone: "bad", text: strings.contact.errorFill });
      return;
    }
    setSending(true);
    setStatus({ tone: "busy", text: strings.contact.sending });
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, email, message, path: window.location.pathname }),
      });
      const out = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (response.ok) {
        setStatus({ tone: "ok", text: strings.contact.success });
        form.reset();
      } else if (out.error === "storage_unavailable") {
        // The site's database is not connected yet: say so in words, never
        // as a raw error code.
        taskError("contact-form", "storage_unavailable");
        setStatus({ tone: "bad", text: strings.contact.errorStorage });
      } else {
        taskError("contact-form", "send_failed");
        setStatus({ tone: "bad", text: strings.contact.errorServer });
      }
    } catch {
      taskError("contact-form", "network_failed");
      setStatus({ tone: "bad", text: strings.contact.errorNetwork });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit} noValidate>
      <div className="form-field">
        <label htmlFor="cf-name">{strings.contact.name}</label>
        <input id="cf-name" name="name" type="text" required autoComplete="name" />
      </div>
      <div className="form-field">
        <label htmlFor="cf-email">{strings.contact.email}</label>
        <input id="cf-email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="form-field">
        <label htmlFor="cf-message">{strings.contact.message}</label>
        <textarea id="cf-message" name="message" rows={6} required />
      </div>
      <button type="submit" className="button-primary" disabled={sending}>
        {sending ? strings.contact.sending : strings.contact.send}
      </button>
      <p
        className={
          status
            ? status.tone === "ok"
              ? "contact-status is-ok"
              : status.tone === "bad"
                ? "contact-status is-bad"
                : "contact-status is-busy"
            : "contact-status"
        }
        data-shipsite-status
        role="status"
        aria-live="polite"
      >
        {status?.text ?? ""}
      </p>
    </form>
  );
}
