
import { useState, type FormEvent } from "react";
import { supabase } from "../supabase";

type LoginProps = {
  onCreateAccount: () => void;
  onLoginSuccess: () => void;
};

function Login({ onCreateAccount, onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

      if (loginError) {
        throw loginError;
      }

      if (data.user) {
        onLoginSuccess();
      }
    } catch (err: unknown) {
      console.error("Login error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-blue-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-700">
            Placement Pro
          </h1>

          <p className="text-gray-500 mt-2">
            AI Placement & Career Preparation Assistant
          </p>
        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Welcome Back!
        </h2>

        <p className="text-gray-500 mb-6">
          Login to continue your placement preparation.
        </p>

        <form onSubmit={handleLogin}>

          <label className="block text-gray-700 font-medium mb-2">
            Email Address
          </label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg p-3 mb-5 outline-none focus:ring-2 focus:ring-blue-500"
          />

          <label className="block text-gray-700 font-medium mb-2">
            Password
          </label>

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex justify-between items-center mt-3 mb-6">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show Password
            </label>

            <button
              type="button"
              className="text-blue-600 text-sm"
              onClick={() =>
                alert("Password reset will be added later.")
              }
            >
              Forgot Password?
            </button>
          </div>

          {error && (
            <p className="text-red-600 text-sm mb-4" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-lg"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>

        </form>

        <p className="text-center text-gray-500 text-sm mt-6">
          New student?{" "}

          <button
            type="button"
            className="text-blue-600 font-semibold"
            onClick={onCreateAccount}
          >
            Create Account
          </button>
        </p>

      </div>
    </div>
  );
}

export default Login;
