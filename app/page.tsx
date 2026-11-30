"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    async function checkConnection() {
      try {
        const supabase = createClient();

        const { error } = await supabase
          .from("students")
          .select("id")
          .limit(1);

        if (error && error.code === "42P01") {
          setStatus(
            "Supabase connected! The students table is not created yet."
          );
        } else if (error) {
          setStatus(`Supabase responded: ${error.message}`);
        } else {
          setStatus("Supabase connected successfully!");
        }
      } catch {
        setStatus("Connection failed. Check your environment variables.");
      }
    }

    checkConnection();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="max-w-lg rounded-2xl bg-white p-8 text-center shadow">
        <h1 className="text-2xl font-bold text-gray-900">
          Tuition Manager
        </h1>

        <p role="status" className="mt-4 text-gray-600">{status}</p>
      </div>
    </main>
  );
}
