import jwt from "jsonwebtoken";
import Employee from "../models/employeeModels.js";
import { getUserRole, ROLES } from "../utils/roleCheck.js";

/**
 * Ensures req.userRole and req.caller are resolved from req.id (set by employeeAuth) or token.
 */
const resolveCaller = async (req) => {
  if (req.caller) {
    if (!req.userRole) {
      req.userRole = getUserRole(req.caller);
    }
    return req.caller;
  }
  let id = req.id;
  if (!id) {
    const rawToken = req.headers.token || req.headers.authorization;
    const token = rawToken?.startsWith("Bearer ")
      ? rawToken.slice(7)
      : rawToken;
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded?.id) {
          id = decoded.id;
          req.id = id;
        }
      } catch {}
    }
  }
  if (!id) return null;
  const caller = await Employee.findById(id)
    .select("personalDetails.email personalDetails.employeePost")
    .lean();
  req.caller = caller;
  req.userRole = getUserRole(caller);
  return caller;
};

/**
 * Superadmin-only guard. E.g. Recycle Bin, Permanent Delete, etc.
 */
export const superAdminOnly = async (req, res, next) => {
  try {
    const caller = await resolveCaller(req);
    if (!caller) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }
    const role = req.userRole || getUserRole(caller);
    if (role !== ROLES.SUPERADMIN) {
      return res.status(403).json({
        success: false,
        message: "Only Super Admin has access to this resource",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Write guard: Co-Founder (3 Admins) cannot feed any data (Read-only + Download).
 */
export const writePermissionGuard = async (req, res, next) => {
  try {
    const caller = await resolveCaller(req);
    if (!caller) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }
    const role = req.userRole || getUserRole(caller);
    if (role === ROLES.COFOUNDER) {
      return res.status(403).json({
        success: false,
        message:
          "Co-Founder has read-only access and cannot create or modify data.",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Edit guard: Only Super Admin, Founder and Accountant can edit existing records.
 * Co-Founder (read-only) and Employee (no edit access) cannot edit.
 */
export const editPermissionGuard = async (req, res, next) => {
  try {
    const caller = await resolveCaller(req);
    if (!caller) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }
    const role = req.userRole || getUserRole(caller);
    if (
      role !== ROLES.SUPERADMIN &&
      role !== ROLES.FOUNDER &&
      role !== ROLES.ACCOUNTANT
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to edit records.",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Guard that blocks Accountant from accessing non-accounting/non-reporting routes.
 * Accountant only has access to Accounts Management and Reports.
 */
export const reportViewPermissionGuard = async (req, res, next) => {
  try {
    const caller = await resolveCaller(req);
    if (!caller) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }

    const role = req.userRole || getUserRole(caller);
    if (
      ![
        ROLES.SUPERADMIN,
        ROLES.FOUNDER,
        ROLES.COFOUNDER,
        ROLES.ACCOUNTANT,
      ].includes(role)
    ) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to view reports.",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const nonAccountantGuard = async (req, res, next) => {
  try {
    const caller = await resolveCaller(req);
    const role = req.userRole || getUserRole(caller);
    // If caller is an Accountant, block them from this non-accounting route
    if (caller && role === ROLES.ACCOUNTANT) {
      return res.status(403).json({
        success: false,
        message:
          "Accountant only has access to Accounts Management and Reports.",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Delete guard: Only Super Admin can delete records. Founder, Co-Founder & Employee cannot delete.
 */
export const deletePermissionGuard = async (req, res, next) => {
  try {
    const caller = await resolveCaller(req);
    if (!caller) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }
    const role = req.userRole || getUserRole(caller);
    if (role !== ROLES.SUPERADMIN) {
      return res.status(403).json({
        success: false,
        message: "Only Super Admin can delete records.",
      });
    }
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
