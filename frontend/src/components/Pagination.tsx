interface Props {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pageCount, onChange }: Props) {
  return (
    <nav aria-label="Strony listy" className="flex items-center justify-between gap-3">
      <button
        type="button"
        className="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Poprzednia
      </button>
      <span className="text-sm">
        Strona {page} z {pageCount}
      </span>
      <button
        type="button"
        className="button"
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        Następna
      </button>
    </nav>
  );
}
