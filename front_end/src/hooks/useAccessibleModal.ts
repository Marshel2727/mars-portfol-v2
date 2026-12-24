"use client";

import { type RefObject, useEffect, useRef } from "react";

export interface UseAccessibleModalOptions {
  isOpen: boolean;
  onClose: () => void;
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  closeDisabled?: boolean;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const IGNORED_BODY_TAGS = new Set(["SCRIPT", "STYLE", "LINK", "NOSCRIPT", "TEMPLATE"]);

interface InertState {
  count: number;
  prevInert: boolean;
  prevAriaHidden: string | null;
}

const inertStateMap = new WeakMap<HTMLElement, InertState>();
let scrollLockCount = 0;
let savedBodyOverflow = "";

function isElementVisibleAndFocusable(element: HTMLElement): boolean {
  if (element.hasAttribute("disabled")) return false;
  if (element.getAttribute("aria-hidden") === "true") return false;
  if (element.closest("[hidden], [inert]")) return false;

  const style = window.getComputedStyle(element);
  if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") {
    return false;
  }

  return element.getClientRects().length > 0;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    isElementVisibleAndFocusable,
  );
}

function lockBodyScroll(): () => void {
  if (scrollLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
  scrollLockCount += 1;

  return () => {
    scrollLockCount = Math.max(0, scrollLockCount - 1);
    if (scrollLockCount === 0) {
      document.body.style.overflow = savedBodyOverflow;
    }
  };
}

function inertBackgroundSiblings(activeRoot: HTMLElement | null): () => void {
  const modified: HTMLElement[] = [];

  for (const child of Array.from(document.body.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (IGNORED_BODY_TAGS.has(child.tagName)) continue;
    if (activeRoot && (child === activeRoot || child.contains(activeRoot))) continue;
    if (child.dataset.toastContainer === "true" || child.classList.contains("toast-container")) {
      continue;
    }

    const existing = inertStateMap.get(child);
    if (existing) {
      existing.count += 1;
    } else {
      inertStateMap.set(child, {
        count: 1,
        prevInert: child.inert,
        prevAriaHidden: child.getAttribute("aria-hidden"),
      });
    }

    child.inert = true;
    child.setAttribute("aria-hidden", "true");
    modified.push(child);
  }

  return () => {
    for (const element of modified) {
      const state = inertStateMap.get(element);
      if (!state) continue;

      state.count -= 1;
      if (state.count <= 0) {
        element.inert = state.prevInert;
        if (state.prevAriaHidden === null) {
          element.removeAttribute("aria-hidden");
        } else {
          element.setAttribute("aria-hidden", state.prevAriaHidden);
        }
        inertStateMap.delete(element);
      }
    }
  };
}

export function useAccessibleModal({
  isOpen,
  onClose,
  containerRef,
  initialFocusRef,
  closeDisabled = false,
  onEscapeKeyDown,
  onKeyDown,
}: UseAccessibleModalOptions): void {
  const onCloseRef = useRef(onClose);
  const onEscapeKeyDownRef = useRef(onEscapeKeyDown);
  const onKeyDownRef = useRef(onKeyDown);
  const closeDisabledRef = useRef(closeDisabled);

  useEffect(() => {
    onCloseRef.current = onClose;
    onEscapeKeyDownRef.current = onEscapeKeyDown;
    onKeyDownRef.current = onKeyDown;
    closeDisabledRef.current = closeDisabled;
  });

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = containerRef.current;

    const unlockScroll = lockBodyScroll();
    const restoreBackground = inertBackgroundSiblings(container);

    if (container) {
      const preferredTarget = initialFocusRef?.current;
      if (
        preferredTarget &&
        container.contains(preferredTarget) &&
        isElementVisibleAndFocusable(preferredTarget)
      ) {
        preferredTarget.focus();
      } else {
        const focusable = getFocusableElements(container);
        (focusable[0] || container).focus();
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (closeDisabledRef.current) return;
        onEscapeKeyDownRef.current?.(event);
        if (!event.defaultPrevented) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key === "Tab") {
        const dialog = containerRef.current;
        if (!dialog) return;

        const elements = getFocusableElements(dialog);
        if (elements.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }

        const first = elements[0];
        const last = elements[elements.length - 1];
        const active = document.activeElement;

        if (elements.length === 1) {
          event.preventDefault();
          first.focus();
          return;
        }

        if (event.shiftKey) {
          if (active === first || active === dialog || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
        return;
      }

      onKeyDownRef.current?.(event);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      unlockScroll();
      restoreBackground();
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [isOpen, containerRef, initialFocusRef]);
}
