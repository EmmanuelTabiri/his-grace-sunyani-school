import type { Role } from "./portal-access";

export type SectionId =
  | "enquiries"
  | "attendance"
  | "family"
  | "review"
  | "calendar"
  | "overview"
  | "students"
  | "staff"
  | "classes"
  | "gradebook"
  | "marks"
  | "results"
  | "homework"
  | "announcements"
  | "diary"
  | "fees"
  | "sales"
  | "reports"
  | "settings";
export type Section = { id: SectionId; label: string };

const L: Record<SectionId, string> = {
  enquiries: "Enquiries",
  attendance: "Attendance",
  family: "Family details",
  review: "Results review",
  calendar: "School calendar",
  overview: "Overview",
  students: "Students",
  staff: "Staff & accounts",
  classes: "Classes & subjects",
  gradebook: "Gradebook",
  marks: "Enter marks",
  results: "Results",
  homework: "Homework",
  announcements: "Notices & events",
  diary: "Class diary",
  fees: "Fees & receipts",
  sales: "Shop sales",
  reports: "Reports",
  settings: "School settings",
};

/** Sections each role may open. Only administrators and accountants handle money. Staff never see family pages and families never see staff pages. */
export function portalSections(roles: Role[]): Section[] {
  const admin = roles.includes("admin");
  const leader = admin || roles.includes("head_teacher");
  const teacher = roles.includes("teacher");
  const accountant = roles.includes("accountant");
  const family =
    !leader && !teacher && !accountant && (roles.includes("student") || roles.includes("parent"));
  let ids: SectionId[] = [];
  if (leader)
    ids = [
      "overview",
      "attendance",
      "review",
      "calendar",
      "students",
      "staff",
      "classes",
      "gradebook",
      "marks",
      "homework",
      "announcements",
      "diary",
      ...(admin ? (["enquiries", "fees", "sales", "reports", "settings"] as SectionId[]) : []),
    ];
  else if (teacher)
    ids = [
      "overview",
      "attendance",
      "review",
      "calendar",
      "classes",
      "gradebook",
      "marks",
      "homework",
      "announcements",
      "diary",
    ];
  else if (family)
    ids = [
      "overview",
      "attendance",
      "family",
      "calendar",
      "homework",
      "results",
      "announcements",
      "diary",
      "fees",
    ];
  // Accountants share fees and shop sales with administrators, on top of any other role they hold.
  if (accountant)
    for (const id of ["fees", "sales"] as SectionId[]) if (!ids.includes(id)) ids.push(id);
  return ids.map((id) => ({ id, label: L[id] }));
}

/** Ghana school year runs September to July, e.g. "2026/2027". */
export function schoolYear(d = new Date()) {
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}/${y + 1}`;
}

export const groups: { title: string; ids: SectionId[] }[] = [
  { title: "", ids: ["overview"] },
  { title: "People", ids: ["enquiries", "students", "staff", "classes"] },
  {
    title: "Learning",
    ids: ["attendance", "homework", "diary", "marks", "gradebook", "review", "results"],
  },
  { title: "School life", ids: ["announcements", "calendar", "family"] },
  { title: "Finance", ids: ["fees", "sales"] },
  { title: "Administration", ids: ["reports", "settings"] },
];
export function shortcuts(roles: Role[]): SectionId[] {
  if (roles.includes("admin")) return ["enquiries", "students", "staff", "fees"];
  if (roles.includes("head_teacher")) return ["review", "attendance", "classes", "students"];
  if (roles.includes("teacher")) return ["attendance", "marks", "homework", "diary"];
  if (roles.includes("accountant")) return ["fees", "sales"];
  if (roles.includes("parent")) return ["homework", "attendance", "fees", "results"];
  return ["homework", "diary", "results", "calendar"];
}
