"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  variant?: "sheet" | "dialog";
  children: ReactNode;
};

/**
 * Accessible modal / bottom-sheet primitive:
 * - Closes on Escape or backdrop click.
 * - Traps Tab focus within the dialog.
 * - Restores focus to the triggering element on close.
 * - Safe-area inset padding on Android mobile viewports.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  variant = "sheet",
  children,
}: ModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus first interactive element inside dialog.
    const focusTimer = window.setTimeout(() => {
      const root = containerRef.current;
      if (!root) return;
      const firstFocusable = root.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const root = containerRef.current;
        if (!root) return;
        const focusables = Array.from(
          root.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`backdrop ${variant === "dialog" ? "backdrop-center" : ""}`}
      onClick={onClose}
    >
      <section
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-dialog-title"
        aria-describedby={description ? "modal-dialog-desc" : undefined}
        onClick={(e) => e.stopPropagation()}
        className={variant === "sheet" ? "add-sheet" : "dialog-panel"}
      >
        {variant === "sheet" ? <div className="sheet-grab" aria-hidden="true" /> : null}
        <div className="sheet-head">
          <div>
            <h2 id="modal-dialog-title" className="section-title">
              {title}
            </h2>
            {description ? (
              <p id="modal-dialog-desc" className="section-sub">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  );
}
