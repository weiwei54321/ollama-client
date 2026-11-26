import { describe, expect, it } from "vitest"
import {
  AGENT_PERSISTENCE_LEVELS,
  AGENT_RUN_LIMITS,
  agentRunLimits,
  DEFAULT_AGENT_PERSISTENCE
} from "../persistence"

describe("agent persistence", () => {
  it("keeps the bounds every run used before the choice as standard", () => {
    expect(AGENT_RUN_LIMITS.standard).toEqual({
      decisionRetries: 2,
      malformedPerRun: 5,
      planRetries: 1,
      providerRetries: 2,
      refusedCompletions: 2,
      refusedCommands: 3,
      noProgress: 3,
      shortResponseTokens: 1_024
    })
  })

  it("never lowers a bound from one level to the next", () => {
    for (let index = 1; index < AGENT_PERSISTENCE_LEVELS.length; index += 1) {
      const lower = AGENT_RUN_LIMITS[AGENT_PERSISTENCE_LEVELS[index - 1]]
      const higher = AGENT_RUN_LIMITS[AGENT_PERSISTENCE_LEVELS[index]]
      for (const key of Object.keys(lower) as (keyof typeof lower)[])
        expect(higher[key]).toBeGreaterThanOrEqual(lower[key])
    }
  })

  it("keeps a refused completion bounded below refused commands", () => {
    for (const level of AGENT_PERSISTENCE_LEVELS)
      expect(AGENT_RUN_LIMITS[level].refusedCompletions).toBeLessThan(
        AGENT_RUN_LIMITS[level].refusedCommands
      )
  })

  it("reads anything unrecognized as the default", () => {
    expect(agentRunLimits("persistent")).toBe(AGENT_RUN_LIMITS.persistent)
    expect(agentRunLimits(undefined)).toBe(
      AGENT_RUN_LIMITS[DEFAULT_AGENT_PERSISTENCE]
    )
    expect(agentRunLimits("forever")).toBe(
      AGENT_RUN_LIMITS[DEFAULT_AGENT_PERSISTENCE]
    )
  })
})
