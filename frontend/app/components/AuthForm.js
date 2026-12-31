"use client";

import { useState } from "react";
import Icon from "./Icon";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AuthForm({ onAuthSuccess, theme, toggleTheme }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      if (!API_BASE_URL) {
        throw new Error("API URL is not configured.");
      }

      if (!isLogin) {
        const registerResponse = await fetch(`${API_BASE_URL}/auth/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        });

        const registerData = await registerResponse.json().catch(() => ({}));

        if (!registerResponse.ok) {
          const detail = registerData.detail;

          const message = Array.isArray(detail)
            ? detail.map((item) => item.msg || "Invalid input").join(", ")
            : detail;

          throw new Error(message || "Registration failed.");
        }
      }

      const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const loginData = await loginResponse.json().catch(() => ({}));

      if (!loginResponse.ok) {
        const detail = loginData.detail;

        const message = Array.isArray(detail)
          ? detail.map((item) => item.msg || "Invalid input").join(", ")
          : detail;

        throw new Error(message || "Login failed.");
      }

      onAuthSuccess(loginData.access_token);
    } catch (error) {
      setError(error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[var(--background)] px-5">
      {/* THEME TOGGLE */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        title="Toggle theme"
        className="absolute right-6 top-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 transition-colors hover:opacity-75"
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
      </button>

      {/* AUTH CARD */}
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">Trove</h1>

          <p className="mt-2 text-sm text-[var(--muted)]">
            Your AI-powered research assistant
          </p>
        </div>

        <h2 className="text-xl font-semibold">
          {isLogin ? "Welcome back" : "Create your account"}
        </h2>

        <p className="mt-2 text-sm text-[var(--muted)]">
          {isLogin
            ? "Sign in to continue your research."
            : "Create an account to get started with Trove."}
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium">
              Email address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              disabled={loading}
              autoComplete="email"
              className="w-full rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 text-sm outline-none focus:border-[var(--foreground)] disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={loading}
              minLength={isLogin ? undefined : 8}
              autoComplete={isLogin ? "current-password" : "new-password"}
              className="w-full rounded-xl border border-[var(--border)] bg-transparent px-4 py-3 text-sm outline-none focus:border-[var(--foreground)] disabled:opacity-60"
            />
          </div>

          {error && (
            <p
              role="alert"
              aria-live="assertive"
              className="text-sm text-red-500"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[var(--foreground)] px-4 py-3 text-sm font-medium text-[var(--background)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          {isLogin ? "Don't have an account?" : "Already have an account?"}

          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
            }}
            className="ml-2 font-semibold text-[var(--foreground)] hover:underline disabled:opacity-50"
          >
            {isLogin ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
