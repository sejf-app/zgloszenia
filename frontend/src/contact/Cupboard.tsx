/** Rysunek: kredens z rzeczami ze sklepu. Filiżanka jest pęknięta, bo po to jest ta strona. */
export function Cupboard() {
  return (
    <svg
      viewBox="0 0 480 300"
      className="mt-auto hidden w-full max-w-lg self-center lg:block"
      aria-hidden="true"
    >
      <path d="M20 300V24h440v276" fill="#065f46" />
      <path d="M36 40h408v112H36zM36 168h408v132H36z" fill="#043b2e" />
      <path d="M8 12h464v16H8z" fill="#fcd34d" />

      <circle cx="92" cy="106" r="44" fill="#ecfdf5" />
      <circle cx="92" cy="106" r="28" fill="none" stroke="#38bdf8" strokeWidth="5" />
      <circle cx="154" cy="116" r="34" fill="#fda4af" />
      <circle cx="154" cy="116" r="20" fill="none" stroke="#fff1f2" strokeWidth="4" />

      <path d="M232 84h64l-8 52a18 18 0 0 1-18 16h-12a18 18 0 0 1-18-16z" fill="#fcd34d" />
      <path d="M295 96h10a14 14 0 0 1 0 28h-14" fill="none" stroke="#fcd34d" strokeWidth="8" />
      <path d="m262 82 9 18-12 13 10 20" fill="none" stroke="#043b2e" strokeWidth="5" />

      <path d="M352 152V96h48v56z" fill="#bae6fd" />
      <path d="M346 84h60v14h-60z" fill="#fb7185" />

      <path d="M70 300v-62a34 34 0 0 1 34-34h28a34 34 0 0 1 34 34v62z" fill="#fb7185" />
      <path d="M92 204a26 26 0 0 1 52 0" fill="none" stroke="#ecfdf5" strokeWidth="8" />
      <path d="m72 252-18-30h-8" fill="none" stroke="#fb7185" strokeWidth="12" />

      <path d="M226 300v-46h-28l26-62h52l26 62h-28v46z" fill="#fcd34d" />
      <path d="M244 254h12v46h-12z" fill="#ecfdf5" />

      <path d="M340 300v-92h72v92z" fill="#38bdf8" />
      <circle cx="376" cy="256" r="24" fill="#ecfdf5" />
      <circle cx="376" cy="256" r="14" fill="#043b2e" />
      <path d="M352 218h14v6h-14z" fill="#ecfdf5" />
    </svg>
  );
}
