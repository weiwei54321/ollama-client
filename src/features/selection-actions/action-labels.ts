import type { ResolvedSelectionAction } from "@/application/selection-actions/action-registry"

type Translate = (key: string) => string

/** Translation keys the overlay's own i18n bundle carries for a shipped action. */
export const selectionActionLabelKey = (id: string) =>
  `selection_button.actions.${id}.label`

export const selectionActionShortLabelKey = (id: string) =>
  `selection_button.actions.${id}.short`

/**
 * A label the user typed is shown verbatim, in whatever language they typed it;
 * an untouched shipped action keeps following the overlay's locale.
 */
export const selectionActionLabel = (
  action: ResolvedSelectionAction,
  t: Translate
): string =>
  action.customLabel ??
  (action.builtIn ? t(selectionActionLabelKey(action.id)) : action.label)

export const selectionActionShortLabel = (
  action: ResolvedSelectionAction,
  t: Translate
): string =>
  action.customShortLabel ??
  action.customLabel ??
  (action.builtIn ? t(selectionActionShortLabelKey(action.id)) : action.label)
