import { useState, type FormEvent } from "react";
import { api, errMsg } from "../../lib/api";
import { cx } from "../../lib/utils";
import { Icon } from "../ui/Icon";

/** Email signup → Admin → Subscribers. */
export function NewsletterForm({ buttonLabel = "Subscribe", source = "footer", className }: { dark?: boolean; buttonLabel?: string; source?: string; className?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError("Enter a valid email address."); return; }
    setState("busy"); setError("");
    try { await api.post("/subscribe", { email, source }); setState("done"); }
    catch (err) { setError(errMsg(err)); setState("idle"); }
  };
  if (state === "done") return <p className={cx("flex items-center gap-2 font-medium text-ink", className)}><Icon name="circle-check" size={18} className="text-emerald-500" />Subscribed. New posts will arrive at {email}.</p>;
  return (
    <form onSubmit={submit} className={cx("w-full", className)} noValidate>
      <div className="flex gap-1.5 rounded-full bg-sunken/70 p-1.5 transition focus-within:bg-surface focus-within:shadow-[0_0_0_4px_rgb(var(--accent)/.12)] focus-within:ring-1 focus-within:ring-ink/10">
        <label className="sr-only" htmlFor={`nl-${source}`}>Email address</label>
        <input id={`nl-${source}`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" autoComplete="email"
          className="min-w-0 flex-1 bg-transparent px-3 text-[15px] text-ink outline-none placeholder:text-muted/70" />
        <button type="submit" disabled={state === "busy"} className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition hover:bg-ink/85 disabled:opacity-60">
          {state === "busy" ? "Subscribing…" : buttonLabel}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-rose">{error}</p>}
    </form>
  );
}
