import {
  DEFAULT_SERVER_SETTINGS,
  settingsSecretLiteral,
  type OutboundNotificationEvent,
  type OutboundNotificationWebhookTestInput,
  type OutboundNotificationWebhookTestResult,
  type ProjectId,
  type ThreadId,
} from "@agentrouter/contracts";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Mac from "effect/crypto/Mac";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Hex from "effect/encoding/Hex";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Schedule from "effect/Schedule";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { FetchHttpClient, HttpBody, HttpClient } from "effect/http";

import * as ServerEnvironment from "../environment/ServerEnvironment.ts";
import * as EventSink from "../orchestration-v2/EventSink.ts";
import { GUARDRAIL_TIMEOUT_REASON } from "../orchestration-v2/ExecutionGuardrails.ts";
import * as ProjectionStore from "../orchestration-v2/ProjectionStore.ts";
import { forkParked } from "../serverActivation.ts";
import * as ServerSettings from "../serverSettings.ts";
import { SECRET_REDACTED } from "../settingsSecrets.ts";

const WEBHOOK_TIMEOUT = "10 seconds";
const MAX_SUMMARY_CHARS = 500;
const MAX_TITLE_CHARS = 180;
const DEDUPE_MAP_MAX_SIZE = 512;

const encodeWebhookBody = Schema.encodeSync(Schema.fromJsonString(Schema.Unknown));
const textEncoder = new TextEncoder();

export interface OutboundNotificationPayload {
  readonly event: OutboundNotificationEvent;
  readonly threadId: ThreadId;
  readonly projectId?: ProjectId;
  readonly title: string;
  readonly summary: string;
}

function validateWebhookUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export class OutboundNotificationService extends Context.Service<
  OutboundNotificationService,
  {
    readonly notify: (payload: OutboundNotificationPayload) => Effect.Effect<boolean>;
    readonly testWebhook: (
      input: OutboundNotificationWebhookTestInput,
    ) => Effect.Effect<OutboundNotificationWebhookTestResult>;
    readonly start: Effect.Effect<void, never, Scope.Scope>;
  }
>()("agentrouter/notifications/OutboundNotificationService") {}

const make = Effect.gen(function* () {
  const settings = yield* ServerSettings.ServerSettingsService;
  const httpClient = yield* HttpClient.HttpClient;
  const events = yield* EventSink.EventSinkV2;
  const projections = yield* ProjectionStore.ProjectionStoreV2;
  const mac = yield* Mac.Mac;
  const serverEnvironment = yield* Effect.serviceOption(ServerEnvironment.ServerEnvironment);
  const lastSentAt = new Map<string, number>();

  const readEnvironmentId = Option.match(serverEnvironment, {
    onNone: () => Effect.succeed("local"),
    onSome: (env) => env.getEnvironmentId,
  });

  const signBody = Effect.fn("OutboundNotificationService.signBody")(function* (
    body: string,
    secret: string,
  ) {
    const key = yield* Mac.key(Mac.hmacSha256, textEncoder.encode(secret));
    const tag = yield* mac.sign(key, textEncoder.encode(body));
    return `sha256=${Hex.encode(tag)}`;
  });

  const postWebhook = Effect.fn("OutboundNotificationService.postWebhook")(function* (input: {
    readonly url: string;
    readonly signingSecret: string;
    readonly bodyJson: string;
  }) {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      "user-agent": "AgentRouter-Notification-Webhook/1",
    };
    const trimmedSecret = input.signingSecret.trim();
    if (trimmedSecret.length > 0) {
      const signature = yield* signBody(input.bodyJson, trimmedSecret).pipe(
        Effect.orElseSucceed(() => null),
      );
      if (signature !== null) {
        headers["x-agentrouter-signature"] = signature;
      }
    }
    const body = HttpBody.text(input.bodyJson, "application/json");
    const response = yield* HttpClient.withScope(httpClient)
      .post(input.url, { body, headers })
      .pipe(
        Effect.map(({ status }) => ({ status })),
        Effect.scoped,
        Effect.provideService(FetchHttpClient.RequestInit, { redirect: "manual" }),
        Effect.withTracerEnabled(false),
        Effect.timeoutOption(WEBHOOK_TIMEOUT),
        Effect.result,
      );
    if (Result.isFailure(response)) {
      return {
        delivered: false,
        statusCode: null,
        error: "Unable to reach webhook endpoint.",
      } satisfies OutboundNotificationWebhookTestResult;
    }
    if (Option.isNone(response.success)) {
      return {
        delivered: false,
        statusCode: null,
        error: "Webhook request timed out.",
      } satisfies OutboundNotificationWebhookTestResult;
    }
    const { status } = response.success.value;
    if (status < 200 || status >= 300) {
      return {
        delivered: false,
        statusCode: status,
        error: `Webhook endpoint returned HTTP ${status}.`,
      } satisfies OutboundNotificationWebhookTestResult;
    }
    return {
      delivered: true,
      statusCode: status,
    } satisfies OutboundNotificationWebhookTestResult;
  });

  const readSettings = settings.getSettings.pipe(
    Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
  );

  const readEffectiveSecret = (
    savedSecret: typeof DEFAULT_SERVER_SETTINGS.outboundNotifications.signingSecret,
  ) => settingsSecretLiteral(savedSecret);

  const notify = Effect.fn("OutboundNotificationService.notify")(function* (
    payload: OutboundNotificationPayload,
  ) {
    const config = (yield* readSettings).outboundNotifications;
    if (!config.enabled || !config.events.includes(payload.event)) return false;
    const url = validateWebhookUrl(config.webhookUrl);
    if (url === null) return false;

    const nowMs = yield* Clock.currentTimeMillis;
    const dedupeKey = `${payload.event}:${payload.threadId}`;
    const lastMs = lastSentAt.get(dedupeKey);
    if (lastMs !== undefined && nowMs - lastMs < config.minIntervalSeconds * 1_000) {
      return false;
    }
    lastSentAt.set(dedupeKey, nowMs);
    if (lastSentAt.size > DEDUPE_MAP_MAX_SIZE) {
      const oldestKey = lastSentAt.keys().next().value;
      if (oldestKey !== undefined) lastSentAt.delete(oldestKey);
    }

    const environmentId = yield* readEnvironmentId;
    const at = DateTime.formatIso(yield* DateTime.now);
    const bodyJson = encodeWebhookBody({
      event: payload.event,
      environmentId,
      ...(payload.projectId ? { projectId: payload.projectId } : {}),
      threadId: payload.threadId,
      title: payload.title.slice(0, MAX_TITLE_CHARS),
      summary: payload.summary.slice(0, MAX_SUMMARY_CHARS),
      at,
    });
    const result = yield* postWebhook({
      url,
      signingSecret: readEffectiveSecret(config.signingSecret),
      bodyJson,
    });
    if (!result.delivered) {
      yield* Effect.logWarning("Outbound notification webhook delivery failed", {
        event: payload.event,
        threadId: payload.threadId,
        statusCode: result.statusCode,
        error: result.error,
      });
    }
    return result.delivered;
  });

  const testWebhook = Effect.fn("OutboundNotificationService.testWebhook")(function* (
    input: OutboundNotificationWebhookTestInput,
  ) {
    const saved = (yield* readSettings).outboundNotifications;
    const rawUrl = input.webhookUrl ?? saved.webhookUrl;
    const url = validateWebhookUrl(rawUrl);
    if (url === null) {
      return {
        delivered: false,
        statusCode: null,
        error: "Enter a valid http:// or https:// webhook URL.",
      } satisfies OutboundNotificationWebhookTestResult;
    }
    const savedSecret = readEffectiveSecret(saved.signingSecret);
    const signingSecret =
      input.signingSecret === undefined || input.signingSecret === SECRET_REDACTED
        ? savedSecret
        : input.signingSecret;
    const environmentId = yield* readEnvironmentId;
    const at = DateTime.formatIso(yield* DateTime.now);
    const bodyJson = encodeWebhookBody({
      event: "test",
      environmentId,
      title: "AgentRouter test alert",
      summary: "Outbound notification webhook is connected.",
      at,
    });
    return yield* postWebhook({ url, signingSecret, bodyJson });
  });

  const threadLabel = (threadId: ThreadId) =>
    projections.getThreadShell(threadId).pipe(
      Effect.map((shell) => ({
        title: shell?.title ?? threadId,
        projectId: shell?.projectId,
        lastErrorClass: shell?.lastErrorClass ?? null,
      })),
      Effect.orElseSucceed(() => ({
        title: String(threadId),
        projectId: undefined,
        lastErrorClass: null,
      })),
    );

  const start = forkParked(
    Effect.gen(function* () {
      const afterSequence = yield* events.latestSequence();
      yield* events.stream({ afterSequence, eventType: "runtime-request.updated" }).pipe(
        Stream.merge(events.stream({ afterSequence, eventType: "run.updated" })),
        Stream.merge(events.stream({ afterSequence, eventType: "task-delivery.updated" })),
        Stream.runForEach(({ event }) =>
          Effect.gen(function* () {
            if (event.type === "runtime-request.updated") {
              const request = event.payload;
              if (request.status !== "pending" || request.kind === "dynamic_tool_call") return;
              const info = yield* threadLabel(event.threadId);
              const eventKind: OutboundNotificationEvent =
                request.kind === "user_input" ? "input.requested" : "approval.requested";
              yield* notify({
                event: eventKind,
                threadId: event.threadId,
                ...(info.projectId ? { projectId: info.projectId } : {}),
                title: info.title,
                summary:
                  eventKind === "input.requested"
                    ? "Agent is waiting for operator input."
                    : "Agent is waiting for operator approval.",
              });
              return;
            }
            if (event.type === "task-delivery.updated") {
              const delivery = event.payload;
              if (delivery.decision !== null || delivery.stale) return;
              const info = yield* threadLabel(event.threadId);
              yield* notify({
                event: "delivery.pending_review",
                threadId: event.threadId,
                ...(info.projectId ? { projectId: info.projectId } : {}),
                title: delivery.title,
                summary: `Deliverable v${delivery.revision} submitted and ready for review.`,
              });
              return;
            }
            if (event.type === "run.updated") {
              const run = event.payload;
              if (
                run.status !== "failed" &&
                run.status !== "interrupted" &&
                run.status !== "completed"
              ) {
                return;
              }
              const info = yield* threadLabel(event.threadId);
              if (run.status === "completed") {
                yield* notify({
                  event: "run.completed",
                  threadId: event.threadId,
                  ...(info.projectId ? { projectId: info.projectId } : {}),
                  title: info.title,
                  summary: "Agent run completed.",
                });
                return;
              }
              if (run.status === "failed") {
                const isLimit = info.lastErrorClass === "usage_limit";
                yield* notify({
                  event: isLimit ? "run.usage_limit" : "run.failed",
                  threadId: event.threadId,
                  ...(info.projectId ? { projectId: info.projectId } : {}),
                  title: info.title,
                  summary: isLimit
                    ? "Provider reached a usage limit; switch providers or wait for reset."
                    : "Agent run failed and needs attention.",
                });
                return;
              }
              if (run.status === "interrupted") {
                const { turnItems } = yield* projections
                  .getThreadRecords(event.threadId, ["turnItems"], {
                    turnItemRunId: run.id,
                    turnItemTypes: ["run_interrupt_request"],
                  })
                  .pipe(Effect.orElseSucceed(() => ({ turnItems: [] })));
                const interruptItem = turnItems.findLast(
                  (item) => item.type === "run_interrupt_request",
                );
                const reason =
                  interruptItem?.type === "run_interrupt_request" ? interruptItem.message : "";
                if (
                  reason.includes(GUARDRAIL_TIMEOUT_REASON) ||
                  reason.includes("timeout") ||
                  reason.includes("护栏")
                ) {
                  yield* notify({
                    event: "run.guardrail_stopped",
                    threadId: event.threadId,
                    ...(info.projectId ? { projectId: info.projectId } : {}),
                    title: info.title,
                    summary: "Run was automatically paused by an execution guardrail.",
                  });
                }
              }
            }
          }),
        ),
      );
    }).pipe(
      Effect.tapError((cause) =>
        Effect.logError("Outbound notification event stream interrupted", cause),
      ),
      Effect.retry(Schedule.spaced("2 seconds")),
      Effect.catchCause((cause) => Effect.logError("Outbound notification service stopped", cause)),
    ),
  );

  return OutboundNotificationService.of({ notify, testWebhook, start });
});

export const layer = Layer.effect(OutboundNotificationService, make);
