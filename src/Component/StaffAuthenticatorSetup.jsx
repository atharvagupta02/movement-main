import { useCallback, useEffect, useState } from "react";

const API = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

const authHeaders = () => {
  const token =
    localStorage.getItem("webapptoken") || localStorage.getItem("token") || "";

  return {
    "Content-Type": "application/json",
    token,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const card =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const primaryButton =
  "inline-flex items-center justify-center rounded-xl bg-[#0B4BAA] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#083B89] disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton =
  "inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";

export default function StaffAuthenticatorSetup() {
  const [status, setStatus] = useState(null);
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/attendance/totp/status`, {
        headers: authHeaders(),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || "Could not load authenticator status.");
      }
      setStatus(body);
    } catch (requestError) {
      setError(requestError.message || "Could not load authenticator status.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const beginSetup = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/api/attendance/totp/enroll`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({}),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || "Could not start authenticator setup.");
      }
      setSetup(body);
      setCode("");
    } catch (requestError) {
      setError(requestError.message || "Could not start authenticator setup.");
    } finally {
      setBusy(false);
    }
  };

  const confirmSetup = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the current 6-digit code from your authenticator app.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/api/attendance/totp/confirm`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ code }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || "Could not verify your authenticator.");
      }

      setSetup(null);
      setCode("");
      setNotice("Authenticator setup completed successfully.");
      await loadStatus();
    } catch (requestError) {
      setError(requestError.message || "Could not verify your authenticator.");
    } finally {
      setBusy(false);
    }
  };

  const copyManualKey = async () => {
    if (!setup?.manualKey) return;
    try {
      await navigator.clipboard.writeText(setup.manualKey);
      setNotice("Manual setup key copied.");
    } catch {
      setError(
        "Could not copy the manual key. You can select and copy it instead.",
      );
    }
  };

  return (
    <section className={card}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0B4BAA]">
            My Account / Security
          </p>
          <h2 className="mt-1 text-lg font-extrabold text-slate-900">
            Attendance Authenticator
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
            Set up Microsoft Authenticator or Google Authenticator once. You
            will use its current 6-digit code whenever you scan the clinic
            attendance QR.
          </p>
        </div>

        {!loading && (
          <span
            className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-bold ${
              status?.enabled
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {status?.enabled ? "Active" : "Setup required"}
          </span>
        )}
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-slate-500">Checking setup status...</p>
      ) : status?.enabled ? (
        <div className="mt-4 flex flex-col gap-3 rounded-xl bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-emerald-800">
              Your authenticator is active.
            </p>
            <p className="mt-1 text-xs text-emerald-700">
              {status.enrolledAt
                ? `Activated on ${new Date(status.enrolledAt).toLocaleDateString("en-IN")}.`
                : "You can use your current 6-digit authenticator code for attendance."}{" "}
              If you change or lose your phone, contact the administrator to
              reset it.
            </p>
          </div>
          <button
            type="button"
            className={secondaryButton}
            onClick={loadStatus}
            disabled={busy}
          >
            Refresh status
          </button>
        </div>
      ) : !setup ? (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600">
            No authenticator is linked to your employee account yet.
          </p>
          <button
            type="button"
            className={primaryButton}
            onClick={beginSetup}
            disabled={busy}
          >
            {busy ? "Preparing..." : "Set Up Authenticator"}
          </button>
        </div>
      ) : (
        <form
          onSubmit={confirmSetup}
          className="mt-5 grid gap-4 md:grid-cols-[200px_1fr]"
        >
          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 p-4">
            <img
              src={setup.qrDataUrl}
              alt="Your authenticator enrollment QR code"
              className="h-44 w-44 max-w-full"
            />
            <p className="mt-2 text-center text-xs text-slate-500">
              Scan using Microsoft or Google Authenticator
            </p>
          </div>

          <div className="min-w-0">
            <ol className="list-decimal space-y-1 pl-5 text-sm leading-6 text-slate-600">
              <li>Open Microsoft Authenticator or Google Authenticator.</li>
              <li>Choose Add account → Other account.</li>
              <li>Scan the QR code shown here.</li>
              <li>Enter the 6-digit code displayed by the app below.</li>
            </ol>

            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Manual setup key
                </p>
                <button
                  type="button"
                  onClick={copyManualKey}
                  className="text-xs font-semibold text-[#0B4BAA] hover:underline"
                >
                  Copy key
                </button>
              </div>
              <p className="mt-1 break-all font-mono text-xs text-slate-700">
                {setup.manualKey}
              </p>
              <p className="mt-2 text-xs text-amber-700">
                Keep this key private. It is shown only during setup.
              </p>
            </div>

            <label
              htmlFor="staff-authenticator-code"
              className="mb-2 mt-4 block text-sm font-semibold text-slate-700"
            >
              Confirm 6-digit code
            </label>
            <input
              id="staff-authenticator-code"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Enter current code"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-lg font-semibold tracking-[0.4em] outline-none focus:border-[#0B4BAA]"
              disabled={busy}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="submit"
                className={primaryButton}
                disabled={busy || code.length !== 6}
              >
                {busy ? "Verifying..." : "Verify & Activate"}
              </button>
              <button
                type="button"
                className={secondaryButton}
                onClick={() => {
                  setSetup(null);
                  setCode("");
                  setError("");
                  setNotice("");
                }}
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-800"
        >
          {notice}
        </p>
      )}
    </section>
  );
}
