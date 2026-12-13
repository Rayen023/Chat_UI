import { COMMON_UI_COPY } from "../copy";
import { showDialog } from "./showDialog";
import { Menu, X } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

interface AppShellProps {
  brandTitle: string;
  logoSrc?: string;
  openMenuLabel: string;
  closeMenuLabel: string;
  storageKey?: string;
  sidebarContent: (closeMobile: () => void) => ReactNode;
  sidebarFooter?: ReactNode;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

const DEFAULT_WIDTH = 304;
const MIN_WIDTH = 240;
const MAX_WIDTH = 480;

function clampWidth(value: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, value));
}

export function AppShell({
  brandTitle,
  logoSrc,
  openMenuLabel,
  closeMenuLabel,
  storageKey = "chatui.sidebarWidth",
  sidebarContent,
  sidebarFooter,
  headerLeft,
  headerRight,
  footer,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const french = openMenuLabel === COMMON_UI_COPY.fr.openMenu;
  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    const close = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [mobileOpen]);
  const [width, setWidth] = useState<number>(DEFAULT_WIDTH);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; startWidth: number } | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed)) {
          setWidth(clampWidth(parsed));
        }
      }
    } catch {
      // Ignore storage errors.
    }
  }, [storageKey]);

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragStartRef.current) return;
      const delta = event.clientX - dragStartRef.current.x;
      setWidth(clampWidth(dragStartRef.current.startWidth + delta));
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      dragStartRef.current = null;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    document.body.style.userSelect = "none";
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDragging]);

  useEffect(() => {
    if (isDragging) return;
    try {
      window.localStorage.setItem(storageKey, String(width));
    } catch {
      // Ignore storage errors.
    }
  }, [width, isDragging, storageKey]);

  const handleResizeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setWidth((prev) => clampWidth(prev - 16));
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      setWidth((prev) => clampWidth(prev + 16));
    } else if (event.key === "Home") {
      event.preventDefault();
      setWidth(DEFAULT_WIDTH);
    }
  };

  const renderSidebarBody = (closeMobile: () => void) => (
    <div className="flex h-full flex-col justify-between gap-5 overflow-x-hidden overflow-y-auto overscroll-contain p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {logoSrc && (
              <img
                src={logoSrc}
                width={32}
                height={32}
                alt=""
                className="h-8 w-8 shrink-0 object-contain"
              />
            )}
            <span
              translate="no"
              className="truncate text-base font-bold tracking-tight text-[var(--text-primary)]"
            >
              {brandTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={closeMobile}
            aria-label={closeMenuLabel}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition-[background-color,color] duration-150 ease-out hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sidebarContent(closeMobile)}
      </div>

      {sidebarFooter && (
        <div className="text-[0.72rem] leading-relaxed text-[var(--text-muted)]">
          {sidebarFooter}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--bg-page)]">
      <a
        href="#chat-main"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3"
      >
        {french ? "Aller au contenu" : "Skip to main content"}
      </a>
      <aside
        style={{ width }}
        className="relative hidden shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-subtle)] lg:block"
      >
        {renderSidebarBody(() => {})}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={french ? "Largeur du panneau latéral" : "Sidebar width"}
          aria-valuenow={width}
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={MAX_WIDTH}
          tabIndex={0}
          onKeyDown={handleResizeKeyDown}
          onDoubleClick={() => setWidth(DEFAULT_WIDTH)}
          onPointerDown={(event) => {
            event.preventDefault();
            dragStartRef.current = { x: event.clientX, startWidth: width };
            setIsDragging(true);
          }}
          style={{ cursor: "col-resize" }}
          className={`group absolute top-0 right-0 z-20 flex h-full w-2 translate-x-1/2 items-center justify-center focus-visible:outline-none ${
            isDragging ? "bg-[var(--accent-soft)]" : ""
          }`}
        >
          <span
            className={`h-10 w-1 rounded-full transition-colors duration-150 ease-out ${
              isDragging
                ? "h-16 bg-[var(--accent)]"
                : "bg-transparent group-hover:bg-[var(--accent-border)] group-focus-visible:bg-[var(--accent)]"
            }`}
          />
        </div>
      </aside>

      {mobileOpen && (
        <dialog
          ref={showDialog}
          onCancel={() => setMobileOpen(false)}
          aria-label={brandTitle}
          className="chat-dialog chat-mobile-sidebar fixed inset-0 flex bg-transparent lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-[#1f1b18]/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] border-r border-[var(--border-subtle)] bg-[var(--bg-subtle)] shadow-[var(--shadow-md)]">
            {renderSidebarBody(() => setMobileOpen(false))}
          </aside>
        </dialog>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap [reading-flow:flex-visual] items-center justify-between gap-x-2 gap-y-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 py-2.5 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={openMenuLabel}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded text-[var(--text-secondary)] transition-[background-color,color] duration-150 ease-out hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            {logoSrc && (
              <img
                src={logoSrc}
                width={32}
                height={32}
                alt=""
                className="hidden h-6 w-6 shrink-0 object-contain sm:block"
              />
            )}
            <span
              translate="no"
              className="truncate text-sm font-semibold text-[var(--text-primary)]"
            >
              {brandTitle}
            </span>
          </div>

          {headerLeft && (
            <div className="order-3 w-full md:order-none md:w-auto lg:order-1">
              {headerLeft}
            </div>
          )}

          {headerRight && (
            <div className="order-2 ml-auto flex shrink-0 items-center gap-2 lg:order-2">
              {headerRight}
            </div>
          )}
        </header>

        {children}

        {footer && (
          <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
}
