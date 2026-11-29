import { getUserRole, ROLES } from "./roleCheck.js";

export const getAdminEmails = () => {
  const envAdmins =
    process.env.ADMIN_EMAIL ||
    process.env.ADMIN_EMAILS ||
    process.env.VITE_ADMIN_EMAIL ||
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
    /^admin\d*\.movementrehab@gmail\.com$/i.test(clean)
  );
};

export const isEmployeeAdmin = (employee) => {
  if (!employee) return false;

  const email = employee?.personalDetails?.email || employee?.email || "";

  const post =
    employee?.personalDetails?.employeePost ||
    employee?.employeePost ||
    employee?.role ||
    "";

  const role = getUserRole(employee);

  if (isAdminEmail(email)) {
    return true;
  }

  const normalizedPost = String(post).trim().toLowerCase();

  if (
    normalizedPost.includes("super admin") ||
    normalizedPost.includes("superadmin") ||
    normalizedPost.includes("founder") ||
    normalizedPost.includes("co-founder") ||
    normalizedPost.includes("cofounder") ||
    normalizedPost === "admin" ||
    normalizedPost.includes("director")
  ) {
    return true;
  }

  return (
    role === ROLES.SUPERADMIN ||
    role === ROLES.FOUNDER ||
    role === ROLES.COFOUNDER
  );
};

export const getAdminRole = (employee) => {
  if (!employee) return null;

  const role = getUserRole(employee);

  if (isAdminEmail(employee?.personalDetails?.email || employee?.email)) {
    if (
      (employee?.personalDetails?.email || employee?.email || "")
        .toLowerCase()
        .includes("movementrehab.in@gmail.com")
    ) {
      return ROLES.SUPERADMIN;
    }

    return role === ROLES.EMPLOYEE ? ROLES.FOUNDER : role;
  }

  return role;
};
