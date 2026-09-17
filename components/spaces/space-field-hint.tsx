import { spaceSchema } from "@/lib/validators";

type Field = "name" | "description";

// Count exactly what the server validates, excluding surrounding whitespace.
export function validSpaceText(name: string, description: string) {
  return (
    spaceSchema.shape.name.safeParse(name).success &&
    spaceSchema.shape.description.safeParse(description).success
  );
}

export function SpaceFieldHint({
  field,
  value,
}: {
  field: Field;
  value: string;
}) {
  const rule = spaceSchema.shape[field];
  const min = rule.minLength ?? 0;
  const max = rule.maxLength ?? 0;
  const length = value.trim().length;
  const remaining = min - length;
  const excess = length - max;
  const message =
    length === 0
      ? "At least " + min + " characters"
      : remaining > 0
        ? "Add " + remaining + " more character" + (remaining === 1 ? "" : "s")
        : excess > 0
          ? "Remove " + excess + " character" + (excess === 1 ? "" : "s")
          : "";
  return (
    <span
      id={"space-" + field + "-hint"}
      className="mt-1.5 flex justify-between gap-2 text-xs font-normal text-muted-foreground"
    >
      <span
        aria-live="polite"
        className={length > 0 && message ? "text-destructive" : undefined}
      >
        {message}
      </span>
      <span className="tabular-nums">
        {length} / {max}
      </span>
    </span>
  );
}
