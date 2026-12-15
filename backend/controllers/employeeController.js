import Employee from "../models/employeeModels.js";
import Otp from "../models/otpModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import sanitizeEmployee from "../utils/sanitizeEmployee.js";
import { archiveForRecycleBin } from "../utils/archiveForRecycleBin.js";
import { encryptPassword, decryptPassword } from "../utils/cryptoPassword.js";
import { isEmployeeAdmin } from "../utils/adminCheck.js";
import { sendEmail } from "../utils/sendEmail.js";

const addEmployee = async (req, res) => {
  const { name, role } = req.body;
  console.log("req.body add", req.body);
  try {
    // Check if employee with same name (case-insensitive) already exists
    const existingEmployee = await Employee.findOne({
      name: new RegExp(`^${name}$`, "i"),
    });

    if (existingEmployee) {
      return res
        .status(400)
        .json({ success: false, message: "Employee already exists" });
    }

    // Create and save new employee
    const newEmployee = new Employee({ name, role });
    await newEmployee.save();

    return res.status(201).json({
      success: true,
      message: "Employee added successfully",
      employee: newEmployee,
    });
  } catch (err) {
    console.error("Error in addEmployee:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};

const getAllEmployee = async (req, res) => {
  try {
    const employees = await Employee.find()
      .select("-personalDetails.password -totp.secret -totp.lastCounter")
      .sort({ createdAt: -1 });
    res.json({ success: true, employees });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Read-only employee directory for report pages (e.g. salary PDF labels).
// Exposes only display fields required by reports, never credentials or private profile data.
const getEmployeesForReports = async (req, res) => {
  try {
    const employees = await Employee.find()
      .select(
        "personalDetails.fullName personalDetails.employeeId personalDetails.employeePost personalDetails.employeeType",
      )
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, employees });
  } catch (error) {
    console.error("getEmployeesForReports error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch employee directory for reports",
    });
  }
};

const updateAttendance = async (req, res) => {
  const { empId, date, status } = req.body;
  const month = date.slice(0, 7);

  console.log("req.bosy attendenace", req?.body);

  try {
    const employee = await Employee.findById(empId);
    if (!employee)
      return res.json({ success: false, message: "Employee not found" });

    if (!employee?.attendance) employee.attendance = {};
    if (!employee?.attendance[month]) employee.attendance[month] = {};
    employee.attendance[month][date] = status;

    await employee.save();
    console.log("employee", employee?.attendance[month][date]);

    res.json({ success: true, message: "Attendance updated", data: employee });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const createEmployee = async (req, res) => {
  try {
    const {
      employeeId,
      fullName,
      qualification,
      registrationNo,
      experience,
      contactNumber,
      email,
      password,
      workingBranch,
      status,
      employeeType,
      employeePost,
      joiningDate,
      exitDate,
    } = req.body;

    const loginEmployeeId = req.id;

    console.log("loginEmployeeId", loginEmployeeId);
    const loginEmployee = await Employee.findById(loginEmployeeId);

    if (!loginEmployee) {
      return res.status(401).json({
        success: false,
        message: "Employee not found",
      });
    }
    console.log("employee", loginEmployee);
    // ✅ Check admin
    if (!isEmployeeAdmin(loginEmployee)) {
      return res.status(403).json({
        success: false,
        message: "Only admin can perform this action",
      });
    }

    console.log("login employee, , ,  , , ,", loginEmployee);

    console.log("create employee", req.body);

    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanEmpId = (employeeId || "").trim().toUpperCase();
    const numExperience = experience === "" ? 0 : Number(experience) || 0;

    if (
      !fullName ||
      !qualification ||
      !contactNumber ||
      !cleanEmail ||
      !password ||
      !employeeType ||
      !workingBranch ||
      !status ||
      !joiningDate ||
      !cleanEmpId
    ) {
      return res.status(400).json({
        success: false,
        message: "Required fields missing",
      });
    }

    if (!/^[0-9]{10}$/.test(contactNumber)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact number",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email format",
      });
    }

    // Check duplicate email
    const existingEmail = await Employee.findOne({
      "personalDetails.email": cleanEmail,
    });
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: "An employee with this email already exists",
      });
    }

    // Check duplicate employeeId
    const existingEmpId = await Employee.findOne({
      "personalDetails.employeeId": cleanEmpId,
    });
    if (existingEmpId) {
      return res.status(400).json({
        success: false,
        message: `Employee ID "${cleanEmpId}" already exists`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const encryptedPassword = encryptPassword(password);

    const employee = await Employee.create({
      personalDetails: {
        employeeId: cleanEmpId,
        fullName: fullName.trim(),
        qualification: qualification.trim(),
        registrationNo: (registrationNo || "").trim() || "No Registration No.",
        experience: numExperience,
        contactNumber: contactNumber.trim(),
        email: cleanEmail,
        password: hashedPassword,
        encryptedPassword,
        workingBranch: workingBranch.trim(),
        status,
        employeeType,
        employeePost: (employeePost || "").trim() || "No Post",
        joiningDate,
        exitDate: exitDate || null,
      },
    });

    res.status(201).json({
      success: true,
      message: "Employee created successfully",
      employee: sanitizeEmployee(employee),
    });
  } catch (error) {
    console.error("createEmployee error:", error);
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || "";
      const isEmail = field.includes("email");
      return res.status(400).json({
        success: false,
        message: isEmail
          ? "An employee with this email already exists"
          : "An employee with this ID already exists",
      });
    }
    if (error.name === "ValidationError") {
      const firstMsg =
        Object.values(error.errors || {})[0]?.message || error.message;
      return res.status(400).json({
        success: false,
        message: firstMsg || "Validation error",
      });
    }
    res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

const getEmployeeById = async (req, res) => {
  try {
    const isAdmin =
      req.isAdmin !== undefined
        ? req.isAdmin
        : isEmployeeAdmin(
            req.caller ||
              (await Employee.findById(req.id)
                .select("personalDetails.email personalDetails.employeePost")
                .lean()),
          );

    const query = Employee.findById(req.params.id)
      .populate("patientLook.patientId")
      .populate({
        path: "attendance",
        options: { sort: { createdAt: -1 }, limit: 100 },
      })
      .lean();

    if (isAdmin) {
      query.select(
        "+personalDetails.encryptedPassword +personalDetails.password",
      );
    } else {
      query.select(
        "-personalDetails.password -personalDetails.encryptedPassword -totp.secret -totp.lastCounter",
      );
    }

    const employee = await query;
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const empObj = { ...employee };
    if (isAdmin) {
      if (empObj.personalDetails?.encryptedPassword) {
        empObj.personalDetails.password = decryptPassword(
          empObj.personalDetails.encryptedPassword,
        );
      } else if (
        empObj.personalDetails?.password &&
        !/^\$2[aby]\$/.test(empObj.personalDetails.password)
      ) {
        // Plaintext fallback
      } else {
        empObj.personalDetails.password = "";
      }
    }
    if (empObj.personalDetails) {
      delete empObj.personalDetails.encryptedPassword;
    }
    if (empObj.totp) {
      delete empObj.totp.secret;
      delete empObj.totp.lastCounter;
    }

    res.status(200).json({
      success: true,
      message: "Employee fetched successfully",
      employee: empObj,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Error fetching employee",
    });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const {
      employeeId,
      fullName,
      qualification,
      registrationNo,
      experience,
      contactNumber,
      email,
      password,
      employeeType,
      employeePost,
      joiningDate,
      workingBranch,
      status,
      exitDate,
    } = req.body;

    const employeeExist = await Employee.findById(req.params.id).select(
      "+personalDetails.password +personalDetails.encryptedPassword",
    );
    if (!employeeExist) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    if (email) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email format",
        });
      }
      const newEmail = email.trim().toLowerCase();
      const currentEmail = employeeExist.personalDetails?.email
        ?.trim()
        .toLowerCase();
      if (newEmail !== currentEmail) {
        const existing = await Employee.findOne({
          "personalDetails.email": newEmail,
          _id: { $ne: req.params.id },
        });
        if (existing) {
          return res.status(400).json({
            success: false,
            message: "An employee with this email already exists",
          });
        }
      }
    }

    // This update replaces personalDetails wholesale, so an omitted password
    // would wipe the stored credential. Keep the existing hash instead, and
    // only re-hash when the caller actually sends a new password.
    const nextPassword = password
      ? await bcrypt.hash(password, 10)
      : employeeExist.personalDetails?.password;
    const nextEncryptedPassword = password
      ? encryptPassword(password)
      : employeeExist.personalDetails?.encryptedPassword;

    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      {
        personalDetails: {
          employeeId,
          fullName,
          qualification,
          registrationNo,
          experience,
          contactNumber,
          email: email
            ? email.trim().toLowerCase()
            : employeeExist.personalDetails?.email,
          password: nextPassword,
          encryptedPassword: nextEncryptedPassword,
          workingBranch,
          status,
          employeeType,
          employeePost,
          joiningDate,
          exitDate,
        },
      },
      { new: true },
    );
    res.status(200).json({
      success: true,
      message: "Employee updated successfully",
      employee: sanitizeEmployee(employee),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Error updating employee",
    });
  }
};

const deleteEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    await archiveForRecycleBin({
      label: `Employee: ${employee.personalDetails.fullName}`,
      records: [{ model: Employee, document: employee }],
      deletedBy: req.id,
    });
    await Employee.findByIdAndDelete(req.params.id);
    res.status(200).json({
      success: true,
      message: "Employee moved to the recycle bin",
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Error delete patient",
    });
  }
};

const loginEmployee = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const employee = await Employee.findOne({
      "personalDetails.email": email,
    }).select("+personalDetails.password");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const stored = employee.personalDetails.password;
    const isHashed = /^\$2[aby]\$/.test(stored);

    let valid;
    if (isHashed) {
      valid = await bcrypt.compare(password, stored);
    } else {
      // Legacy row still holding a plaintext password. Accept it once, then
      // upgrade it in place so the next login goes through bcrypt. Remove this
      // branch once scripts/hashEmployeePasswords.js has run everywhere.
      valid = stored === password;
      if (valid) {
        // updateOne, not save(): save() revalidates the whole document, so a
        // row with pre-existing invalid data could never log in again.
        await Employee.updateOne(
          { _id: employee._id },
          {
            $set: {
              "personalDetails.password": await bcrypt.hash(password, 10),
            },
          },
        );
        console.warn(
          `Upgraded plaintext password to bcrypt for ${employee.personalDetails.employeeId}`,
        );
      }
    }

    if (!valid) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign({ id: employee._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });
    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      employee: sanitizeEmployee(employee),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Error fetching employee",
    });
  }
};

/**
 * POST /api/employee/forgotPassword
 * Body: { email }
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const employee = await Employee.findOne({
      "personalDetails.email": cleanEmail,
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "No staff account found with this email address",
      });
    }

    // Generate 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Store in Otp collection with 10-minute TTL
    await Otp.deleteMany({ email: cleanEmail });
    await Otp.create({ email: cleanEmail, otp });

    console.log(`[ForgotPassword] Generated OTP for ${cleanEmail}: ${otp}`);

    const name = employee.personalDetails?.fullName || "Staff Member";
    const subject = `Movement Rehab Verification Code: ${otp}`;
    const text = `Hello ${name},\n\nYour Movement Rehab verification OTP is: ${otp}\n\nThis OTP is valid for 10 minutes. If you did not request a password reset, please ignore this email.\n\nMovement Rehab Clinic`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Movement Rehab Verification Code</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center">
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 520px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden;">
                <tr>
                  <td style="background-color: #0B4BAA; padding: 24px; text-align: center;">
                    <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: bold; letter-spacing: 0.5px;">Movement Rehab</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 32px 28px;">
                    <p style="font-size: 15px; color: #1e293b; margin-top: 0;">Hello <strong>${name}</strong>,</p>
                    <p style="font-size: 14px; color: #475569; line-height: 1.6;">We received a request to reset your password for the Movement Rehab Staff Portal. Enter the verification code below to proceed:</p>
                    <div style="text-align: center; margin: 28px 0;">
                      <span style="display: inline-block; font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #0B4BAA; background-color: #f0f7ff; padding: 14px 28px; border-radius: 8px; border: 2px dashed #0B4BAA;">${otp}</span>
                    </div>
                    <p style="font-size: 13px; color: #64748b; line-height: 1.5;">This OTP is valid for <strong>10 minutes</strong>. Do not share this code with anyone.</p>
                    <p style="font-size: 13px; color: #94a3b8; line-height: 1.5; margin-bottom: 0;">If you did not request this, please ignore this email.</p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f1f5f9; padding: 14px 28px; text-align: center; border-top: 1px solid #e2e8f0;">
                    <p style="font-size: 11px; color: #64748b; margin: 0;">Movement Rehab • Confidential Staff Communication</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const emailResult = await sendEmail({
      to: cleanEmail,
      subject,
      text,
      html,
    });

    if (!emailResult.sent && !emailResult.simulated) {
      return res.status(500).json({
        success: false,
        message: `Failed to send email to ${cleanEmail}: ${emailResult.error}`,
      });
    }

    if (emailResult.simulated) {
      return res.status(200).json({
        success: true,
        message:
          "Email SMTP credentials are not configured in backend/.env yet. Please configure EMAIL_USER and EMAIL_PASS to receive live emails in your Gmail inbox.",
        simulated: true,
        devOtp: otp,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Verification OTP has been sent directly to ${cleanEmail}. Please check your inbox.`,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error processing forgot password request",
    });
  }
};

/**
 * POST /api/employee/verifyOtp
 * Body: { email, otp }
 */
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body || {};
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = String(otp).trim();

    const record = await Otp.findOne({
      email: cleanEmail,
      otp: cleanOtp,
    });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP. Please check and try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully.",
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error verifying OTP",
    });
  }
};

/**
 * POST /api/employee/resetPassword
 * Body: { email, otp, newPassword }
 */
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {};
    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP, and new password are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = String(otp).trim();

    const otpRecord = await Otp.findOne({
      email: cleanEmail,
      otp: cleanOtp,
    });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP. Please request a new one.",
      });
    }

    const employee = await Employee.findOne({
      "personalDetails.email": cleanEmail,
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const encryptedPassword = encryptPassword(newPassword);

    await Employee.updateOne(
      { _id: employee._id },
      {
        $set: {
          "personalDetails.password": hashedPassword,
          "personalDetails.encryptedPassword": encryptedPassword,
        },
      },
    );

    // Clear OTP after successful reset
    await Otp.deleteMany({ email: cleanEmail });

    console.log(
      `[ResetPassword] Password successfully updated for ${cleanEmail}`,
    );

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error resetting password",
    });
  }
};

export {
  getEmployeesForReports,
  createEmployee,
  addEmployee,
  getAllEmployee,
  updateAttendance,
  getEmployeeById,
  updateEmployee,
  deleteEmployeeById,
  loginEmployee,
  forgotPassword,
  verifyOtp,
  resetPassword,
};
