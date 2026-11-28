"use client";

import type { PackageItineraryDay } from "@/types";

export type ItineraryEditorProps = {
  days: PackageItineraryDay[];
  onChange: (days: PackageItineraryDay[]) => void;
  labels: {
    addDay: string;
    removeDay: string;
    dayLabel: string;
    titlePlaceholder: string;
    descPlaceholder: string;
    empty: string;
    moveUp: string;
    moveDown: string;
  };
};

function normalizeDays(items: PackageItineraryDay[]): PackageItineraryDay[] {
  return items.map((item, idx) => ({ ...item, day: idx + 1 }));
}

export function ItineraryEditor({ days, onChange, labels }: ItineraryEditorProps) {
  const handleAdd = () => {
    onChange([...days, { day: days.length + 1, title: "", description: "" }]);
  };

  const handleRemove = (index: number) => {
    onChange(normalizeDays(days.filter((_, i) => i !== index)));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= days.length) return;
    const next = [...days];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(normalizeDays(next));
  };

  const handleFieldChange = (index: number, field: "title" | "description", value: string) => {
    const next = days.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {days.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-bg px-4 py-4 text-sm text-muted-foreground">
          {labels.empty}
        </p>
      ) : (
        <div className="space-y-3">
          {days.map((item, index) => (
            <div key={index} className="space-y-2.5 rounded-xl border border-border bg-bg p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  {labels.dayLabel.replace("{day}", String(index + 1))}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    className="rounded-md border border-border px-2 py-1 text-xs font-medium text-fg transition-colors hover:bg-surface disabled:opacity-40"
                  >
                    {labels.moveUp}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === days.length - 1}
                    className="rounded-md border border-border px-2 py-1 text-xs font-medium text-fg transition-colors hover:bg-surface disabled:opacity-40"
                  >
                    {labels.moveDown}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(index)}
                    className="rounded-md border border-destructive/30 px-2 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive-subtle"
                  >
                    {labels.removeDay}
                  </button>
                </div>
              </div>

              <input
                type="text"
                maxLength={160}
                value={item.title}
                onChange={(e) => handleFieldChange(index, "title", e.target.value)}
                placeholder={labels.titlePlaceholder}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
              />
              <textarea
                rows={2}
                maxLength={1500}
                value={item.description}
                onChange={(e) => handleFieldChange(index, "description", e.target.value)}
                placeholder={labels.descPlaceholder}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-fg placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-subtle"
              />
            </div>
          ))}
        </div>
      )}

      {days.length < 30 && (
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center rounded-lg border border-primary/40 bg-primary-subtle px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
        >
          + {labels.addDay}
        </button>
      )}
    </div>
  );
}
