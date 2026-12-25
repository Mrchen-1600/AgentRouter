import {
  DEFAULT_SERVER_SETTINGS,
  ProjectId,
  ThreadId,
  type OutboundNotificationsSettings,
  type ServerSettings as ServerSettingsValue,
} from "@agentrouter/contracts";
import { assert, it } from "@effect/vitest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as TestClock from "effect/testing/TestClock";
import { HttpClient, HttpClientResponse } from "effect/http";

const decodeJson = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Unknown));

import * as EventSink from "../orchestration-v2/EventSink.ts";
import * as ProjectionStore from "../orchestration-v2/ProjectionStore.ts";
import * as ServerSettings from "../serverSettings.ts";
import {
  OutboundNotificationService,
  layer as outboundNotificationLayer,
} from "./OutboundNotificationService.ts";

interface RecordedRequest {
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

function makeTestLayer(input: {
  readonly config: OutboundNotificationsSettings;
  readonly status?: number;
  readonly recorded: RecordedRequest[];
}) {
  const settingsValue: ServerSettingsValue = {
    ...DEFAULT_SERVER_SETTINGS,
    outboundNotifications: input.config,
  };
  const settingsLayer = Layer.succeed(ServerSettings.ServerSettingsService, {
    getSettings: Effect.succeed(settingsValue),
  } as unknown as ServerSettings.ServerSettingsService["Service"]);

  const httpLayer = Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.sync(() => {
        const rawBody =
          request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "";
        input.recorded.push({
          url: request.url,
          headers: Object.fromEntries(
            Object.entries(request.headers).map(([k, v]) => [k.toLowerCase(), String(v)]),
          ),
          body: rawBody,
        });
        return HttpClientResponse.fromWeb(
          request,
          new Response(null, { status: input.status ?? 200 }),
        );
      }),
    ),
  );

  const eventSinkLayer = Layer.succeed(EventSink.EventSinkV2, {} as never);
  const projectionLayer = Layer.succeed(ProjectionStore.ProjectionStoreV2, {} as never);

  return outboundNotificationLayer.pipe(
    Layer.provide(
      Layer.mergeAll(
        settingsLayer,
        httpLayer,
        eventSinkLayer,
        projectionLayer,
        Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto)),
      ),
    ),
  );
}

it.effect(
  "signs outbound webhook alerts, filters events, and deduplicates within minIntervalSeconds",
  () =>
    Effect.gen(function* () {
      const recorded: RecordedRequest[] = [];
      const layer = makeTestLayer({
        config: {
          enabled: true,
          webhookUrl: "https://hooks.example.test/agentrouter",
          signingSecret: "top-secret-key",
          events: ["task_graph.blocked", "delivery.pending_review"],
          minIntervalSeconds: 30,
        },
        recorded,
      });

      yield* Effect.gen(function* () {
        const service = yield* OutboundNotificationService;
        const threadId = ThreadId.make("thread-1");
        const projectId = ProjectId.make("proj-1");

        // Unsubscribed event is ignored
        const ignored = yield* service.notify({
          event: "run.completed",
          threadId,
          projectId,
          title: "Done",
          summary: "Finished",
        });
        assert.isFalse(ignored);
        assert.equal(recorded.length, 0);

        // Subscribed event is delivered with HMAC signature and bounded payload
        const sent = yield* service.notify({
          event: "task_graph.blocked",
          threadId,
          projectId,
          title: "Deploy release",
          summary: "1 node waiting for operator input",
        });
        assert.isTrue(sent);
        assert.equal(recorded.length, 1);
        assert.equal(recorded[0]?.url, "https://hooks.example.test/agentrouter");
        assert.isTrue(recorded[0]?.headers["x-agentrouter-signature"]?.startsWith("sha256="));
        const payload = decodeJson(recorded[0]!.body) as Record<string, unknown>;
        assert.equal(payload.event, "task_graph.blocked");
        assert.equal(payload.threadId, threadId);
        assert.equal(payload.title, "Deploy release");

        // Duplicate within 30s window is suppressed
        yield* TestClock.adjust("10 seconds");
        const suppressed = yield* service.notify({
          event: "task_graph.blocked",
          threadId,
          projectId,
          title: "Deploy release",
          summary: "Still blocked",
        });
        assert.isFalse(suppressed);
        assert.equal(recorded.length, 1);

        // After 30s window, sends again
        yield* TestClock.adjust("25 seconds");
        const resent = yield* service.notify({
          event: "task_graph.blocked",
          threadId,
          projectId,
          title: "Deploy release",
          summary: "Still blocked",
        });
        assert.isTrue(resent);
        assert.equal(recorded.length, 2);
      }).pipe(Effect.provide(layer));
    }),
);

it.effect("validates webhook URLs and reports HTTP failures on testWebhook", () =>
  Effect.gen(function* () {
    const recorded: RecordedRequest[] = [];
    const layer = makeTestLayer({
      config: {
        enabled: false,
        webhookUrl: "",
        signingSecret: "",
        events: ["approval.requested"],
        minIntervalSeconds: 10,
      },
      status: 502,
      recorded,
    });

    yield* Effect.gen(function* () {
      const service = yield* OutboundNotificationService;
      const invalid = yield* service.testWebhook({ webhookUrl: "ftp://invalid.example" });
      assert.isFalse(invalid.delivered);
      assert.isNull(invalid.statusCode);
      assert.equal(recorded.length, 0);

      const failed = yield* service.testWebhook({
        webhookUrl: "https://hooks.example.test/fail",
      });
      assert.isFalse(failed.delivered);
      assert.equal(failed.statusCode, 502);
      assert.equal(recorded.length, 1);
    }).pipe(Effect.provide(layer));
  }),
);
