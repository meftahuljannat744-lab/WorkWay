// Small helpers shared by the admin screens.
export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export const JOB_STATUS: Record<string, [string, string]> = {
  PUBLISHED: ["Published", "green"],
  DRAFT: ["Draft", "amber"],
  EXPIRED: ["Expired", "rose"],
  ARCHIVED: ["Archived", "slate"]
};

export const USER_STATUS: Record<string, [string, string]> = {
  ACTIVE: ["Active", "green"],
  SUSPENDED: ["Suspended", "rose"],
  PENDING: ["Pending", "amber"]
};
