import * as Schema from "effect/Schema";
import { GitPreparePullRequestThreadInput, GitRunStackedActionInput } from "./git.ts";
import {
  AuthAccessWriteScope,
  AuthEnvironmentMaintainScope,
  AuthFilesystemReadScope,
  AuthFilesystemWriteScope,
  AuthOrchestrationOperateScope,
  AuthOrchestrationReadScope,
  AuthPreviewOperateScope,
  AuthProvidersManageScope,
  AuthSettingsWriteScope,
  AuthSourceControlWriteScope,
  AuthTerminalOperateScope,
  type AuthEnvironmentScope,
} from "./auth.ts";
import { ORCHESTRATION_V2_WS_METHODS } from "./orchestrationV2.ts";
import { PlaybookUpsertInput } from "./playbook.ts";
import { WS_METHODS } from "./rpc.ts";
import { GraphChange } from "./taskGraph.ts";

/** Incremental client enforcement; the server still authorizes every request. */
export const CLIENT_GUARDED_RPC_SCOPES = {
  [WS_METHODS.providerAuthRemoveMethod]: AuthProvidersManageScope,
  [WS_METHODS.previewClose]: AuthPreviewOperateScope,
  // Stopping a server signals its processes, as closing a terminal does.
  [WS_METHODS.previewStopLocalServer]: AuthTerminalOperateScope,
  [WS_METHODS.serverRunStorageCleanup]: AuthSettingsWriteScope,
  // Restarts the server, as an update does.
  [WS_METHODS.serverReclaimDatabaseSpace]: AuthEnvironmentMaintainScope,
  [WS_METHODS.serverCheckOtlpEndpoint]: AuthSettingsWriteScope,
  [WS_METHODS.serverTestNotificationWebhook]: AuthSettingsWriteScope,
  [WS_METHODS.serverRefreshProviders]: AuthOrchestrationReadScope,
  [WS_METHODS.pullRequestsRunAction]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsUpdate]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsComment]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsUpdateComment]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsSubmitReview]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsReplyToThread]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsSetThreadResolution]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsSetReaction]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsSetFilesViewed]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsRequestReviewers]: AuthSourceControlWriteScope,
  [WS_METHODS.pullRequestsSetLabels]: AuthSourceControlWriteScope,
  // Writing a guide runs a model on this environment's providers, which reading one does not.
  [WS_METHODS.pullRequestsGenerateReviewGuide]: AuthOrchestrationOperateScope,
  [WS_METHODS.projectsCreateFromThread]: AuthOrchestrationOperateScope,
  [WS_METHODS.sourceControlCloneRepository]: AuthSourceControlWriteScope,
  [WS_METHODS.sourceControlPublishRepository]: AuthSourceControlWriteScope,
  [WS_METHODS.sourceControlStar]: AuthSourceControlWriteScope,
  // Signing in replaces the server's GitHub credential, as saving a token in Settings does.
  [WS_METHODS.sourceControlSignInStart]: AuthSettingsWriteScope,
  [WS_METHODS.sourceControlSignInWait]: AuthSettingsWriteScope,
  [WS_METHODS.sourceControlSignInCancel]: AuthSettingsWriteScope,
  [WS_METHODS.projectCloneStart]: AuthSourceControlWriteScope,
  [WS_METHODS.projectCloneCancel]: AuthSourceControlWriteScope,
  [WS_METHODS.projectCloneRetry]: AuthSourceControlWriteScope,
  [WS_METHODS.vcsPull]: AuthSourceControlWriteScope,
  [WS_METHODS.gitRunStackedAction]: AuthSourceControlWriteScope,
  [WS_METHODS.gitPreparePullRequestThread]: AuthSourceControlWriteScope,
  [WS_METHODS.vcsCreateWorktree]: AuthSourceControlWriteScope,
  [WS_METHODS.vcsRemoveWorktree]: AuthSourceControlWriteScope,
  [WS_METHODS.vcsCreateRef]: AuthSourceControlWriteScope,
  [WS_METHODS.vcsSwitchRef]: AuthSourceControlWriteScope,
  [WS_METHODS.vcsInit]: AuthSourceControlWriteScope,

  // Starts an agent session on this environment that can read its logs and database.
  [WS_METHODS.serverPrepareTriage]: AuthOrchestrationOperateScope,
  [WS_METHODS.scheduledTasksUpsert]: AuthOrchestrationOperateScope,
  [WS_METHODS.scheduledTasksSetEnabled]: AuthOrchestrationOperateScope,
  [WS_METHODS.scheduledTasksDelete]: AuthOrchestrationOperateScope,
  [WS_METHODS.scheduledTasksRunNow]: AuthOrchestrationOperateScope,
  [WS_METHODS.scheduledTasksRotateWebhookToken]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeUpsert]: AuthOrchestrationOperateScope,
  [WS_METHODS.taskGraphChange]: AuthOrchestrationOperateScope,
  [WS_METHODS.taskGraphApply]: AuthSourceControlWriteScope,
  [WS_METHODS.taskGraphGenerateDraft]: AuthOrchestrationOperateScope,
  [WS_METHODS.taskGraphClearDraft]: AuthOrchestrationOperateScope,
  [WS_METHODS.playbooksUpsert]: AuthOrchestrationOperateScope,
  [WS_METHODS.playbooksDelete]: AuthOrchestrationOperateScope,
  [WS_METHODS.playbooksExportRepo]: AuthFilesystemWriteScope,
  [WS_METHODS.playbooksLaunch]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeUploadFile]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeMountProjectFile]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeDelete]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeProposePromote]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeDistillThread]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeReviewProposal]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeRevertHistory]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeSetPinned]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeAcknowledgeFresh]: AuthOrchestrationOperateScope,
  [WS_METHODS.knowledgeInspectStale]: AuthOrchestrationOperateScope,
  [WS_METHODS.fileMetadataGenerate]: AuthOrchestrationOperateScope,
  [WS_METHODS.fileMetadataUpdateSummary]: AuthOrchestrationOperateScope,
  [ORCHESTRATION_V2_WS_METHODS.stopWorkflow]: AuthOrchestrationOperateScope,
  // Force stop kills agent processes, as Stop on a terminal does.
  [ORCHESTRATION_V2_WS_METHODS.forceStopThread]: AuthOrchestrationOperateScope,
  [WS_METHODS.peerLinksLink]: AuthAccessWriteScope,
  [WS_METHODS.peerLinksUnlink]: AuthAccessWriteScope,
  // A link lets every agent here reach the other environment: Settings' bar.
  [WS_METHODS.peerLinksAnswerRequest]: AuthAccessWriteScope,
} as const;
export type ClientGuardedRpcTag = keyof typeof CLIENT_GUARDED_RPC_SCOPES;

const decodePrepareThread = Schema.decodeUnknownSync(GitPreparePullRequestThreadInput);
const decodeStackedAction = Schema.decodeUnknownSync(GitRunStackedActionInput);
const decodeGraphChange = Schema.decodeUnknownSync(GraphChange);
const decodePlaybookUpsert = Schema.decodeUnknownSync(PlaybookUpsertInput);

export function clientRpcRequiredScopes(
  method: string,
  input: unknown,
): readonly AuthEnvironmentScope[] {
  if (method === WS_METHODS.taskGraphApply)
    return [AuthSourceControlWriteScope, AuthOrchestrationOperateScope];
  if (method === WS_METHODS.taskGraphGenerateDraft)
    return [AuthOrchestrationOperateScope, AuthFilesystemReadScope];
  if (method === WS_METHODS.playbooksExportRepo)
    return [AuthOrchestrationOperateScope, AuthFilesystemWriteScope];
  if (method === WS_METHODS.playbooksUpsert && input !== undefined) {
    const payload = decodePlaybookUpsert(input);
    if (payload.exportToRepo) {
      return [AuthOrchestrationOperateScope, AuthFilesystemWriteScope];
    }
  }
  if (method === WS_METHODS.playbooksLaunch)
    return [AuthOrchestrationOperateScope, AuthSourceControlWriteScope];
  if (
    method === WS_METHODS.knowledgeMountProjectFile ||
    method === WS_METHODS.knowledgeInspectStale
  )
    return [AuthOrchestrationOperateScope, AuthFilesystemReadScope];
  if (method === WS_METHODS.taskGraphChange && input !== undefined) {
    const { action } = decodeGraphChange(input);
    if (
      action.type === "capture" ||
      action.type === "retry" ||
      action.type === "resume" ||
      (action.type === "start" && action.plan.nodes.some((n) => n.workspace !== "shared"))
    )
      return [AuthOrchestrationOperateScope, AuthSourceControlWriteScope];
  }
  if (method === WS_METHODS.gitPreparePullRequestThread && input !== undefined) {
    const payload = decodePrepareThread(input);
    if (payload.mode === "worktree" && payload.threadId !== undefined)
      return [AuthSourceControlWriteScope, AuthOrchestrationOperateScope];
  }
  if (method === WS_METHODS.gitRunStackedAction && input !== undefined) {
    const payload = decodeStackedAction(input);
    if (
      payload.threadId !== undefined &&
      (payload.action === "create_pr" || payload.action === "commit_push_pr")
    )
      return [AuthSourceControlWriteScope, AuthOrchestrationReadScope];
  }
  return Object.hasOwn(CLIENT_GUARDED_RPC_SCOPES, method)
    ? [CLIENT_GUARDED_RPC_SCOPES[method as ClientGuardedRpcTag]]
    : [];
}
