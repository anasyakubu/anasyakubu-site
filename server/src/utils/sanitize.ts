// sanitize-html is loaded lazily (not as a static top-level import) so that a
// broken transitive dependency (e.g. a nested htmlparser2 build that isn't
// require()-able on a given Node runtime — see ERR_REQUIRE_ESM) can never
// crash the whole process at module-load time and take every route down
// with it. If it fails to load, only the specific admin request that needed
// rich-text sanitization fails — the rest of the API keeps working.
type SanitizeHtmlFn = typeof import("sanitize-html");
let sanitizeHtmlPromise: Promise<SanitizeHtmlFn> | null = null;

async function loadSanitizeHtml(): Promise<SanitizeHtmlFn> {
  if (!sanitizeHtmlPromise) {
    sanitizeHtmlPromise = import("sanitize-html")
      .then((m) => (("default" in m ? (m as any).default : m) as SanitizeHtmlFn))
      .catch((err) => {
        sanitizeHtmlPromise = null; // allow a retry on the next call instead of caching the failure forever
        console.error("[sanitize] failed to load sanitize-html:", err?.message || err);
        throw Object.assign(new Error("Rich text sanitization is temporarily unavailable"), { status: 503 });
      });
  }
  return sanitizeHtmlPromise;
}

// Server-side sanitization for admin rich-text/embed input before storage.
export async function cleanRichText(html: string): Promise<string> {
  const sanitizeHtml = await loadSanitizeHtml();
  return sanitizeHtml(html || "", {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "figure", "figcaption", "s", "del"]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ["src", "alt", "width", "height"],
      a: ["href", "target", "rel"],
      // Code blocks keep their language (class="language-ts") so the site can highlight them.
      code: ["class"],
      pre: ["class", "spellcheck"],
    },
    allowedClasses: { code: [/^language-[\w-]+$/], pre: [/^language-[\w-]+$/] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
  });
}

// Embeds are restricted to iframes from https sources plus basic markup.
export async function cleanEmbed(html: string): Promise<string> {
  const sanitizeHtml = await loadSanitizeHtml();
  return sanitizeHtml(html || "", {
    allowedTags: ["iframe", "div", "p", "a"],
    allowedAttributes: {
      iframe: ["src", "width", "height", "frameborder", "allow", "allowfullscreen", "loading", "referrerpolicy", "style", "title"],
      a: ["href", "target", "rel"],
      div: ["style"],
    },
    allowedSchemes: ["https"],
  });
}
