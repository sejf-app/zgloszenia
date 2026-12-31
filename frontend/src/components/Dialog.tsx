import { type ReactNode, useId, useLayoutEffect, useRef } from "react";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Okno na wbudowanym elemencie dialog: przeglądarka sama pilnuje fokusu i klawisza Esc. */
export function Dialog({ title, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Layout, bo close() musi zadziałać przed usunięciem okna ze strony:
  // tylko wtedy fokus wraca na przycisk, który je otworzył.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="panel ml-auto h-dvh max-h-none w-full max-w-xl overflow-y-auto bg-white p-5 text-slate-900 backdrop:bg-slate-900/40 sm:p-8"
      onCancel={(event) => {
        // Esc: okno zamyka React, a nie przeglądarka.
        event.preventDefault();
        onClose();
      }}
    >
      <div className="mb-6 flex items-start justify-between gap-4">
        {/* tabIndex sprawia, że po otwarciu fokus trafia na tytuł okna. */}
        <h2 id={titleId} tabIndex={-1} className="text-2xl leading-snug font-bold outline-none">
          {title}
        </h2>
        <button type="button" className="button" onClick={onClose}>
          Zamknij
        </button>
      </div>
      {children}
    </dialog>
  );
}
