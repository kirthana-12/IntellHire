import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function DatabaseTest() {
  const [message, setMessage] = useState("Testing database connection...");
  const [error, setError] = useState("");

  useEffect(() => {
    const testConnection = async () => {
      try {
        const { data, error } = await supabase
          .from("candidate")
          .select("candidate_id")
          .limit(1);

        if (error) {
          console.error("Supabase error:", error);
          setError(error.message);
          setMessage("");
          return;
        }

        console.log("Supabase connection successful:", data);

        setMessage("Database connection successful!");
        setError("");
      } catch (err: unknown) {
        console.error("Database connection failed:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Unknown database error"
        );

        setMessage("");
      }
    };

    void testConnection();
  }, []);

  return (
    <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0f172a] p-8 text-center">

        <h1 className="text-2xl font-bold mb-4">
          Supabase Database Test
        </h1>

        {message && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-emerald-400">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-red-400">
            {error}
          </div>
        )}

      </div>
    </div>
  );
}