import { useState, type ReactNode } from "react";
import { Keyboard, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useAtomValue } from "@effect/atom-react";
import {
  AuthFilesystemReadScope,
  CommandId,
  graphNodeKind,
  graphReportInstructions,
  WS_METHODS,
  RuntimeMode,
  ThreadId,
  roleVariableFields,
  projectAgentRole,
  type EnvironmentId,
  type GraphAddress,
  type GraphPlan,
  type GraphNode,
  type GraphRecord,
  type GraphChange,
  type ServerConfig,
} from "@agentrouter/contracts";
import {
  createTaskGraphAtoms,
  graphNodeActions,
  graphAttemptLabel,
  graphDependencies,
  graphFinalResults,
  graphLaunchIssue,
  graphRoleOptions,
  graphPromptReview,
  graphRolePreview,
  roleTemplateConfigChanged,
  newGraphNode,
} from "@agentrouter/client-runtime/state/task-graphs";
import {
  createEnvironmentRpcQueryAtomFamily,
  squashAtomCommandFailure,
} from "@agentrouter/client-runtime/state/runtime";
import { parseComposerContextHref } from "@agentrouter/shared/composerContextReferences";
import {
  GRAPH_RESULT_FILE_REFERENCE_KIND,
  graphResultFileLine,
  renderGraphResultReferences,
  type GraphResultFileTarget,
} from "@agentrouter/shared/graphResultReferences";
import * as Option from "effect/Option";
import { useEnvironmentThread } from "../../state/threads";
import { useEnvironmentScope } from "../../state/session";
import { useMarkdownPreviewStyles } from "../files/FileMarkdownPreview";
import { SourceFileSurface } from "../files/SourceFileSurface";
import { SelectableMarkdownText } from "../../native/SelectableMarkdownText";
import { connectionAtomRuntime } from "../../connection/runtime";
import { Sheet } from "../../components/ui/Sheet";
import { SymbolView } from "../../components/ui/AppSymbol";
import { useEnvironmentQuery } from "../../state/query";
import { useAtomCommand } from "../../state/use-atom-command";
import { uuidv4 } from "../../lib/uuid";
import { MobileRoleTemplateEditor } from "./RoleTemplateEditor";

const graphs = createTaskGraphAtoms(connectionAtomRuntime);
const readResult = createEnvironmentRpcQueryAtomFamily(connectionAtomRuntime, {
  tag: WS_METHODS.knowledgeRead,
  label: "graph:submitted-result",
  staleTimeMs: 30000,
  idleTtlMs: 30000,
});

function MobilePublishedGraphResult({
  n,
  address,
  environmentId,
}: {
  n: GraphRecord["attempts"][number];
  address: GraphAddress;
  environmentId: EnvironmentId;
}) {
  const result = useEnvironmentQuery(
    n.handoff ? readResult({ environmentId, input: n.handoff }) : null,
  );
  const styles = useMarkdownPreviewStyles();
  const [target, setTarget] = useState<GraphResultFileTarget | null>(null);
  const canReadFiles = useEnvironmentScope(environmentId, AuthFilesystemReadScope);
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
  const report = result.data
    ? renderGraphResultReferences(result.data.content, !!n.sha && canReadFiles)
    : null;
  const line = file.data && target ? graphResultFileLine(file.data.text, target.line) : null;
  return report ? (
    <>
      <SelectableMarkdownText
        markdown={report.markdown}
        textStyle={styles.nativeTextStyle}
        onLinkPress={(href) => {
          const link = parseComposerContextHref(href);
          const reference =
            link?.kind === GRAPH_RESULT_FILE_REFERENCE_KIND
              ? report.targets.get(link.contextId)
              : null;
          if (reference) setTarget(reference);
        }}
      />
      {report.hasReferences && !n.sha && (
        <Text className="text-xs text-muted-foreground">该节点未固定代码版本。</Text>
      )}
      {target && (
        <Sheet title="任务图固定版本" onClose={() => setTarget(null)}>
          {file.error ? (
            <Text accessibilityRole="alert" className="p-4 text-foreground">
              {file.error}
            </Text>
          ) : file.data ? (
            <View className="flex-1">
              <Text selectable className="px-4 py-2 text-muted-foreground">
                {file.data.path} · {file.data.sha.slice(0, 12)} ·{" "}
                {line === null ? `固定版本中没有第 ${target.line} 行。` : `第 ${line} 行`}
              </Text>
              <SourceFileSurface
                key={`${file.data.sha}:${file.data.path}:${target.line}`}
                path={file.data.path}
                contents={file.data.text}
                initialLine={line}
                embedded
              />
            </View>
          ) : (
            <Text className="p-4 text-muted-foreground">正在读取固定版本…</Text>
          )}
        </Sheet>
      )}
    </>
  ) : result.error ? (
    <Text accessibilityRole="alert" className="text-foreground">
      {result.error}
    </Text>
  ) : (
    <Text className="text-muted-foreground">正在读取提交版本…</Text>
  );
}

function MobileNodeDetail({
  record: r,
  n,
  environmentId,
  history = false,
  showResult = true,
}: {
  record: GraphRecord;
  n: GraphRecord["attempts"][number];
  environmentId: EnvironmentId;
  history?: boolean;
  showResult?: boolean;
}) {
  const [text, setText] = useState(""),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  const state = useEnvironmentThread(
    history ? environmentId : null,
    history ? (n.child ?? null) : null,
  );
  const can = useAtomValue(graphs.change.permissionAtom(environmentId)),
    change = useAtomCommand(graphs.change, { reportFailure: false });
  const styles = useMarkdownPreviewStyles();
  const projection = Option.getOrUndefined(state.data);
  return (
    <View className="gap-2">
      <Text className="text-foreground">{n.stage}</Text>
      {n.question && (
        <Text selectable className="text-foreground">
          {n.question.text}
        </Text>
      )}
      {showResult && n.handoff && (
        <MobilePublishedGraphResult address={r} n={n} environmentId={environmentId} />
      )}
      {history &&
        projection?.visibleTurnItems.slice(-16).map(({ item }) =>
          item.type === "assistant_message" ? (
            <SelectableMarkdownText
              key={item.id}
              markdown={item.text}
              textStyle={styles.nativeTextStyle}
            />
          ) : (
            <Text key={item.id} selectable className="text-foreground">
              {item.title ?? item.type}
              {item.type === "command_execution" ? `\n${item.input}\n${item.output ?? ""}` : ""}
            </Text>
          ),
        )}
      {n.runId &&
        (n.state === "needs_report" || (n.state === "waiting" && n.question)) &&
        r.attempts.some((v) => v.child === n.child) && (
          <>
            <TextInput
              accessibilityLabel="回复此节点"
              placeholder="补充给这个节点…"
              className="rounded-lg border border-border p-2 text-foreground"
              multiline
              maxLength={8000}
              value={text}
              onChangeText={setText}
            />
            <Action
              label="回复此节点"
              disabled={!can || busy || !text.trim()}
              click={async () => {
                if (!n.runId) return;
                setBusy(true);
                const res = await change({
                  environmentId,
                  input: {
                    threadId: r.threadId,
                    projectId: r.projectId,
                    revision: r.revision,
                    action: {
                      type: "answer",
                      commandId: CommandId.make(uuidv4()),
                      node: n.id,
                      runId: n.runId,
                      attempt: n.attempt,
                      text: text.trim(),
                    },
                  },
                }).finally(() => setBusy(false));
                if (res._tag === "Success") setText("");
                else setErr(String(squashAtomCommandFailure(res)));
              }}
            />
          </>
        )}
      {!!err && <Text accessibilityRole="alert">{err}</Text>}
    </View>
  );
}
type EnvironmentGraphAddress = GraphAddress & { environmentId: EnvironmentId };

function useMobileTaskGraph(address: EnvironmentGraphAddress | null) {
  return useEnvironmentQuery(
    address
      ? graphs.watch({
          environmentId: address.environmentId,
          input: { threadId: address.threadId, projectId: address.projectId },
        })
      : null,
  );
}

export function MobileGraphConversation({
  address,
  children,
  emptyFeed,
  bottomInset,
}: {
  address: EnvironmentGraphAddress | null;
  children: ReactNode;
  emptyFeed: boolean;
  bottomInset: number;
}) {
  const graph = useMobileTaskGraph(address).data;
  const results = graph ? graphFinalResults(graph) : [];
  const fillsFeed = emptyFeed && results.length > 0;
  return (
    <>
      {address && graph && graph.phase !== "draft" && (
        <MobileGraphProgress
          key={address.threadId}
          record={graph}
          environmentId={address.environmentId}
          results={results}
          expandedBottomInset={fillsFeed ? bottomInset : undefined}
        />
      )}
      {!fillsFeed && children}
    </>
  );
}

function MobileGraphProgress({
  record: g,
  environmentId,
  results,
  expandedBottomInset,
}: {
  record: GraphRecord;
  environmentId: EnvironmentId;
  results: ReturnType<typeof graphFinalResults>;
  expandedBottomInset: number | undefined;
}) {
  const [selected, setSelected] = useState("");
  return (
    <View
      style={
        expandedBottomInset === undefined
          ? { flexShrink: 0 }
          : { flex: 1, marginBottom: expandedBottomInset }
      }
    >
      <ScrollView
        style={expandedBottomInset === undefined ? { maxHeight: 220, flexGrow: 0 } : { flex: 1 }}
        automaticallyAdjustKeyboardInsets={expandedBottomInset !== undefined}
      >
        <View className="gap-2 p-3">
          {results.length > 0 ? (
            <View className="gap-3">
              {results.map(({ node, attempt }) => (
                <View key={node.id} className="gap-1">
                  {results.length > 1 ? (
                    <Text className="font-agentrouter-medium text-muted-foreground">
                      {node.title}
                    </Text>
                  ) : null}
                  <MobilePublishedGraphResult
                    address={g}
                    n={attempt}
                    environmentId={environmentId}
                  />
                </View>
              ))}
            </View>
          ) : (
            <>
              <Text
                accessibilityLiveRegion="polite"
                className="font-agentrouter-medium text-foreground"
              >
                {g.plan.goal}
                {g.phase === "completed" ? " · 已完成" : ""}
              </Text>
              {!g.completionRule && <Text>历史运行，未记录显式成果。</Text>}
              {(g.viewedAttempt ? [g.viewedAttempt] : g.attempts).map((n) => (
                <View key={n.id}>
                  <Action
                    label={`${g.plan.nodes.find((v) => v.id === n.id)?.title} · ${graphAttemptLabel(n)}`}
                    click={() => setSelected(selected === n.id ? "" : n.id)}
                  />
                  <Text className="text-foreground">{n.question?.text ?? n.result ?? n.stage}</Text>
                  {selected === n.id && (
                    <MobileNodeDetail
                      environmentId={environmentId}
                      record={g}
                      n={n}
                      history={!g.viewedAttempt}
                      showResult={!results.some(({ attempt }) => attempt === n)}
                    />
                  )}
                </View>
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
interface Props extends GraphAddress {
  environmentId: EnvironmentId;
  model: GraphPlan["model"];
  mode: RuntimeMode;
  config: ServerConfig;
  onOpenThread: (id: ThreadId) => void;
}
function Action({
  label,
  click,
  disabled = false,
}: {
  label: string;
  click: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={click}
      className="self-start rounded-lg border border-border px-2 py-1 disabled:opacity-40"
    >
      <Text className="text-foreground">{label}</Text>
    </Pressable>
  );
}
export function MobileTaskGraph(p: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="任务图"
        className="size-[44px] shrink-0 items-center justify-center active:opacity-70"
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
      >
        <SymbolView
          name="point.3.connected.trianglepath.dotted"
          size={20}
          tintColorClassName="accent-foreground-muted"
        />
      </Pressable>
      {open && (
        <Sheet title="多 Agent 任务图" onClose={() => setOpen(false)}>
          <GraphSheet
            {...p}
            onOpenThread={(id) => {
              setOpen(false);
              p.onOpenThread(id);
            }}
          />
        </Sheet>
      )}
    </>
  );
}
function GraphSheet(p: Props) {
  const q = useMobileTaskGraph(p);
  return q.isSuccess ? (
    <Editor {...p} threadId={q.data?.threadId ?? p.threadId} record={q.data} />
  ) : (
    <Text className="text-foreground">{q.error ?? "正在读取…"}</Text>
  );
}
function Editor(p: Props & { record: GraphRecord | null }) {
  const r = p.record;
  const latest = p.config.settings.projectSettingsOverrides[p.projectId];
  const templatesEnabled = p.config.environment.capabilities.agentRoleTemplates === true;
  const [templates, setTemplates] = useState({ entry: latest, baseline: latest });
  const entry = templates.entry;
  const [editing, setEditing] = useState(false);
  const roles = graphRoleOptions((templatesEnabled ? entry : latest)?.agentRoles ?? []);
  const [plan, setPlan] = useState<GraphPlan>(
    () => r?.plan ?? { goal: "", mode: p.mode, model: p.model, nodes: [newGraphNode(uuidv4())] },
  );
  const [selected, setSelected] = useState(r?.viewedAttempt?.id ?? "");
  const [showRole, setShowRole] = useState(true);
  const [rev, setRev] = useState(r?.revision ?? 0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [advanced, setAdvanced] = useState("");
  const [excluded, setExcluded] = useState<Record<string, string[]>>({}),
    [diffNode, setDiffNode] = useState(""),
    [approvalNote, setApprovalNote] = useState(""),
    [approvalChecked, setApprovalChecked] = useState<Record<string, string[]>>({});
  const diff = useEnvironmentQuery(
    diffNode
      ? graphs.diff({
          environmentId: p.environmentId,
          input: { projectId: p.projectId, threadId: p.threadId, node: diffNode },
        })
      : null,
  );
  const apply = useAtomCommand(graphs.apply, { reportFailure: false }),
    write = useAtomValue(graphs.apply.permissionAtom(p.environmentId));
  const change = useAtomCommand(graphs.change, { reportFailure: false }),
    can = useAtomValue(graphs.change.permissionAtom(p.environmentId));
  const send = async (action: GraphChange["action"]) => {
    setBusy(true);
    setError("");
    const res = await change({
      environmentId: p.environmentId,
      input: {
        threadId: p.threadId,
        projectId: p.projectId,
        action,
        revision: "plan" in action ? rev : (r?.revision ?? 0),
      },
    }).finally(() => setBusy(false));
    if (res._tag === "Failure") setError(String(squashAtomCommandFailure(res)));
    else {
      setRev(res.value.revision);
      if (action.type === "save" || action.type === "start") p.onOpenThread(p.threadId);
    }
  };
  const patch = (id: string, update: Partial<GraphNode>) =>
    setPlan({ ...plan, nodes: plan.nodes.map((n) => (n.id === id ? { ...n, ...update } : n)) });
  const inputStyle = "rounded-lg border border-border p-2 text-foreground";
  const review = templatesEnabled
    ? graphPromptReview(plan, roles, entry?.agentRoleInputs)
    : undefined;
  const issue = graphLaunchIssue(plan, roles) ?? review?.issue;
  const isDraft = !r || r.phase === "draft";
  const stale =
    isDraft &&
    templatesEnabled &&
    roleTemplateConfigChanged(templates.baseline, latest) &&
    roleTemplateConfigChanged(entry, latest);
  const nodes = isDraft ? plan.nodes : r.plan.nodes;
  const current = nodes.find((node) => node.id === selected) ?? nodes[0];
  const role = roles.find((item) => item.id === current?.role);
  const fields =
    role && templatesEnabled ? roleVariableFields(role, entry?.agentRoleInputs) : undefined;
  const preview =
    role && current && templatesEnabled
      ? graphRolePreview(plan, current, role, entry?.agentRoleInputs)
      : undefined;
  const nameOf = (node: GraphNode) => node.title.trim() || `Agent ${nodes.indexOf(node) + 1}`;
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-3 p-4"
    >
      {editing && role ? (
        <MobileRoleTemplateEditor
          role={projectAgentRole(role.id, latest?.agentRoles) ?? role}
          entry={latest}
          environmentId={p.environmentId}
          projectId={p.projectId}
          onSaved={(next) => {
            setTemplates({ entry: next, baseline: latest });
            setEditing(false);
            setError("");
          }}
          onClose={() => setEditing(false)}
        />
      ) : (
        <>
          {error && (
            <View className="gap-1">
              <Text accessibilityRole="alert" className="text-foreground">
                {error}
              </Text>
              {templatesEnabled && isDraft && !stale && (
                <Action
                  label="刷新模板与预览"
                  click={() => {
                    setTemplates({ entry: latest, baseline: latest });
                    setError("");
                  }}
                />
              )}
            </View>
          )}
          {stale && (
            <View className="gap-2 rounded-lg border border-border p-3">
              <Text accessibilityRole="alert" className="text-sm text-foreground">
                当前项目的角色模板或变量已更新。草稿内容不会丢失。
              </Text>
              <Action
                label="刷新模板与预览"
                click={() => {
                  setTemplates({ entry: latest, baseline: latest });
                  setError("");
                }}
              />
            </View>
          )}
          {isDraft ? (
            <>
              <Text className="font-agentrouter-medium text-sm text-foreground">任务目标</Text>
              <TextInput
                accessibilityLabel="任务目标"
                placeholder="任务目标"
                className={inputStyle}
                value={plan.goal}
                onChangeText={(goal) => setPlan({ ...plan, goal })}
              />
              {templatesEnabled && (
                <>
                  <Text className="font-agentrouter-medium text-sm text-foreground">项目背景</Text>
                  <TextInput
                    accessibilityLabel="项目背景"
                    placeholder="可选，例如：技术栈和本次改动的背景"
                    value={plan.projectContext ?? entry?.agentRoleInputs?.context ?? ""}
                    maxLength={8000}
                    multiline
                    editable={can && !busy}
                    className={inputStyle}
                    onChangeText={(projectContext) =>
                      setPlan((old) => ({ ...old, projectContext }))
                    }
                  />
                  <Text className="text-xs text-muted-foreground">修改只影响这张任务图。</Text>
                </>
              )}
            </>
          ) : (
            <Text className="font-agentrouter-medium text-foreground">{r.plan.goal}</Text>
          )}
          <View className="gap-1 rounded-xl border border-border p-2">
            <Text className="px-2 pb-1 font-agentrouter-medium text-xs text-muted-foreground">
              节点与依赖 · {nodes.length} 个节点
            </Text>
            <ScrollView
              nestedScrollEnabled
              style={{ maxHeight: 200 }}
              keyboardShouldPersistTaps="handled"
            >
              {nodes.map((node, i) => {
                const run = r?.attempts.find((item) => item.id === node.id);
                const dependents = isDraft
                  ? nodes.filter((item) => item.after.includes(node.id))
                  : [];
                const waits = node.after
                  .map((id) => nodes.find((item) => item.id === id))
                  .flatMap((item) => (item ? [nameOf(item)] : []));
                return (
                  <View
                    key={node.id}
                    className={
                      current?.id === node.id
                        ? "flex-row items-center rounded-lg bg-primary/10"
                        : "flex-row items-center rounded-lg"
                    }
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: current?.id === node.id }}
                      onPress={() => setSelected(node.id)}
                      className="min-w-0 flex-1 flex-row items-center gap-3 rounded-lg p-2"
                    >
                      <View className="size-7 items-center justify-center rounded-md bg-subtle-strong">
                        <Text className="text-xs text-foreground">{i + 1}</Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="font-agentrouter-medium text-foreground" numberOfLines={1}>
                          {nameOf(node)}
                        </Text>
                        <Text className="text-xs text-muted-foreground" numberOfLines={1}>
                          {run
                            ? graphAttemptLabel(run)
                            : waits.length
                              ? `等 ${waits.join("、")}`
                              : "可直接开始"}
                        </Text>
                      </View>
                    </Pressable>
                    {isDraft && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`删除节点：${nameOf(node)}`}
                        accessibilityHint={
                          dependents.length
                            ? `先解除 ${dependents.map(nameOf).join("、")} 的依赖`
                            : "从当前任务图移除这一节点"
                        }
                        accessibilityState={{ disabled: !can || busy || dependents.length > 0 }}
                        disabled={!can || busy || dependents.length > 0}
                        className="size-[44px] items-center justify-center active:opacity-70 disabled:opacity-35"
                        onPress={() => {
                          setPlan((old) => ({
                            ...old,
                            nodes: old.nodes.filter((item) => item.id !== node.id),
                          }));
                          if (current?.id === node.id)
                            setSelected(nodes[i + 1]?.id ?? nodes[i - 1]?.id ?? "");
                        }}
                      >
                        <SymbolView
                          name="trash"
                          size={17}
                          tintColorClassName="accent-foreground-muted"
                        />
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </ScrollView>
            {isDraft && (
              <Action
                label="添加 Agent"
                disabled={!can || busy || nodes.length >= 32}
                click={() => {
                  const node = newGraphNode(uuidv4());
                  setPlan({ ...plan, nodes: [...plan.nodes, node] });
                  setSelected(node.id);
                }}
              />
            )}
          </View>
          {isDraft ? (
            <>
              {current &&
                [current].map((n) => (
                  <View key={n.id} className="gap-2 pt-1">
                    <Text className="font-agentrouter-medium text-foreground">{nameOf(n)}</Text>
                    <TextInput
                      accessibilityLabel="节点名称"
                      placeholder="节点名称"
                      className={inputStyle}
                      value={n.title}
                      onChangeText={(title) => patch(n.id, { title })}
                    />
                    <View className="flex-row flex-wrap gap-1">
                      {roles.map((role) => (
                        <Action
                          key={role.id}
                          label={`${n.role === role.id ? "✓ " : ""}${role.label}`}
                          click={() => patch(n.id, { role: role.id })}
                        />
                      ))}
                    </View>
                    <TextInput
                      accessibilityLabel="具体任务"
                      placeholder="具体任务"
                      multiline
                      className={inputStyle}
                      value={n.task}
                      onChangeText={(task) => patch(n.id, { task })}
                    />
                    {fields && (
                      <View className="gap-2 rounded-lg border border-border p-3">
                        <Text className="font-agentrouter-medium text-foreground">角色提示词</Text>
                        <Action label="编辑项目模板" click={() => setEditing(true)} />
                        {fields.project.map((variable) => (
                          <Text key={variable.name} className="text-sm text-muted-foreground">
                            项目变量「{variable.label}」
                            {variable.value.trim()
                              ? "已填写"
                              : variable.required
                                ? "待在项目模板中填写"
                                : "未填写"}
                          </Text>
                        ))}
                        {fields.node.map((variable) => (
                          <View key={variable.name} className="gap-1">
                            <Text className="text-sm text-foreground">
                              {variable.label}
                              {variable.required ? "（必填）" : ""}
                            </Text>
                            <TextInput
                              accessibilityLabel={variable.label}
                              multiline
                              maxLength={8000}
                              className={inputStyle}
                              value={n.roleValues?.[variable.name] ?? ""}
                              onChangeText={(value) =>
                                patch(n.id, {
                                  roleValues: { ...n.roleValues, [variable.name]: value },
                                })
                              }
                            />
                          </View>
                        ))}
                      </View>
                    )}
                    <Action
                      label={
                        showRole ? "收起预览" : templatesEnabled ? "预览发送内容" : "查看角色指令"
                      }
                      click={() => setShowRole(!showRole)}
                    />
                    {showRole && (
                      <View className="gap-2 rounded-lg bg-subtle-strong p-3">
                        <Text selectable className="text-sm text-foreground">
                          {templatesEnabled ? preview?.text : role?.prompt}
                          {"\n\n"}
                          {graphReportInstructions}
                        </Text>
                        {preview?.issue && (
                          <Text className="text-xs text-muted-foreground">{preview.issue}</Text>
                        )}
                        {templatesEnabled && n.after.length > 0 && (
                          <Text className="text-xs text-muted-foreground">
                            前置节点完成后会追加结果及来源。
                          </Text>
                        )}
                      </View>
                    )}
                    <Text className="font-agentrouter-medium text-foreground">等待前置节点</Text>
                    <Text className="text-xs text-muted-foreground">
                      选中的节点全部完成后才开始；不选即可并行。
                    </Text>
                    <View className="flex-row flex-wrap gap-1">
                      {plan.nodes
                        .filter((v) => v.id !== n.id)
                        .map((v) => (
                          <Action
                            key={v.id}
                            label={`${n.after.includes(v.id) ? "✓ " : ""}${v.title || `Agent ${plan.nodes.indexOf(v) + 1}`}`}
                            click={() =>
                              patch(n.id, {
                                after: n.after.includes(v.id)
                                  ? n.after.filter((x) => x !== v.id)
                                  : [...n.after, v.id],
                              })
                            }
                          />
                        ))}
                    </View>
                    <Action
                      label="高级设置"
                      click={() => setAdvanced(advanced === n.id ? "" : n.id)}
                    />
                    {advanced === n.id && (
                      <View className="gap-1">
                        <Text className="text-foreground">
                          模型：{n.model?.model ?? "继承"} · 权限：{n.mode ?? "继承"}
                        </Text>
                        {p.config.providers.flatMap((provider) =>
                          provider.models.map((m) => (
                            <Action
                              key={`${provider.instanceId}:${m.slug}`}
                              label={`${provider.instanceId} · ${m.slug}`}
                              click={() =>
                                patch(n.id, {
                                  model: { instanceId: provider.instanceId, model: m.slug },
                                })
                              }
                            />
                          )),
                        )}
                        {RuntimeMode.literals.map((mode) => (
                          <Action label={mode} key={mode} click={() => patch(n.id, { mode })} />
                        ))}
                        <Action
                          label="恢复继承模型与权限"
                          click={() => {
                            const { model: _, mode: __, ...rest } = n;
                            setPlan({
                              ...plan,
                              nodes: plan.nodes.map((v) => (v.id === n.id ? rest : v)),
                            });
                          }}
                        />
                        {(["shared", "worktree", "integrated"] as const).map((w) => (
                          <Action
                            key={w}
                            label={`${n.workspace === w ? "✓ " : ""}${{ shared: "共享工作区", worktree: "独立 worktree", integrated: "集成前置代码" }[w]}`}
                            click={() => patch(n.id, { workspace: w })}
                          />
                        ))}
                      </View>
                    )}
                    {nodes.some((item) => item.after.includes(n.id)) && (
                      <Text className="text-xs text-muted-foreground">
                        先解除{" "}
                        {nodes
                          .filter((item) => item.after.includes(n.id))
                          .map(nameOf)
                          .join("、")}{" "}
                        的依赖再删除。
                      </Text>
                    )}
                  </View>
                ))}
              {issue && <Text className="text-muted-foreground">{issue}</Text>}
              <Action
                label="保存草稿"
                disabled={!can || busy}
                click={() => void send({ type: "save", plan })}
              />
              <Action
                label="启动任务图"
                disabled={!can || busy || stale || !!issue}
                click={() =>
                  void send({
                    type: "start",
                    plan,
                    ...(review?.digest ? { promptDigest: review.digest } : {}),
                  })
                }
              />
            </>
          ) : (
            <>
              <Action
                label="复制为新草稿"
                disabled={!can || busy}
                click={async () => {
                  const threadId = ThreadId.make(uuidv4());
                  setBusy(true);
                  const res = await change({
                    environmentId: p.environmentId,
                    input: {
                      projectId: p.projectId,
                      threadId,
                      revision: 0,
                      action: { type: "save", plan: r.plan },
                    },
                  }).finally(() => setBusy(false));
                  if (res._tag === "Success") p.onOpenThread(threadId);
                  else setError(String(squashAtomCommandFailure(res)));
                }}
              />
              {current &&
                [current].map((node) => {
                  const n =
                    r.viewedAttempt?.id === node.id
                      ? r.viewedAttempt
                      : r.attempts.find((a) => a.id === node.id);
                  if (!n) return null;
                  const kind = graphNodeKind(node);
                  const checklist = node.approvalChecklist ?? [];
                  const checkedItems = approvalChecked[node.id] ?? [];
                  const allChecklistChecked = checklist.every((item) =>
                    checkedItems.includes(item),
                  );
                  return (
                    <View key={n.id} className="gap-2">
                      <Text className="text-foreground">
                        {node.title} · {graphAttemptLabel(n)} · {n.roleLabel}
                        {kind === "agent" ? ` · ${n.model.model}` : " · 零 Token 门禁"}
                      </Text>
                      {n.state === "pending" && (
                        <Text className="text-foreground">
                          等待：{graphDependencies(r, node).join("、")}
                        </Text>
                      )}
                      {n.child && n.dispatched && (
                        <Action label="打开节点线程" click={() => p.onOpenThread(n.child!)} />
                      )}
                      {n.state === "waiting_approval" &&
                        r.attempts.some((v) => v.id === n.id && v.attempt === n.attempt) && (
                          <View className="gap-2 rounded-lg border border-border p-3">
                            <Text className="font-agentrouter-medium text-foreground">
                              需要你审批确认
                            </Text>
                            {node.approvalPrompt?.trim() ? (
                              <Text className="text-sm text-foreground">
                                {node.approvalPrompt.trim()}
                              </Text>
                            ) : null}
                            {checklist.map((item) => {
                              const checked = checkedItems.includes(item);
                              return (
                                <Action
                                  key={item}
                                  label={`${checked ? "✓ " : "○ "}${item}`}
                                  click={() =>
                                    setApprovalChecked((old) => ({
                                      ...old,
                                      [node.id]: checked
                                        ? (old[node.id] ?? []).filter((entry) => entry !== item)
                                        : [...(old[node.id] ?? []), item],
                                    }))
                                  }
                                />
                              );
                            })}
                            <TextInput
                              accessibilityLabel="审批备注或驳回原因"
                              placeholder="审批备注（驳回时必填原因）…"
                              multiline
                              className={inputStyle}
                              value={approvalNote}
                              onChangeText={setApprovalNote}
                            />
                            <View className="flex-row flex-wrap gap-2">
                              <Action
                                label="通过审批"
                                disabled={!can || busy || !allChecklistChecked}
                                click={() => {
                                  void send({
                                    type: "approve",
                                    node: node.id,
                                    ...(approvalNote.trim() ? { note: approvalNote.trim() } : {}),
                                    ...(checkedItems.length ? { checkedItems } : {}),
                                  }).then(() => setApprovalNote(""));
                                }}
                              />
                              <Action
                                label={node.revision ? "驳回并打回" : "驳回审批"}
                                disabled={!can || busy || !approvalNote.trim()}
                                click={() => {
                                  void send({
                                    type: "reject",
                                    node: node.id,
                                    reason: approvalNote.trim(),
                                  }).then(() => setApprovalNote(""));
                                }}
                              />
                            </View>
                          </View>
                        )}
                      {n.verification && (
                        <View className="gap-1 rounded-lg border border-border p-3">
                          <Text className="font-agentrouter-medium text-foreground">
                            检查结果：{n.verification.summary}
                          </Text>
                          {n.verification.issues.slice(0, 5).map((item) => (
                            <Text
                              key={`${item.code ?? ""}:${item.location ?? ""}:${item.message}`}
                              className="text-xs text-muted-foreground"
                            >
                              • {item.location ? `[${item.location}] ` : ""}
                              {item.message}
                            </Text>
                          ))}
                        </View>
                      )}
                      <MobileNodeDetail environmentId={p.environmentId} record={r} n={n} history />
                      {n.result && (
                        <Text selectable className="text-foreground">
                          {n.result}
                        </Text>
                      )}
                      {n.state === "awaiting_artifact" &&
                        n.files?.map((f) => {
                          const checked = !(excluded[n.id] ?? []).includes(f);
                          return (
                            <Action
                              key={f}
                              label={`${checked ? "✓ " : ""}${f}`}
                              click={() =>
                                setExcluded((old) => ({
                                  ...old,
                                  [n.id]: (old[n.id] ?? []).includes(f)
                                    ? (old[n.id] ?? []).filter((x) => x !== f)
                                    : [...(old[n.id] ?? []), f],
                                }))
                              }
                            />
                          );
                        })}
                      {(n.sha || (node.workspace === "integrated" && n.inputSha)) && (
                        <Action
                          label="查看版本差异"
                          click={() => setDiffNode(diffNode === n.id ? "" : n.id)}
                        />
                      )}
                      {diffNode === n.id && (
                        <Text selectable className="text-foreground">
                          {diff.error ?? diff.data?.text ?? "读取中…"}
                          {diff.data?.truncated ? "（预览已截断）" : ""}
                        </Text>
                      )}
                      {(["cancel", "resume", "retry", "capture"] as const)
                        .filter(
                          (k) =>
                            graphNodeActions(n)[k] &&
                            r.attempts.some((v) => v.id === n.id && v.attempt === n.attempt),
                        )
                        .map((k) => {
                          const nodeActions = graphNodeActions(n);
                          return (
                            <Action
                              key={k}
                              label={
                                {
                                  cancel: "取消节点",
                                  resume: "从断点继续",
                                  retry: nodeActions.resume ? "重新开始" : "重试",
                                  capture: n.files?.length
                                    ? "确认取舍并固定版本"
                                    : "重新检查工作区",
                                }[k]
                              }
                              disabled={!can || busy}
                              click={() =>
                                void send(
                                  k === "capture"
                                    ? {
                                        type: k,
                                        node: n.id,
                                        ...(n.files?.length
                                          ? {
                                              include: n.files.filter(
                                                (f) => !(excluded[n.id] ?? []).includes(f),
                                              ),
                                            }
                                          : {}),
                                      }
                                    : { type: k, node: n.id },
                                )
                              }
                            />
                          );
                        })}
                      {node.workspace === "integrated" && n.state === "completed" && n.sha && (
                        <Action
                          label={`${r.applied === n.sha ? "已应用" : "批准并应用到父工作区"} · ${n.sha.slice(0, 9)}`}
                          disabled={!write || busy || r.applied === n.sha}
                          click={async () => {
                            setBusy(true);
                            const res = await apply({
                              environmentId: p.environmentId,
                              input: {
                                projectId: p.projectId,
                                threadId: p.threadId,
                                revision: r.revision,
                                node: n.id,
                                sha: n.sha!,
                              },
                            }).finally(() => setBusy(false));
                            if (res._tag === "Failure")
                              setError(String(squashAtomCommandFailure(res)));
                          }}
                        />
                      )}
                    </View>
                  );
                })}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}
