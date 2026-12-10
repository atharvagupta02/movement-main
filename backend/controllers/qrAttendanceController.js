import crypto from "node:crypto";
import Attendance from "../models/attendanceModel.js";
import AttendanceQrSession from "../models/attendanceQrSessionModel.js";
import Employee from "../models/employeeModels.js";
import { istDayRange } from "../utils/attendanceDay.js";
import { publicRecord, punchRecord } from "../utils/punch.js";
import { verifyEmployeeCode } from "./totpController.js";
import { createLimiter } from "../utils/attemptLimiter.js";

const QR_TTL_MS = 5 * 60 * 1000;
const qrVerifyLimiter = createLimiter({ max: 6, windowMs: 5 * 60 * 1000 });

const hashToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createAttendanceQrSession = async (req, res) => {
  try {
    const action = req.body?.action;

    if (!["in", "out"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Choose check-in or check-out before generating the QR.",
      });
    }

    const now = new Date();
    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + QR_TTL_MS);

    // Only the latest QR for a given action remains active. Generating a new
    // check-in QR invalidates older check-in QRs, without affecting check-out.
    await AttendanceQrSession.updateMany(
      { action, expiresAt: { $gt: now } },
      { $set: { expiresAt: now } },
    );

    await AttendanceQrSession.create({
      tokenHash: hashToken(token),
      action,
      expiresAt,
      createdBy: req.id,
    });

    return res.status(201).json({
      success: true,
      token,
      action,
      expiresAt,
      expiresInSeconds: QR_TTL_MS / 1000,
    });
  } catch (error) {
    console.error("createAttendanceQrSession:", error);
    return res.status(500).json({
      success: false,
      message: "Could not generate attendance QR.",
    });
  }
};

export const verifyAttendanceQr = async (req, res) => {
  try {
    const { qrToken, employeeId, code } = req.body || {};

    if (
      typeof qrToken !== "string" ||
      qrToken.length < 30 ||
      !employeeId ||
      !/^\d{6}$/.test(String(code || ""))
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Scan the attendance QR and enter your Employee ID and 6-digit authenticator code.",
      });
    }

    const now = new Date();
    const tokenHash = hashToken(qrToken);
    const qrSession = await AttendanceQrSession.findOne({
      tokenHash,
      expiresAt: { $gt: now },
    }).select("+tokenHash");

    if (!qrSession) {
      return res.status(410).json({
        success: false,
        code: "QR_EXPIRED",
        message:
          "This attendance QR has expired. Ask the admin to generate a new one.",
      });
    }

    const cleanEmployeeId = String(employeeId).trim().toUpperCase();
    const limiterKey = `${cleanEmployeeId}:${req.ip || "unknown"}`;
    const blockedSeconds = qrVerifyLimiter.blockedFor(limiterKey);
    if (blockedSeconds > 0) {
      return res.status(429).json({
        success: false,
        code: "TOO_MANY_ATTEMPTS",
        message: `Too many incorrect authenticator codes. Try again in ${blockedSeconds} seconds.`,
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

    if (!employee.totp?.enabled || !employee.totp?.secret) {
      return res.status(400).json({
        success: false,
        code: "NOT_ENROLLED",
        message:
          "Your authenticator is not set up. Ask the admin to enroll your TOTP first.",
      });
    }

    if (qrSession.usedBy.some((id) => String(id) === String(employee._id))) {
      return res.status(409).json({
        success: false,
        code: "QR_ALREADY_USED",
        message:
          "You have already used this QR. Ask the admin for a new one if needed.",
      });
    }

    const totpCheck = await verifyEmployeeCode(employee, String(code));
    if (!totpCheck.valid) {
      qrVerifyLimiter.fail(limiterKey);
      return res.status(401).json({
        success: false,
        code: "INVALID_TOTP",
        message:
          totpCheck.reason === "NOT_ENROLLED"
            ? "Your authenticator is not set up. Ask the admin for help."
            : "Invalid or already-used authenticator code. Wait for the next code and try again.",
      });
    }

    const { start, end } = istDayRange(now);
    const existingAttendance = await Attendance.findOne({
      id: employee._id,
      type: "employee",
      date: { $gte: start, $lt: end },
    });

    const expectedAction = !existingAttendance?.inTime
      ? "in"
      : !existingAttendance.outTime
        ? "out"
        : "done";

    if (expectedAction === "done") {
      return res.status(409).json({
        success: false,
        code: "ALREADY_COMPLETE",
        message: "Your check-in and check-out are already recorded for today.",
      });
    }

    if (expectedAction !== qrSession.action) {
      return res.status(409).json({
        success: false,
        code: "WRONG_QR_ACTION",
        message:
          qrSession.action === "in"
            ? "This is a check-in QR, but you have already checked in."
            : "This is a check-out QR. You must check in first.",
      });
    }

    // Atomically claim this QR for this employee. The session remains usable
    // by other employees until expiry, but this employee cannot reuse it.
    const claimedSession = await AttendanceQrSession.findOneAndUpdate(
      {
        _id: qrSession._id,
        expiresAt: { $gt: new Date() },
        usedBy: { $ne: employee._id },
      },
      { $addToSet: { usedBy: employee._id } },
      { new: true },
    );

    if (!claimedSession) {
      return res.status(410).json({
        success: false,
        code: "QR_EXPIRED_OR_USED",
        message:
          "This QR has expired or has already been used by you. Ask the admin for a new QR.",
      });
    }

    // Spend the TOTP time-step atomically so the same authenticator code cannot
    // be replayed with another QR session.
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

    if (punched.action !== qrSession.action) {
      return res.status(409).json({
        success: false,
        code: "ATTENDANCE_STATE_CHANGED",
        message:
          "Your attendance status changed. Ask the admin for a fresh QR.",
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
      message: "Could not verify attendance QR.",
    });
  }
};
