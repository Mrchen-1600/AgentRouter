import { useAtomValue } from "@effect/atom-react";
import {
  ASSISTANT_CITATION_MAX_TEXT_LENGTH,
  AuthOrchestrationReadScope,
  AuthFilesystemReadScope,
  CommandId,
  PRODUCT_CLAIMS_REVIEW_PROMPT,
  parseProductClaimsReview,
  type EnvironmentId,
  type ScopedThreadRef,
  type ScheduledTaskId,
  type ThreadId,
  type TaskDeliveryDecisionInput,
  type TaskDeliveryDetail,
  type TaskDeliverySource,
  type TaskDeliverySummary,
} from "@agentrouter/contracts";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import { threadAttention } from "@agentrouter/client-runtime/state/thread-inbox";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { ClipboardCheckIcon, PackageCheckIcon } from "lucide-react";
import { useState } from "react";
import { useDomainI18n } from "~/i18n";
import { taskDeliveryMessages } from "~/i18n/domains/taskDelivery";
import { assistantCitationNavigation } from "~/lib/assistantCitationNavigation";
import { randomUUID } from "~/lib/utils";
import { useRightPanelStore } from "~/rightPanelStore";
import { useEnvironmentQuery } from "~/state/query";
import { serverEnvironment } from "~/state/server";
import { useEnvironmentScope } from "~/state/session";
import { taskDelivery } from "~/state/taskDelivery";
import { useAtomCommand } from "~/state/use-atom-command";
import { ProductClaimsReview } from "../files/ProductClaimsReview";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

function useTaskDeliveryEnabled(environmentId: EnvironmentId) {
  return (
    useAtomValue(serverEnvironment.configValueAtom(environmentId))?.environment.capabilities
      .taskDelivery === true
  );
}

export function MarkTaskDelivery({
  thread,
  source,
  compact = false,
}: {
  thread: ScopedThreadRef;
  source: TaskDeliverySource;
  compact?: boolean;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const enabled = useTaskDeliveryEnabled(thread.environmentId);
  const allowed = useAtomValue(taskDelivery.submit.permissionAtom(thread.environmentId));
  const canReadFiles = useEnvironmentScope(thread.environmentId, AuthFilesystemReadScope);
  const [open, setOpen] = useState(false);
  if (!enabled || !allowed || (source.kind === "file" && !canReadFiles)) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size={compact ? "icon-xs" : "xs"}
            variant="ghost"
            aria-label={t("submit")}
            title={t("submit")}
          />
        }
      >
        <PackageCheckIcon />
        {compact ? null : t("submit")}
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{t("submit")}</DialogTitle>
        </DialogHeader>
        {open ? <DeliverySubmitForm thread={thread} source={source} /> : null}
      </DialogPopup>
    </Dialog>
  );
}

function DeliverySubmitForm({
  thread,
  source,
}: {
  thread: ScopedThreadRef;
  source: TaskDeliverySource;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const { environmentId, threadId } = thread;
  const records = useEnvironmentQuery(
    taskDelivery.deliveries({ environmentId, input: { threadId } }),
  );
  const submit = useAtomCommand(taskDelivery.submit, { reportFailure: false });
  const [title, setTitle] = useState(
    source.kind === "file"
      ? (source.path.split(/[/\\]/).at(-1) ?? source.path)
      : source.kind === "task_graph"
        ? `${t("taskGraphNode")} · ${source.nodeId}`
        : t("reply"),
  );
  const [replacementFor, setReplacementFor] = useState("");
  const [productClaims, setProductClaims] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [commandId] = useState(() => CommandId.make(randomUUID()));
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!title.trim() || busy) return;
        setBusy(true);
        setError(null);
        void submit({
          environmentId,
          input: {
            threadId,
            title: title.trim(),
            source,
            commandId,
            ...(replacementFor ? { replacementFor } : {}),
            ...(productClaims ? { template: "product_claims_review" as const } : {}),
          },
        }).then((result) => {
          setBusy(false);
          if (result._tag === "Success") setSubmitted(true);
          else setError(String(squashAtomCommandFailure(result)));
        });
      }}
    >
      <DialogPanel>
        {submitted ? (
          <p role="status">{t("submitted")}</p>
        ) : (
          <div className="space-y-3">
            <label className="block space-y-1">
              <span>{t("title")}</span>
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                maxLength={200}
              />
            </label>
            {records.data?.length ? (
              <label className="block space-y-1">
                <span>{t("revision")}</span>
                <select
                  className="block w-full rounded-md border bg-background px-2 py-1.5"
                  value={replacementFor}
                  onChange={(event) => setReplacementFor(event.target.value)}
                >
                  <option value="">{t("newDelivery")}</option>
                  {records.data.map((record) => (
                    <option key={record.id} value={record.deliveryId}>
                      {record.title} · v{record.revision}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {source.kind === "file" && source.path === "review.json" ? (
              <label className="flex items-center gap-2">
                <Checkbox checked={productClaims} onCheckedChange={setProductClaims} />
                {t("productClaims")}
              </label>
            ) : null}
            {error ? (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        )}
      </DialogPanel>
      <DialogFooter>
        {submitted ? (
          <DialogClose render={<Button />}>{t("done")}</DialogClose>
        ) : (
          <Button type="submit" disabled={busy || !title.trim()}>
            {t("submitAction")}
          </Button>
        )}
      </DialogFooter>
    </form>
  );
}

export function ThreadTaskDeliveries({ thread }: { thread: ScopedThreadRef }) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const enabled = useTaskDeliveryEnabled(thread.environmentId);
  const allowed = useEnvironmentScope(thread.environmentId, AuthOrchestrationReadScope);
  const navigate = useNavigate();
  const linkedVersion = useLocation({
    select: (location) => /^task-delivery=([a-z0-9_-]{1,100})$/i.exec(location.hash)?.[1] ?? null,
  });
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const records = useEnvironmentQuery(
    enabled && allowed
      ? taskDelivery.deliveries({
          environmentId: thread.environmentId,
          input: { threadId: thread.threadId },
        })
      : null,
  );
  const versionId = enabled && allowed && linkedVersion !== dismissedVersion ? linkedVersion : null;
  if (!records.data?.length && versionId === null) return null;
  const closeLinked = () => {
    setDismissedVersion(versionId);
    void navigate({ to: "/$environmentId/$threadId", params: thread, hash: "", replace: true });
  };
  return (
    <section
      aria-label={t("deliveries")}
      className="flex max-h-36 shrink-0 flex-wrap items-center gap-2 overflow-auto border-b px-4 py-2"
    >
      <span className="text-xs font-medium text-muted-foreground">{t("deliveries")}</span>
      {records.data?.map((record) => (
        <DeliveryCard key={record.id} environmentId={thread.environmentId} record={record} />
      ))}
      {versionId ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) closeLinked();
          }}
        >
          <DialogPopup>
            <DialogHeader>
              <DialogTitle>{t("deliveries")}</DialogTitle>
            </DialogHeader>
            <DeliveryInspector
              key={versionId}
              thread={thread}
              versionId={versionId}
              onClose={closeLinked}
              onSelect={(id) =>
                void navigate({
                  to: "/$environmentId/$threadId",
                  params: thread,
                  hash: `task-delivery=${id}`,
                })
              }
            />
          </DialogPopup>
        </Dialog>
      ) : null}
    </section>
  );
}

function DeliveryCard({
  environmentId,
  record,
}: {
  environmentId: EnvironmentId;
  record: TaskDeliverySummary;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const [open, setOpen] = useState(false);
  const [versionId, setVersionId] = useState(record.id);
  const thread = { environmentId, threadId: record.threadId };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setVersionId(record.id);
      }}
    >
      <DialogTrigger render={<Button size="xs" variant="outline" />}>
        <ClipboardCheckIcon />
        {record.title} · v{record.revision}
        <Badge
          variant={record.stale ? "warning" : record.state === "accepted" ? "success" : "secondary"}
        >
          {t(record.stale ? "stale" : record.state)}
        </Badge>
      </DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{record.title}</DialogTitle>
        </DialogHeader>
        {open ? (
          <DeliveryInspector
            key={versionId}
            thread={thread}
            versionId={versionId}
            onSelect={setVersionId}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}

function DeliveryInspector({
  thread,
  versionId,
  onSelect,
  onClose,
}: {
  thread: ScopedThreadRef;
  versionId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const query = useEnvironmentQuery(
    taskDelivery.detail({
      environmentId: thread.environmentId,
      input: { threadId: thread.threadId, versionId },
    }),
  );
  return (
    <DialogPanel>
      {query.error ? (
        <p role="alert" className="text-destructive">
          {query.error}
        </p>
      ) : query.data ? (
        <DeliveryDetail thread={thread} detail={query.data} onSelect={onSelect} onClose={onClose} />
      ) : (
        <p role="status">{t("loading")}</p>
      )}
    </DialogPanel>
  );
}

function DeliveryDetail({
  thread,
  detail,
  onSelect,
  onClose,
}: {
  thread: ScopedThreadRef;
  detail: TaskDeliveryDetail;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const navigate = useNavigate();
  const { environmentId, threadId } = thread;
  const { version } = detail;
  const report =
    version.template === "product_claims_review" ? parseProductClaimsReview(detail.content) : null;
  const state =
    version.decision === null
      ? "pending"
      : version.decision.result.kind === "accept"
        ? "accepted"
        : "returned";
  const mayDecide = useAtomValue(taskDelivery.decide.permissionAtom(environmentId));
  const mayReview =
    mayDecide && detail.currentVersionId === version.id && version.decision === null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{t(state)}</Badge>
        <Badge variant={version.check === "failed" ? "warning" : "secondary"}>
          {t(version.check)}
        </Badge>
        {version.stale ? <Badge variant="warning">{t("stale")}</Badge> : null}
        <Button
          size="xs"
          variant="ghost"
          onClick={() => {
            onClose();
            void navigate({ to: "/$environmentId/$threadId", params: thread });
          }}
        >
          {t("timeline")}
        </Button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        {t("history")}
        <select
          value={version.id}
          className="rounded-md border bg-background px-2 py-1"
          onChange={(event) => onSelect(event.target.value)}
        >
          {detail.history.map(({ id, revision, submittedAt }) => (
            <option key={id} value={id}>
              v{revision} · {new Date(submittedAt).toLocaleString()}
            </option>
          ))}
        </select>
      </label>
      {version.issues.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-sm text-destructive">
          {[...new Set(version.issues)].map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      ) : null}
      {version.decision ? (
        <p className="text-sm text-muted-foreground">
          {new Date(version.decision.at).toLocaleString()} · {version.decision.actor}
          {version.decision.result.kind === "return" ? ` · ${version.decision.result.reason}` : ""}
        </p>
      ) : null}
      <details>
        <summary className="cursor-pointer text-sm font-medium">{t("snapshot")}</summary>
        {version.contentType === "binary" ? (
          <a
            className="text-sm underline"
            download={
              version.source.kind === "file"
                ? version.source.path.split(/[/\\]/).at(-1)
                : version.title
            }
            href={`data:application/octet-stream;base64,${detail.content}`}
          >
            {t("download")}
          </a>
        ) : report ? (
          <ProductClaimsReview review={report} />
        ) : (
          <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border p-3 text-xs">
            {detail.content}
          </pre>
        )}
      </details>
      {version.evidence.length > 0 ? (
        <section className="space-y-2" aria-label={t("evidence")}>
          <p className="text-sm font-medium">{t("evidence")}</p>
          {version.evidence.map((entry, index) => {
            const source = entry.source;
            const status = detail.evidenceState[index] ?? "unverified";
            const offset = entry.offset;
            const canJump =
              status === "located" &&
              (source.kind === "file" ||
                (source.kind === "reply" &&
                  offset !== null &&
                  entry.quote.length <= ASSISTANT_CITATION_MAX_TEXT_LENGTH));
            return (
              <div key={entry.id} className="space-y-1 rounded-md border p-2 text-sm">
                <p className="text-xs text-muted-foreground">
                  {[
                    entry.item,
                    entry.heading,
                    source.kind === "file"
                      ? source.path
                      : source.kind === "task_graph"
                        ? `${t("taskGraphNode")} · ${source.nodeId} #${source.attempt}`
                        : t("reply"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <blockquote className="whitespace-pre-wrap">{entry.quote}</blockquote>
                {canJump ? (
                  <Button
                    size="xs"
                    variant="link"
                    onClick={() => {
                      onClose();
                      if (source.kind === "file") {
                        useRightPanelStore
                          .getState()
                          .openFile(thread, source.path, entry.line ?? undefined);
                        void navigate({ to: "/$environmentId/$threadId", params: thread });
                      } else if (source.kind === "reply" && offset !== null) {
                        void navigate(
                          assistantCitationNavigation({
                            version: 1,
                            environmentId,
                            threadId,
                            messageId: source.messageId,
                            text: entry.quote,
                            start: offset,
                            end: offset + entry.quote.length,
                            prefix: "",
                            suffix: "",
                          }),
                        );
                      }
                    }}
                  >
                    {t("located")}
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {t(status === "located" ? "unverified" : status)}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      ) : null}
      {mayReview ? <DeliveryDecisionForm thread={thread} detail={detail} /> : null}
    </div>
  );
}

function DeliveryDecisionForm({
  thread,
  detail,
}: {
  thread: ScopedThreadRef;
  detail: TaskDeliveryDetail;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const decide = useAtomCommand(taskDelivery.decide, { reportFailure: false });
  const { version } = detail;
  const [confirmed, setConfirmed] = useState<ReadonlyArray<string>>([]);
  const [items, setItems] = useState<ReadonlyArray<string>>([]);
  const [returning, setReturning] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const send = async (decision: TaskDeliveryDecisionInput) => {
    setBusy(true);
    setError(null);
    const result = await decide({
      environmentId: thread.environmentId,
      input: {
        threadId: thread.threadId,
        versionId: version.id,
        decision,
        commandId: CommandId.make(randomUUID()),
      },
    });
    setBusy(false);
    if (result._tag === "Failure") setError(String(squashAtomCommandFailure(result)));
  };
  return (
    <div className="space-y-3 border-t pt-3">
      {!returning ? (
        version.questions.map((item) => (
          <div key={item.id} className="space-y-1 text-sm">
            <p>
              {item.id} · {item.question}
            </p>
            <label className="flex items-center gap-2">
              <Checkbox
                checked={confirmed.includes(item.id)}
                onCheckedChange={(checked) =>
                  setConfirmed((current) =>
                    checked ? [...current, item.id] : current.filter((id) => id !== item.id),
                  )
                }
              />
              {t("confirm")}: {item.fallback}
            </label>
          </div>
        ))
      ) : (
        <>
          <label className="block space-y-1 text-sm">
            <span>{t("reason")}</span>
            <Textarea
              value={reason}
              maxLength={4000}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          {version.reviewItemIds.length > 0 ? (
            <fieldset>
              <legend className="text-xs text-muted-foreground">{t("returnItems")}</legend>
              <div className="flex flex-wrap gap-3 py-1">
                {version.reviewItemIds.map((id) => (
                  <label key={id} className="flex items-center gap-1 text-sm">
                    <Checkbox
                      checked={items.includes(id)}
                      onCheckedChange={(checked) =>
                        setItems((current) =>
                          checked ? [...current, id] : current.filter((item) => item !== id),
                        )
                      }
                    />
                    {id}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
        </>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {returning ? (
          <Button
            variant="outline"
            disabled={busy || !reason.trim()}
            onClick={() => void send({ kind: "return", reason: reason.trim(), itemIds: items })}
          >
            {t("sendBack")}
          </Button>
        ) : (
          <>
            <Button
              disabled={
                busy ||
                version.stale ||
                version.check === "failed" ||
                confirmed.length !== version.questions.length
              }
              onClick={() => void send({ kind: "accept", confirmedItemIds: confirmed })}
            >
              {t("accept")}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setReturning(true)}>
              {t("sendBack")}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

export function EnvironmentTaskDeliveryInbox({
  environmentId,
  threadIds,
  attention,
}: {
  environmentId: EnvironmentId;
  threadIds?: ReadonlySet<ThreadId> | undefined;
  attention: ReturnType<typeof threadAttention>;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const navigate = useNavigate();
  const enabled = useTaskDeliveryEnabled(environmentId);
  const allowed = useEnvironmentScope(environmentId, AuthOrchestrationReadScope);
  const records = useEnvironmentQuery(
    enabled && allowed
      ? taskDelivery.deliveries({ environmentId, input: { pendingOnly: true } })
      : null,
  );
  const visible =
    records.data?.filter(({ threadId }) => !threadIds || threadIds.has(threadId)) ?? [];
  const [category, setCategory] = useState<"all" | "inbox" | "answer" | "failed">("all");
  if (!visible.length && !attention.length) return null;
  return (
    <details className="space-y-1 border-b px-2 py-2">
      <summary className="cursor-pointer px-1 text-xs text-muted-foreground">
        {t("needsAttention")} · {visible.length + attention.length}
      </summary>
      <select
        aria-label={t("category")}
        className="rounded-md border bg-background px-2 py-1 text-xs"
        value={category}
        onChange={(event) => {
          const value = event.target.value;
          if (value === "all" || value === "inbox" || value === "answer" || value === "failed")
            setCategory(value);
        }}
      >
        {(["all", "inbox", "answer", "failed"] as const).map((kind) => (
          <option key={kind} value={kind}>
            {t(kind === "failed" ? "failedRun" : kind)}
          </option>
        ))}
      </select>
      <div className="flex flex-wrap gap-1">
        {category === "all" || category === "inbox"
          ? visible.map((record) => (
              <DeliveryCard key={record.id} environmentId={environmentId} record={record} />
            ))
          : null}
        {attention
          .filter((item) => category === "all" || category === item.kind)
          .map((item) => (
            <Button
              key={item.key}
              variant="outline"
              size="xs"
              onClick={() =>
                void navigate({
                  to: "/$environmentId/$threadId",
                  params: { environmentId, threadId: item.threadId },
                })
              }
            >
              {item.title} · {t(item.kind === "failed" ? "failedRun" : item.kind)}
            </Button>
          ))}
      </div>
    </details>
  );
}

export function ProductClaimsTemplateButton({
  environmentId,
  onApply,
}: {
  environmentId: EnvironmentId;
  onApply: (prompt: string) => void;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const enabled = useTaskDeliveryEnabled(environmentId);
  return enabled ? (
    <Button size="xs" variant="outline" onClick={() => onApply(PRODUCT_CLAIMS_REVIEW_PROMPT)}>
      {t("productClaims")}
    </Button>
  ) : null;
}

export function ScheduledDeliveryRuns({
  environmentId,
  taskId,
  webhookDeliveryId,
}: {
  environmentId: EnvironmentId;
  taskId: ScheduledTaskId;
  webhookDeliveryId?: string;
}) {
  const { t } = useDomainI18n(taskDeliveryMessages);
  const enabled = useTaskDeliveryEnabled(environmentId);
  const allowed = useEnvironmentScope(environmentId, AuthOrchestrationReadScope);
  const [open, setOpen] = useState(false);
  const runs = useEnvironmentQuery(
    enabled && allowed && open
      ? taskDelivery.scheduledRuns({
          environmentId,
          input: { taskId, ...(webhookDeliveryId === undefined ? {} : { webhookDeliveryId }) },
        })
      : null,
  );
  if (!enabled || !allowed) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="ghost" size="xs" />}>{t("runResults")}</DialogTrigger>
      <DialogPopup>
        <DialogHeader>
          <DialogTitle>{t("runResults")}</DialogTitle>
        </DialogHeader>
        <DialogPanel>
          <Button variant="outline" size="xs" onClick={runs.refresh}>
            {t("refresh")}
          </Button>
          {runs.error ? (
            <p role="alert" className="mt-2 text-destructive">
              {runs.error}
            </p>
          ) : runs.data?.length ? (
            <div className="mt-2 space-y-2">
              {runs.data.map((run) => (
                <div key={run.messageId} className="space-y-2 rounded-md border p-2">
                  <p className="text-sm">
                    {t("dispatched")} ·{" "}
                    {t(
                      run.trigger === "webhook"
                        ? "webhook"
                        : run.trigger === "manual"
                          ? "manual"
                          : "scheduled",
                    )}{" "}
                    · {new Date(run.dispatchedAt).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("agentRun")}: {run.runStatus ?? t("queued")} ·{" "}
                    {run.deliveries.length === 0
                      ? t("noDeliveries")
                      : run.reviewed
                        ? t("accepted")
                        : `${run.accepted}/${run.deliveries.length} ${t("accepted")}`}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {run.deliveries.map((record) => (
                      <DeliveryCard key={record.id} environmentId={environmentId} record={record} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm">{runs.data ? t("noRuns") : t("loading")}</p>
          )}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
