export const ROLES = {
  SUPERADMIN: "superadmin",
  FOUNDER: "founder",
  COFOUNDER: "cofounder",
  ACCOUNTANT: "accountant",
  EMPLOYEE: "employee",
};

export const getStoredEmployee = () => {
  if (typeof window === "undefined" || !window.localStorage) return null;

  try {
    const raw =
      localStorage.getItem("loginEmployeeData") ||
      localStorage.getItem("employeeData");

    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const getUserRole = (employeeOrEmail) => {
  let target = employeeOrEmail;

  if (!target) {
    target = getStoredEmployee();
  }

  if (!target) {
    return ROLES.EMPLOYEE;
  }

  const email = (
    typeof target === "string"
      ? target
      : target?.personalDetails?.email || target?.email || ""
  )
    .trim()
    .toLowerCase();

  const post = (
    typeof target === "object"
      ? target?.personalDetails?.employeePost ||
        target?.employeePost ||
        target?.role ||
        target?.post ||
        ""
      : ""
  )
    .trim()
    .toLowerCase();

  if (
    email === "movementrehab.in@gmail.com" ||
    post.includes("super admin") ||
    post.includes("superadmin")
  ) {
    return ROLES.SUPERADMIN;
  }

  if (
    email === "admin1.movementrehab@gmail.com" ||
    email === "admin2.movementrehab@gmail.com" ||
    email === "admin3.movementrehab@gmail.com" ||
    /^admin\d*\.movementrehab/i.test(email) ||
    post.includes("co-founder") ||
    post.includes("cofounder")
  ) {
    return ROLES.COFOUNDER;
  }

  if (
    email.includes("guptaphysio9") ||
    post === "founder" ||
    post.includes("founder") ||
    post.includes("director")
  ) {
    return ROLES.FOUNDER;
  }

  if (
    email.includes("accountant") ||
    email.includes("accounts") ||
    post.includes("accountant") ||
    post.includes("accounts") ||
    post.includes("account manager")
  ) {
    return ROLES.ACCOUNTANT;
  }

  return ROLES.EMPLOYEE;
};

export const getRoleDisplayName = (userOrEmail) => {
  const role = getUserRole(userOrEmail);

  switch (role) {
    case ROLES.SUPERADMIN:
      return "Super Admin";

    case ROLES.FOUNDER:
      return "Founder";

    case ROLES.COFOUNDER:
      return "Co-Founder";

    case ROLES.ACCOUNTANT:
      return "Accountant";

    default:
      return "Staff";
  }
};

export const isSuperAdmin = (u) => getUserRole(u) === ROLES.SUPERADMIN;

export const isFounder = (u) => getUserRole(u) === ROLES.FOUNDER;

export const isCoFounder = (u) => getUserRole(u) === ROLES.COFOUNDER;

export const isAccountant = (u) => getUserRole(u) === ROLES.ACCOUNTANT;

export const isEmployee = (u) => getUserRole(u) === ROLES.EMPLOYEE;

export const canDelete = (u) => isSuperAdmin(u);

export const canEdit = (u) =>
  isSuperAdmin(u) || isFounder(u) || isAccountant(u);

export const canFeedData = (u) => !isCoFounder(u);

export const canAccessRecycleBin = (u) => isSuperAdmin(u);

export const canAccessReferrals = (u) => isSuperAdmin(u) || isFounder(u);

export const canDownload = () => true;

export const canAccessFollowUp = (u) => {
  const role = getUserRole(u);

  return [
    ROLES.SUPERADMIN,
    ROLES.FOUNDER,
    ROLES.COFOUNDER,
    ROLES.EMPLOYEE,
  ].includes(role);
};

export const canAccessAccounts = (u) => !isEmployee(u);

export const canAccessReports = (u) => !isEmployee(u);
