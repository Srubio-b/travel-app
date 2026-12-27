"use client";

import { useState, type FormEvent } from "react";
import { IconCheck, IconWhatsApp } from "@/components/shared/Icons";

export type ContactInquiryFormLabels = {
  nameLabel: string;
  namePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  channelLabel: string;
  channelWhatsapp: string;
  channelPhone: string;
  channelEmail: string;
  interestLabel: string;
  interestPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  submit: string;
  submitting: string;
  successTitle: string;
  successBody: string;
  openWhatsappNow: string;
  sendAnother: string;
  errorGeneric: string;
  errorValidation: string;
};

type PreferredChannel = "whatsapp" | "phone" | "email";

type ContactInquiryFormProps = {
  locale: "es" | "en";
  labels: ContactInquiryFormLabels;
};

export function ContactInquiryForm({ locale, labels }: ContactInquiryFormProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [preferredChannel, setPreferredChannel] = useState<PreferredChannel>("whatsapp");
  const [interest, setInterest] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedWhatsappUrl, setSubmittedWhatsappUrl] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const channelOptions: { value: PreferredChannel; label: string }[] = [
    { value: "whatsapp", label: labels.channelWhatsapp },
    { value: "phone", label: labels.channelPhone },
    { value: "email", label: labels.channelEmail },
  ];

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2 || phone.trim().length < 7 || message.trim().length < 8) {
      setError(labels.errorValidation);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          preferredChannel,
          interest: interest.trim(),
          message: message.trim(),
          locale,
          website,
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        whatsappUrl?: string;
      } | null;

      if (!response.ok || !data?.ok) {
        setError(response.status === 400 ? labels.errorValidation : labels.errorGeneric);
        return;
      }

      setSubmittedWhatsappUrl(data.whatsappUrl ?? null);
      setSubmitted(true);
    } catch {
      setError(labels.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setName("");
    setPhone("");
    setEmail("");
    setPreferredChannel("whatsapp");
    setInterest("");
    setMessage("");
    setWebsite("");
    setError(null);
    setSubmittedWhatsappUrl(null);
    setSubmitted(false);
  }

  if (submitted) {
    return (
      <div className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success-subtle text-success">
            <IconCheck className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-display text-xl font-bold text-fg">{labels.successTitle}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{labels.successBody}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {submittedWhatsappUrl && (
            <a
              href={submittedWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep"
            >
              <IconWhatsApp className="h-4 w-4 shrink-0" />
              <span>{labels.openWhatsappNow}</span>
            </a>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-border bg-bg px-4 py-3 text-sm font-medium text-fg transition-colors hover:border-primary/50 hover:text-primary"
          >
            {labels.sendAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-border bg-surface p-6 sm:p-8"
      noValidate
    >
      {/* Honeypot anti-spam field */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="block text-sm font-medium text-fg">
            {labels.nameLabel}
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={labels.namePlaceholder}
            className="h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-phone" className="block text-sm font-medium text-fg">
            {labels.phoneLabel}
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={labels.phonePlaceholder}
            className="h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="block text-sm font-medium text-fg">
            {labels.emailLabel}
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={labels.emailPlaceholder}
            className="h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-interest" className="block text-sm font-medium text-fg">
            {labels.interestLabel}
          </label>
          <input
            id="contact-interest"
            name="interest"
            type="text"
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
            placeholder={labels.interestPlaceholder}
            className="h-11 w-full rounded-xl border border-border bg-bg px-3.5 text-sm text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-fg">{labels.channelLabel}</legend>
        <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface-subtle p-1">
          {channelOptions.map((option) => {
            const active = preferredChannel === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setPreferredChannel(option.value)}
                className={`min-h-[38px] rounded-lg px-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active ? "bg-surface text-primary shadow-xs" : "text-muted hover:text-fg"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="block text-sm font-medium text-fg">
          {labels.messageLabel}
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={labels.messagePlaceholder}
          className="w-full resize-y rounded-xl border border-border bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-fg placeholder:text-muted/70 focus:border-primary focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {submitting ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
