import { useEffect, useRef, useState } from "react";

/**
 * Text that saves itself: shortly after typing stops, when the field loses focus, and when
 * its panel closes. Returns the draft, a change handler and a way to save straight away.
 */
export function useDraft(value: string, commit: (value: string) => void) {
  const [draft, setDraft] = useState(value);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const save = useRef(commit);
  useEffect(() => { save.current = commit; });

  const [flush] = useState(() => () => {
    clearTimeout(timer.current);
    const next = pending.current;
    pending.current = null;
    if (next !== null) save.current(next);
  });
  useEffect(() => flush, [flush]);

  const change = (next: string) => {
    setDraft(next);
    pending.current = next;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 800);
  };
  /** Shows a value without saving it, dropping anything unsaved. */
  const reset = (next: string) => {
    clearTimeout(timer.current);
    pending.current = null;
    setDraft(next);
  };
  return { draft, change, flush, reset };
}
