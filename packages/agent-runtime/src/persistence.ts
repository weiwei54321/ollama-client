/**
 * How hard a run keeps trying before it gives up or asks, chosen by the user.
 *
 * Every bound here was a literal in the decision path, set for a model that
 * answered well formed almost every time. A hosted model routed per request,
 * or one that slips its tool format now and then, ran out of them on tasks it
 * was otherwise completing: a run failed on its fifth malformed answer spread
 * over forty steps, and a planner got one retry for a plan it nearly had.
 * The bounds stay — a run must not loop forever on a model that cannot do the
 * task — but how many tries that takes is the user's call, not this file's.
 *
 * `standard` is what every run used before the choice existed.
 */
export const AGENT_PERSISTENCE_LEVELS = [
  "standard",
  "patient",
  "persistent"
] as const
export type AgentPersistence = (typeof AGENT_PERSISTENCE_LEVELS)[number]

export const DEFAULT_AGENT_PERSISTENCE: AgentPersistence = "patient"

export interface AgentRunLimits {
  /** Fresh attempts at one decision after a malformed answer. */
  decisionRetries: number
  /**
   * Malformed answers the run may have outstanding. Each well-formed decision
   * pays one back, so the bound measures trouble that keeps happening, not
   * slips accumulated over a long run.
   */
  malformedPerRun: number
  /** Fresh attempts at a plan after a malformed one. */
  planRetries: number
  /** Retries of a rate-limited, unavailable or dropped provider request. */
  providerRetries: number
  /**
   * The same completion refusal in a row before the run asks or settles.
   * Lower than the command bound on purpose: a refused command can come back
   * different, but a refused completion is a claim the model believes it has
   * proved, and it says it again. Counted per reason, so a run that moves on
   * to a different refusal starts its own count.
   */
  refusedCompletions: number
  /** Refused commands in a row before the run recovers or asks. */
  refusedCommands: number
  /** Steps in a row that changed nothing before the run recovers. */
  noProgress: number
  /**
   * The answer budget for a step on a page with nothing to write into. A
   * decision cut off by it arrives as arguments that are not JSON.
   */
  shortResponseTokens: number
}

export const AGENT_RUN_LIMITS: Readonly<
  Record<AgentPersistence, Readonly<AgentRunLimits>>
> = {
  standard: {
    decisionRetries: 2,
    malformedPerRun: 5,
    planRetries: 1,
    providerRetries: 2,
    refusedCompletions: 2,
    refusedCommands: 3,
    noProgress: 3,
    shortResponseTokens: 1_024
  },
  patient: {
    decisionRetries: 3,
    malformedPerRun: 10,
    planRetries: 2,
    providerRetries: 4,
    refusedCompletions: 3,
    refusedCommands: 4,
    noProgress: 4,
    shortResponseTokens: 2_048
  },
  persistent: {
    decisionRetries: 4,
    malformedPerRun: 20,
    planRetries: 3,
    providerRetries: 6,
    refusedCompletions: 4,
    refusedCommands: 6,
    noProgress: 6,
    shortResponseTokens: 3_072
  }
}

/** The limits for a stored choice; anything unrecognized is the default. */
export const agentRunLimits = (persistence: unknown): AgentRunLimits =>
  AGENT_RUN_LIMITS[
    (AGENT_PERSISTENCE_LEVELS as readonly unknown[]).includes(persistence)
      ? (persistence as AgentPersistence)
      : DEFAULT_AGENT_PERSISTENCE
  ]
