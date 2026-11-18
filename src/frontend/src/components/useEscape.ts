import { useEffect } from "react";

/** Close a dialog with the Escape key (keyboard access; matches the "Keep it / Esc" branch in the delete flow). */
export function useEscape(onClose: () => void) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);
}
