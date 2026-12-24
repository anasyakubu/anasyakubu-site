/**
 * Field schema used by the admin form generator (BlockForm).
 *
 * Every section type (see ./sections.ts) declares its fields with these
 * helpers; the admin editor builds the form automatically, so adding a new
 * kind of section never needs a custom admin screen.
 */
export type FieldType = "text" | "textarea" | "richtext" | "image" | "number" | "boolean" | "link" | "icon" | "select" | "list" | "tags";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  hint?: string;
  options?: string[];               // select
  optionLabels?: Record<string, string>; // select: shown instead of the stored value
  fields?: FieldDef[];              // list item shape
  multiline?: boolean;              // text with "\n" line breaks (headlines)
  itemLabel?: string;               // list: which sub-field to show as the row title
}

export const f = {
  text: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "text", hint }),
  headline: (key: string, label: string, hint = "Use a new line to force a line break."): FieldDef => ({ key, label, type: "text", multiline: true, hint }),
  textarea: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "textarea", hint }),
  rich: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "richtext", hint }),
  image: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "image", hint }),
  link: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "link", hint }),
  icon: (key: string, label: string, hint = "Any lucide.dev icon name, e.g. code-xml, smartphone, cloud, sparkles, shield-check"): FieldDef => ({ key, label, type: "icon", hint }),
  bool: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "boolean", hint }),
  number: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "number", hint }),
  select: (key: string, label: string, options: string[], hint?: string, optionLabels?: Record<string, string>): FieldDef => ({ key, label, type: "select", options, hint, optionLabels }),
  tags: (key: string, label: string, hint?: string): FieldDef => ({ key, label, type: "tags", hint }),
  list: (key: string, label: string, fields: FieldDef[], itemLabel?: string, hint?: string): FieldDef => ({ key, label, type: "list", fields, itemLabel, hint }),
};

/** Deep-merge saved data over defaults (lists are replaced wholesale, not merged). */
export function mergeBlock<T extends Record<string, any>>(defaults: T, saved?: Record<string, any> | null): T {
  if (!saved) return defaults;
  const out: any = { ...defaults };
  for (const k of Object.keys(saved)) {
    const v = saved[k];
    if (v === undefined) continue;
    if (v && typeof v === "object" && !Array.isArray(v) && defaults[k] && typeof defaults[k] === "object" && !Array.isArray(defaults[k])) {
      out[k] = mergeBlock(defaults[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}
