import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Field, Input } from "../components/ui/form";
import { apiRequest, setAuthToken, setUserSession } from "../lib/api";
import { Home, Lock, User } from "lucide-react";

export function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });

      setAuthToken(data.token);
      setUserSession(data.user);

      // Role-based redirect
      if (data.user.role === "ADMIN") {
        navigate("/", { replace: true });
      } else {
        navigate("/visitors", { replace: true });
      }
    } catch (err: any) {
      setError(err.message || "Invalid username or password");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8">
        <div className="flex flex-col items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-aashray text-white shadow-lg shadow-aashray/20">
            <Home className="h-9 w-9" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold tracking-tight text-slate-900">
            Aashray Care Home
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            NGO Administration & Management Dashboard
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          {error && (
            <div className="mb-6 rounded-md bg-rose-50 p-3 text-sm font-medium text-rose-600">
              {error}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleLogin}>
            <Field label="Username">
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <User className="h-5 w-5 text-slate-400" />
                </div>
                <Input
                  className="pl-10"
                  type="text"
                  required
                  placeholder="admin or staff"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
              </div>
            </Field>

            <Field label="Password">
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <Input
                  className="pl-10"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </Field>

            <Button
              className="mt-6 w-full py-2.5 font-semibold"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </div>

        <div className="text-center text-xs text-slate-400">
          <p>For testing: Admin (admin / admin123) | Staff (staff / staff123)</p>
        </div>
      </div>
    </div>
  );
}
