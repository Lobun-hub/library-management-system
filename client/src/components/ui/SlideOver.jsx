import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from './Button.jsx';

export function SlideOver({
  open,
  onClose,
  title,
  description,
  children,
  className,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className="fixed inset-0 m-0 h-dvh w-full max-h-none max-w-none bg-transparent p-0 text-foreground backdrop:bg-slate-950/40"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onClose={onClose}
    >
      <div className="flex h-full justify-end">
        <section
          className={`relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card shadow-2xl ${className ?? ''}`}
        >
          <header className="flex items-start justify-between gap-6 border-b border-border p-5 sm:p-6">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-semibold tracking-tight">
                {title}
              </h2>
              {description && (
                <p
                  id={descriptionId}
                  className="mt-1 text-sm text-muted-foreground"
                >
                  {description}
                </p>
              )}
            </div>
            <Button
              aria-label="Close panel"
              className="text-muted-foreground"
              onClick={onClose}
              size="icon"
              variant="ghost"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </header>
          <div className="flex-1 p-5 sm:p-6">{children}</div>
        </section>
      </div>
    </dialog>
  );
}
