import {
  type AdminBranchGovernancePayload,
  type BranchActionsApi,
  type CreateChildBranchPayload,
  type SyncBranchOptions,
  type UpsertBranchMemberPayload,
  type UseBranchActionsArgs,
  findBrandRootByInviteCode,
  generateBranchInviteCodeValue,
  normalizeBranchInviteCode,
  resolveInviteLinkForRegistration,
  sanitizeRoleDefinitionsInput,
} from './branchActionHelpers';
import { useBranchMemberSyncActions } from './useBranchMemberSyncActions';
import { useBranchStructureActions } from './useBranchStructureActions';

export {
  findBrandRootByInviteCode,
  generateBranchInviteCodeValue,
  normalizeBranchInviteCode,
  resolveInviteLinkForRegistration,
  sanitizeRoleDefinitionsInput,
};

export type {
  AdminBranchGovernancePayload,
  BranchActionsApi,
  CreateChildBranchPayload,
  SyncBranchOptions,
  UpsertBranchMemberPayload,
};

export function useBranchActions(args: UseBranchActionsArgs): BranchActionsApi {
  const structureActions = useBranchStructureActions(args);
  const memberSyncActions = useBranchMemberSyncActions(args);

  return {
    ...structureActions,
    ...memberSyncActions,
  };
}
