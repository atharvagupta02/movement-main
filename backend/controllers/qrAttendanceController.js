import Attendance from "../models/attendanceModel.js";
import Employee from "../models/employeeModels.js";
import { getUserRole, ROLES } from "../utils/roleCheck.js";
import { istDayRange } from "../utils/attendanceDay.js";
import { publicRecord, punchRecord } from "../utils/punch.js";
import { verifyEmployeeCode } from "./totpController.js";
import { createLimiter } from "../utils/attemptLimiter.js";

const qrVerifyLimiter = createLimiter({
  max: 6,
  windowMs: 5 * 60 * 1000,
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * POST /api/attendance/qr/verify
 *
 * The clinic displays one permanent QR linking to /daily-attendance.
 * Employees enter their Employee ID and current TOTP code. The server
 * determines whether the next punch is check-in or check-out from today's
 * existing attendance record.
 */
export const verifyAttendanceQr = async (req, res) => {
  try {
    const { employeeId, code } = req.body || {};
    const cleanCode = String(code ?? "").trim();

    if (
      typeof employeeId !== "string" ||
      !employeeId.trim() ||
      !/^\d{6}$/.test(cleanCode)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Enter your Employee ID and the current 6-digit authenticator code.",
      });
    }

    const cleanEmployeeId = employeeId.trim().toUpperCase();
    const limiterKey = `${cleanEmployeeId}:${req.ip || "unknown"}`;
    const blockedSeconds = qrVerifyLimiter.blockedFor(limiterKey);

    if (blockedSeconds > 0) {
      return res.status(429).json({
        success: false,
        code: "TOO_MANY_ATTEMPTS",
        message: `Too many incorrect codes. Try again in ${blockedSeconds} seconds.`,
      });
    }

    const employee = await Employee.findOne({
      "personalDetails.employeeId": new RegExp(
        `^${escapeRegex(cleanEmployeeId)}$`,
        "i",
      ),
    }).select("+totp.secret +totp.lastCounter");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee ID not found.",
      });
    }

    if (employee.personalDetails?.status !== "Active") {
      return res.status(403).json({
        success: false,
        message: "Your employee account is inactive.",
      });
    }

    if ([ROLES.COFOUNDER, ROLES.ACCOUNTANT].includes(getUserRole(employee))) {
      return res.status(403).json({
        success: false,
        message:
          "This account has read-only access and cannot mark staff attendance.",
      });
    }

    if (!employee.totp?.enabled || !employee.totp?.secret) {
      return res.status(400).json({
        success: false,
        code: "NOT_ENROLLED",
        message:
          "Your authenticator is not set up. Sign in to your Staff Dashboard and complete Authenticator Setup first.",
      });
    }

    const now = new Date();
    const { start, end } = istDayRange(now);

    const existingAttendance = await Attendance.findOne({
      id: employee._id,
      type: "employee",
      date: { $gte: start, $lt: end },
    });

    if (existingAttendance?.inTime && existingAttendance?.outTime) {
      return res.status(409).json({
        success: false,
        code: "ALREADY_COMPLETE",
        message: "Your check-in and check-out are already recorded for today.",
      });
    }

    const totpCheck = await verifyEmployeeCode(employee, cleanCode);
    if (!totpCheck.valid) {
      qrVerifyLimiter.fail(limiterKey);
      return res.status(401).json({
        success: false,
        code: "INVALID_TOTP",
        message:
          totpCheck.reason === "NOT_ENROLLED"
            ? "Your authenticator is not set up. Sign in to your Staff Dashboard and complete Authenticator Setup first."
            : "Invalid or already-used authenticator code. Wait for the next code and try again.",
      });
    }

    // Spend the authenticator time-step atomically to prevent code replay.
    const previousCounter = employee.totp.lastCounter;
    const counterCondition =
      previousCounter === undefined || previousCounter === null
        ? {
            $or: [
              { "totp.lastCounter": { $exists: false } },
              { "totp.lastCounter": null },
            ],
          }
        : { "totp.lastCounter": previousCounter };

    const counterUpdate = await Employee.updateOne(
      { _id: employee._id, ...counterCondition },
      { $set: { "totp.lastCounter": totpCheck.timeStep } },
    );

    if (!counterUpdate.modifiedCount) {
      qrVerifyLimiter.fail(limiterKey);
      return res.status(401).json({
        success: false,
        code: "INVALID_TOTP",
        message:
          "This authenticator code has already been used. Wait for the next code.",
      });
    }

    const punched = await punchRecord({
      type: "employee",
      subjectId: employee._id,
      now,
    });

    if (punched.action === "done") {
      return res.status(409).json({
        success: false,
        code: "ALREADY_COMPLETE",
        message: "Your check-in and check-out are already recorded for today.",
      });
    }

    qrVerifyLimiter.clear(limiterKey);

    return res.status(punched.action === "in" ? 201 : 200).json({
      success: true,
      message:
        punched.action === "in"
          ? "Check-in recorded successfully."
          : "Check-out recorded successfully.",
      action: punched.action,
      nextAction: punched.action === "in" ? "out" : "done",
      employee: {
        personalDetails: {
          fullName: employee.personalDetails?.fullName || "Employee",
          employeeId: employee.personalDetails?.employeeId || cleanEmployeeId,
        },
      },
      data: publicRecord(punched.attendance),
    });
  } catch (error) {
    console.error("verifyAttendanceQr:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify attendance. Please try again.",
    });
  }
};
