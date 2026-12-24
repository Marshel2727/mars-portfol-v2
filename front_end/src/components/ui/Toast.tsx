"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  isVisible: boolean;
  onClose: () => void;
  durationMs?: number;
}

export default function Toast({
  message,
  type = "success",
  isVisible,
  onClose,
  durationMs = 4000,
}: ToastProps) {
  const isClient = useIsClient();

  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(() => {
      onClose();
    }, durationMs);
    return () => clearTimeout(timer);
  }, [isVisible, durationMs, onClose]);

  if (!isVisible || !isClient) return null;

  return createPortal(
    <div
      data-toast-container="true"
      className={`toast-container toast-container--${type}`}
      role="status"
      aria-live="polite"
    >
      <div className="toast-icon">
        {type === "success" && "✓"}
        {type === "error" && "✕"}
        {type === "info" && "ℹ"}
      </div>
      <span className="toast-message">{message}</span>
      <button type="button" className="toast-close" onClick={onClose} aria-label="Tutup notifikasi">
        ×
      </button>
    </div>,
    document.body,
  );
}
