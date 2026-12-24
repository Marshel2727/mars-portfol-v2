"use client";

import { type MouseEvent, type ReactNode, type RefObject, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

import { useAccessibleModal } from "@/hooks/useAccessibleModal";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export interface AccessibleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  role?: "dialog" | "alertdialog";
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  overlayClassName?: string;
  panelClassName?: string;
  closeOnBackdropClick?: boolean;
  closeDisabled?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  onBackdropClick?: () => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

export default function AccessibleDialog({
  isOpen,
  onClose,
  children,
  role = "dialog",
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  overlayClassName,
  panelClassName,
  closeOnBackdropClick = true,
  closeDisabled = false,
  initialFocusRef,
  onBackdropClick,
  onEscapeKeyDown,
  onKeyDown,
}: AccessibleDialogProps) {
  const isClient = useIsClient();
  const dialogRef = useRef<HTMLDivElement>(null);

  useAccessibleModal({
    isOpen: isOpen && isClient,
    onClose,
    containerRef: dialogRef,
    initialFocusRef,
    closeDisabled,
    onEscapeKeyDown,
    onKeyDown,
  });

  if (!isOpen || !isClient) return null;

  const handleOverlayClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (closeDisabled || !closeOnBackdropClick) return;
    if (onBackdropClick) {
      onBackdropClick();
    } else {
      onClose();
    }
  };

  return createPortal(
    <div
      ref={dialogRef}
      data-accessible-dialog-portal="true"
      tabIndex={-1}
      role={role}
      aria-modal="true"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      className={overlayClassName}
      onClick={handleOverlayClick}
    >
      {panelClassName ? (
        <div className={panelClassName} onClick={(event) => event.stopPropagation()}>
          {children}
        </div>
      ) : (
        children
      )}
    </div>,
    document.body,
  );
}
