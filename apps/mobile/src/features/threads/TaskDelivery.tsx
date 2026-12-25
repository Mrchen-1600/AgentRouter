import { useAtomValue } from "@effect/atom-react";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import { threadAttention } from "@agentrouter/client-runtime/state/thread-inbox";
import type { EnvironmentThreadShell } from "@agentrouter/client-runtime/state/shell";
import {
  AuthOrchestrationReadScope,
  AuthFilesystemReadScope,
  CommandId,
  type EnvironmentId,
  type ScopedThreadRef,
  type TaskDeliveryDecisionInput,
  type TaskDeliverySource,
  type TaskDeliverySummary,
  type ThreadId,
} from "@agentrouter/contracts";
import { scopeThreadRef } from "@agentrouter/client-runtime/environment";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Sheet } from "../../components/ui/Sheet";
import { uuidv4 } from "../../lib/uuid";
import { useServerConfigs } from "../../state/entities";
import { useEnvironmentQuery } from "../../state/query";
import { useEnvironmentScope } from "../../state/session";
import { taskDelivery } from "../../state/task-delivery";
import { useAtomCommand } from "../../state/use-atom-command";
import { scopedThreadKey } from "../../lib/scopedEntities";
import { fileRoutePathSegments } from "../files/filePath";
import { useSelectWorkspaceDetail } from "../layout/workspace/useSelectWorkspaceDetail";
import { requestThreadMessageJump } from "./threadMessageJump";

function DeliveryButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      className="self-start rounded-lg border border-border px-2.5 py-1.5 disabled:opacity-40"
      onPress={onPress}
    >
      <Text className="font-agentrouter-medium text-sm text-foreground">{label}</Text>
    </Pressable>
  );
}

function useDeliveryCapability(environmentId: EnvironmentId | null) {
  const configs = useServerConfigs();
  return (
    environmentId !== null &&
    configs.get(environmentId)?.environment.capabilities.taskDelivery === true
  );
}

export function useMarkTaskDelivery(
  thread: ScopedThreadRef | null,
  source: TaskDeliverySource | null,
) {
  const environmentId = thread?.environmentId ?? null;
  const supported = useDeliveryCapability(environmentId);
  const permitted = useAtomValue(taskDelivery.submit.permissionAtom(environmentId));
  const canReadFiles = useEnvironmentScope(environmentId, AuthFilesystemReadScope);
  const [open, setOpen] = useState(false);
  const enabled =
    supported && permitted && source !== null && (source.kind !== "file" || canReadFiles);
  return {
    enabled,
    open: () => setOpen(true),
    sheet:
      open && enabled && thread && source ? (
        <DeliverySubmitSheet thread={thread} source={source} onClose={() => setOpen(false)} />
      ) : null,
  };
}

export function MarkReplyDelivery({
  thread,
  source,
}: {
  thread: ScopedThreadRef;
  source: TaskDeliverySource;
}) {
  const mark = useMarkTaskDelivery(thread, source);
  if (!mark.enabled) return null;
  return (
    <>
      <DeliveryButton label="Mark as delivery" onPress={mark.open} />
      {mark.sheet}
    </>
  );
}

function DeliverySubmitSheet({
  thread,
  source,
  onClose,
}: {
  thread: ScopedThreadRef;
  source: TaskDeliverySource;
  onClose: () => void;
}) {
  const records = useEnvironmentQuery(
    taskDelivery.deliveries({
      environmentId: thread.environmentId,
      input: { threadId: thread.threadId },
    }),
  );
  const submit = useAtomCommand(taskDelivery.submit, { reportFailure: false });
  const [title, setTitle] = useState(
    source.kind === "file"
      ? (source.path.split(/[/\\]/).at(-1) ?? source.path)
      : source.kind === "task_graph"
        ? `Task graph · ${source.nodeId}`
        : "Assistant reply",
  );
  const [replacementFor, setReplacementFor] = useState<string | null>(null);
  const [productClaims, setProductClaims] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [commandId] = useState(() => CommandId.make(uuidv4()));
  const send = async () => {
    setBusy(true);
    setError(null);
    const result = await submit({
      environmentId: thread.environmentId,
      input: {
        threadId: thread.threadId,
        source,
        title: title.trim(),
        commandId,
        ...(replacementFor === null ? {} : { replacementFor }),
        ...(productClaims ? { template: "product_claims_review" as const } : {}),
      },
    });
    setBusy(false);
    if (result._tag === "Success") setSubmitted(true);
    else setError(String(squashAtomCommandFailure(result)));
  };
  return (
    <Sheet title="Mark as delivery" onClose={onClose}>
      <ScrollView
        className="flex-1 px-4"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-3 py-4">
          {submitted ? (
            <>
              <Text accessibilityRole="alert" className="text-foreground">
                Submitted for review
              </Text>
              <DeliveryButton label="Done" onPress={onClose} />
            </>
          ) : (
            <>
              <TextInput
                accessibilityLabel="Delivery title"
                className="rounded-lg border border-border p-2 text-foreground"
                value={title}
                onChangeText={setTitle}
                maxLength={200}
              />
              {records.data?.length ? (
                <View className="gap-1">
                  <Text className="text-sm text-foreground-secondary">Revision of</Text>
                  <DeliveryButton
                    label={replacementFor ? "New delivery" : "✓ New delivery"}
                    onPress={() => setReplacementFor(null)}
                  />
                  {records.data.map((record) => (
                    <DeliveryButton
                      key={record.id}
                      label={`${replacementFor === record.deliveryId ? "✓ " : ""}${record.title} · v${record.revision}`}
                      onPress={() => setReplacementFor(record.deliveryId)}
                    />
                  ))}
                </View>
              ) : null}
              {source.kind === "file" && source.path === "review.json" ? (
                <DeliveryButton
                  label={`${productClaims ? "✓ " : ""}Product claims review`}
                  onPress={() => setProductClaims(!productClaims)}
                />
              ) : null}
              {error ? (
                <Text accessibilityRole="alert" className="text-foreground">
                  {error}
                </Text>
              ) : null}
              <DeliveryButton
                label="Submit for review"
                disabled={!title.trim() || busy}
                onPress={() => void send()}
              />
            </>
          )}
        </View>
      </ScrollView>
    </Sheet>
  );
}

const stateLabel = (item: TaskDeliverySummary) =>
  item.stale
    ? "Needs resubmission"
    : item.state === "pending"
      ? "Needs review"
      : item.state === "accepted"
        ? "Accepted"
        : "Returned";

export function useThreadDeliveries(thread: ScopedThreadRef | null) {
  const environmentId = thread?.environmentId ?? null;
  const enabled = useDeliveryCapability(environmentId);
  const allowed = useEnvironmentScope(environmentId, AuthOrchestrationReadScope);
  const records = useEnvironmentQuery(
    thread && enabled && allowed
      ? taskDelivery.deliveries({
          environmentId: thread.environmentId,
          input: { threadId: thread.threadId },
        })
      : null,
  );
  const [open, setOpen] = useState(false);
  return {
    count: records.data?.length ?? 0,
    open: () => setOpen(true),
    sheet:
      thread && open ? (
        <DeliveryListSheet
          environmentId={thread.environmentId}
          records={records.data ?? []}
          onClose={() => setOpen(false)}
        />
      ) : null,
  };
}

export function MobileTaskAttention({
  environmentIds,
  threads,
  projects,
  onSelectThread,
}: {
  environmentIds: readonly EnvironmentId[];
  threads: readonly EnvironmentThreadShell[];
  projects:
    | readonly { environmentId: EnvironmentId; projectId: EnvironmentThreadShell["projectId"] }[]
    | null;
  onSelectThread: (thread: EnvironmentThreadShell) => void;
}) {
  return environmentIds.map((environmentId) => {
    const scoped = threads.filter(
      (thread) =>
        thread.environmentId === environmentId &&
        (projects === null ||
          projects.some(
            (project) =>
              project.environmentId === environmentId && project.projectId === thread.projectId,
          )),
    );
    return (
      <MobileDeliveryInbox
        key={environmentId}
        environmentId={environmentId}
        attention={threadAttention(scoped)}
        threadIds={projects === null ? undefined : new Set(scoped.map((thread) => thread.id))}
        openThread={(threadId) => {
          const thread = scoped.find((item) => item.id === threadId);
          if (thread) onSelectThread(thread);
        }}
      />
    );
  });
}

function MobileDeliveryInbox({
  environmentId,
  threadIds,
  attention,
  openThread,
}: {
  environmentId: EnvironmentId;
  threadIds?: ReadonlySet<ThreadId> | undefined;
  attention: ReturnType<typeof threadAttention>;
  openThread: (threadId: ThreadId) => void;
}) {
  const enabled = useDeliveryCapability(environmentId);
  const allowed = useEnvironmentScope(environmentId, AuthOrchestrationReadScope);
  const query = useEnvironmentQuery(
    enabled && allowed
      ? taskDelivery.deliveries({ environmentId, input: { pendingOnly: true } })
      : null,
  );
  const [open, setOpen] = useState(false);
  const records = query.data?.filter(({ threadId }) => !threadIds || threadIds.has(threadId)) ?? [];
  if (!records.length && !attention.length && !open) return null;
  return (
    <View className="px-3 py-1">
      <DeliveryButton
        label={`Needs attention · ${records.length + attention.length}`}
        onPress={() => setOpen(true)}
      />
      {open ? (
        <DeliveryListSheet
          environmentId={environmentId}
          records={records}
          attention={attention}
          openThread={(threadId) => {
            setOpen(false);
            openThread(threadId);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

export function DeliveryVersionSheet({
  thread,
  versionId,
  onClose,
}: {
  thread: ScopedThreadRef;
  versionId: string;
  onClose: () => void;
}) {
  const supported = useDeliveryCapability(thread.environmentId);
  const allowed = useEnvironmentScope(thread.environmentId, AuthOrchestrationReadScope);
  if (!supported || !allowed) return null;
  return (
    <DeliveryListSheet
      environmentId={thread.environmentId}
      records={[]}
      initialSelection={{ threadId: thread.threadId, versionId }}
      onClose={onClose}
    />
  );
}

function DeliveryListSheet({
  environmentId,
  records,
  onClose,
  attention,
  openThread,
  initialSelection = null,
}: {
  environmentId: EnvironmentId;
  records: ReadonlyArray<TaskDeliverySummary>;
  onClose: () => void;
  attention?: ReturnType<typeof threadAttention>;
  openThread?: (threadId: ThreadId) => void;
  initialSelection?: { threadId: ThreadId; versionId: string } | null;
}) {
  const [selection, setSelection] = useState<{ threadId: ThreadId; versionId: string } | null>(
    initialSelection,
  );
  const [filter, setFilter] = useState<"All" | "Review" | "Answer" | "Failed">("All");
  const deliveries = filter === "All" || filter === "Review" ? records : [];
  const visibleAttention =
    attention?.filter(
      (item) =>
        filter === "All" || (item.kind === "answer" ? filter === "Answer" : filter === "Failed"),
    ) ?? [];
  return (
    <Sheet title={attention ? "Needs attention" : "Deliveries"} onClose={onClose}>
      <ScrollView
        className="flex-1 px-4"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
      >
        <View className="gap-3 py-4">
          {selection ? (
            <>
              {initialSelection === null ? (
                <DeliveryButton label="All deliveries" onPress={() => setSelection(null)} />
              ) : null}
              <DeliveryInspector
                key={selection.versionId}
                thread={scopeThreadRef(environmentId, selection.threadId)}
                versionId={selection.versionId}
                onSelect={(versionId) => setSelection({ threadId: selection.threadId, versionId })}
                onClose={onClose}
              />
            </>
          ) : (
            <>
              {attention ? (
                <View className="flex-row flex-wrap gap-2">
                  {(["All", "Review", "Answer", "Failed"] as const).map((kind) => (
                    <DeliveryButton
                      key={kind}
                      label={kind}
                      disabled={filter === kind}
                      onPress={() => setFilter(kind)}
                    />
                  ))}
                </View>
              ) : null}
              {deliveries.map((record) => (
                <DeliveryButton
                  key={record.id}
                  label={`${record.title} · v${record.revision} · ${stateLabel(record)}`}
                  onPress={() => setSelection({ threadId: record.threadId, versionId: record.id })}
                />
              ))}
              {visibleAttention.map((item) => (
                <DeliveryButton
                  key={item.key}
                  label={`${item.title} · ${item.kind === "answer" ? "Needs an answer" : "Run failed"}`}
                  onPress={() => openThread?.(item.threadId)}
                />
              ))}
              {deliveries.length === 0 && visibleAttention.length === 0 ? (
                <Text className="text-foreground-secondary">Nothing needs attention here.</Text>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </Sheet>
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
  const navigation = useNavigation();
  const selectDetail = useSelectWorkspaceDetail();
  const mayDecide = useAtomValue(taskDelivery.decide.permissionAtom(thread.environmentId));
  const decide = useAtomCommand(taskDelivery.decide, { reportFailure: false });
  const query = useEnvironmentQuery(
    taskDelivery.detail({
      environmentId: thread.environmentId,
      input: { threadId: thread.threadId, versionId },
    }),
  );
  const [confirmed, setConfirmed] = useState<ReadonlyArray<string>>([]);
  const [items, setItems] = useState<ReadonlyArray<string>>([]);
  const [returning, setReturning] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const detail = query.data;
  if (!detail) return <Text className="text-foreground">{query.error ?? "Loading delivery…"}</Text>;
  const { version } = detail;
  const update = async (decision: TaskDeliveryDecisionInput) => {
    setError(null);
    setBusy(true);
    const result = await decide({
      environmentId: thread.environmentId,
      input: {
        threadId: thread.threadId,
        versionId,
        decision,
        commandId: CommandId.make(uuidv4()),
      },
    });
    setBusy(false);
    if (result._tag === "Failure") setError(String(squashAtomCommandFailure(result)));
  };
  const sourceLabel =
    version.source.kind === "file"
      ? version.source.path
      : version.source.kind === "task_graph"
        ? `Task graph · ${version.source.nodeId} #${version.source.attempt}`
        : "Assistant reply";
  return (
    <View className="gap-3">
      <Text className="font-agentrouter-semibold text-lg text-foreground">
        {version.title} · v{version.revision}
      </Text>
      <Text className="text-foreground-secondary">
        {sourceLabel} ·{" "}
        {version.stale
          ? "Source changed; resubmit"
          : version.decision?.result.kind === "accept"
            ? "Accepted"
            : version.decision?.result.kind === "return"
              ? "Returned"
              : "Needs review"}
      </Text>
      {version.decision?.result.kind === "return" ? (
        <Text className="text-foreground">{version.decision.result.reason}</Text>
      ) : null}
      <Text className="text-foreground-secondary">
        {version.check === "not_configured"
          ? "No automated checks configured"
          : version.check === "passed"
            ? "Checks passed"
            : "Checks failed"}
      </Text>
      {[...new Set(version.issues)].map((issue) => (
        <Text key={issue} className="text-foreground">
          {issue}
        </Text>
      ))}
      {detail.history.length > 1 ? (
        <View className="flex-row flex-wrap gap-2">
          {detail.history.map((item) => (
            <DeliveryButton
              key={item.id}
              label={`v${item.revision}`}
              disabled={item.id === version.id}
              onPress={() => onSelect(item.id)}
            />
          ))}
        </View>
      ) : null}
      <Text className="font-agentrouter-semibold text-foreground">Submitted snapshot</Text>
      <Text selectable className="rounded-lg border border-border p-2 text-foreground">
        {version.contentType === "text" ? detail.content : `Binary file · ${version.bytes} bytes`}
      </Text>
      {version.evidence.map((entry, index) => {
        const status = detail.evidenceState[index];
        const source = entry.source;
        return (
          <View key={entry.id} className="gap-1 rounded-lg border border-border p-2">
            <Text className="text-sm text-foreground-secondary">
              {entry.heading ?? entry.item ?? "Evidence"}
            </Text>
            <Text selectable className="text-foreground">
              {entry.quote}
            </Text>
            {status === "located" && source.kind !== "task_graph" ? (
              <DeliveryButton
                label="Open source"
                onPress={() => {
                  onClose();
                  if (source.kind === "file") {
                    navigation.navigate("ThreadFile", {
                      environmentId: thread.environmentId,
                      threadId: thread.threadId,
                      path: fileRoutePathSegments(source.path),
                      ...(entry.line === null ? {} : { line: String(entry.line) }),
                    });
                  } else if (source.kind === "reply") {
                    requestThreadMessageJump(
                      scopedThreadKey(thread.environmentId, thread.threadId),
                      source.messageId,
                    );
                    selectDetail({
                      name: "Thread",
                      params: { environmentId: thread.environmentId, threadId: thread.threadId },
                    });
                  }
                }}
              />
            ) : (
              <Text className="text-sm text-foreground-secondary">
                {status === "changed"
                  ? "Source changed"
                  : status === "unavailable"
                    ? "Source unavailable"
                    : "Quote could not be verified"}
              </Text>
            )}
          </View>
        );
      })}
      {mayDecide && detail.currentVersionId === versionId && version.decision === null ? (
        <View className="gap-2">
          {returning ? (
            <>
              <TextInput
                accessibilityLabel="Rework instructions"
                placeholder="Rework instructions"
                multiline
                value={reason}
                onChangeText={setReason}
                maxLength={4000}
                className="rounded-lg border border-border p-2 text-foreground"
              />
              {version.reviewItemIds.map((id) => (
                <DeliveryButton
                  key={id}
                  label={`${items.includes(id) ? "✓ " : ""}Return ${id}`}
                  onPress={() =>
                    setItems(
                      items.includes(id) ? items.filter((item) => item !== id) : [...items, id],
                    )
                  }
                />
              ))}
              <DeliveryButton
                label="Return version"
                disabled={busy || !reason.trim()}
                onPress={() =>
                  void update({ kind: "return", itemIds: items, reason: reason.trim() })
                }
              />
            </>
          ) : (
            <>
              {version.questions.map((item) => (
                <View key={item.id} className="gap-1">
                  <Text className="text-foreground">{item.question}</Text>
                  <DeliveryButton
                    label={`${confirmed.includes(item.id) ? "✓ " : ""}Accept fallback: ${item.fallback}`}
                    onPress={() =>
                      setConfirmed(
                        confirmed.includes(item.id)
                          ? confirmed.filter((id) => id !== item.id)
                          : [...confirmed, item.id],
                      )
                    }
                  />
                </View>
              ))}
              <DeliveryButton
                label="Accept version"
                disabled={
                  busy ||
                  version.stale ||
                  version.check === "failed" ||
                  confirmed.length !== version.questions.length
                }
                onPress={() => void update({ kind: "accept", confirmedItemIds: confirmed })}
              />
              <DeliveryButton
                label="Return version"
                disabled={busy}
                onPress={() => setReturning(true)}
              />
            </>
          )}
          {error ? (
            <Text accessibilityRole="alert" className="text-foreground">
              {error}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
