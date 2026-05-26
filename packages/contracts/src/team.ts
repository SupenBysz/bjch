export type DesktopTeamRoleV1 = 'owner' | 'admin' | 'member';
export type DesktopTeamTypeV1 = 'company' | 'department' | 'group';

export interface DesktopTeamSummaryV1 {
  id: string;
  institutionId: string;
  parentTeamId?: string;
  teamType: DesktopTeamTypeV1;
  name: string;
  status: string;
  ownerUserId: string;
  ownerUsername?: string;
  memberCount: number;
  myRole?: DesktopTeamRoleV1;
  clientTeamManagementEnabled?: boolean;
  effectiveClientTeamManagementEnabled?: boolean;
  clientTeamManagementDisabledByNodeId?: string;
  clientTeamManagementDisabledByNodeName?: string;
  clientTeamManagementDisabledByNodeType?: string;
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

export interface DesktopTeamOverviewV1 {
  joinedTeams: DesktopTeamSummaryV1[];
  createdTeams: DesktopTeamSummaryV1[];
  ownerTeams: DesktopTeamSummaryV1[];
  manageableTeams: DesktopTeamSummaryV1[];
  capabilities?: {
    clientTeamManagementEnabled?: boolean;
  };
}

export interface DesktopTeamCreateRequestV1 {
  name: string;
  parentTeamId?: string;
}

export interface DesktopTeamMemberAddRequestV1 {
  teamId: string;
  username: string;
  displayName?: string;
  initialPassword?: string;
  teamRole?: DesktopTeamRoleV1;
}
