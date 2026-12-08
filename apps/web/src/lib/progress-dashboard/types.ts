/**
 * The JSON shape the private App Progress dashboard works with. The short keys are the ones used
 * by the approved design file (`tnsi-app-progress-dashboard.html`), kept so the calculation logic
 * could be ported unchanged.
 */
export type Stage = 'Planned' | 'Being built' | 'Built' | 'Tested' | 'Live';
export type Device = 'Web' | 'Android' | 'iPhone';

export interface FeatureRow {
  o: number; // Order
  f: string; // Feature
  a: string; // Area
  s: Stage; // Stage
  t: Device[]; // Tested on
  r: string; // Test result: Passed | Issue found | Not yet tested
  c: boolean; // Launch critical
  n: string; // Note
}

export interface ChecklistRow {
  o: number;
  i: string; // Item
  d: boolean; // Done
  w: string; // Owner
}

export interface MilestoneRow {
  m: string; // Milestone
  d: string; // YYYY-MM-DD
  x: boolean; // Done
}

export interface ChangeRow {
  c: string; // Change
  d: string; // YYYY-MM-DD
}

export interface DecisionRow {
  q: string; // Decision
  r: string; // Raised, YYYY-MM-DD
  st?: string; // Status: Waiting | Decided
}

export interface IssueRow {
  i: string; // Issue
  s: string; // Severity
  a: string; // Area
  d: Device[]; // Device
  st?: string; // Status: Open | Fixed
}

export interface ContentRow {
  o: number;
  c: string; // Content
  d: number; // Done
  t: number | null; // Total (may be empty)
  n: string; // Note
}

/** Counts only, never names or emails. Present only once the launch date has arrived. */
export interface MembersSummary {
  trials?: number;
  conversion?: number;
  active?: number;
}

export interface ProgressData {
  syncedAt: string; // ISO timestamp of when Notion was read
  launchDate: string; // YYYY-MM-DD
  features: FeatureRow[];
  checklist: ChecklistRow[];
  milestones: MilestoneRow[];
  changes: ChangeRow[];
  decisions: DecisionRow[];
  issues: IssueRow[];
  content: ContentRow[];
  members?: MembersSummary;
}
