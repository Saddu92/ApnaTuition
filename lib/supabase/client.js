import { createBrowserClient } from "@supabase/ssr";
import { trackedFetch } from "@/lib/loading-store";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      global: {
        fetch: trackedFetch,
      },
    }
  );
}