import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Btn } from "./fields";

export function Modal({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (open) { document.addEventListener("keydown", onKey); document.body.style.overflow = "hidden"; }
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  // Rendered into <body> so sticky/fixed parents (editor sidebars, toolbars) can never cover it.
  return createPortal(
    <div className="fixed inset-0 z-[80] flex animate-fade items-start justify-center overflow-y-auto bg-black/40 p-3 backdrop-blur-[2px] sm:p-8 sm:pt-[8vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? "max-w-5xl" : "max-w-2xl"} animate-pop rounded-[24px] bg-surface shadow-lift`}>
        <div className="flex items-center justify-between gap-4 px-6 pb-2 pt-5">
          <h2 className="font-heading text-[22px] tracking-[-.03em] text-ink">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-muted hover:bg-ink/5 hover:text-ink"><X size={18} /></button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-6 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-ink/[.07] px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDelete({ open, onClose, onConfirm, what }: { open: boolean; onClose: () => void; onConfirm: () => void; what: string }) {
  return (
    <Modal open={open} onClose={onClose} title={`Delete ${what}?`} footer={<><Btn variant="ghost" onClick={onClose}>Keep it</Btn><Btn variant="danger" onClick={() => { onConfirm(); onClose(); }}>Delete {what}</Btn></>}>
      <p className="text-[15px] text-muted">This permanently removes the {what}. This can't be undone.</p>
    </Modal>
  );
}
