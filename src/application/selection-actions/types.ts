import type { ChatMessage } from "@/types"

/** Ids shipped with the extension: they carry translations, icons and defaults. */
export type BuiltInSelectionActionId =
  | "summarize"
  | "rewrite"
  | "shorten"
  | "fix-grammar"
  | "explain"
  | "action-items"
  | "translate-english"
  | "custom"

/**
 * A built-in id, or an id the user created (`user:<slug>`). Kept as a plain
 * string because the list is editable: a union of the shipped ids would make
 * every stored action a type error.
 */
export type SelectionActionId = string

export type SelectionKind =
  | "plain-text"
  | "input"
  | "textarea"
  | "contenteditable"
  | "unknown"

export type SelectionOverlayMode = "toolbar" | "panel"
export type SelectionPanelState =
  | "idle"
  | "open"
  | "streaming"
  | "done"
  | "error"

export interface SelectionPayload {
  selectedText: string
  pageUrl: string
  pageTitle: string
  selectionType: SelectionKind
  canReplace: boolean
  canInsert: boolean
  surroundingText?: string
}

export interface SelectionActionDefinition {
  id: BuiltInSelectionActionId
  label: string
  shortLabel: string
  instruction: string
}

/**
 * The definition a request carries, so the background builds the prompt from
 * the list the page rendered instead of reading settings it never sees.
 */
export interface SelectionActionPromptAction {
  label: string
  instruction: string
}

export interface SelectionActionRequest {
  actionId: SelectionActionId
  selection: SelectionPayload
  /** Set for a user-created action or an edited built-in. */
  action?: SelectionActionPromptAction
  customInstruction?: string
  model?: string
  providerId?: string
  refinement?: { previousResult: string; instruction: string }
}

export interface SelectionActionMessage {
  type: string
  payload: SelectionActionRequest
}

export interface SelectionActionPrompt {
  messages: ChatMessage[]
}
