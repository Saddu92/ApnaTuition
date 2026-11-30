"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import {
  subscribeLoading,
  getLoadingSnapshot,
} from "@/lib/loading-store";

import BookLoader from "./BookLoader";

export default function GlobalLoader() {
  const loading = useSyncExternalStore(
    subscribeLoading,
    getLoadingSnapshot,
    () => false
  );

  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!loading) {
      setVisible(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisible(true);
    }, 300);

    return () => clearTimeout(timer);
  }, [loading]);

  if (!loading || !visible) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center
      justify-center bg-white/75 backdrop-blur-sm"
    >
      <BookLoader
        fullScreen={false}
        message="Please wait..."
      />
    </div>
  );
}