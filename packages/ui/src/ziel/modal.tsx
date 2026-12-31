import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { XIcon, type IconComponent } from './icons';

export function Modal({
  open,
  onClose,
  icon: Icon,
  eyebrow,
  title,
  description,
  footer,
  width = 720,
  dismissible = true,
  children,
}: {
  open: boolean;
  onClose: () => void;
  icon?: IconComponent;
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
  /** When false, Escape and backdrop clicks are ignored (e.g. while submitting). */
  dismissible?: boolean;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const dismissibleRef = useRef(dismissible);
  dismissibleRef.current = dismissible;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector<HTMLElement>('input, select, textarea')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissibleRef.current) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="pa-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && dismissible) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="pa-modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth: width }}
      >
        <header className="pa-modal-head pa-grid-texture">
          {Icon && (
            <span className="pa-modal-icon">
              <Icon size={20} />
            </span>
          )}
          <div style={{ minWidth: 0, flex: 1 }}>
            {eyebrow && <p className="pa-modal-eyebrow">{eyebrow}</p>}
            <h2>{title}</h2>
            {description && <p className="pa-modal-desc">{description}</p>}
          </div>
          <button type="button" className="pa-modal-close" aria-label="Close" onClick={onClose} disabled={!dismissible}>
            <XIcon size={18} />
          </button>
        </header>
        <div className="pa-modal-body">{children}</div>
        {footer && <footer className="pa-modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function FormSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: IconComponent;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="pa-form-section">
      <div className="pa-form-section-head">
        <span className="pa-icon-tile">
          <Icon />
        </span>
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}
