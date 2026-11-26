import {
  HelpCircle,
  Languages,
  ListChecks,
  type LucideIcon,
  PenLine,
  Scissors,
  ScrollText,
  SpellCheck,
  WandSparkles
} from "lucide-react"
import { isBuiltInSelectionActionId } from "@/application/selection-actions/actions"
import { defineCommandRegistry } from "@/components/actions"
import type { BuiltInSelectionActionId, SelectionActionId } from "./types"

type SelectionActionCommand = {
  id: BuiltInSelectionActionId
  icon: LucideIcon
  labelKey: string
  tooltipKey: string
  shortLabelKey: string
  placement: "quick" | "more"
}

export type { SelectionActionCommand }

export const SELECTION_ACTION_COMMANDS = defineCommandRegistry<
  Record<BuiltInSelectionActionId, SelectionActionCommand>
>({
  summarize: {
    id: "summarize",
    icon: ScrollText,
    labelKey: "selection_button.actions.summarize.label",
    tooltipKey: "selection_button.actions.summarize.label",
    shortLabelKey: "selection_button.actions.summarize.short",
    placement: "quick"
  },
  rewrite: {
    id: "rewrite",
    icon: PenLine,
    labelKey: "selection_button.actions.rewrite.label",
    tooltipKey: "selection_button.actions.rewrite.label",
    shortLabelKey: "selection_button.actions.rewrite.short",
    placement: "quick"
  },
  shorten: {
    id: "shorten",
    icon: Scissors,
    labelKey: "selection_button.actions.shorten.label",
    tooltipKey: "selection_button.actions.shorten.label",
    shortLabelKey: "selection_button.actions.shorten.short",
    placement: "more"
  },
  "fix-grammar": {
    id: "fix-grammar",
    icon: SpellCheck,
    labelKey: "selection_button.actions.fix-grammar.label",
    tooltipKey: "selection_button.actions.fix-grammar.label",
    shortLabelKey: "selection_button.actions.fix-grammar.short",
    placement: "more"
  },
  explain: {
    id: "explain",
    icon: HelpCircle,
    labelKey: "selection_button.actions.explain.label",
    tooltipKey: "selection_button.actions.explain.label",
    shortLabelKey: "selection_button.actions.explain.short",
    placement: "quick"
  },
  "action-items": {
    id: "action-items",
    icon: ListChecks,
    labelKey: "selection_button.actions.action-items.label",
    tooltipKey: "selection_button.actions.action-items.label",
    shortLabelKey: "selection_button.actions.action-items.short",
    placement: "more"
  },
  "translate-english": {
    id: "translate-english",
    icon: Languages,
    labelKey: "selection_button.actions.translate-english.label",
    tooltipKey: "selection_button.actions.translate-english.label",
    shortLabelKey: "selection_button.actions.translate-english.short",
    placement: "more"
  },
  custom: {
    id: "custom",
    icon: WandSparkles,
    labelKey: "selection_button.actions.custom.label",
    tooltipKey: "selection_button.actions.custom.label",
    shortLabelKey: "selection_button.actions.custom.short",
    placement: "more"
  }
})

export const selectionActionCommand = (
  id: SelectionActionId
): SelectionActionCommand | undefined =>
  isBuiltInSelectionActionId(id) ? SELECTION_ACTION_COMMANDS[id] : undefined

/** A user-created action has no shipped icon, so it takes the generic wand. */
export const selectionActionIcon = (id: SelectionActionId): LucideIcon =>
  selectionActionCommand(id)?.icon ?? WandSparkles

/** Shipped quick slots stay quick; a user-created action joins More. */
export const selectionActionPlacement = (
  id: SelectionActionId
): "quick" | "more" => selectionActionCommand(id)?.placement ?? "more"
