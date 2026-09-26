import { Monitor, Moon, Sun } from "lucide-react";
import { useMode, type Mode } from "../../lib/mode";
import { cx } from "../../lib/utils";

const OPTIONS: [Mode, typeof Sun, string][] = [["light", Sun, "Light"], ["system", Monitor, "System"], ["dark", Moon, "Dark"]];

/** Light · System · Dark segmented switch. */
export function ThemeToggle({ className, labels }: { className?: string; labels?: boolean }) {
  const { mode, setMode, resolved } = useMode();
  return (
    <div role="radiogroup" aria-label="Colour theme" className={cx("inline-flex items-center rounded-full border-2 border-ink bg-surface p-0.5", className)}>
      {OPTIONS.map(([m, Icon, label]) => (
        <button key={m} type="button" role="radio" aria-checked={mode === m} title={m === "system" ? `${label} (${resolved})` : label} onClick={() => setMode(m)}
          className={cx("flex h-7 items-center gap-1.5 rounded-full px-2 text-xs font-semibold transition-colors", mode === m ? "bg-ink text-paper" : "text-muted hover:text-ink")}>
          <Icon size={14} strokeWidth={2.2} />{labels && <span>{label}</span>}
        </button>
      ))}
    </div>
  );
}
