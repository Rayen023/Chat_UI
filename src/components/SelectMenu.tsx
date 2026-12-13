import { Check, ChevronDown, Search } from "lucide-react";
import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export interface SelectOption<T extends string | number | null> {
  value: T;
  label: string;
}

interface SelectMenuProps<T extends string | number | null> {
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  title?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyLabel?: string;
}

interface MenuCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

export function SelectMenu<T extends string | number | null>({
  options,
  value,
  onChange,
  ariaLabel,
  title,
  searchable = false,
  searchPlaceholder = "Filter…",
  emptyLabel = "No results",
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? options[0],
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    if (!searchable) return options;
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(normalized),
    );
  }, [options, query, searchable]);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const openUpward = spaceBelow < 200 && spaceAbove > spaceBelow;

    if (openUpward) {
      setCoords({
        left: rect.left,
        width: rect.width,
        bottom: window.innerHeight - rect.top + gap,
        maxHeight: Math.min(280, Math.max(140, spaceAbove)),
      });
    } else {
      setCoords({
        left: rect.left,
        width: rect.width,
        top: rect.bottom + gap,
        maxHeight: Math.min(280, Math.max(140, spaceBelow)),
      });
    }
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const selectedIdx = filteredOptions.findIndex((opt) => opt.value === value);
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);

    if (searchable && window.matchMedia("(pointer: fine)").matches) {
      requestAnimationFrame(() => searchRef.current?.focus());
    }

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, filteredOptions, value, searchable, updatePosition]);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  }, []);

  const selectOption = useCallback(
    (option: SelectOption<T>) => {
      onChange(option.value);
      setOpen(false);
      setQuery("");
      triggerRef.current?.focus();
    },
    [onChange],
  );

  const activeId =
    open && filteredOptions[activeIndex]
      ? `${listboxId}-${activeIndex}`
      : undefined;
  const positioned = coords !== null;
  useLayoutEffect(() => {
    if (activeId && positioned)
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId, positioned]);
  const handleKeyDown = (event: KeyboardEvent) => {
    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      setQuery("");
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredOptions[activeIndex];
      if (target) {
        selectOption(target);
      }
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={activeId}
        aria-label={ariaLabel}
        title={title}
        onClick={() => {
          setQuery("");
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        className="flex w-full items-center justify-between gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-left text-sm text-[var(--text-primary)] shadow-[var(--shadow-xs)] transition-[border-color,background-color,transform] duration-150 ease-out hover:border-[var(--accent-border)] active:scale-[0.99]"
      >
        <span className="tabular-nums truncate">{selectedOption?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-150 ease-out ${
            open ? "rotate-180 text-[var(--accent)]" : ""
          }`}
        />
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            onKeyDown={handleKeyDown}
            style={{
              position: "fixed",
              left: coords.left,
              width: coords.width,
              top: coords.top,
              bottom: coords.bottom,
              zIndex: 60,
            }}
            className="overflow-hidden rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)]"
          >
            {searchable && (
              <div className="border-b border-[var(--border-subtle)] p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    ref={searchRef}
                    name="filter"
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    aria-activedescendant={activeId}
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActiveIndex(0);
                    }}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-page)] py-1.5 pr-2.5 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            )}

            <ul
              id={listboxId}
              role="listbox"
              aria-label={ariaLabel}
              style={{ maxHeight: coords.maxHeight }}
              className="overflow-y-auto p-1"
            >
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-2 text-xs text-[var(--text-muted)]">
                  {emptyLabel}
                </li>
              ) : (
                filteredOptions.map((option, index) => {
                  const isSelected = option.value === value;
                  const isActive = index === activeIndex;
                  return (
                    <li
                      key={String(option.value)}
                      role="option"
                      id={`${listboxId}-${index}`}
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => selectOption(option)}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded px-2.5 py-1.5 text-sm transition-[background-color,color] duration-100 ease-out ${
                        isSelected
                          ? "bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                          : isActive
                            ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                            : "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                      }`}
                    >
                      <span className="tabular-nums truncate">
                        {option.label}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                      )}
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          triggerRef.current?.closest("dialog") ?? document.body,
        )}
    </>
  );
}
