import { useState, useEffect } from "react";
import fetchApi from "../api/fetchApi";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";
import { isEmployeeAdmin } from "../utils/adminCheck";
import { getUserRole } from "../utils/roleCheck";

/*
  Staff login & Password Reset (clean, professional version).
  - Normal sign-in: POST /api/employee/loginEmployee
  - Forgot password:
      Step 1: POST /api/employee/forgotPassword { email } -> sends OTP
      Step 2: POST /api/employee/resetPassword { email, otp, newPassword } -> updates password
  Super admin automatically sees the decrypted updated password in Staff Details.
*/

const BrandLogo = () => {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className="text-2xl font-extrabold tracking-tight text-[#0B4BAA]">
      Movement <span className="text-[#00C2CB]">Rehab</span>
    </span>
  ) : (
    <img src="/logo2.jpeg" alt="Movement Rehab" className="h-12 w-auto" onError={() => setFailed(true)} />
  );
};

const AuthModal = ({ onClose, onAuthSuccess, setRole }) => {
  // Mode: "login" | "forgot"
  const [mode, setMode] = useState("login");

  // Login form
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [capsOn, setCapsOn] = useState(false);

  // Forgot password form
  const [forgotStep, setForgotStep] = useState(1); // 1 = Email, 2 = OTP + New Password
  const [forgotEmail, setForgotEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (error) setError("");
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    setSuccessMsg("");
    try {
      const url = "/api/employee/loginEmployee";
      const data = await fetchApi(url, {
        method: "POST",
        body: JSON.stringify(form),
      });

      if (data?.token) {
        localStorage.setItem("webapptoken", data?.token);
        localStorage.setItem("token", data?.token);
        localStorage.setItem("loginEmployeeData", JSON.stringify(data?.employee));
      }
      if (data?.employee) {
        const userRole = getUserRole(data?.employee);
        setRole(userRole);
      }

      onAuthSuccess();
      onClose();
    } catch (err) {
      setError(err?.message || "Unable to sign in. Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Send OTP
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    if (forgotLoading) return;
    const clean = forgotEmail.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setForgotError("Please enter a valid email address.");
      return;
    }

    setForgotLoading(true);
    setForgotError("");
    setForgotSuccess("");

    try {
      const data = await fetchApi("/api/employee/forgotPassword", {
        method: "POST",
        body: JSON.stringify({ email: clean }),
      });

      setForgotSuccess(
        data?.devOtp
          ? `${data?.message} (Demo OTP: ${data.devOtp})`
          : data?.message || "OTP has been sent to your email."
      );
      setForgotStep(2);
      setResendTimer(30);
    } catch (err) {
      setForgotError(err?.message || "Could not send OTP. Please check your email.");
    } finally {
      setForgotLoading(false);
    }
  };

  // Step 2: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (forgotLoading) return;

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setForgotError("Please enter the 6-digit OTP sent to your email.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setForgotError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError("Passwords do not match.");
      return;
    }

    setForgotLoading(true);
    setForgotError("");

    try {
      const data = await fetchApi("/api/employee/resetPassword", {
        method: "POST",
        body: JSON.stringify({
          email: forgotEmail.trim().toLowerCase(),
          otp: cleanOtp,
          newPassword,
        }),
      });

      // Reset successful, return to login with prefilled email
      setForm((prev) => ({ ...prev, email: forgotEmail.trim().toLowerCase(), password: "" }));
      setMode("login");
      setForgotStep(1);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setForgotSuccess("");
      setSuccessMsg(data?.message || "Password reset successfully! Please sign in with your new password.");
    } catch (err) {
      setForgotError(err?.message || "Could not reset password. Please check your OTP.");
    } finally {
      setForgotLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-[15px] text-slate-900 placeholder-slate-400 outline-none transition hover:border-slate-400 focus:border-[#0B4BAA] focus:ring-4 focus:ring-[#0B4BAA]/10";

  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-slate-100">
      {/* Brand accent */}
      <div className="h-1.5 shrink-0 bg-gradient-to-r from-[#00C2CB] via-[#0B4BAA] to-[#082F6B]" />

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex justify-center">
            <BrandLogo />
          </div>

          <div className="rounded-2xl bg-white p-8 shadow-xl shadow-slate-900/5 ring-1 ring-slate-200 sm:p-9">
            {mode === "login" ? (
              <>
                <h1 className="text-center text-[22px] font-bold tracking-tight text-slate-900">
                  Sign in to your account
                </h1>
                <p className="mt-1.5 text-center text-sm text-slate-500">
                  Staff access only. Enter your work email and password.
                </p>

                <form onSubmit={handleLoginSubmit} className="mt-7 space-y-5">
                  <div aria-live="polite">
                    {successMsg && (
                      <div
                        role="alert"
                        className="mb-3 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
                      >
                        <svg
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        {successMsg}
                      </div>
                    )}
                    {error && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                      >
                        <svg
                          className="mt-0.5 h-4 w-4 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M12 8v4M12 16h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
                      Email address
                    </label>
                    <div className="relative">
                      <svg
                        className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zM22 6l-10 7L2 6" />
                      </svg>
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={form.email}
                        placeholder="name@movementrehab.online"
                        autoComplete="username"
                        className={inputClass}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setMode("forgot");
                          setForgotStep(1);
                          setForgotEmail(form.email || "");
                          setForgotError("");
                          setForgotSuccess("");
                          setError("");
                          setSuccessMsg("");
                        }}
                        className="text-xs font-semibold text-[#0B4BAA] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <svg
                        className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="M5 11h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V7a4 4 0 118 0v4" />
                      </svg>
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={form.password}
                        placeholder="Enter your password"
                        autoComplete="current-password"
                        className={`${inputClass} pr-11`}
                        onChange={handleChange}
                        onKeyUp={(e) => setCapsOn(e.getModifierState && e.getModifierState("CapsLock"))}
                        onBlur={() => setCapsOn(false)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 transition hover:text-[#0B4BAA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4BAA]"
                      >
                        {showPassword ? <AiOutlineEyeInvisible size={19} /> : <AiOutlineEye size={19} />}
                      </button>
                    </div>
                    {capsOn && <p className="mt-1.5 text-[13px] font-medium text-amber-700">Caps Lock is on.</p>}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B4BAA] py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4BAA] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? (
                      <>
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                          <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                        </svg>
                        Signing in...
                      </>
                    ) : (
                      "Sign in"
                    )}
                  </button>
                </form>

                <p className="mt-6 text-center text-[13px] text-slate-500">
                  Trouble signing in?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setForgotStep(1);
                      setForgotEmail(form.email || "");
                      setForgotError("");
                      setForgotSuccess("");
                    }}
                    className="font-semibold text-[#0B4BAA] hover:underline"
                  >
                    Reset with OTP
                  </button>
                </p>
              </>
            ) : (
              /* Forgot password mode */
              <>
                <div className="mb-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setForgotError("");
                      setForgotSuccess("");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
                  >
                    ← Back to Sign in
                  </button>
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0B4BAA]">
                    Step {forgotStep} of 2
                  </span>
                </div>

                <h1 className="text-center text-[22px] font-bold tracking-tight text-slate-900">
                  {forgotStep === 1 ? "Forgot Password" : "Enter OTP & New Password"}
                </h1>
                <p className="mt-1.5 text-center text-sm text-slate-500">
                  {forgotStep === 1
                    ? "Enter your registered email address to receive a 6-digit verification OTP."
                    : `We sent a 6-digit OTP to ${forgotEmail}. Enter it below with your new password.`}
                </p>

                <div aria-live="polite" className="mt-5">
                  {forgotSuccess && (
                    <div
                      role="alert"
                      className="mb-4 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
                    >
                      <svg
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      {forgotSuccess}
                    </div>
                  )}

                  {forgotError && (
                    <div
                      role="alert"
                      className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
                    >
                      <svg
                        className="mt-0.5 h-4 w-4 shrink-0"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="M12 8v4M12 16h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {forgotError}
                    </div>
                  )}
                </div>

                {forgotStep === 1 ? (
                  <form onSubmit={handleSendOtp} className="space-y-5">
                    <div>
                      <label htmlFor="forgotEmail" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Registered Email Address
                      </label>
                      <div className="relative">
                        <svg
                          className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zM22 6l-10 7L2 6" />
                        </svg>
                        <input
                          id="forgotEmail"
                          type="email"
                          value={forgotEmail}
                          onChange={(e) => {
                            setForgotEmail(e.target.value);
                            if (forgotError) setForgotError("");
                          }}
                          placeholder="name@movementrehab.online"
                          autoComplete="email"
                          className={inputClass}
                          required
                          autoFocus
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B4BAA] py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4BAA] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {forgotLoading ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                            <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          Sending OTP...
                        </>
                      ) : (
                        "Send Verification OTP"
                      )}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label htmlFor="otp" className="block text-sm font-medium text-slate-700">
                          6-Digit OTP
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotStep(1);
                            setForgotError("");
                            setForgotSuccess("");
                          }}
                          className="text-xs text-[#0B4BAA] hover:underline"
                        >
                          Change Email
                        </button>
                      </div>
                      <input
                        id="otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => {
                          setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                          if (forgotError) setForgotError("");
                        }}
                        placeholder="123456"
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-center text-xl font-bold tracking-widest text-slate-900 placeholder-slate-300 outline-none transition hover:border-slate-400 focus:border-[#0B4BAA] focus:ring-4 focus:ring-[#0B4BAA]/10"
                        required
                        autoFocus
                      />
                    </div>

                    <div>
                      <label htmlFor="newPassword" className="mb-1.5 block text-sm font-medium text-slate-700">
                        New Password
                      </label>
                      <div className="relative">
                        <svg
                          className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M5 11h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V7a4 4 0 118 0v4" />
                        </svg>
                        <input
                          id="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => {
                            setNewPassword(e.target.value);
                            if (forgotError) setForgotError("");
                          }}
                          placeholder="At least 6 characters"
                          className={`${inputClass} pr-11`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          aria-label={showNewPassword ? "Hide password" : "Show password"}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 transition hover:text-[#0B4BAA]"
                        >
                          {showNewPassword ? <AiOutlineEyeInvisible size={19} /> : <AiOutlineEye size={19} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-slate-700">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <svg
                          className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M5 11h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8a1 1 0 011-1zM8 11V7a4 4 0 118 0v4" />
                        </svg>
                        <input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (forgotError) setForgotError("");
                          }}
                          placeholder="Re-enter new password"
                          className={`${inputClass} pr-11`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500 transition hover:text-[#0B4BAA]"
                        >
                          {showConfirmPassword ? <AiOutlineEyeInvisible size={19} /> : <AiOutlineEye size={19} />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={forgotLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B4BAA] py-2.5 text-[15px] font-semibold text-white shadow-sm transition hover:bg-[#093d8c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B4BAA] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {forgotLoading ? (
                        <>
                          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                            <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                          </svg>
                          Resetting Password...
                        </>
                      ) : (
                        "Reset Password"
                      )}
                    </button>

                    <div className="pt-2 text-center text-xs text-slate-500">
                      Didn't receive OTP?{" "}
                      {resendTimer > 0 ? (
                        <span className="font-semibold text-slate-400">Resend in {resendTimer}s</span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={forgotLoading}
                          className="font-semibold text-[#0B4BAA] hover:underline"
                        >
                          Resend OTP
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </>
            )}
          </div>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            Secure staff portal
          </p>
        </div>
      </main>

      <footer className="shrink-0 pb-6 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} Movement Rehab. All rights reserved.
      </footer>
    </div>
  );
};

export default AuthModal;
