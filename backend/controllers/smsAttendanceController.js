import crypto from "crypto";
import jwt from "jsonwebtoken";
import twilio from "twilio";
import Attendance from "../models/attendanceModel.js";
import Employee from "../models/employeeModels.js";
import { istDayRange } from "../utils/attendanceDay.js";
import { createLimiter } from "../utils/attemptLimiter.js";
import { publicRecord, punchRecord } from "../utils/punch.js";
import sanitizeEmployee from "../utils/sanitizeEmployee.js";

const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const REQUEST_WINDOW_MS = 10 * 60 * 1000;
const VERIFY_WINDOW_MS = 15 * 60 * 1000;
const requestById = createLimiter({ max: 3, windowMs: REQUEST_WINDOW_MS });
const requestByIp = createLimiter({ max: 10, windowMs: REQUEST_WINDOW_MS });
const verifyById = createLimiter({ max: 8, windowMs: VERIFY_WINDOW_MS });
const verifyByIp = createLimiter({ max: 30, windowMs: VERIFY_WINDOW_MS });

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const idMatcher = (value) =>
  new RegExp(`^${escapeRegex(String(value).trim())}$`, "i");

const maskMobile = (value) =>
  `******${String(value || "")
    .replace(/\D/g, "")
    .slice(-4)}`;
const hashOtp = (employeeId, code) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(`${employeeId}:${code}`)
    .digest("hex");

const getNextAction = async (employeeId) => {
  const { start, end } = istDayRange();
  const attendance = await Attendance.findOne({
    id: employeeId,
    type: "employee",
    date: { $gte: start, $lt: end },
  });

  if (!attendance || !attendance.inTime) return "in";
  if (!attendance.outTime) return "out";
  return "done";
};

const getSmsConfiguration = () => {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER } =
    process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
    return null;
  }
  return { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER };
};

const formatIndianMobile = (mobile) => {
  const digits = String(mobile || "").replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return null;
};

const sendSmsOtp = async (employee) => {
  const config = getSmsConfiguration();
  if (!config) {
    const error = new Error(
      "SMS service is not configured. Add the Twilio credentials to the backend environment.",
    );
    error.status = 503;
    throw error;
  }

  const to = formatIndianMobile(employee.personalDetails?.contactNumber);
  if (!to) {
    const error = new Error(
      "A valid 10-digit registered mobile number is required for SMS attendance.",
    );
    error.status = 400;
    throw error;
  }

  const now = new Date();
  const lastSentAt = employee.smsAttendanceOtp?.lastSentAt;
  if (
    lastSentAt &&
    now.getTime() - new Date(lastSentAt).getTime() < RESEND_COOLDOWN_MS
  ) {
    const error = new Error(
      "Please wait one minute before requesting another OTP.",
    );
    error.status = 429;
    throw error;
  }

  const nextAction = await getNextAction(employee._id);
  if (nextAction === "done") {
    const error = new Error(
      "Your check-in and check-out are already recorded for today.",
    );
    error.status = 409;
    error.code = "ALREADY_COMPLETE";
    throw error;
  }

  const code = crypto.randomInt(0, 1000000).toString().padStart(6, "0");
  employee.smsAttendanceOtp = {
    codeHash: hashOtp(employee._id, code),
    action: nextAction,
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    lastSentAt: now,
    attempts: 0,
  };
  await employee.save();

  try {
    const client = twilio(config.TWILIO_ACCOUNT_SID, config.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      from: config.TWILIO_PHONE_NUMBER,
      to,
      body: `Movement Rehab ${nextAction === "in" ? "check-in" : "check-out"} OTP: ${code}. Valid for 5 minutes. Do not share this code.`,
    });
  } catch (error) {
    await Employee.updateOne(
      { _id: employee._id },
      {
        $unset: {
          "smsAttendanceOtp.codeHash": 1,
          "smsAttendanceOtp.action": 1,
          "smsAttendanceOtp.expiresAt": 1,
          "smsAttendanceOtp.lastSentAt": 1,
          "smsAttendanceOtp.attempts": 1,
        },
      },
    );
    console.error("Twilio SMS send failed:", error.message);
    const smsError = new Error(
      "Could not send SMS OTP. Check the Twilio credentials, sender number and SMS permissions.",
    );
    smsError.status = 502;
    throw smsError;
  }

  return {
    success: true,
    action: nextAction,
    maskedMobile: maskMobile(employee.personalDetails?.contactNumber),
    expiresInSeconds: OTP_TTL_MS / 1000,
    message: `OTP sent to ${maskMobile(employee.personalDetails?.contactNumber)} for ${nextAction === "in" ? "check-in" : "check-out"}.`,
  };
};

const consumeOtpAndPunch = async (employee, code) => {
  if (!/^\d{6}$/.test(String(code || ""))) {
    return { ok: false, status: 400, message: "Enter the 6-digit SMS OTP." };
  }

  const otp = employee.smsAttendanceOtp || {};
  if (!otp.codeHash || !otp.action || !otp.expiresAt) {
    return {
      ok: false,
      status: 400,
      message: "Request a new SMS OTP before marking attendance.",
    };
  }

  const now = new Date();
  if (new Date(otp.expiresAt).getTime() <= now.getTime()) {
    await Employee.updateOne(
      { _id: employee._id },
      {
        $unset: {
          "smsAttendanceOtp.codeHash": 1,
          "smsAttendanceOtp.action": 1,
          "smsAttendanceOtp.expiresAt": 1,
          "smsAttendanceOtp.attempts": 1,
        },
      },
    );
    return {
      ok: false,
      status: 400,
      message: "OTP expired. Request a new SMS OTP.",
    };
  }

  const actualHash = hashOtp(employee._id, String(code));
  const expectedBuffer = Buffer.from(otp.codeHash, "hex");
  const actualBuffer = Buffer.from(actualHash, "hex");
  const valid =
    expectedBuffer.length === actualBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, actualBuffer);

  if (!valid) {
    const attempts = Number(otp.attempts || 0) + 1;
    if (attempts >= MAX_OTP_ATTEMPTS) {
      await Employee.updateOne(
        { _id: employee._id },
        {
          $unset: {
            "smsAttendanceOtp.codeHash": 1,
            "smsAttendanceOtp.action": 1,
            "smsAttendanceOtp.expiresAt": 1,
            "smsAttendanceOtp.attempts": 1,
          },
        },
      );
      return {
        ok: false,
        status: 429,
        message: "Too many incorrect OTP attempts. Request a new OTP.",
      };
    }
    await Employee.updateOne(
      { _id: employee._id },
      { $set: { "smsAttendanceOtp.attempts": attempts } },
    );
    return {
      ok: false,
      status: 401,
      message: "Incorrect OTP. Please try again.",
    };
  }

  const currentAction = await getNextAction(employee._id);
  if (currentAction !== otp.action) {
    await Employee.updateOne(
      { _id: employee._id },
      {
        $unset: {
          "smsAttendanceOtp.codeHash": 1,
          "smsAttendanceOtp.action": 1,
          "smsAttendanceOtp.expiresAt": 1,
          "smsAttendanceOtp.attempts": 1,
        },
      },
    );
    return {
      ok: false,
      status: 409,
      message: "Attendance status changed. Request a fresh OTP.",
    };
  }

  // Atomically consume the code so it cannot be used twice in concurrent requests.
  const consumed = await Employee.findOneAndUpdate(
    {
      _id: employee._id,
      "smsAttendanceOtp.codeHash": otp.codeHash,
      "smsAttendanceOtp.action": otp.action,
      "smsAttendanceOtp.expiresAt": { $gt: now },
    },
    {
      $unset: {
        "smsAttendanceOtp.codeHash": 1,
        "smsAttendanceOtp.action": 1,
        "smsAttendanceOtp.expiresAt": 1,
        "smsAttendanceOtp.attempts": 1,
      },
    },
    { new: false },
  );

  if (!consumed) {
    return {
      ok: false,
      status: 409,
      message: "This OTP has already been used. Request a new OTP.",
    };
  }

  const punched = await punchRecord({
    type: "employee",
    subjectId: employee._id,
  });
  if (punched.action === "done" || punched.action !== otp.action) {
    return {
      ok: false,
      status: 409,
      message: "Attendance has already been recorded. Refresh and try again.",
    };
  }

  return { ok: true, action: punched.action, attendance: punched.attendance };
};

const makeLimiterKeys = (req, employeeKey) => ({
  idKey: `${req.ip}|${String(employeeKey).trim().toLowerCase()}`,
  ipKey: req.ip || "unknown",
});

const blockedFor = (idLimiter, ipLimiter, keys) =>
  Math.max(idLimiter.blockedFor(keys.idKey), ipLimiter.blockedFor(keys.ipKey));

const rateLimitResponse = (res, seconds) =>
  res.status(429).json({
    success: false,
    message: `Too many attempts. Try again in ${Math.ceil(seconds / 60)} minute(s).`,
    code: "TOO_MANY_ATTEMPTS",
    retryAfterSeconds: seconds,
  });

export const requestSelfAttendanceOtp = async (req, res) => {
  try {
    const employee = await Employee.findById(req.id).select(
      "+smsAttendanceOtp.lastSentAt",
    );
    if (!employee)
      return res
        .status(404)
        .json({ success: false, message: "Employee not found." });
    if (employee.personalDetails?.status !== "Active") {
      return res
        .status(403)
        .json({
          success: false,
          message: "This employee account is inactive.",
        });
    }
    const keys = makeLimiterKeys(req, employee._id);
    const blocked = blockedFor(requestById, requestByIp, keys);
    if (blocked) return rateLimitResponse(res, blocked);
    const result = await sendSmsOtp(employee);
    requestById.fail(keys.idKey);
    requestByIp.fail(keys.ipKey);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Could not send attendance OTP.",
      ...(error.code ? { code: error.code } : {}),
    });
  }
};

export const verifySelfAttendanceOtp = async (req, res) => {
  try {
    const employee = await Employee.findById(req.id).select(
      "+smsAttendanceOtp.codeHash +smsAttendanceOtp.action +smsAttendanceOtp.expiresAt +smsAttendanceOtp.attempts",
    );
    if (!employee)
      return res
        .status(404)
        .json({ success: false, message: "Employee not found." });
    const keys = makeLimiterKeys(req, employee._id);
    const blocked = blockedFor(verifyById, verifyByIp, keys);
    if (blocked) return rateLimitResponse(res, blocked);

    const result = await consumeOtpAndPunch(employee, req.body?.code);
    if (!result.ok) {
      verifyById.fail(keys.idKey);
      verifyByIp.fail(keys.ipKey);
      return res
        .status(result.status)
        .json({ success: false, message: result.message });
    }
    verifyById.clear(keys.idKey);
    verifyByIp.clear(keys.ipKey);
    return res.status(result.action === "in" ? 201 : 200).json({
      success: true,
      action: result.action,
      message:
        result.action === "in"
          ? `Check-in marked${result.attendance.late ? " (late)" : ""}`
          : "Check-out marked",
      data: publicRecord(result.attendance),
    });
  } catch (error) {
    console.error("verifySelfAttendanceOtp:", error);
    return res
      .status(500)
      .json({ success: false, message: "Could not verify attendance OTP." });
  }
};

export const requestEmployeePunchOtp = async (req, res) => {
  try {
    const employeeId = String(req.body?.employeeId || "").trim();
    if (!employeeId)
      return res
        .status(400)
        .json({ success: false, message: "Enter your Employee ID." });
    const keys = makeLimiterKeys(req, employeeId);
    const blocked = blockedFor(requestById, requestByIp, keys);
    if (blocked) return rateLimitResponse(res, blocked);

    const employee = await Employee.findOne({
      "personalDetails.employeeId": idMatcher(employeeId),
    }).select("+smsAttendanceOtp.lastSentAt");

    if (!employee || employee.personalDetails?.status !== "Active") {
      return res
        .status(404)
        .json({
          success: false,
          message: "Active employee not found for this Employee ID.",
        });
    }

    const result = await sendSmsOtp(employee);
    requestById.fail(keys.idKey);
    requestByIp.fail(keys.ipKey);
    return res.status(200).json(result);
  } catch (error) {
    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Could not send attendance OTP.",
      ...(error.code ? { code: error.code } : {}),
    });
  }
};

export const verifyEmployeePunchOtp = async (req, res) => {
  try {
    const employeeId = String(req.body?.employeeId || "").trim();
    if (!employeeId)
      return res
        .status(400)
        .json({ success: false, message: "Employee ID is required." });
    const keys = makeLimiterKeys(req, employeeId);
    const blocked = blockedFor(verifyById, verifyByIp, keys);
    if (blocked) return rateLimitResponse(res, blocked);

    const employee = await Employee.findOne({
      "personalDetails.employeeId": idMatcher(employeeId),
      "personalDetails.status": "Active",
    }).select(
      "+smsAttendanceOtp.codeHash +smsAttendanceOtp.action +smsAttendanceOtp.expiresAt +smsAttendanceOtp.attempts",
    );

    if (!employee) {
      verifyById.fail(keys.idKey);
      verifyByIp.fail(keys.ipKey);
      return res
        .status(401)
        .json({ success: false, message: "Employee ID or OTP is incorrect." });
    }

    const result = await consumeOtpAndPunch(employee, req.body?.code);
    if (!result.ok) {
      verifyById.fail(keys.idKey);
      verifyByIp.fail(keys.ipKey);
      return res
        .status(result.status)
        .json({ success: false, message: result.message });
    }

    verifyById.clear(keys.idKey);
    verifyByIp.clear(keys.ipKey);
    const response = {
      success: true,
      action: result.action,
      message:
        result.action === "in"
          ? `Check-in marked${result.attendance.late ? " (late)" : ""}`
          : "Check-out marked",
      data: publicRecord(result.attendance),
      employee: sanitizeEmployee(employee),
    };

    if (result.action === "in") {
      response.token = jwt.sign({ id: employee._id }, process.env.JWT_SECRET, {
        expiresIn: "12h",
      });
    }

    return res.status(result.action === "in" ? 201 : 200).json(response);
  } catch (error) {
    console.error("verifyEmployeePunchOtp:", error);
    return res
      .status(500)
      .json({ success: false, message: "Could not verify attendance OTP." });
  }
};
