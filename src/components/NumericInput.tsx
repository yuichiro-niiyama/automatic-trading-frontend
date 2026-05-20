"use client";

import { useState } from "react";
import {
  formatDecimalDisplay,
  formatIntegerDisplay,
  isDecimalInput,
  isIntegerInput,
  parseDecimalInput,
  parseIntegerInput,
} from "@/lib/numeric";

type NumericInputProps = {
  value: number;
  onChange: (value: number) => void;
  /** true のとき整数のみ（期間・件数など） */
  integer?: boolean;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
};

const DEFAULT_CLASS =
  "mt-1 w-full bg-gray-800 rounded px-3 py-2 text-sm text-white";

export default function NumericInput({
  value,
  onChange,
  integer = false,
  className = DEFAULT_CLASS,
  placeholder,
  disabled,
}: NumericInputProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const display = (n: number) =>
    integer ? formatIntegerDisplay(n) : formatDecimalDisplay(n);

  const text = draft ?? display(value);

  const commit = (raw: string) => {
    const next = integer ? parseIntegerInput(raw, value) : parseDecimalInput(raw, value);
    onChange(next);
  };

  return (
    <input
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      autoComplete="off"
      spellCheck={false}
      className={className}
      placeholder={placeholder}
      disabled={disabled}
      value={text}
      onFocus={() => setDraft(display(value))}
      onBlur={() => {
        if (draft !== null) commit(draft);
        setDraft(null);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (integer ? isIntegerInput(raw) : isDecimalInput(raw)) {
          setDraft(raw);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
