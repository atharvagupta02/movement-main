import Employee from "../models/employeeModels.js";
import { isEmployeeAdmin, getAdminRole } from "../utils/adminCheck.js";

const adminOnly = async (req, res, next) => {
  try {
    if (!req.id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const caller = await Employee.findById(req.id)
      .select("personalDetails.email personalDetails.employeePost role")
      .lean();

    if (!caller) {
      return res.status(401).json({
        success: false,
        message: "Employee not found",
      });
    }

    if (!isEmployeeAdmin(caller)) {
      return res.status(403).json({
        success: false,
        message: "Only admin can perform this action",
        role: getAdminRole(caller),
      });
    }

    req.caller = caller;
    req.userRole = getAdminRole(caller);
    req.isAdmin = true;

    next();
  } catch (error) {
    console.error("adminOnly error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export default adminOnly;
