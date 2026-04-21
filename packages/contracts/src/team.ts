export type DesktopTeamRoleV1 = 'owner' | 'admin' | 'member';

export interface DesktopTeamSummaryV1 {
  id: string;
  institutionId: string;
  name: string;
  status: string;
  ownerUserId: string;
  ownerUsername?: string;
  memberCount: number;
  myRole?: DesktopTeamRoleV1;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DesktopTeamMemberV1 {
  institutionId: string;
  teamId: string;
  userId: string;
  username: string;
  displayName: string;
  status: string;
  teamRole: DesktopTeamRoleV1;
  accountType?: string;
  allowedClientTypes?: string[];
  addedBy: string;
  joinedAt: string;
  updatedAt: string;
}

export interface DesktopTeamDetailV1 {
  team: DesktopTeamSummaryV1;
  members?: DesktopTeamMemberV1[];
}

export interface DesktopTeamCreateRequestV1 {
  name: string;
}

export interface DesktopTeamMemberAddRequestV1 {
  teamId: string;
  username: string;
  displayName?: string;
  initialPassword: string;
  teamRole?: DesktopTeamRoleV1;
}
