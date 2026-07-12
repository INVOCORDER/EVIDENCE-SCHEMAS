#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const schemaDirectory = "schemas";

const files = fs
  .readdirSync(schemaDirectory)
  .filter((name) =>
    name.endsWith(".schema.json")
  )
  .sort();

const ajv = new Ajv2020({
  allErrors: true,
  strict: false
});

addFormats(ajv);

const schemas = [];

for (const file of files) {
  const schema = JSON.parse(
    fs.readFileSync(
      path.join(schemaDirectory, file),
      "utf8"
    )
  );

  schemas.push(schema);
  ajv.addSchema(schema);
}

const failures = [];

for (const schema of schemas) {
  try {
    ajv.getSchema(schema.$id) ??
      ajv.compile(schema);
  } catch (error) {
    failures.push(
      `${schema.$id}: ${
        error instanceof Error
          ? error.message
          : String(error)
      }`
    );
  }
}

const machineActionSchemaId =
  "https://schemas.invocorder.dev/machine-action-record.schema.json";

const validateMachineAction =
  ajv.getSchema(machineActionSchemaId);

if (!validateMachineAction) {
  failures.push(
    "machine-action validator unavailable"
  );
} else {
  const validFixture = JSON.parse(
    fs.readFileSync(
      "fixtures/valid-machine-action-record.json",
      "utf8"
    )
  );

  const invalidFixture = JSON.parse(
    fs.readFileSync(
      "fixtures/invalid-machine-action-record.json",
      "utf8"
    )
  );

  if (!validateMachineAction(validFixture)) {
    failures.push(
      `valid fixture rejected: ${JSON.stringify(
        validateMachineAction.errors
      )}`
    );
  }

  if (validateMachineAction(invalidFixture)) {
    failures.push(
      "invalid fixture was accepted"
    );
  }
}

const result = {
  schema:
    "invocorder.evidence_schemas.verification.v1",
  status:
    failures.length === 0
      ? "INVOCORDER_EVIDENCE_SCHEMAS_VERIFIED"
      : "INVOCORDER_EVIDENCE_SCHEMAS_FAILED",
  schema_count: files.length,
  valid_fixture_accepted:
    failures.every(
      (failure) =>
        !failure.startsWith(
          "valid fixture rejected"
        )
    ),
  invalid_fixture_rejected:
    failures.every(
      (failure) =>
        failure !==
        "invalid fixture was accepted"
    ),
  failures_count: failures.length,
  failures
};

console.log(JSON.stringify(result, null, 2));

if (failures.length > 0) {
  process.exit(1);
}

console.log(
  "INVOCORDER_EVIDENCE_SCHEMAS_VERIFY_PASS=true"
);
