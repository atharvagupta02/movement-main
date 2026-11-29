import { getUserRole, ROLES, getRoleDisplayName } from "./roleCheck.js";

export const getAdminEmails = () => {
  const envAdmins =
    import.meta.env.VITE_ADMIN_EMAIL ||
    import.meta.env.VITE_ADMIN_EMAILS ||
    "";
  return envAdmins
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
};

export const isAdminEmail = (email) => {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const list = getAdminEmails();
  return (
    list.includes(clean) ||
    clean.includes("guptaphysio9") ||
    clean === "movementrehab.in@gmail.com" ||
    clean.includes("accountant") ||
    /^admin\d*\.movementrehab/i.test(clean)
  );
};

export const isEmployeeAdmin = (employee) => {
  if (!employee) return false;
  const role = getUserRole(employee);
  return (
    role === ROLES.SUPERADMIN ||
    role === ROLES.FOUNDER ||
    role === ROLES.COFOUNDER ||
    role === ROLES.ACCOUNTANT
  );
};

// Returns "Super Admin", "Founder", "Co-Founder", or null
export const getAdminRole = (employeeOrEmail) => {
  if (!employeeOrEmail) return null;
  const role = getUserRole(employeeOrEmail);
  if (role === ROLES.EMPLOYEE) return null;
  return getRoleDisplayName(employeeOrEmail);
};
