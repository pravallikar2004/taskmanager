import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setMessageType("");

   
    if (!email.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      setMessage("All fields are required");
      setMessageType("error");
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage("Passwords do not match");
      setMessageType("error");
      return;
    }

    if (newPassword.length < 6) {
      setMessage("Password must be at least 6 characters");
      setMessageType("error");
      return;
    }

    setLoading(true);
    setMessage("Updating password...");

    try {
      const res = await fetch(`${API_URL}/forgot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, newPassword }),
      });

      const data = await res.json();
      console.log("Reset response:", data);

      if (!res.ok) {
        setMessage(data.message || "Failed to update password");
        setMessageType("error");
        setLoading(false);
        return;
      }

      setMessage(data.message || "Password updated! Redirecting to login...");
      setMessageType("success");

      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (err) {
      console.error("Reset password error:", err);
      setMessage("Network error. Please try again.");
      setMessageType("error");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-800 p-8 rounded-xl">
        <h1 className="text-3xl font-bold text-center mb-2 text-white">
          Reset Password
        </h1>
        <p className="text-center text-zinc-400 text-sm mb-8">
          Enter your email and new password to regain access
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Enter your registered email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-white placeholder-zinc-400"
            required
            disabled={loading}
          />

          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-white placeholder-zinc-400"
            required
            disabled={loading}
          />

          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-4 py-3 bg-zinc-700 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500 text-white placeholder-zinc-400"
            required
            disabled={loading}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 disabled:opacity-50 rounded-lg font-medium transition-all"
          >
            {loading ? "Updating..." : "Reset Password"}
          </button>
        </form>

        {message && (
          <p
            className={`mt-4 text-center text-sm ${
              messageType === "error" ? "text-red-500" : "text-emerald-400"
            }`}
          >
            {message}
          </p>
        )}

        <p className="mt-6 text-center text-zinc-400 text-sm">
          Remembered your password?{" "}
          <button
            onClick={() => navigate("/")}
            className="text-emerald-400 hover:underline transition"
          >
            Back to login
          </button>
        </p>
      </div>
    </div>
  );
}
