import { useCallback, useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { QRCodeSVG } from "qrcode.react";
import { getStoredEmployee, getUserRole, ROLES } from "../utils/roleCheck.js";

const API = import.meta.env.VITE_BACKEND_URL;

const authHeaders = () => ({
  "Content-Type": "application/json",
  token: localStorage.getItem("webapptoken"),
});

const todayIso = () => {
  const now = new Date();
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
  return ist.toISOString().split("T")[0];
};

const clockTime = (value) =>
  value
    ? new Date(value).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : null;

const worked = (inTime, outTime) => {
  if (!inTime || !outTime) return null;
  const minutes = Math.round((new Date(outTime) - new Date(inTime)) / 60000);
  if (minutes < 0) return null;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

const prettyDate = (iso) =>
  new Date(`${iso}T00:00:00+05:30`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const prettyMonth = (iso) =>
  new Date(`${iso}-01T00:00:00+05:30`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

const STATUS_STYLES = {
  Present: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Absent: "bg-rose-50 text-rose-700 ring-rose-200",
  Leave: "bg-amber-50 text-amber-700 ring-amber-200",
};

export default function AttendancePage() {
  const currentRole = getUserRole(getStoredEmployee());
  const canManageAttendanceQr =
    currentRole === ROLES.SUPERADMIN || currentRole === ROLES.FOUNDER;
  const canMarkAttendance =
    currentRole !== ROLES.COFOUNDER && currentRole !== ROLES.ACCOUNTANT;
  const fixedAttendanceUrl = useMemo(() => {
    const configuredUrl = import.meta.env.VITE_ATTENDANCE_QR_URL?.trim();
    return configuredUrl || `${window.location.origin}/daily-attendance`;
  }, []);
  const [tab, setTab] = useState("staff");
  const [mode, setMode] = useState("day");
  const [year, setYear] = useState(todayIso().slice(0, 4));
  const [patientRoster, setPatientRoster] = useState([]);
  const [patientMonthly, setPatientMonthly] = useState([]);
  const [date, setDate] = useState(todayIso());
  const [month, setMonth] = useState(todayIso().slice(0, 7));
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [roster, setRoster] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [rowBusy, setRowBusy] = useState(null);

  const [totpBusy, setTotpBusy] = useState(false);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError("");
      }
      if (mode === "custom" && (!dateFrom || !dateTo)) {
        setLoading(false);
        setError(
          "Select both From and To dates to view a custom attendance report.",
        );
        return;
      }

      const url =
        tab === "staff"
          ? mode === "day"
            ? `${API}/api/attendance/day?date=${date}`
            : mode === "custom"
              ? `${API}/api/attendance/range?from=${dateFrom}&to=${dateTo}`
              : `${API}/api/attendance/month?month=${month}`
          : mode === "day"
            ? `${API}/api/attendance/patients/day?date=${date}`
            : mode === "month"
              ? `${API}/api/attendance/patients/month?month=${month}`
              : mode === "custom"
                ? `${API}/api/attendance/patients/range?from=${dateFrom}&to=${dateTo}`
                : `${API}/api/attendance/patients/year?year=${year}`;

      try {
        const res = await fetch(url, { headers: authHeaders() });
        const body = await res.json().catch(() => ({}));
        if (res.status === 403) {
          if (!silent) {
            setError("Only the admin can view attendance reports.");
            setRoster([]);
            setMonthly([]);
            setPatientRoster([]);
            setPatientMonthly([]);
          }
          return;
        }
        if (!res.ok) {
          if (!silent) {
            setError(body.message || "Could not load attendance.");
            setRoster([]);
            setMonthly([]);
            setPatientRoster([]);
            setPatientMonthly([]);
          }
          return;
        }
        if (tab === "staff") {
          if (mode === "day") setRoster(body.roster || []);
          else setMonthly(body.staff || []);
        } else {
          if (mode === "day") setPatientRoster(body.roster || []);
          else setPatientMonthly(body.patients || []);
        }
      } catch {
        if (!silent) {
          setError("Could not reach the server.");
          setRoster([]);
          setMonthly([]);
          setPatientRoster([]);
          setPatientMonthly([]);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [tab, mode, date, month, year, dateFrom, dateTo],
  );

  useEffect(() => {
    load();
  }, [load]);

  // QR punches happen on employees' phones, so refresh the open staff/day
  // report in the background without making the table flash its loading state.
  useEffect(() => {
    if (tab !== "staff" || mode !== "day") return undefined;

    const refreshVisibleReport = () => {
      if (document.visibilityState === "visible") {
        load({ silent: true });
      }
    };

    const timer = window.setInterval(refreshVisibleReport, 5000);
    window.addEventListener("focus", refreshVisibleReport);
    document.addEventListener("visibilitychange", refreshVisibleReport);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisibleReport);
      document.removeEventListener("visibilitychange", refreshVisibleReport);
    };
  }, [tab, mode, load]);

  const mark = async (row, status, force = false) => {
    setSavingId(row.employeeId);
    setError("");
    try {
      const res = await fetch(
        `${API}/api/attendance/markEmployee${force ? "?force=1" : ""}`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ employeeId: row.employeeId, date, status }),
        },
      );
      const body = await res.json().catch(() => ({}));

      if (res.status === 409 && body.code === "HAS_SELF_CHECKIN") {
        const ok = window.confirm(
          `${row.name} checked in at ${clockTime(row.inTime)}. Override that punch with "${status}"?`,
        );
        if (ok) await mark(row, status, true);
        return;
      }
      if (!res.ok) {
        setError(body.message || "Could not save.");
        return;
      }
      await load();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setSavingId(null);
    }
  };

  const markPatient = async (row, status) => {
    setSavingId(row.patientId);
    setError("");
    try {
      const res = await fetch(`${API}/api/attendance/createAttendance`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ patientId: row.patientId, date, status }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.message || "Could not save patient attendance.");
        return;
      }
      await load();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setSavingId(null);
    }
  };

  const copyFixedAttendanceLink = async () => {
    try {
      await navigator.clipboard.writeText(fixedAttendanceUrl);
      setNotice("Fixed attendance link copied.");
    } catch {
      setError("Could not copy the attendance link.");
    }
  };

  const downloadFixedAttendanceQr = () => {
    const svg = document.getElementById("movement-fixed-attendance-qr");
    if (!svg) {
      setError("Could not find the fixed attendance QR code.");
      return;
    }

    const svgMarkup = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgMarkup], {
      type: "image/svg+xml;charset=utf-8",
    });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "movement-rehab-fixed-staff-attendance-qr.svg";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    setNotice(
      "Fixed attendance QR downloaded. Print and display it at the clinic.",
    );
  };

  const shareFixedAttendanceQr = () => {
    const message =
      `Movement Rehab staff attendance. Scan this permanent QR or open the attendance link to check in or check out. ` +
      fixedAttendanceUrl;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const resetEmployeeAuthenticator = async (row) => {
    if (!row.totpEnabled) return;

    const confirmed = window.confirm(
      `Reset the authenticator for ${row.name}? Their current authenticator will stop working. They must enrol again from their Staff Dashboard.`,
    );
    if (!confirmed) return;

    setTotpBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API}/api/attendance/totp/reset-for`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ employeeId: row.employeeId }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || "Could not reset authenticator.");
      }

      setNotice(
        `${row.name}'s authenticator was reset. They can set it up again from their Staff Dashboard.`,
      );
      await load({ silent: true });
    } catch (requestError) {
      setError(requestError.message || "Could not reset authenticator.");
    } finally {
      setTotpBusy(false);
    }
  };

  const rows =
    tab === "staff"
      ? mode === "day"
        ? roster
        : monthly
      : mode === "day"
        ? patientRoster
        : patientMonthly;

  // Patient tab displays only patients with Present attendance in the selected period.
  const visibleRows = rows;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return visibleRows;
    return visibleRows.filter(
      (r) =>
        (r.name || "").toLowerCase().includes(q) ||
        (r.code || "").toLowerCase().includes(q) ||
        (r.contactNumber || "").toLowerCase().includes(q),
    );
  }, [visibleRows, search]);

  const totals = useMemo(() => {
    if (tab === "staff") {
      if (mode === "day") {
        const count = (status) =>
          roster.filter((r) => r.status === status).length;
        return {
          present: count("Present"),
          absent: count("Absent"),
          leave: count("Leave"),
          fourth: roster.filter((r) => !r.status).length,
        };
      }
      return monthly.reduce(
        (acc, s) => ({
          present: acc.present + (s.present || 0),
          absent: acc.absent + (s.absent || 0),
          leave: acc.leave + (s.leave || 0),
          fourth: acc.fourth + (s.late || 0),
        }),
        { present: 0, absent: 0, leave: 0, fourth: 0 },
      );
    }
    if (mode === "day") {
      return {
        present: patientRoster.filter((r) => r.status === "Present").length,
        absent: patientRoster.filter((r) => r.status === "Absent").length,
        leave: patientRoster.filter((r) => r.status === "Leave").length,
        fourth: patientRoster.filter((r) => !r.status).length,
      };
    }
    return patientMonthly.reduce(
      (acc, patient) => ({
        present: acc.present + (patient.present || 0),
        absent: acc.absent + (patient.absent || 0),
        leave: acc.leave + (patient.leave || 0),
        fourth: acc.fourth + (patient.totalMarked || 0),
      }),
      { present: 0, absent: 0, leave: 0, fourth: 0 },
    );
  }, [tab, mode, roster, monthly, patientRoster, patientMonthly]);

  /* ---------- export ---------- */

  const rangeLabel =
    dateFrom && dateTo ? `${dateFrom}-to-${dateTo}` : "custom-range";
  const fileName =
    tab === "patient"
      ? mode === "day"
        ? `Patient-Attendance-${date}.pdf`
        : mode === "month"
          ? `Patient-Attendance-${month}.pdf`
          : mode === "custom"
            ? `Patient-Attendance-${rangeLabel}.pdf`
            : `Patient-Attendance-${year}.pdf`
      : mode === "day"
        ? `Staff-Attendance-${date}.pdf`
        : mode === "custom"
          ? `Staff-Attendance-${rangeLabel}.pdf`
          : `Staff-Attendance-${month}.pdf`;

  // The text that lands in the WhatsApp chat. The PDF carries the detail; this
  // is the at-a-glance summary that shows in the chat list itself.
  const message = useMemo(() => {
    const head =
      mode === "day"
        ? `*Movement Rehab* - Staff attendance\n${prettyDate(date)}`
        : `*Movement Rehab* - Staff attendance\n${prettyMonth(month)}`;

    if (mode === "day") {
      const lines = filtered.map((r) => {
        const inAt = clockTime(r.inTime);
        if (inAt) {
          const outAt = clockTime(r.outTime);
          return `• ${r.name}: ${inAt}${outAt ? ` - ${outAt}` : " (still in)"}${r.late ? " (late)" : ""}`;
        }
        return `• ${r.name}: ${r.status || "not marked"}`;
      });
      return `${head}\n\n${lines.join("\n")}`;
    }

    const lines = filtered.map(
      (s) =>
        `• ${s.name}: ${s.present} present, ${s.absent} absent, ${s.leave} leave${s.late ? `, ${s.late} late` : ""}`,
    );
    return `${head}\n\n${lines.join("\n")}`;
  }, [mode, date, month, dateFrom, dateTo, filtered]);

  const buildPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("Movement Rehab - Staff Attendance", 14, 18);
    doc.setFontSize(10);
    doc.text(
      mode === "day"
        ? prettyDate(date)
        : mode === "custom"
          ? `${prettyDate(dateFrom)} to ${prettyDate(dateTo)}`
          : prettyMonth(month),
      14,
      26,
    );

    let y = 38;
    doc.setFontSize(9);

    if (mode === "day") {
      doc.text(
        `Present ${totals.present}   Absent ${totals.absent}   Leave ${totals.leave}   Not marked ${totals.fourth}`,
        14,
        32,
      );
      ["Name", "In", "Out", "Worked", "Status", "Source"].forEach((h, i) =>
        doc.text(h, [14, 80, 102, 124, 148, 178][i], y),
      );
      y += 4;
      doc.line(14, y, 196, y);
      y += 6;

      filtered.forEach((r) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(String(r.name).slice(0, 34), 14, y);
        doc.text(clockTime(r.inTime) || "-", 80, y);
        doc.text(clockTime(r.outTime) || "-", 102, y);
        doc.text(worked(r.inTime, r.outTime) || "-", 124, y);
        doc.text((r.late ? "Late " : "") + (r.status || "Not marked"), 148, y);
        doc.text(
          r.source === "self" ? "Self" : r.source === "admin" ? "Admin" : "-",
          178,
          y,
        );
        y += 7;
      });
    } else {
      doc.text(
        `Present ${totals.present}   Absent ${totals.absent}   Leave ${totals.leave}   Late ${totals.fourth}`,
        14,
        32,
      );
      ["Name", "Role", "Present", "Absent", "Leave", "Late"].forEach((h, i) =>
        doc.text(h, [14, 80, 120, 143, 164, 184][i], y),
      );
      y += 4;
      doc.line(14, y, 196, y);
      y += 6;

      filtered.forEach((s) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(String(s.name).slice(0, 30), 14, y);
        doc.text(String(s.role || "-").slice(0, 16), 80, y);
        doc.text(String(s.present), 120, y);
        doc.text(String(s.absent), 143, y);
        doc.text(String(s.leave), 164, y);
        doc.text(String(s.late), 184, y);
        y += 7;
      });
    }

    return doc;
  };

  // One person's month, day by day. Always a month report even from the Day
  // view - a single day is a row, not a document worth downloading.
  const buildStaffPdf = (person, monthKey) => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("Movement Rehab - Attendance", 14, 18);
    doc.setFontSize(11);
    doc.text(person.name, 14, 27);
    doc.setFontSize(9);
    doc.text(
      [person.code, person.role].filter(Boolean).join("  |  ") || "-",
      14,
      33,
    );
    doc.text(prettyMonth(monthKey), 14, 39);
    doc.text(
      `Present ${person.present}   Absent ${person.absent}   Leave ${person.leave}   Late ${person.late}`,
      14,
      45,
    );

    let y = 57;
    ["Date", "In", "Out", "Worked", "Status", "Source"].forEach((h, i) =>
      doc.text(h, [14, 60, 85, 110, 138, 172][i], y),
    );
    y += 4;
    doc.line(14, y, 196, y);
    y += 6;

    const days = Object.keys(person.days).sort();
    if (!days.length) {
      doc.text("No attendance recorded this month.", 14, y);
    }

    days.forEach((day) => {
      if (y > 280) {
        doc.addPage();
        y = 20;
      }
      const entry = person.days[day];
      doc.text(prettyDate(day), 14, y);
      doc.text(clockTime(entry.inTime) || "-", 60, y);
      doc.text(clockTime(entry.outTime) || "-", 85, y);
      doc.text(worked(entry.inTime, entry.outTime) || "-", 110, y);
      doc.text((entry.late ? "Late " : "") + (entry.status || "-"), 138, y);
      doc.text(entry.source === "self" ? "Self" : "Admin", 172, y);
      y += 7;
    });

    return doc;
  };

  const downloadStaffPdf = async (row) => {
    setRowBusy(row.employeeId);
    setError("");
    setNotice("");
    const monthKey = mode === "day" ? date.slice(0, 7) : month;
    try {
      const res = await fetch(`${API}/api/attendance/month?month=${monthKey}`, {
        headers: authHeaders(),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.message || "Could not build that report.");
        return;
      }
      const person = (body.staff || []).find(
        (s) => String(s.employeeId) === String(row.employeeId),
      );
      if (!person) {
        setError(`No record found for ${row.name}.`);
        return;
      }
      buildStaffPdf(person, monthKey).save(
        `Attendance-${person.name.replace(/\s+/g, "_")}-${monthKey}.pdf`,
      );
    } catch {
      setError("Could not reach the server.");
    } finally {
      setRowBusy(null);
    }
  };

  const buildPatientPdf = (patients = filtered, reportMode = mode) => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("Movement Rehab - Patient Attendance", 14, 18);
    doc.setFontSize(10);
    const period =
      reportMode === "day"
        ? prettyDate(date)
        : reportMode === "month"
          ? prettyMonth(month)
          : reportMode === "custom"
            ? `${prettyDate(dateFrom)} to ${prettyDate(dateTo)}`
            : `Year ${year}`;
    doc.text(period, 14, 26);

    const present =
      reportMode === "day"
        ? patients.filter((p) => p.status === "Present").length
        : patients.reduce((sum, p) => sum + (p.present || 0), 0);
    const absent =
      reportMode === "day"
        ? patients.filter((p) => p.status === "Absent").length
        : patients.reduce((sum, p) => sum + (p.absent || 0), 0);
    const leave =
      reportMode === "day"
        ? patients.filter((p) => p.status === "Leave").length
        : patients.reduce((sum, p) => sum + (p.leave || 0), 0);

    doc.text(`Present ${present}   Absent ${absent}   Leave ${leave}`, 14, 33);
    let y = 44;
    doc.setFontSize(9);

    if (reportMode === "day") {
      ["Patient", "Patient ID", "Contact", "Status"].forEach((h, i) =>
        doc.text(h, [14, 83, 125, 166][i], y),
      );
      y += 4;
      doc.line(14, y, 196, y);
      y += 7;
      patients.forEach((p) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(String(p.name || "-").slice(0, 30), 14, y);
        doc.text(String(p.code || p.patientCode || "-").slice(0, 20), 83, y);
        doc.text(String(p.contactNumber || "-").slice(0, 18), 125, y);
        doc.text(String(p.status || "Not marked"), 166, y);
        y += 7;
      });
    } else {
      ["Patient", "Patient ID", "Present", "Absent", "Leave", "Total"].forEach(
        (h, i) => doc.text(h, [14, 78, 119, 139, 159, 180][i], y),
      );
      y += 4;
      doc.line(14, y, 196, y);
      y += 7;
      patients.forEach((p) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(String(p.name || "-").slice(0, 27), 14, y);
        doc.text(String(p.code || p.patientCode || "-").slice(0, 18), 78, y);
        doc.text(String(p.present || 0), 119, y);
        doc.text(String(p.absent || 0), 139, y);
        doc.text(String(p.leave || 0), 159, y);
        doc.text(String(p.totalMarked || 0), 180, y);
        y += 7;
      });
    }
    return doc;
  };

  const downloadPatientPdf = () => {
    buildPatientPdf().save(fileName);
  };

  const downloadPatientRowPdf = (patient) => {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text("Movement Rehab - Patient Attendance", 14, 18);
    doc.setFontSize(11);
    doc.text(String(patient.name || "Patient"), 14, 27);
    doc.setFontSize(9);
    doc.text(
      `Patient ID: ${patient.code || patient.patientCode || "-"}`,
      14,
      34,
    );
    doc.text(`Contact: ${patient.contactNumber || "-"}`, 14, 40);
    doc.text(
      mode === "year"
        ? `Year ${year}`
        : prettyMonth(mode === "day" ? date.slice(0, 7) : month),
      14,
      46,
    );
    doc.text(
      `Present ${patient.present || 0}   Absent ${patient.absent || 0}   Leave ${patient.leave || 0}`,
      14,
      53,
    );
    let y = 65;
    doc.text("Date", 14, y);
    doc.text("Status", 75, y);
    y += 5;
    doc.line(14, y, 196, y);
    y += 7;
    Object.keys(patient.days || {})
      .sort()
      .forEach((day) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(prettyDate(day), 14, y);
        doc.text(String(patient.days[day]?.status || "-"), 75, y);
        y += 7;
      });
    const periodKey =
      mode === "year"
        ? year
        : mode === "day"
          ? date.slice(0, 7)
          : mode === "custom"
            ? rangeLabel
            : month;
    doc.save(
      `Patient-${String(patient.name || "Report").replace(/[^a-z0-9]+/gi, "_")}-${periodKey}.pdf`,
    );
  };

  const downloadPdf = () => buildPdf().save(fileName);

  // On a phone this opens the share sheet with the PDF attached, so WhatsApp
  // receives the real file. A browser cannot attach a file to a wa.me link, so
  // on a computer the PDF downloads and WhatsApp opens with the text to paste.
  const shareWhatsApp = async () => {
    setNotice("");
    const file = new File([buildPdf().output("blob")], fileName, {
      type: "application/pdf",
    });

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: "Staff attendance",
          text: message,
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }

    buildPdf().save(fileName);
    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener",
    );
    setNotice(
      "PDF downloaded and WhatsApp opened - attach the file in the chat.",
    );
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setNotice("Summary copied.");
    } catch {
      setNotice("Could not copy the summary.");
    }
  };

  /* ---------- render ---------- */

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {tab === "staff" ? "Staff attendance" : "Patient attendance"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {tab === "staff"
                ? "Check-ins appear here automatically. Mark only the staff who did not punch."
                : "View patient attendance and mark each patient as present, absent or on leave."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
              {[
                ["staff", "Staff"],
                ["patient", "Patient"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTab(value);
                    setMode("day");
                    setSearch("");
                  }}
                  className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                    tab === value
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
              {[
                ["day", "Day"],
                ["month", "Month"],
                ...(tab === "patient" ? [["year", "Year"]] : []),
                ["custom", "Custom"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setMode(value)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                    mode === value
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {canManageAttendanceQr && tab === "staff" && (
          <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Fixed Staff Attendance QR
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-slate-500">
                  This is one permanent QR for both check-in and check-out.
                  Employees scan it with their phone camera, then enter their
                  Employee ID and current authenticator code. The system
                  automatically records the next attendance action.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col items-center gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
              <div className="rounded-xl bg-white p-3 shadow-sm">
                <QRCodeSVG
                  id="movement-fixed-attendance-qr"
                  value={fixedAttendanceUrl}
                  size={188}
                  level="M"
                  includeMargin
                />
              </div>
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <p className="font-bold text-slate-900">
                  Permanent Check-In / Check-Out QR
                </p>
                <p className="mt-1 text-sm font-semibold text-emerald-700">
                  No expiry — use the same QR every day.
                </p>
                <p className="mt-2 break-all text-xs text-slate-500">
                  {fixedAttendanceUrl}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Download and print this QR once, then display it at the clinic
                  reception. Employees need an active authenticator setup to
                  record attendance.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <button
                    type="button"
                    onClick={downloadFixedAttendanceQr}
                    className="rounded-lg bg-[#1f4aa8] px-3 py-2 text-sm font-semibold text-white"
                  >
                    Download QR
                  </button>
                  <button
                    type="button"
                    onClick={shareFixedAttendanceQr}
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Share via WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={copyFixedAttendanceLink}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700"
                  >
                    Copy link
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="mb-5 flex flex-wrap items-center gap-2">
          {mode === "day" ? (
            <input
              type="date"
              value={date}
              max={todayIso()}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          ) : mode === "month" ? (
            <input
              type="month"
              value={month}
              max={todayIso().slice(0, 7)}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          ) : mode === "year" ? (
            <input
              type="number"
              min="2000"
              max={todayIso().slice(0, 4)}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
            />
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="From date"
                type="date"
                value={dateFrom}
                max={dateTo || todayIso()}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                aria-label="To date"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                max={todayIso()}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === "staff" ? "Search staff" : "Search patients"}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
          />

          {tab === "patient" && (
            <div className="ml-auto">
              <button
                type="button"
                onClick={downloadPatientPdf}
                disabled={!filtered.length}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Download PDF
              </button>
            </div>
          )}

          {tab === "staff" && (
            <div className="ml-auto flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyMessage}
                disabled={!filtered.length}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                Copy summary
              </button>
              <button
                type="button"
                onClick={downloadPdf}
                disabled={!filtered.length}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={shareWhatsApp}
                disabled={!filtered.length}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Send on WhatsApp
              </button>
            </div>
          )}
        </div>

        <div
          className={`mb-5 grid gap-3 ${tab === "patient" ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-4"}`}
        >
          {(tab === "patient"
            ? [["Present patients", filtered.length, "text-emerald-700"]]
            : [
                ["Present", totals.present, "text-emerald-700"],
                ["Absent", totals.absent, "text-rose-700"],
                ["Leave", totals.leave, "text-amber-700"],
                [
                  mode === "day" ? "Not marked" : "Late",
                  totals.fourth,
                  "text-slate-500",
                ],
              ]
          ).map(([label, value, tone]) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-3"
            >
              <p className={`text-2xl font-bold ${tone}`}>{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-800 ring-1 ring-sky-200">
            {notice}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    {tab === "staff" ? "Staff" : "Patient"}
                  </th>
                  {tab === "patient" ? (
                    <>
                      {mode === "day" ? (
                        <th className="px-4 py-3 font-semibold">Contact</th>
                      ) : (
                        <th className="px-4 py-3 font-semibold">
                          Present days
                        </th>
                      )}
                      <th className="px-4 py-3 font-semibold">Status</th>
                    </>
                  ) : mode === "day" ? (
                    <>
                      <th className="px-4 py-3 font-semibold">In</th>
                      <th className="px-4 py-3 font-semibold">Out</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">
                        Registered mobile
                      </th>
                      {canManageAttendanceQr && (
                        <th className="px-4 py-3 font-semibold">
                          Authenticator
                        </th>
                      )}
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-3 font-semibold">Present</th>
                      <th className="px-4 py-3 font-semibold">Absent</th>
                      <th className="px-4 py-3 font-semibold">Leave</th>
                      <th className="px-4 py-3 font-semibold">Late</th>
                    </>
                  )}
                  <th className="px-4 py-3 text-right font-semibold">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && (
                  <tr>
                    <td
                      colSpan={
                        tab === "patient"
                          ? 4
                          : mode === "day"
                            ? canManageAttendanceQr
                              ? 7
                              : 6
                            : 6
                      }
                      className="px-4 py-10 text-center text-slate-400"
                    >
                      Loading...
                    </td>
                  </tr>
                )}

                {!loading && !filtered.length && (
                  <tr>
                    <td
                      colSpan={
                        tab === "patient"
                          ? 4
                          : mode === "day"
                            ? canManageAttendanceQr
                              ? 7
                              : 6
                            : 6
                      }
                      className="px-4 py-10 text-center text-slate-400"
                    >
                      {rows.length
                        ? `No ${tab === "staff" ? "staff" : "patients"} match that search.`
                        : `No ${tab === "staff" ? "staff" : "patients"} found.`}
                    </td>
                  </tr>
                )}

                {!loading &&
                  filtered.map((row) => (
                    <tr
                      key={tab === "staff" ? row.employeeId : row.patientId}
                      className="hover:bg-slate-50/60"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{row.name}</p>
                        <p className="text-xs text-slate-400">
                          {[row.code, row.role].filter(Boolean).join(" · ") ||
                            "—"}
                        </p>
                        {tab === "staff" && !row.code && (
                          <p className="text-xs text-amber-600">
                            No Employee ID - add one on the Staff page
                          </p>
                        )}
                      </td>

                      {tab === "patient" ? (
                        <>
                          {mode === "day" ? (
                            <td className="px-4 py-3 text-slate-600">
                              {row.contactNumber || "—"}
                            </td>
                          ) : (
                            <td className="px-4 py-3 font-semibold text-emerald-700">
                              {row.present || 0}
                            </td>
                          )}
                          <td className="px-4 py-3">
                            {canMarkAttendance && mode === "day" ? (
                              <select
                                value={row.status || ""}
                                disabled={savingId === row.patientId}
                                onChange={(e) =>
                                  e.target.value &&
                                  markPatient(row, e.target.value)
                                }
                                className={`rounded-lg border px-2.5 py-1.5 text-sm font-medium ${row.status ? STATUS_STYLES[row.status] : "border-slate-300 bg-white text-slate-500"}`}
                              >
                                <option value="">Not marked</option>
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                                <option value="Leave">Leave</option>
                              </select>
                            ) : (
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[row.status] || "bg-slate-50 text-slate-600 ring-slate-200"}`}
                              >
                                {row.status || "Not marked"}
                              </span>
                            )}
                          </td>
                        </>
                      ) : mode === "day" ? (
                        <>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {clockTime(row.inTime) || (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {clockTime(row.outTime) || (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {row.source === "self" ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                  {row.status || "Present"}
                                </span>
                                <span className="text-xs text-sky-700">
                                  QR attendance
                                </span>
                                {row.late && (
                                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                                    Late
                                  </span>
                                )}
                                {worked(row.inTime, row.outTime) && (
                                  <span className="text-xs text-slate-500">
                                    {worked(row.inTime, row.outTime)} worked
                                  </span>
                                )}
                                {row.inTime && !row.outTime && (
                                  <span className="text-xs text-slate-400">
                                    Checked in · awaiting check-out
                                  </span>
                                )}
                                {row.inTime && row.outTime && (
                                  <span className="text-xs text-slate-500">
                                    Check-out complete
                                  </span>
                                )}
                              </div>
                            ) : canMarkAttendance ? (
                              <div className="flex items-center gap-2">
                                <select
                                  value={row.status || ""}
                                  disabled={savingId === row.employeeId}
                                  onChange={(e) =>
                                    e.target.value && mark(row, e.target.value)
                                  }
                                  className={`rounded-lg border px-2.5 py-1.5 text-sm font-medium ring-1 ring-inset focus:outline-none ${row.status ? STATUS_STYLES[row.status] : "border-slate-300 bg-white text-slate-500 ring-transparent"}`}
                                >
                                  <option value="">Not marked</option>
                                  <option value="Present">Present</option>
                                  <option value="Absent">Absent</option>
                                  <option value="Leave">Leave</option>
                                </select>
                                {savingId === row.employeeId && (
                                  <span className="text-xs text-slate-400">
                                    saving...
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-slate-500">
                                {row.status || "Not marked"}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {row.contactNumber || (
                              <span className="text-rose-500">
                                No mobile number
                              </span>
                            )}
                          </td>
                          {canManageAttendanceQr && (
                            <td className="px-4 py-3">
                              <div className="flex flex-col items-start gap-1">
                                <span
                                  className={`text-xs font-semibold ${row.totpEnabled ? "text-emerald-700" : "text-amber-700"}`}
                                >
                                  {row.totpEnabled
                                    ? "Active"
                                    : "Awaiting employee setup"}
                                </span>
                                {row.totpEnabled && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      resetEmployeeAuthenticator(row)
                                    }
                                    disabled={totpBusy}
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                  >
                                    {totpBusy ? "Resetting..." : "Reset"}
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3 tabular-nums font-semibold text-emerald-700">
                            {row.present}
                          </td>
                          <td className="px-4 py-3 tabular-nums font-semibold text-rose-700">
                            {row.absent}
                          </td>
                          <td className="px-4 py-3 tabular-nums font-semibold text-amber-700">
                            {row.leave}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-500">
                            {row.late}
                          </td>
                        </>
                      )}

                      <td className="px-4 py-3 text-right">
                        {tab === "patient" ? (
                          <button
                            type="button"
                            onClick={() => downloadPatientRowPdf(row)}
                            title={`Download ${row.name}'s attendance PDF`}
                            aria-label={`Download ${row.name}'s attendance PDF`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                          >
                            <svg
                              className="h-[18px] w-[18px]"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M12 3v12" />
                              <path d="m7 11 5 5 5-5" />
                              <path d="M5 21h14" />
                            </svg>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => downloadStaffPdf(row)}
                            disabled={rowBusy === row.employeeId}
                            title={`Download ${row.name}'s month as PDF`}
                            aria-label={`Download ${row.name}'s attendance for the month`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                          >
                            {rowBusy === row.employeeId ? (
                              <span className="text-xs">...</span>
                            ) : (
                              <svg
                                className="h-[18px] w-[18px]"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M12 3v12" />
                                <path d="m7 11 5 5 5-5" />
                                <path d="M5 21h14" />
                              </svg>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        {tab === "staff" && (
          <p className="mt-4 text-xs text-slate-400">
            For one person&apos;s full month, open them from the Staff list -
            their page has its own attendance calendar, PDF and WhatsApp share.
          </p>
        )}
      </div>
    </div>
  );
}
