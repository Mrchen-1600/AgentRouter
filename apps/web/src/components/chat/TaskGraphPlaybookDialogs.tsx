import { useAtomValue } from "@effect/atom-react";
import { squashAtomCommandFailure } from "@agentrouter/client-runtime/state/runtime";
import { playbookCommandDigest } from "@agentrouter/shared/playbookCommandDigest";
import {
  extractPlaybookPlaceholders,
  graphPlanToPlaybookTemplate,
  playbookCommandVerifiers,
  slugifyPlaybookName,
  type EnvironmentId,
  type GraphPlan,
  type GraphRecord,
  type Playbook,
  type PlaybookInputField,
  type PlaybookInputType,
  type PlaybookRef,
  type PlaybookScope,
  type ProjectId,
  type RuntimeMode,
  type ThreadId,
} from "@agentrouter/contracts";
import { BookmarkPlusIcon, FolderGit2Icon, PlayIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { randomUUID } from "../../lib/utils";
import { useEnvironmentQuery } from "../../state/query";
import { graphs } from "../../state/taskGraph";
import { useAtomCommand } from "../../state/use-atom-command";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";

const INPUT_TYPE_LABELS: Record<PlaybookInputType, string> = {
  string: "文本",
  enum: "单选枚举",
  boolean: "布尔值 (true/false)",
  number: "数字",
  repo_path: "仓库相对路径",
  url: "URL 链接",
};

interface EditableInputRow {
  readonly rowId: string;
  readonly name: string;
  readonly label: string;
  readonly description: string;
  readonly type: PlaybookInputType;
  readonly required: boolean;
  readonly defaultValue: string;
  readonly optionsText: string;
}

function makeInitialInputRows(plan: GraphPlan): EditableInputRow[] {
  const template = graphPlanToPlaybookTemplate(plan);
  return extractPlaybookPlaceholders(template).map((name) => ({
    rowId: randomUUID(),
    name,
    label: name,
    description: "",
    type: name.includes("url") ? "url" : name.includes("path") ? "repo_path" : "string",
    required: true,
    defaultValue: "",
    optionsText: "",
  }));
}

export function SavePlaybookDialog({
  environmentId,
  projectId,
  plan,
  onClose,
  onSaved,
}: {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly plan: GraphPlan;
  readonly onClose: () => void;
  readonly onSaved: (message: string) => void;
}) {
  const initialName = plan.goal.trim().slice(0, 80) || "我的任务图模板";
  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(() => slugifyPlaybookName(initialName));
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<PlaybookScope>("project");
  const [exportToRepo, setExportToRepo] = useState(false);
  const [rows, setRows] = useState<EditableInputRow[]>(() => makeInitialInputRows(plan));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const upsert = useAtomCommand(graphs.playbooksUpsert, { reportFailure: false });
  const canSave = useAtomValue(graphs.playbooksUpsert.permissionAtom(environmentId));
  const canExport = useAtomValue(graphs.playbooksExportRepo.permissionAtom(environmentId));

  const updateRow = (rowId: string, patch: Partial<EditableInputRow>) => {
    setRows((current) => current.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)));
  };

  const handleSave = async () => {
    if (saving || !canSave) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("请填写模板名称。");
      return;
    }
    const cleanSlug = slugifyPlaybookName(slug.trim() || trimmedName);
    const inputs: PlaybookInputField[] = [];
    for (const row of rows) {
      const varName = row.name.trim();
      if (!varName) continue;
      if (!/^[a-z][a-z0-9_]{0,47}$/.test(varName)) {
        setError(`参数名「${varName}」必须以小写字母开头，仅包含小写字母、数字和下划线。`);
        return;
      }
      const options =
        row.type === "enum"
          ? row.optionsText
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
          : undefined;
      if (row.type === "enum" && (!options || options.length === 0)) {
        setError(`枚举参数「${row.label.trim() || varName}」至少需要填写一个可选项。`);
        return;
      }
      inputs.push({
        name: varName,
        label: row.label.trim() || varName,
        ...(row.description.trim() ? { description: row.description.trim() } : {}),
        type: row.type,
        required: row.required,
        ...(row.defaultValue.trim() ? { defaultValue: row.defaultValue.trim() } : {}),
        ...(options && options.length > 0 ? { options } : {}),
      });
    }

    setSaving(true);
    setError("");
    const res = await upsert({
      environmentId,
      input: {
        scope,
        ...(scope === "project" ? { projectId } : { projectId: null }),
        slug: cleanSlug,
        name: trimmedName,
        description: description.trim(),
        inputs,
        plan: graphPlanToPlaybookTemplate(plan),
        ...(scope === "project" && exportToRepo ? { exportToRepo: true } : {}),
      },
    });
    setSaving(false);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    onSaved(
      res.value.repoPath
        ? `已保存模板「${res.value.name}」并导出至 ${res.value.repoPath}`
        : `已保存模板「${res.value.name}」`,
    );
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !saving) onClose();
      }}
    >
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <DialogTitle>保存为可复用模板</DialogTitle>
          <DialogDescription>
            把当前任务图沉淀为模板（Playbook），以后可一键套用，或绑定到定时任务 / Webhook
            自动运行。
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="playbook-name">模板名称</Label>
                <Input
                  id="playbook-name"
                  size="sm"
                  value={name}
                  maxLength={120}
                  disabled={saving}
                  onChange={(event) => {
                    const next = event.target.value;
                    setName(next);
                    if (!slugTouched) setSlug(slugifyPlaybookName(next));
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="playbook-slug">英文标识（文件名）</Label>
                <Input
                  id="playbook-slug"
                  size="sm"
                  value={slug}
                  maxLength={64}
                  disabled={saving}
                  placeholder="pr-fix-and-test"
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value);
                  }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="playbook-desc">模板说明（选填）</Label>
              <Textarea
                id="playbook-desc"
                value={description}
                maxLength={1000}
                disabled={saving}
                placeholder="说明这个模板适用于什么场景、需要什么输入…"
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="playbook-scope">保存范围</Label>
                <Select
                  value={scope}
                  disabled={saving}
                  onValueChange={(value) => {
                    const nextScope = value === "global" ? "global" : "project";
                    setScope(nextScope);
                    if (nextScope === "global") setExportToRepo(false);
                  }}
                >
                  <SelectTrigger id="playbook-scope" size="sm">
                    <SelectValue>{scope === "project" ? "仅当前项目" : "全局可用"}</SelectValue>
                  </SelectTrigger>
                  <SelectPopup>
                    <SelectItem value="project">仅当前项目</SelectItem>
                    <SelectItem value="global">全局可用</SelectItem>
                  </SelectPopup>
                </Select>
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
                  <Checkbox
                    checked={exportToRepo}
                    disabled={saving || scope !== "project" || !canExport}
                    onCheckedChange={(checked) => setExportToRepo(checked === true)}
                  />
                  <span>同时导出到 .agentrouter/playbooks/{slugifyPlaybookName(slug)}.json</span>
                </label>
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-border/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-foreground">输入参数（可选）</p>
                  <p className="text-2xs text-muted-foreground">
                    在任务目标或节点指令里写 {"{{input.变量名}}"} 即可在每次运行时动态替换。
                  </p>
                </div>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={saving || rows.length >= 24}
                  onClick={() =>
                    setRows((current) => [
                      ...current,
                      {
                        rowId: randomUUID(),
                        name: `param_${current.length + 1}`,
                        label: `参数 ${current.length + 1}`,
                        description: "",
                        type: "string",
                        required: true,
                        defaultValue: "",
                        optionsText: "",
                      },
                    ])
                  }
                >
                  <PlusIcon aria-hidden="true" />
                  添加变量
                </Button>
              </div>
              {rows.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  未检测到 {"{{input.*}}"} 占位符，保存为固定参数模板。
                </p>
              ) : (
                <div className="space-y-2.5">
                  {rows.map((row) => (
                    <div
                      key={row.rowId}
                      className="space-y-2 rounded-md border border-border/60 bg-muted/20 p-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-28 flex-1">
                          <Input
                            size="sm"
                            aria-label="变量名"
                            placeholder="issue_url"
                            value={row.name}
                            disabled={saving}
                            onChange={(event) => updateRow(row.rowId, { name: event.target.value })}
                          />
                        </div>
                        <div className="min-w-28 flex-1">
                          <Input
                            size="sm"
                            aria-label="显示名称"
                            placeholder="显示标签"
                            value={row.label}
                            disabled={saving}
                            onChange={(event) =>
                              updateRow(row.rowId, { label: event.target.value })
                            }
                          />
                        </div>
                        <div className="w-36 shrink-0">
                          <Select
                            value={row.type}
                            disabled={saving}
                            onValueChange={(value) => {
                              if (value && value in INPUT_TYPE_LABELS) {
                                updateRow(row.rowId, { type: value as PlaybookInputType });
                              }
                            }}
                          >
                            <SelectTrigger size="sm">
                              <SelectValue>{INPUT_TYPE_LABELS[row.type]}</SelectValue>
                            </SelectTrigger>
                            <SelectPopup>
                              {(Object.keys(INPUT_TYPE_LABELS) as PlaybookInputType[]).map(
                                (type) => (
                                  <SelectItem key={type} value={type}>
                                    {INPUT_TYPE_LABELS[type]}
                                  </SelectItem>
                                ),
                              )}
                            </SelectPopup>
                          </Select>
                        </div>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label="移除变量"
                          disabled={saving}
                          onClick={() =>
                            setRows((current) => current.filter((item) => item.rowId !== row.rowId))
                          }
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-32 flex-1">
                          <Input
                            size="sm"
                            aria-label="默认值"
                            placeholder="默认值（选填）"
                            value={row.defaultValue}
                            disabled={saving}
                            onChange={(event) =>
                              updateRow(row.rowId, { defaultValue: event.target.value })
                            }
                          />
                        </div>
                        {row.type === "enum" ? (
                          <div className="min-w-40 flex-1">
                            <Input
                              size="sm"
                              aria-label="可选项"
                              placeholder="可选项，逗号分隔，如 low, medium, high"
                              value={row.optionsText}
                              disabled={saving}
                              onChange={(event) =>
                                updateRow(row.rowId, { optionsText: event.target.value })
                              }
                            />
                          </div>
                        ) : null}
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                          <Checkbox
                            checked={row.required}
                            disabled={saving}
                            onCheckedChange={(checked) =>
                              updateRow(row.rowId, { required: checked === true })
                            }
                          />
                          <span>必填</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error ? (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" size="sm" disabled={saving} />}>
            取消
          </DialogClose>
          <Button
            type="button"
            size="sm"
            disabled={saving || !canSave || !name.trim()}
            onClick={() => void handleSave()}
          >
            <BookmarkPlusIcon aria-hidden="true" />
            {saving ? "保存中…" : "保存模板"}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

function playbookRefOf(playbook: Playbook): PlaybookRef {
  return playbook.source === "repo"
    ? { source: "repo", slug: playbook.slug }
    : { source: "db", id: playbook.id };
}

export function LoadPlaybookDialog({
  environmentId,
  projectId,
  threadId,
  model,
  mode,
  onLoaded,
  onClose,
}: {
  readonly environmentId: EnvironmentId;
  readonly projectId: ProjectId;
  readonly threadId: ThreadId;
  readonly model: GraphPlan["model"];
  readonly mode: RuntimeMode;
  readonly onLoaded: (record: GraphRecord) => void;
  readonly onClose: () => void;
}) {
  const query = useEnvironmentQuery(graphs.playbooksList({ environmentId, input: { projectId } }));
  const launch = useAtomCommand(graphs.playbooksLaunch, { reportFailure: false });
  const remove = useAtomCommand(graphs.playbooksDelete, { reportFailure: false });
  const exportRepo = useAtomCommand(graphs.playbooksExportRepo, { reportFailure: false });
  const canLaunch = useAtomValue(graphs.playbooksLaunch.permissionAtom(environmentId));
  const canDelete = useAtomValue(graphs.playbooksDelete.permissionAtom(environmentId));
  const canExport = useAtomValue(graphs.playbooksExportRepo.permissionAtom(environmentId));

  const playbooks = query.data?.playbooks ?? [];
  const [selectedId, setSelectedId] = useState<string>("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirmRepoCommands, setConfirmRepoCommands] = useState(false);
  const [busy, setBusy] = useState<"draft" | "start" | "export" | "delete" | null>(null);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const active = playbooks.find((item) => item.id === selectedId) ?? playbooks[0] ?? null;
  const activeCommands = active ? playbookCommandVerifiers(active.plan) : [];
  const activeCommandsHash = activeCommands.length > 0 ? playbookCommandDigest(activeCommands) : "";
  const needsRepoCommandApproval = active?.source === "repo" && activeCommands.length > 0;

  const selectPlaybook = (playbook: Playbook) => {
    setSelectedId(playbook.id);
    setConfirmRepoCommands(false);
    setError("");
    setFeedback("");
    const defaults: Record<string, string> = {};
    for (const field of playbook.inputs) {
      defaults[field.name] = field.defaultValue ?? "";
    }
    setValues(defaults);
  };

  const resolvedValue = (field: PlaybookInputField) =>
    Object.hasOwn(values, field.name) ? (values[field.name] ?? "") : (field.defaultValue ?? "");

  const handleLaunch = async (autoStart: boolean) => {
    if (!active || busy || !canLaunch) return;
    setBusy(autoStart ? "start" : "draft");
    setError("");
    setFeedback("");
    const inputValues: Record<string, string> = {};
    for (const field of active.inputs) {
      inputValues[field.name] = resolvedValue(field);
    }
    const res = await launch({
      environmentId,
      input: {
        projectId,
        threadId,
        playbookRef: playbookRefOf(active),
        inputValues,
        model,
        mode,
        autoStart,
        ...(autoStart && needsRepoCommandApproval && confirmRepoCommands && activeCommandsHash
          ? { approvedRepoCommandsHash: activeCommandsHash }
          : {}),
      },
    });
    setBusy(null);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    onLoaded(res.value);
    onClose();
  };

  const handleExport = async () => {
    if (!active || active.source !== "db" || busy || !canExport) return;
    setBusy("export");
    setError("");
    setFeedback("");
    const res = await exportRepo({
      environmentId,
      input: { id: active.id, projectId },
    });
    setBusy(null);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    setFeedback(`已导出到 ${res.value.path}`);
    query.refresh();
  };

  const handleDelete = async () => {
    if (!active || active.source !== "db" || busy || !canDelete) return;
    setBusy("delete");
    setError("");
    setFeedback("");
    const res = await remove({
      environmentId,
      input: { id: active.id },
    });
    setBusy(null);
    if (res._tag === "Failure") {
      setError(String(squashAtomCommandFailure(res)));
      return;
    }
    setSelectedId("");
    setValues({});
    setConfirmRepoCommands(false);
    query.refresh();
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <DialogPopup className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>从任务图模板载入</DialogTitle>
          <DialogDescription>
            选择一个已保存的模板或仓库内置模板（.agentrouter/playbooks/*.json），填好参数即可载入草稿或直接启动。
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          {query.error ? (
            <p role="alert" className="text-sm text-destructive">
              {query.error}
            </p>
          ) : query.data === null ? (
            <p role="status" className="text-sm text-muted-foreground">
              正在读取模板列表…
            </p>
          ) : playbooks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              暂无可用模板。你可以在任务图底部点击「保存为模板」，或在仓库的{" "}
              <code>.agentrouter/playbooks/</code> 目录下放置模板 JSON。
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
              <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
                {playbooks.map((item) => {
                  const selected = active?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectPlaybook(item)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? "border-primary bg-primary/5"
                          : "border-border/70 hover:bg-accent/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate text-xs font-medium text-foreground">
                          {item.name}
                        </span>
                        <Badge variant={item.source === "repo" ? "secondary" : "outline"}>
                          {item.source === "repo"
                            ? "仓库"
                            : item.scope === "global"
                              ? "全局"
                              : "项目"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-2xs text-muted-foreground">
                        {item.plan.nodes.length} 个节点 · {item.inputs.length} 个参数
                      </p>
                    </button>
                  );
                })}
              </div>

              {active ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-sm font-semibold text-foreground">{active.name}</h4>
                      {active.description ? (
                        <p className="mt-0.5 text-xs text-muted-foreground">{active.description}</p>
                      ) : null}
                      {active.repoPath ? (
                        <p className="mt-0.5 font-mono text-2xs text-muted-foreground">
                          {active.repoPath}
                        </p>
                      ) : null}
                    </div>
                    {active.source === "db" ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          disabled={busy !== null || !canExport}
                          onClick={() => void handleExport()}
                        >
                          <FolderGit2Icon aria-hidden="true" />
                          {busy === "export" ? "导出中…" : "导出到仓库"}
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label="删除模板"
                          disabled={busy !== null || !canDelete}
                          onClick={() => void handleDelete()}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                    <p className="text-2xs font-medium text-muted-foreground">包含节点</p>
                    <p className="mt-1 text-xs text-foreground">
                      {active.plan.nodes.map((node) => node.title || node.id).join(" → ")}
                    </p>
                  </div>

                  {activeCommands.length > 0 ? (
                    <div
                      className={`space-y-2 rounded-lg border p-2.5 ${
                        needsRepoCommandApproval
                          ? "border-warning/40 bg-warning/10"
                          : "border-border/60 bg-muted/20"
                      }`}
                    >
                      <p className="text-2xs font-medium text-foreground">
                        {needsRepoCommandApproval
                          ? "注意：该仓库模板包含以下本地命令，启动后会直接在本机执行"
                          : "模板包含以下本地验收命令"}
                      </p>
                      <ul className="space-y-1 font-mono text-2xs text-foreground/90">
                        {activeCommands.map((entry) => (
                          <li key={entry.nodeId} className="break-all">
                            <span className="text-muted-foreground">[{entry.nodeTitle}]</span>{" "}
                            {entry.args?.length
                              ? `${entry.command} ${entry.args.join(" ")}`
                              : entry.command}
                          </li>
                        ))}
                      </ul>
                      {needsRepoCommandApproval ? (
                        <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-foreground">
                          <Checkbox
                            checked={confirmRepoCommands}
                            disabled={busy !== null}
                            onCheckedChange={(checked) => setConfirmRepoCommands(checked === true)}
                          />
                          <span>我已核对上述仓库命令并允许直接执行</span>
                        </label>
                      ) : null}
                    </div>
                  ) : null}

                  {active.inputs.length > 0 ? (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-foreground">填写模板参数</p>
                      {active.inputs.map((field) => {
                        const val = resolvedValue(field);
                        return (
                          <div key={field.name} className="space-y-1">
                            <Label>
                              <span>
                                {field.label}
                                {field.required ? " *" : ""}
                              </span>
                              <span className="ms-1.5 font-mono text-2xs font-normal text-muted-foreground">
                                {`{{input.${field.name}}}`}
                              </span>
                            </Label>
                            {field.type === "enum" && field.options?.length ? (
                              <Select
                                value={val}
                                disabled={busy !== null}
                                onValueChange={(next) =>
                                  setValues((cur) => ({ ...cur, [field.name]: next ?? "" }))
                                }
                              >
                                <SelectTrigger size="sm">
                                  <SelectValue placeholder="请选择">{val || "请选择"}</SelectValue>
                                </SelectTrigger>
                                <SelectPopup>
                                  {field.options.map((opt) => (
                                    <SelectItem key={opt} value={opt}>
                                      {opt}
                                    </SelectItem>
                                  ))}
                                </SelectPopup>
                              </Select>
                            ) : field.type === "boolean" ? (
                              <Select
                                value={val}
                                disabled={busy !== null}
                                onValueChange={(next) =>
                                  setValues((cur) => ({ ...cur, [field.name]: next ?? "" }))
                                }
                              >
                                <SelectTrigger size="sm">
                                  <SelectValue placeholder="请选择">{val || "请选择"}</SelectValue>
                                </SelectTrigger>
                                <SelectPopup>
                                  <SelectItem value="true">true</SelectItem>
                                  <SelectItem value="false">false</SelectItem>
                                </SelectPopup>
                              </Select>
                            ) : (
                              <Input
                                size="sm"
                                value={val}
                                disabled={busy !== null}
                                placeholder={
                                  field.description ||
                                  (field.type === "url"
                                    ? "https://..."
                                    : field.type === "repo_path"
                                      ? "src/index.ts"
                                      : `请输入${field.label}`)
                                }
                                onChange={(event) =>
                                  setValues((cur) => ({
                                    ...cur,
                                    [field.name]: event.target.value,
                                  }))
                                }
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  {feedback ? (
                    <p role="status" className="text-xs text-success-foreground">
                      {feedback}
                    </p>
                  ) : null}
                  {error ? (
                    <p role="alert" className="text-xs text-destructive">
                      {error}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" size="sm" disabled={busy !== null} />}>
            取消
          </DialogClose>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!active || busy !== null || !canLaunch}
            onClick={() => void handleLaunch(false)}
          >
            {busy === "draft" ? "载入中…" : "载入到草稿"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={
              !active ||
              busy !== null ||
              !canLaunch ||
              (needsRepoCommandApproval && !confirmRepoCommands)
            }
            onClick={() => void handleLaunch(true)}
          >
            <PlayIcon aria-hidden="true" />
            {busy === "start" ? "启动中…" : "直接启动"}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
