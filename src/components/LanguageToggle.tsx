export type Language = "fr" | "en";

interface LanguageToggleProps {
  language: Language;
  onChange: (language: Language) => void;
}

export function LanguageToggle({ language, onChange }: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label="Langue / Language"
      className="inline-flex shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs font-medium"
    >
      <button
        type="button"
        onClick={() => onChange("fr")}
        aria-pressed={language === "fr"}
        className={`whitespace-nowrap rounded px-3 py-1.5 transition-[background-color,color,box-shadow] duration-150 ease-out ${
          language === "fr"
            ? "bg-[var(--accent)] text-white shadow-[var(--shadow-xs)]"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        Français
      </button>
      <button
        type="button"
        onClick={() => onChange("en")}
        aria-pressed={language === "en"}
        className={`whitespace-nowrap rounded px-3 py-1.5 transition-[background-color,color,box-shadow] duration-150 ease-out ${
          language === "en"
            ? "bg-[var(--accent)] text-white shadow-[var(--shadow-xs)]"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        English
      </button>
    </div>
  );
}
