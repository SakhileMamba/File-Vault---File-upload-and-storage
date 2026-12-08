import { useState } from "react";
import { supabase } from "./supabase.js";
import { getFriendlyError } from "./fileUtils.js";

export default function AuthPanel() {
  const [mode, setMode] = useState("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isCreatingAccount = mode === "create-account";

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage("");

    try {
      if (isCreatingAccount) {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setErrorMessage(getFriendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  function chooseMode(nextMode) {
    setMode(nextMode);
    setErrorMessage("");
  }

  return (
    <main className="page-shell auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand-mark" aria-hidden="true">FV</div>
        <h1 id="auth-title">{isCreatingAccount ? "Create your account" : "Welcome back"}</h1>
        <p className="muted auth-intro">
          {isCreatingAccount
            ? "Make an account to start keeping your files in one place."
            : "Sign in to see the files you have saved."}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete={isCreatingAccount ? "new-password" : "current-password"}
            placeholder="At least 6 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />

          {errorMessage && <p className="inline-error" role="alert">{errorMessage}</p>}

          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            {busy ? "Please wait…" : isCreatingAccount ? "Create account" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch muted">
          {isCreatingAccount ? "Already have an account?" : "New to File Vault?"}{" "}
          <button
            className="text-button"
            type="button"
            onClick={() => chooseMode(isCreatingAccount ? "sign-in" : "create-account")}
          >
            {isCreatingAccount ? "Sign in" : "Create account"}
          </button>
        </p>
      </section>
    </main>
  );
}
