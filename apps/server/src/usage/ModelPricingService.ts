import {
  DEFAULT_SERVER_SETTINGS,
  type UsagePricing,
  type UsageTokenTotals,
} from "@agentrouter/contracts";
import type { UsageSpeed } from "@agentrouter/provider-core/server/usage";
import { writeFileStringAtomically } from "@agentrouter/shared/atomicWrite";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Scope from "effect/Scope";
import * as Semaphore from "effect/Semaphore";
import { HttpClient, HttpClientResponse } from "effect/http";

import * as ServerConfig from "../config.ts";
import * as ServerSettings from "../serverSettings.ts";
import { resolveModelAliases } from "./usageAggregation.ts";
import {
  createOverrideRateTable,
  parseRateTable,
  priceUsage,
  type PricedUsage,
  type RateTable,
} from "./usagePricing.ts";

const LITELLM_RATES_URL =
  "https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json";
const LITELLM_RATES_API_URL =
  "https://api.github.com/repos/BerriAI/litellm/contents/model_prices_and_context_window.json?ref=main";

const RATES_TTL_MS = 24 * 60 * 60 * 1000;
const RATES_REFRESH_FLOOR_MS = 60 * 1000;

const RatesCacheFile = Schema.Struct({
  fetchedAtMs: Schema.Number,
  document: Schema.Unknown,
});
const decodeRatesCache = Schema.decodeUnknownEffect(Schema.fromJsonString(RatesCacheFile));
const encodeRatesCache = Schema.encodeEffect(Schema.fromJsonString(RatesCacheFile));

export interface ModelPricingSnapshot {
  readonly rates: RateTable;
  readonly pricing: UsagePricing;
}

export interface PriceRecordInput {
  readonly model: string;
  readonly rateModel?: string | undefined;
  readonly totals: UsageTokenTotals;
  readonly speed?: UsageSpeed | undefined;
  readonly reportedCostUsd?: number | null | undefined;
}

export class ModelPricingService extends Context.Service<
  ModelPricingService,
  {
    readonly ensureRates: (force?: boolean) => Effect.Effect<ModelPricingSnapshot>;
    readonly refreshRates: Effect.Effect<UsagePricing>;
    readonly currentSnapshot: Effect.Effect<ModelPricingSnapshot>;
    readonly priceRecord: (input: PriceRecordInput) => Effect.Effect<PricedUsage>;
  }
>()("agentrouter/usage/ModelPricingService") {}

export const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const config = yield* ServerConfig.ServerConfig;
  const settingsService = yield* ServerSettings.ServerSettingsService;
  const httpClient = yield* HttpClient.HttpClient;
  const serviceScope = yield* Effect.serviceOption(Scope.Scope);

  const ratesCachePath = path.join(config.stateDir, "usage-model-rates.json");
  const writeCacheFile = (filePath: string, contents: string) =>
    writeFileStringAtomically({ filePath, contents }).pipe(
      Effect.provideService(FileSystem.FileSystem, fileSystem),
      Effect.provideService(Path.Path, path),
    );

  let rates: RateTable = new Map();
  let ratesFetchedAtMs: number | null = null;
  let ratesLastFailedAtMs: number | null = null;
  let ratesStatus: UsagePricing["status"] = "unavailable";
  let diskCacheChecked = false;
  let backgroundRefreshInFlight = false;
  const ratesLock = yield* Semaphore.make(1);

  const pricing = (): UsagePricing => ({
    status: ratesStatus,
    source: LITELLM_RATES_URL,
    fetchedAt:
      ratesFetchedAtMs === null ? null : DateTime.formatIso(DateTime.makeUnsafe(ratesFetchedAtMs)),
    knownModels: rates.size,
  });

  const snapshot = (): ModelPricingSnapshot => ({
    rates,
    pricing: pricing(),
  });

  const loadDiskCache = Effect.fnUntraced(function* () {
    if (diskCacheChecked || ratesFetchedAtMs !== null) return;
    diskCacheChecked = true;
    const fromDisk = yield* fileSystem.readFileString(ratesCachePath).pipe(
      Effect.flatMap((raw) => decodeRatesCache(raw)),
      Effect.catchCause(() => Effect.succeed(null)),
    );
    if (fromDisk !== null) {
      const parsed = parseRateTable(fromDisk.document);
      if (parsed.size > 0) {
        rates = parsed;
        ratesFetchedAtMs = fromDisk.fetchedAtMs;
        ratesStatus = "cached";
      }
    }
  });

  const fetchRates = (url: string, accept = "application/json") =>
    httpClient.get(url, { headers: { accept } }).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.flatMap((response) => response.json),
      Effect.map((document) => {
        const parsed = parseRateTable(document);
        return parsed.size > 0 ? { document, parsed } : null;
      }),
      Effect.timeout(10_000),
      Effect.catchCause(() => Effect.succeed(null)),
    );

  const loadRates = Effect.fn("ModelPricingService.loadRates")(function* (force: boolean) {
    const now = yield* Clock.currentTimeMillis;
    const maxAgeMs = force ? RATES_REFRESH_FLOOR_MS : RATES_TTL_MS;
    if (ratesFetchedAtMs !== null && now - ratesFetchedAtMs < maxAgeMs) return snapshot();

    yield* loadDiskCache();
    if (ratesFetchedAtMs !== null && now - ratesFetchedAtMs < maxAgeMs) return snapshot();

    if (ratesLastFailedAtMs !== null && now - ratesLastFailedAtMs < RATES_REFRESH_FLOOR_MS) {
      return snapshot();
    }

    let fetched = yield* fetchRates(LITELLM_RATES_URL);
    if (fetched === null) {
      fetched = yield* fetchRates(LITELLM_RATES_API_URL, "application/vnd.github.raw+json");
    }
    if (fetched === null) {
      ratesLastFailedAtMs = yield* Clock.currentTimeMillis;
      if (rates.size > 0) ratesStatus = "cached";
      return snapshot();
    }

    rates = fetched.parsed;
    ratesFetchedAtMs = now;
    ratesLastFailedAtMs = null;
    ratesStatus = "fresh";

    yield* encodeRatesCache({ fetchedAtMs: now, document: fetched.document }).pipe(
      Effect.flatMap((contents) => writeCacheFile(ratesCachePath, contents)),
      Effect.ignoreCause,
    );
    return snapshot();
  });

  const ensureRates = (force = false) => ratesLock.withPermit(loadRates(force));

  const triggerBackgroundRefresh = Effect.fnUntraced(function* () {
    const now = yield* Clock.currentTimeMillis;
    if (backgroundRefreshInFlight) return;
    if (ratesFetchedAtMs !== null && now - ratesFetchedAtMs < RATES_TTL_MS) return;
    if (ratesLastFailedAtMs !== null && now - ratesLastFailedAtMs < RATES_REFRESH_FLOOR_MS) return;
    backgroundRefreshInFlight = true;
    const task = ensureRates(false).pipe(
      Effect.asVoid,
      Effect.ensuring(
        Effect.sync(() => {
          backgroundRefreshInFlight = false;
        }),
      ),
    );
    if (Option.isSome(serviceScope)) {
      yield* Effect.forkIn(task, serviceScope.value);
    } else {
      yield* Effect.forkDetach(task);
    }
  });

  const refreshRates = ensureRates(true).pipe(
    Effect.map((current) => current.pricing),
    Effect.withSpan("ModelPricingService.refreshRates"),
  );

  const currentSnapshot = Effect.sync(snapshot);

  const priceRecord = Effect.fn("ModelPricingService.priceRecord")(function* (
    input: PriceRecordInput,
  ) {
    // Keep hot orchestration/finalization paths local-first: read disk cache synchronously and refresh rates offline in background.
    yield* loadDiskCache();
    yield* triggerBackgroundRefresh();
    const activeRates = rates;
    const settings = yield* settingsService.getSettings.pipe(
      Effect.orElseSucceed(() => DEFAULT_SERVER_SETTINGS),
    );
    const aliases = resolveModelAliases(settings.usageModelAliases);
    const overrides = createOverrideRateTable(settings.usagePriceOverrides);
    const trimmedModel = input.model.trim();
    const aliasedModel = aliases.get(trimmedModel) ?? trimmedModel;
    return priceUsage(
      activeRates,
      {
        model: aliasedModel,
        ...(input.rateModel !== undefined ? { rateModel: input.rateModel } : {}),
        totals: input.totals,
        speed: input.speed ?? "standard",
        reportedCostUsd: input.reportedCostUsd ?? null,
      },
      overrides,
    );
  });

  return ModelPricingService.of({
    ensureRates,
    refreshRates,
    currentSnapshot,
    priceRecord,
  });
});

export const layer = Layer.effect(ModelPricingService, make);
