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
      className="m-auto w-[calc(100%-1rem)] max-w-2xl rounded bg-white p-4 text-zinc-900 backdrop:bg-black/50 sm:p-6"
      onCancel={(event) => {
        // Esc: okno zamyka React, a nie przeglądarka.
        event.preventDefault();
        onClose();
      }}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        {/* tabIndex sprawia, że po otwarciu fokus trafia na tytuł okna. */}
        <h2 id={titleId} tabIndex={-1} className="text-xl font-semibold outline-none">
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
