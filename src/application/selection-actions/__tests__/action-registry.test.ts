import { describe, expect, it } from "vitest"
import {
  createDefaultSelectionActionSettings,
  createUserSelectionActionId,
  enabledSelectionActionIds,
  MAX_SELECTION_ACTIONS,
  normalizeSelectionActionSettings,
  resolveSelectionActions,
  resolveSelectionActionSettings
} from "@/application/selection-actions/action-registry"

describe("selection action registry", () => {
  it("normalizes a valid custom and edited built-in list", () => {
    expect(
      normalizeSelectionActionSettings([
        { id: "summarize", enabled: true, label: "TL;DR" },
        {
          id: "user:rewrite-formal",
          enabled: false,
          label: "Formal",
          instruction: "Rewrite formally."
        }
      ])
    ).toEqual([
      { id: "summarize", enabled: true, label: "TL;DR" },
      {
        id: "user:rewrite-formal",
        enabled: false,
        label: "Formal",
        instruction: "Rewrite formally."
      }
    ])
  })

  it("rejects malformed lists", () => {
    expect(normalizeSelectionActionSettings("nope")).toBeNull()
    expect(
      normalizeSelectionActionSettings([{ id: "", enabled: true }])
    ).toBeNull()
    expect(
      normalizeSelectionActionSettings([{ id: "bad id", enabled: true }])
    ).toBeNull()
    expect(
      normalizeSelectionActionSettings([{ id: "summarize", enabled: "yes" }])
    ).toBeNull()
    expect(
      normalizeSelectionActionSettings([
        { id: "summarize", enabled: true },
        { id: "summarize", enabled: false }
      ])
    ).toBeNull()
  })

  it("rejects user actions without an instruction", () => {
    expect(
      normalizeSelectionActionSettings([
        { id: "user:custom", enabled: true, label: "Custom" }
      ])
    ).toBeNull()
  })

  it("enforces the action limit", () => {
    const entries = Array.from(
      { length: MAX_SELECTION_ACTIONS + 1 },
      (_, i) => ({
        id: `user:a-${i}`,
        enabled: true,
        instruction: "Do it."
      })
    )
    expect(normalizeSelectionActionSettings(entries)).toBeNull()
  })

  it("falls back from legacy enabled ids when no edited list exists", () => {
    expect(
      resolveSelectionActionSettings({
        selectionActionsEnabledIds: ["translate", "summarize"]
      })
    ).toEqual([
      { id: "translate", enabled: true },
      { id: "summarize", enabled: true }
    ])
  })

  it("resolves enabled actions with built-in defaults and custom definitions", () => {
    const resolved = resolveSelectionActions({
      selectionActions: [
        { id: "summarize", enabled: true, label: "TL;DR" },
        {
          id: "user:formal",
          enabled: true,
          label: "Formal",
          instruction: "Rewrite formally."
        },
        { id: "explain", enabled: false }
      ]
    })

    expect(resolved).toHaveLength(2)
    expect(resolved[0]).toMatchObject({
      id: "summarize",
      builtIn: true,
      label: "TL;DR",
      carriesDefinition: true
    })
    expect(resolved[0].instruction.length).toBeGreaterThan(0)
    expect(resolved[1]).toEqual({
      id: "user:formal",
      builtIn: false,
      label: "Formal",
      instruction: "Rewrite formally.",
      customLabel: "Formal",
      carriesDefinition: true,
      promptRequired: false
    })
  })

  it("falls back to shipped actions when every resolved action is unusable", () => {
    const resolved = resolveSelectionActions({
      selectionActions: [
        { id: "user:broken", enabled: true, instruction: "" } as any
      ]
    })
    expect(resolved.length).toBeGreaterThan(0)
    expect(resolved[0].builtIn).toBe(true)
  })

  it("keeps legacy enabled ids in sync shape", () => {
    expect(
      enabledSelectionActionIds([
        { id: "summarize", enabled: true },
        { id: "user:x", enabled: false, instruction: "x" }
      ])
    ).toEqual(["summarize"])
  })

  it("creates stable unique user ids", () => {
    expect(createUserSelectionActionId("Rewrite Formal", [])).toBe(
      "user:rewrite-formal"
    )
    expect(
      createUserSelectionActionId("Rewrite Formal", ["user:rewrite-formal"])
    ).toBe("user:rewrite-formal-2")
  })

  it("creates default settings from shipped actions", () => {
    const defaults = createDefaultSelectionActionSettings()
    expect(defaults.length).toBeGreaterThan(0)
    expect(defaults.every((entry) => entry.enabled)).toBe(true)
  })
})
