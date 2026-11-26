import {
  DEFAULT_SELECTION_ACTION_IDS,
  getBuiltInSelectionAction,
  isBuiltInSelectionActionId,
  SELECTION_ACTIONS
} from "@/application/selection-actions/actions"
import type { SelectionActionId } from "@/application/selection-actions/types"
import type { SelectionActionSetting } from "@/types"

/**
 * The one place the user's action list is validated and expanded.
 *
 * Two shapes exist on purpose. `SelectionActionSetting` is what storage holds:
 * small, ordered, and only as complete as the user's edits. `ResolvedSelectionAction`
 * is what the overlay and the prompt consume: labels and instructions filled in
 * from the built-in definitions, so an unedited action keeps tracking the
 * shipped text instead of freezing a copy of it.
 */

export const MAX_SELECTION_ACTIONS = 24
export const MAX_SELECTION_ACTION_ID = 64
export const MAX_SELECTION_ACTION_LABEL = 60
export const MAX_SELECTION_ACTION_SHORT_LABEL = 24
export const MAX_SELECTION_ACTION_INSTRUCTION = 2000

/** Ids travel in prompts and logs, so no whitespace, quotes or separators. */
export const SELECTION_ACTION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9:_-]*$/

export interface SelectionActionSettingsSource {
  selectionActions?: SelectionActionSetting[]
  selectionActionsEnabledIds?: string[]
}

export interface ResolvedSelectionAction {
  id: SelectionActionId
  /** False for an action the user wrote themselves. */
  builtIn: boolean
  /** Prompt-facing label: the user's own name for it, else the shipped label. */
  label: string
  instruction: string
  /** A user-typed label that replaces the shipped translation in the UI. */
  customLabel?: string
  customShortLabel?: string
  /** Carry this definition with the request (user action or edited built-in). */
  carriesDefinition: boolean
  /** The built-in free-form action: it waits for the user to type a prompt. */
  promptRequired: boolean
}

/** The shipped list as editable rows; a fresh array so callers cannot mutate a shared default. */
export const createDefaultSelectionActionSettings =
  (): SelectionActionSetting[] =>
    SELECTION_ACTIONS.map((action) => ({ id: action.id, enabled: true }))

const trimOptional = (
  value: unknown,
  maxLength: number
): string | undefined | null => {
  if (value === undefined) return undefined
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > maxLength) return null
  return trimmed
}

/**
 * Validate a stored list. `null` means malformed, which the setting parsers turn
 * into the descriptor default rather than repairing half a list.
 */
export const normalizeSelectionActionSettings = (
  value: unknown
): SelectionActionSetting[] | null => {
  if (!Array.isArray(value) || value.length > MAX_SELECTION_ACTIONS) return null

  const entries: SelectionActionSetting[] = []
  const seen = new Set<string>()

  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null
    const record = item as Record<string, unknown>

    const id = trimOptional(record.id, MAX_SELECTION_ACTION_ID)
    if (!id || seen.has(id) || !SELECTION_ACTION_ID_PATTERN.test(id))
      return null
    if (typeof record.enabled !== "boolean") return null

    const label = trimOptional(record.label, MAX_SELECTION_ACTION_LABEL)
    const shortLabel = trimOptional(
      record.shortLabel,
      MAX_SELECTION_ACTION_SHORT_LABEL
    )
    const instruction = trimOptional(
      record.instruction,
      MAX_SELECTION_ACTION_INSTRUCTION
    )
    if (label === null || shortLabel === null || instruction === null) {
      return null
    }

    // A user-created action has no shipped definition to fall back on.
    if (!instruction && !isBuiltInSelectionActionId(id)) return null

    seen.add(id)
    entries.push({
      id,
      enabled: record.enabled,
      ...(label && { label }),
      ...(shortLabel && { shortLabel }),
      ...(instruction && { instruction })
    })
  }

  return entries
}

/**
 * The ordered rows to show in the editor. Stored edits win; otherwise the
 * legacy enabled-id list (which may name fewer actions) becomes the list, and
 * with neither the shipped actions do.
 */
export const resolveSelectionActionSettings = ({
  selectionActions,
  selectionActionsEnabledIds
}: SelectionActionSettingsSource): SelectionActionSetting[] => {
  if (selectionActions && selectionActions.length > 0) return selectionActions

  const ids =
    selectionActionsEnabledIds && selectionActionsEnabledIds.length > 0
      ? selectionActionsEnabledIds
      : DEFAULT_SELECTION_ACTION_IDS

  const seen = new Set<string>()
  const entries: SelectionActionSetting[] = []
  for (const id of ids) {
    if (typeof id !== "string" || !id || seen.has(id)) continue
    seen.add(id)
    entries.push({ id, enabled: true })
  }
  return entries
}

const resolveEntry = (
  entry: SelectionActionSetting
): ResolvedSelectionAction | null => {
  const builtIn = getBuiltInSelectionAction(entry.id)
  const customLabel = entry.label?.trim()
  const customShortLabel = entry.shortLabel?.trim()
  const customInstruction = entry.instruction?.trim()
  const instruction = customInstruction || builtIn?.instruction || ""
  // A user action with no instruction would ask the model to do nothing.
  if (!instruction) return null

  return {
    id: entry.id,
    builtIn: !!builtIn,
    label: customLabel || builtIn?.label || entry.id,
    instruction,
    ...(customLabel && { customLabel }),
    ...(customShortLabel && { customShortLabel }),
    carriesDefinition:
      !builtIn || !!customLabel || !!customShortLabel || !!customInstruction,
    promptRequired: entry.id === "custom"
  }
}

/**
 * The enabled actions in the user's order, ready to render or to prompt.
 *
 * An empty result would leave the toolbar unable to act at all, so the shipped
 * actions answer instead: the same fallback the overlay used before the list
 * became editable.
 */
export const resolveSelectionActions = (
  config: SelectionActionSettingsSource
): ResolvedSelectionAction[] => {
  const resolveAll = (entries: SelectionActionSetting[]) =>
    entries
      .filter((entry) => entry.enabled)
      .map(resolveEntry)
      .filter((action): action is ResolvedSelectionAction => action !== null)

  const resolved = resolveAll(resolveSelectionActionSettings(config))
  if (resolved.length > 0) return resolved

  return resolveAll(createDefaultSelectionActionSettings())
}

/** The legacy `selectionActionsEnabledIds` field, kept in step with the edited list. */
export const enabledSelectionActionIds = (
  settings: SelectionActionSetting[]
): string[] =>
  settings.filter((entry) => entry.enabled).map((entry) => entry.id)

/** A stable id for a user-created action that cannot collide with a built-in or a sibling. */
export const createUserSelectionActionId = (
  label: string,
  taken: Iterable<string>
): string => {
  const slug =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "action"
  const takenIds = new Set(taken)

  let candidate = `user:${slug}`
  let suffix = 2
  while (takenIds.has(candidate)) {
    candidate = `user:${slug}-${suffix}`
    suffix += 1
  }
  return candidate
}
