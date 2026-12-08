import { useEffect, useState } from "react";
import AuthPanel from "./AuthPanel.jsx";
import FileLibrary from "./FileLibrary.jsx";
import { supabase, supabaseReady } from "./supabase.js";
import { getFriendlyError } from "./fileUtils.js";

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    if (!supabaseReady) return undefined;

    let mounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoaded(true);
    });

    // Load a saved session when the page opens, including after a browser refresh.
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setAuthLoaded(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSignOut() {
    setSignOutError("");

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setSignOutError(getFriendlyError(error));
    }
  }

  if (!supabaseReady) {
    return (
      <SetupNotice>
        <h1>Start your local Supabase stack</h1>
        <p>
          Run <code>npm run db:start</code>, copy the local API URL and publishable key
          into <code>.env.local</code>, then restart the development server.
        </p>
      </SetupNotice>
    );
  }

  if (!authLoaded) {
    return <SetupNotice><p>Loading your file vault…</p></SetupNotice>;
  }

  if (!user) return <AuthPanel />;

  return (
    <FileLibrary
      user={user}
      onSignOut={handleSignOut}
      signOutError={signOutError}
    />
  );
}

function SetupNotice({ children }) {
  return (
    <main className="page-shell centered-page">
      <section className="setup-card">{children}</section>
    </main>
  );
}
