import { threadAttention } from "@agentrouter/client-runtime/state/thread-inbox";
import type { EnvironmentThreadShell } from "@agentrouter/client-runtime/state/shell";
import type { EnvironmentId, ThreadId } from "@agentrouter/contracts";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Sheet } from "../../components/ui/Sheet";

function AttentionButton({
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
      <MobileEnvironmentAttention
        key={environmentId}
        attention={threadAttention(scoped)}
        openThread={(threadId) => {
          const thread = scoped.find((item) => item.id === threadId);
          if (thread) onSelectThread(thread);
        }}
      />
    );
  });
}

function MobileEnvironmentAttention({
  attention,
  openThread,
}: {
  attention: ReturnType<typeof threadAttention>;
  openThread: (threadId: ThreadId) => void;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"All" | "Answer" | "TaskGraph" | "Failed">("All");
  if (!attention.length && !open) return null;
  const visibleAttention = attention.filter(
    (item) =>
      filter === "All" ||
      (item.kind === "answer"
        ? filter === "Answer"
        : item.kind === "task_graph"
          ? filter === "TaskGraph"
          : filter === "Failed"),
  );
  return (
    <View className="px-3 py-1">
      <AttentionButton
        label={`Needs attention · ${attention.length}`}
        onPress={() => setOpen(true)}
      />
      {open ? (
        <Sheet title="Needs attention" onClose={() => setOpen(false)}>
          <ScrollView
            className="flex-1 px-4"
            contentInsetAdjustmentBehavior="automatic"
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-3 py-4">
              <View className="flex-row flex-wrap gap-2">
                {(["All", "Answer", "TaskGraph", "Failed"] as const).map((kind) => (
                  <AttentionButton
                    key={kind}
                    label={kind === "TaskGraph" ? "Task graph" : kind}
                    disabled={filter === kind}
                    onPress={() => setFilter(kind)}
                  />
                ))}
              </View>
              {visibleAttention.map((item) => (
                <AttentionButton
                  key={item.key}
                  label={`${item.title} · ${
                    item.kind === "answer"
                      ? "Needs an answer"
                      : item.kind === "task_graph"
                        ? `Task graph${item.count && item.count > 1 ? ` (${item.count})` : ""}`
                        : "Run failed"
                  }`}
                  onPress={() => {
                    setOpen(false);
                    openThread(item.threadId);
                  }}
                />
              ))}
              {visibleAttention.length === 0 ? (
                <Text className="text-foreground-secondary">Nothing needs attention here.</Text>
              ) : null}
            </View>
          </ScrollView>
        </Sheet>
      ) : null}
    </View>
  );
}
