import { lazy, Suspense } from "react";
import type { EnvironmentId, GraphAttempt } from "@agentrouter/contracts";
import { knowledgeReadQuery } from "../../state/knowledge";
import { useEnvironmentQuery } from "../../state/query";

const ChatMarkdown = lazy(() => import("../ChatMarkdown"));
export function PublishedGraphResult({
  n,
  environmentId,
}: {
  n: GraphAttempt;
  environmentId: EnvironmentId;
}) {
  const q = useEnvironmentQuery(
    n.handoff ? knowledgeReadQuery({ environmentId, input: n.handoff }) : null,
  );
  if (!n.handoff) return null;
  return q.data ? (
    <Suspense fallback={<p role="status">正在显示成果…</p>}>
      <ChatMarkdown text={q.data.content} cwd={undefined} parseRawHtml={false} />
    </Suspense>
  ) : (
    <p role="status">{q.error ?? "正在读取提交版本…"}</p>
  );
}
