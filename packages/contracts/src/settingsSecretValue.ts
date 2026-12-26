import * as Schema from "effect/Schema";

import { TrimmedString } from "./baseSchemas.ts";

/** A credential setting stored in the secret store and redacted for clients. */
export const SettingsSecretValue = TrimmedString.pipe(Schema.annotateKey({ settingsSecret: true }));
export type SettingsSecretValue = typeof SettingsSecretValue.Type;
