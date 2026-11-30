"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import Toast from "./Toast";

const ToastContext = createContext(null);

export default function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const nextId = useRef(0);

  const notify = useCallback((message, failed = false) => {
    setToast({ id: ++nextId.current, message, failed });
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <Toast toast={toast} setToast={setToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function useFeedbackState(failed = false) {
  const notify = useToast();
  const [error, setError] = useState("");
  const reportError = useCallback((message) => {
    setError(message);
    if (message) notify(message, failed);
  }, [failed, notify]);

  return [error, reportError];
}
