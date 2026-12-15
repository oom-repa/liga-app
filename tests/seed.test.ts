import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Výchozí demo sada (tlačítko „Přegenerovat demo data“, #14): žádné testovací zbytky, data podle dneška.
const seed = readFileSync(new URL("../seed.sql", import.meta.url), "utf8");
const statements = seed.split("\n").filter((line) => !line.startsWith("--"));

test("seed neobsahuje testovací zbytky", () => {
  for (const line of statements) {
    assert.doesNotMatch(line, /\b(test|e2e|lorem|asdf|xxx)\b/i, line);
  }
});

test("data zápasů v seedu jsou relativní k dnešku", () => {
  const matchRows = statements.filter((line) => line.startsWith("INSERT INTO matches"));
  assert.ok(matchRows.length > 0);
  for (const line of matchRows) assert.match(line, /current_date [+-] -?\d+/, line);
  assert.doesNotMatch(statements.join("\n"), /'\d{4}-\d{2}-\d{2}/, "pevné datum v seedu");
});
