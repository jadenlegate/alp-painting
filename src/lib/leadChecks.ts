// Shared checks for the quote form. The form (ContactForm) runs fieldErrors()
// so a real person gets a message they can fix; the server (/api/quote) runs
// spamReason() so a bot posting straight to the API is caught too.
// The two must agree: anything the server treats as spam has to be something
// the form already refuses with a message, or a real client could be silently
// dropped.

export const MIN_FILL_MS = 3000; // nobody fills the form in under 3 seconds
export const HONEYPOT_FIELD = "hp_extra"; // hidden field only bots fill in
const MAX_NAME = 50;

// Links, web addresses and domains ("share.google/…", "www.", "x.com").
const LINK = /https?:|:\/\/|www\.|\/|\b[a-z0-9-]+\.(com|ca|net|org|io|co|ly|gl|google|link|info|xyz|ru|me|app|site|online|top|biz)\b/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const phoneDigits = (s: string) => s.replace(/\D/g, "").length;

export function nameProblem(s: string): string | null {
  const v = s.trim();
  if (!v) return "empty";
  if (v.length > MAX_NAME) return "too long";
  if (LINK.test(v) || v.includes("@")) return "link";
  if (!/\p{L}/u.test(v)) return "no letters";
  return null;
}

export type LeadFields = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  project: string;
};

export type FieldErrors = Partial<Record<keyof LeadFields, string>>;

export function fieldErrors(p: LeadFields): FieldErrors {
  const e: FieldErrors = {};
  const first = nameProblem(p.firstName);
  const last = nameProblem(p.lastName);
  if (first === "empty") e.firstName = "Please tell us your first name.";
  else if (first) e.firstName = "Please enter just your first name.";
  if (last === "empty") e.lastName = "Please tell us your last name.";
  else if (last) e.lastName = "Please enter just your last name.";
  if (!p.email.trim()) e.email = "We need an email to get back to you.";
  else if (!EMAIL.test(p.email.trim()) || p.email.trim().length > 254)
    e.email = "That doesn't look like a valid email.";
  if (!p.phone.trim()) e.phone = "A phone number helps us reach you quickly.";
  else if (phoneDigits(p.phone) < 7 || phoneDigits(p.phone) > 15)
    e.phone = "That doesn't look like a valid phone number.";
  if (!p.project.trim()) e.project = "Tell us a bit about the project.";
  return e;
}

// Server side: why this submission is spam, or null if it looks real.
export function spamReason(body: Record<string, unknown>): string | null {
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  if (s(body[HONEYPOT_FIELD]).trim()) return "hidden field filled";
  const ms = body.elapsedMs;
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < MIN_FILL_MS) return "sent too fast";
  const errs = fieldErrors({
    firstName: s(body.firstName),
    lastName: s(body.lastName),
    email: s(body.email),
    phone: s(body.phone),
    project: s(body.project),
  });
  const bad = Object.keys(errs);
  if (bad.length) return `bad ${bad.join(", ")}`;
  return null;
}
