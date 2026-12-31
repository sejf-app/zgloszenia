import { useState } from "react";

import { ContactForm } from "./ContactForm";
import { Cupboard } from "./Cupboard";

/** Strona dla klientów sklepu: wysyłają tu zgłoszenie i niczego poza nim nie widzą. */
export function ContactPage() {
  const [sentId, setSentId] = useState<number | null>(null);

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[5fr_7fr]">
      <header className="flex flex-col overflow-hidden bg-emerald-950 px-5 pt-6 text-white sm:px-10 lg:sticky lg:top-0 lg:h-dvh lg:pt-10">
        <p className="text-xl font-bold text-amber-300">Sklep Kredens</p>
        <h1 className="mt-8 max-w-md text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl lg:mt-14">
          Coś poszło nie tak?
          <br />
          Napisz.
        </h1>
        <p className="mt-4 max-w-sm pb-8 text-lg text-emerald-100">
          Zepsuty towar, zgubiona paczka, pytanie albo pomysł. Jeden formularz na wszystko.
        </p>
        <Cupboard />
      </header>

      <main className="px-5 py-10 sm:px-10 lg:flex lg:items-center lg:py-14 xl:px-20">
        <div className="w-full max-w-xl">
          {sentId === null ? (
            <ContactForm onSent={setSentId} />
          ) : (
            <Confirmation id={sentId} onAgain={() => setSentId(null)} />
          )}
          <p className="mt-10 text-sm text-slate-600">
            Sklep Kredens jest zmyślony, a strona służy do pokazania projektu.
          </p>
        </div>
      </main>
    </div>
  );
}

function Confirmation({ id, onAgain }: { id: number; onAgain: () => void }) {
  return (
    <div role="status">
      <h2 className="text-3xl font-bold tracking-tight">Mamy Twoje zgłoszenie</h2>
      <p className="mt-6 text-lg">Zapisz jego numer:</p>
      <p className="mt-1 text-6xl font-bold text-emerald-800">{id}</p>
      <button type="button" className="button mt-10" onClick={onAgain}>
        Wyślij kolejne zgłoszenie
      </button>
    </div>
  );
}
