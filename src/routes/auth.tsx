import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Owner Login — Poshnluxury Eyewear" },
      {
        name: "description",
        content: "Sign in to manage Poshnluxury Eyewear products, prices and stock availability.",
      },
      { property: "og:title", content: "Owner Login — Poshnluxury Eyewear" },
      { property: "og:description", content: "Manage Poshnluxury products, prices and stock." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + "/dashboard" },
      });
      setBusy(false);
      if (error) return setMessage(error.message);
      if (!data.session) return setMessage("Check your email to confirm your account, then sign in.");
      navigate({ to: "/dashboard" });
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return setMessage(error.message);
      navigate({ to: "/dashboard" });
    }
  };

  return (
    <div className="bg-ink text-sand font-body min-h-screen px-6 pt-16">
      <Link to="/" className="text-[12px] text-cream/50 hover:text-gold">
        ← Back to shop
      </Link>
      <h1 className="font-display text-4xl text-sand mt-6 mb-2">Owner login</h1>
      <p className="text-sm text-cream/60 mb-8">
        Manage frames, prices and stock. The first account created becomes the shop owner.
      </p>

      <form onSubmit={submit} className="space-y-3">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
        />
        <input
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full h-12 rounded-xl bg-cream/8 ring-1 ring-cream/15 px-4 text-sm text-sand placeholder:text-cream/30 focus:outline-none focus:ring-gold/60"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full h-12 rounded-xl bg-gold text-ink font-medium text-sm disabled:opacity-60"
        >
          {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create owner account"}
        </button>
      </form>

      {message && <p className="mt-4 text-[12px] text-gold">{message}</p>}

      <button
        onClick={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setMessage(null);
        }}
        className="mt-6 text-[12px] text-cream/50 hover:text-gold"
      >
        {mode === "signin" ? "No account yet? Create one" : "Already have an account? Sign in"}
      </button>
    </div>
  );
}
