import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_BACKEND_URL;
const IST = "Asia/Kolkata";

const formatTime = (value) =>
  value
    ? new Date(value).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: IST,
      })
    : "--";

const formatWorked = (minutes) =>
  minutes === null || minutes === undefined
    ? "--"
    : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

const cardClass =
  "w-full max-w-md rounded-[28px] border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5";
const inputClass =
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3.5 font-semibold tracking-wide outline-none transition focus:border-[#1f4aa8] focus:ring-4 focus:ring-blue-100";
const primaryButton =
  "w-full rounded-2xl bg-gradient-to-r from-[#1f4aa8] to-[#2f6fd6] py-3.5 font-bold text-white shadow-lg shadow-blue-900/20 transition hover:-translate-y-0.5 active:scale-95 disabled:pointer-events-none disabled:opacity-50";

export default function AttendancePortal() {
  const location = useLocation();
  const navigate = useNavigate();
  const qrToken = useMemo(
    () => new URLSearchParams(location.search).get("qrToken") || "",
    [location.search],
  );

  const [employeeId, setEmployeeId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const verifyAttendance = async (event) => {
    event.preventDefault();
    if (!qrToken) {
      setError("Scan the active attendance QR shared by the admin.");
      return;
    }
    if (!employeeId.trim()) {
      setError("Enter your Employee ID.");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the current 6-digit code from your authenticator app.");
      return;
    }

    setBusy(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/attendance/qr/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qrToken,
          employeeId: employeeId.trim().toUpperCase(),
          code,
        }),
      });
      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(body.message || "Could not mark attendance. Try again.");
        setCode("");
        return;
      }

      setResult(body);
      setCode("");
    } catch (requestError) {
      setError(
        requestError.message || "Could not connect to the attendance server.",
      );
    } finally {
      setBusy(false);
    }
  };

  const employee = result?.employee?.personalDetails || {};
  const isCheckOut = result?.action === "out";

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center bg-slate-50 p-4">
      <div className={cardClass}>
        <p className="mb-5 text-center text-xl font-extrabold text-[#1f4aa8]">
          Movement <span className="text-[#4fc3c9]">Rehab</span>
        </p>

        {result ? (
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-3xl text-white">
              ✓
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {isCheckOut ? "Check-out recorded" : "Check-in recorded"}
            </h1>
            <p className="mt-2 font-semibold text-slate-700">
              {employee.fullName || "Employee"}
            </p>
            <p className="text-sm text-slate-400">
              {employee.employeeId || ""}
            </p>

            <div className="my-6 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-4">
              <div>
                <p className="text-lg font-bold text-slate-900">
                  {formatTime(result.data?.inTime)}
                </p>
                <p className="text-xs text-slate-500">Check-in</p>
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900">
                  {formatTime(result.data?.outTime)}
                </p>
                <p className="text-xs text-slate-500">Check-out</p>
              </div>
              <div>
                <p className="text-lg font-bold text-slate-900">
                  {formatWorked(result.data?.workedMinutes)}
                </p>
                <p className="text-xs text-slate-500">Worked</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/daily-attendance", { replace: true })}
              className={primaryButton}
            >
              Done
            </button>
          </div>
        ) : !qrToken ? (
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-3xl text-[#1f4aa8]">
              ▦
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Scan Attendance QR
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Ask the admin to generate a staff attendance QR code, then scan it
              with your phone camera. The QR is valid for 5 minutes.
            </p>
          </div>
        ) : (
          <form onSubmit={verifyAttendance}>
            <h1 className="text-xl font-extrabold text-slate-900">
              Staff Attendance
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Enter your Employee ID and the current 6-digit code from your
              Google or Microsoft Authenticator app.
            </p>

            <label
              htmlFor="employeeId"
              className="mb-2 mt-5 block text-sm font-semibold text-slate-600"
            >
              Employee ID
            </label>
            <input
              id="employeeId"
              autoComplete="username"
              autoCapitalize="characters"
              value={employeeId}
              onChange={(event) =>
                setEmployeeId(event.target.value.toUpperCase())
              }
              placeholder="e.g. MR-EMP-0012"
              className={inputClass}
              disabled={busy}
            />

            <label
              htmlFor="authenticatorCode"
              className="mb-2 mt-4 block text-sm font-semibold text-slate-600"
            >
              6-digit Authenticator Code
            </label>
            <input
              id="authenticatorCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Enter 6-digit code"
              className={`${inputClass} text-center text-xl tracking-[0.5em]`}
              disabled={busy}
            />

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !employeeId.trim() || code.length !== 6}
              className={`${primaryButton} mt-5`}
            >
              {busy ? "Verifying..." : "Verify & Mark Attendance"}
            </button>

            <p className="mt-4 rounded-2xl bg-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">
              This QR expires 5 minutes after generation and can be used only
              once by each employee. A new authenticator code is required for
              every attendance punch.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
