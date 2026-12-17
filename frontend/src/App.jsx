import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5000";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  const [authMode, setAuthMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [noteText, setNoteText] = useState("");
  const [notes, setNotes] = useState([]);
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");

  const filteredNotes = notes.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const summaryMatch = (item.summary || "").toLowerCase().includes(q);
    const originalVal = item.originalText || item.noteText || "";
    const textMatch = originalVal.toLowerCase().includes(q);
    return summaryMatch || textMatch;
  });

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setNotes([]);
    setSearchQuery("");
    setError("");
  };

  const fetchNotes = async (activeToken = token) => {
    if (!activeToken) return;
    setLoadingNotes(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/notes`, {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });
      const data = await res.json();
      if (res.status === 401) {
        handleLogout();
        setError("Session expire ho gaya hai, dobara login karein.");
        return;
      }
      if (!res.ok) throw new Error(data.error || "Notes load nahi ho sakay");
      setNotes(Array.isArray(data) ? data : data.notes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingNotes(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotes(token);
    } else {
      setNotes([]);
    }
  }, [token]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setAuthLoading(true);
    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication nakam rahi");

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setName("");
      setEmail("");
      setPassword("");
    } catch (err) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ noteText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Note save nahi ho saka");

      if (data.note) {
        setNotes((prev) => [data.note, ...prev]);
      } else {
        await fetchNotes();
      }
      setNoteText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    setDeletingId(id);
    try {
      const res = await fetch(`${API_BASE}/api/notes/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Note delete nahi ho saka");

      setNotes((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-block text-xs font-semibold tracking-wider uppercase px-3 py-1 rounded-full bg-sky-950 text-sky-300 border border-sky-800">
            MERN + GEMINI AI
          </span>
          <h1 className="text-3xl font-bold text-white">Smart Notes App</h1>
          <p className="text-slate-400 text-sm">
            Write your own note — AI translate for you.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-950/60 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {!token ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-xl max-w-md mx-auto">
            <div className="flex gap-2 mb-6 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setError("");
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  authMode === "login"
                    ? "bg-sky-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setError("");
                }}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  authMode === "register"
                    ? "bg-sky-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === "register" && (
                <div>
                  <label className="block text-sm text-slate-300 mb-1">Naam</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Write your name"
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6 characters long password"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
              >
                {authLoading
                  ? "Intezar karein..."
                  : authMode === "login"
                  ? "Login"
                  : "Account Create"}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 px-5 py-3.5">
              <div className="text-sm text-slate-300">
                Logged in as{" "}
                <span className="font-semibold text-white">
                  {user?.name || user?.email}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-slate-800 hover:bg-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
              >
                Logout
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-white">Write New Note</h2>
              <textarea
                rows={4}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Write your note, lecture points, and idea..."
                className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3.5 text-sm text-slate-100 focus:outline-none focus:border-sky-500"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {noteText.length} characters
                </span>
                <button
                  type="submit"
                  disabled={submitting || !noteText.trim()}
                  className="rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-white transition cursor-pointer"
                >
                  {submitting ? "Saving..." : "Summarize & Save"}
                </button>
              </div>
            </form>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Saved Notes</h2>
                <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300">
                  {filteredNotes.length} / {notes.length} notes
                </span>
              </div>

              {loadingNotes ? (
                <p className="text-sm text-slate-400">Notes loading...</p>
              ) : notes.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
                  Now no note save here. Write your note at top.
                </div>
              ) : (
                <>
                  <div className="mb-4 flex gap-2">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Notes ya summary mein search karein..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-sky-500"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {filteredNotes.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm text-slate-400">
                      In this search no note matched.
                    </div>
                  ) : (
                    filteredNotes.map((note) => (
                      <div
                        key={note._id}
                        className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                            AI Summary
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-slate-400">
                              {note.createdAt
                                ? new Date(note.createdAt).toLocaleDateString()
                                : ""}
                            </span>
                            <button
                              type="button"
                              disabled={deletingId === note._id}
                              onClick={() => handleDelete(note._id)}
                              className="rounded-lg bg-rose-950 hover:bg-rose-900 border border-rose-800/60 px-3 py-1 text-xs font-medium text-rose-200 disabled:opacity-50 cursor-pointer"
                            >
                              {deletingId === note._id ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-slate-100 whitespace-pre-line">
                          {note.summary}
                        </p>

                        <p className="text-xs text-slate-400 border-t border-slate-800 pt-2.5">
                          Original: {note.originalText || note.noteText}
                        </p>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}