// Settings (Figma frame 15).

// Kinds of reference data that P6 receives from another system through IF01.
export type ReferenceKind = "stakeholder" | "plo" | "clo" | "support";

export interface ReferenceItem {
  name: string;
  kind: ReferenceKind;
  source: string;
}

// What one role may do in P6 (tab "ผู้ใช้และสิทธิ์").
export interface RolePermission {
  role: string;
  can: string;
}

// One line of the activity log (tab "ประวัติการทำงาน").
export interface ActivityEntry {
  id: string;
  at: string; // ISO date-time
  actor: string; // a role, not a person
  action: string;
}
