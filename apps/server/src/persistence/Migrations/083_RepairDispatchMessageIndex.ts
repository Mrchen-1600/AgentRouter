import * as Effect from "effect/Effect";
import * as SqlClient from "effect/sql/SqlClient";

import { createDispatchMessageIndex } from "./082_TaskDelivery.ts";

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  yield* sql`DROP INDEX IF EXISTS orchestration_v2_runs_dispatch_message_idx`;
  yield* createDispatchMessageIndex;
});
