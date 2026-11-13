"use client";

import { MagnifyingGlass, Plus } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { TextField } from "@/components/ui/Field";
import { CATEGORY_LABELS } from "@/lib/categories";
import { CATEGORIES, type Category, type ID } from "@/lib/types";
import { ensureProduct } from "@/store/actions";
import { useAppState } from "@/store/hooks";

type ProductPickerProps = {
  onSelect: (productId: ID) => void;
  /** Products already chosen; hidden from results */
  excludeIds?: ID[];
  autoFocus?: boolean;
};

/** Search the catalog, or create a new product when nothing matches. */
export function ProductPicker({ onSelect, excludeIds = [], autoFocus }: ProductPickerProps) {
  const { products } = useAppState();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [unit, setUnit] = useState("");
  const [category, setCategory] = useState<Category>("others");

  const q = query.trim().toLowerCase();
  const results = useMemo(
    () =>
      products
        .filter((p) => !excludeIds.includes(p.id))
        .filter((p) => !q || p.name.toLowerCase().includes(q))
        .slice(0, q ? 8 : 6),
    [products, excludeIds, q],
  );
  const exactMatch = products.some((p) => p.name.toLowerCase() === q);

  const select = (id: ID) => {
    onSelect(id);
    setQuery("");
    setCreating(false);
    setUnit("");
  };

  const create = () => {
    if (!q || !unit.trim()) return;
    select(ensureProduct({ name: query, unit, category }));
  };

  return (
    <div className="flex flex-col gap-3">
      <TextField
        label="Search items"
        hideLabel
        placeholder="Search or add an item…"
        leading={<MagnifyingGlass size={18} />}
        value={query}
        autoFocus={autoFocus}
        autoComplete="off"
        onChange={(e) => {
          setQuery(e.target.value);
          setCreating(false);
        }}
      />

      {results.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Matching items">
          {results.map((product) => (
            <li key={product.id}>
              <Chip className="bg-subtle" onClick={() => select(product.id)}>
                <Plus size={12} weight="bold" />
                {product.name}
                <span className="text-muted">{product.unit}</span>
              </Chip>
            </li>
          ))}
        </ul>
      )}

      {q && !exactMatch && !creating && (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-left text-sm font-semibold text-primary-strong"
        >
          <Plus size={16} weight="bold" />
          Add “{query.trim()}” as a new item
        </button>
      )}

      {creating && (
        <div className="flex flex-col gap-3 rounded-2xl bg-subtle/60 p-3">
          <TextField
            label={`Size or unit for ${query.trim()}`}
            placeholder="e.g. 1kg, bag, crate"
            value={unit}
            autoFocus
            onChange={(e) => setUnit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                create();
              }
            }}
          />
          <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                role="radio"
                aria-checked={category === c}
                selected={category === c}
                onClick={() => setCategory(c)}
              >
                {CATEGORY_LABELS[c]}
              </Chip>
            ))}
          </div>
          <Button onClick={create} disabled={!unit.trim()}>
            Add item
          </Button>
        </div>
      )}
    </div>
  );
}
