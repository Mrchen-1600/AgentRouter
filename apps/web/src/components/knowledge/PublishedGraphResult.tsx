import { lazy, Suspense, useState } from "react";
import { scopeProjectRef, scopeThreadRef } from "@agentrouter/client-runtime/environment";
import {
  AuthFilesystemReadScope,
  type EnvironmentId,
  type GraphAddress,
  type GraphAttempt,
  type ScopedThreadRef,
} from "@agentrouter/contracts";
import {
  GRAPH_RESULT_FILE_REFERENCE_KIND,
  renderGraphResultReferences,
  type GraphResultFileTarget,
} from "@agentrouter/shared/graphResultReferences";
import { useProject, useThreadShell } from "../../state/entities";
import { knowledgeReadQuery } from "../../state/knowledge";
import { useEnvironmentQuery } from "../../state/query";
import { useEnvironmentScope } from "../../state/session";
import { graphs } from "../../state/taskGraph";
import { Dialog, DialogDescription, DialogHeader, DialogPopup, DialogTitle } from "../ui/dialog";

const ChatMarkdown = lazy(() => import("../ChatMarkdown"));
const GraphResultSourcePreview = lazy(() => import("./GraphResultSourcePreview"));
export function PublishedGraphResult({
  n,
  address,
  environmentId,
  cwd,
  threadRef,
}: {
  n: GraphAttempt;
  address: GraphAddress;
  environmentId: EnvironmentId;
  cwd?: string | undefined;
  threadRef?: ScopedThreadRef | undefined;
}) {
  const q = useEnvironmentQuery(
    n.handoff ? knowledgeReadQuery({ environmentId, input: n.handoff }) : null,
  );
  const [target, setTarget] = useState<GraphResultFileTarget | null>(null);
  const canReadFiles = useEnvironmentScope(environmentId, AuthFilesystemReadScope);
  const resolvedThreadRef = threadRef ?? scopeThreadRef(environmentId, address.threadId);
  const threadShell = useThreadShell(resolvedThreadRef);
  const project = useProject(scopeProjectRef(environmentId, address.projectId));
  const resolvedCwd = cwd ?? threadShell?.worktreePath ?? project?.workspaceRoot;
  const pinnedEnabled = Boolean(n.sha && canReadFiles);
  const workspaceLinksEnabled = Boolean(resolvedCwd && canReadFiles);

  const file = useEnvironmentQuery(
    target && n.handoff && n.sha && canReadFiles
      ? graphs.readResultFile({
          environmentId,
          input: {
            projectId: address.projectId,
            threadId: address.threadId,
            node: n.id,
            attempt: n.attempt,
            historyId: n.handoff.historyId,
            path: target.path,
          },
        })
      : null,
  );
  if (!n.handoff) return null;
  const report = q.data
    ? renderGraphResultReferences(q.data.content, {
        pinned: pinnedEnabled,
        workspaceLinks: workspaceLinksEnabled,
      })
    : null;
  return report ? (
    <>
      <div className="min-w-0 overflow-x-auto">
        <Suspense fallback={<p role="status">正在显示成果…</p>}>
          <ChatMarkdown
            text={report.markdown}
            cwd={resolvedCwd}
            environmentId={environmentId}
            threadRef={resolvedThreadRef}
            parseRawHtml={false}
            renderContextReference={({ kind, contextId, label }) => {
              const reference =
                kind === GRAPH_RESULT_FILE_REFERENCE_KIND ? report.targets.get(contextId) : null;
              return reference ? (
                <button
                  type="button"
                  aria-label={`查看 ${reference.path} 第 ${reference.line} 行`}
                  className="cursor-pointer rounded-sm text-primary underline decoration-primary/50 underline-offset-2 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
                  onClick={() => setTarget(reference)}
                >
                  {label}
                </button>
              ) : (
                <span>{label}</span>
              );
            }}
          />
        </Suspense>
      </div>
      {report.hasReferences && !pinnedEnabled && !workspaceLinksEnabled && (
        <p className="text-xs text-muted-foreground">该节点未固定代码版本。</p>
      )}
      <Dialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogPopup className="flex h-[75dvh] flex-col overflow-hidden sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="break-all">{target?.path}</DialogTitle>
            <DialogDescription>任务图固定版本 · 只读</DialogDescription>
          </DialogHeader>
          {file.error ? (
            <p role="alert" className="px-4 py-2 text-sm">
              {file.error}
            </p>
          ) : file.data && target ? (
            <Suspense
              fallback={
                <p role="status" className="p-4">
                  正在显示文件…
                </p>
              }
            >
              <GraphResultSourcePreview
                key={`${file.data.sha}:${file.data.path}:${target.line}`}
                {...file.data}
                line={target.line}
              />
            </Suspense>
          ) : (
            <p role="status" className="p-4">
              正在读取固定版本…
            </p>
          )}
        </DialogPopup>
      </Dialog>
    </>
  ) : (
    <p role="status">{q.error ?? "正在读取提交版本…"}</p>
  );
}
