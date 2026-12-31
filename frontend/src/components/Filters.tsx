import { CATEGORIES, PRIORITIES, STATUSES, type TicketQuery } from "../types";
import { EMPTY_QUERY } from "../useTickets";
import { SelectField, TextField, toOptions } from "./fields";

interface Props {
  query: TicketQuery;
  onChange: (query: TicketQuery) => void;
}

export function Filters({ query, onChange }: Props) {
  /** Każda zmiana filtra wraca na pierwszą stronę. */
  function change(filter: Partial<TicketQuery>) {
    onChange({ ...query, ...filter, page: 1 });
  }

  return (
    <search className="grid grid-cols-2 items-end gap-3 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
      <div className="col-span-2 lg:col-span-1">
        <TextField
          label="Szukaj w tytule i opisie"
          name="search"
          type="search"
          value={query.search}
          onChange={(search) => change({ search })}
        />
      </div>
      <SelectField
        label="Kategoria"
        name="category"
        value={query.category}
        options={[["", "wszystkie"], ["brak", "bez kategorii"], ...toOptions(CATEGORIES)]}
        onChange={(category) => change({ category })}
      />
      <SelectField
        label="Status"
        name="status"
        value={query.status}
        options={[["", "wszystkie"], ...toOptions(STATUSES)]}
        onChange={(status) => change({ status })}
      />
      <SelectField
        label="Priorytet"
        name="priority"
        value={query.priority}
        options={[["", "wszystkie"], ...toOptions(PRIORITIES)]}
        onChange={(priority) => change({ priority })}
      />
      <button type="button" className="button" onClick={() => onChange(EMPTY_QUERY)}>
        Wyczyść
      </button>
    </search>
  );
}
