import {
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X
} from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import {
  createUserSelectionActionId,
  enabledSelectionActionIds,
  MAX_SELECTION_ACTION_INSTRUCTION,
  MAX_SELECTION_ACTION_LABEL,
  MAX_SELECTION_ACTIONS,
  resolveSelectionActionSettings
} from "@/application/selection-actions/action-registry"
import { getBuiltInSelectionAction } from "@/application/selection-actions/actions"
import { SettingsFormField } from "@/components/settings"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { DEFAULT_CONTENT_EXTRACTION_CONFIG } from "@/lib/constants"
import type { ContentExtractionConfig, SelectionActionSetting } from "@/types"

export interface SelectionActionsEditorProps {
  config: ContentExtractionConfig
  onUpdate: (updates: Partial<ContentExtractionConfig>) => void
}

interface ActionDraft {
  label: string
  instruction: string
}

const EMPTY_DRAFT: ActionDraft = { label: "", instruction: "" }

/**
 * The editor for the page's selection action list: rename, reorder, disable,
 * delete and add actions. Every write stores the whole ordered list, because
 * order is part of what the user is editing, and keeps the legacy
 * `selectionActionsEnabledIds` field in step for site overrides and older builds.
 */
export const SelectionActionsEditor = ({
  config,
  onUpdate
}: SelectionActionsEditorProps) => {
  const { t } = useTranslation()
  const entries = resolveSelectionActionSettings(config)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<ActionDraft>(EMPTY_DRAFT)
  const [newAction, setNewAction] = useState<ActionDraft>(EMPTY_DRAFT)

  const labelFor = (entry: SelectionActionSetting) =>
    entry.label ??
    (getBuiltInSelectionAction(entry.id)
      ? t(`selection_button.actions.${entry.id}.label`)
      : entry.id)

  const persist = (next: SelectionActionSetting[]) =>
    onUpdate({
      selectionActions: next,
      selectionActionsEnabledIds: enabledSelectionActionIds(next)
    })

  const updateEntry = (
    entry: SelectionActionSetting,
    updates: Partial<SelectionActionSetting>
  ) =>
    persist(
      entries.map((candidate) =>
        candidate.id === entry.id ? { ...candidate, ...updates } : candidate
      )
    )

  const move = (index: number, delta: number) => {
    const target = index + delta
    if (target < 0 || target >= entries.length) return
    const next = [...entries]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    persist(next)
  }

  const enabledCount = entries.filter((entry) => entry.enabled).length

  const toggle = (entry: SelectionActionSetting, enabled: boolean) => {
    // The overlay has nothing to offer with every action hidden, so the last
    // enabled row stays enabled.
    if (!enabled && entry.enabled && enabledCount <= 1) return
    updateEntry(entry, { enabled })
  }

  const remove = (entry: SelectionActionSetting) =>
    persist(entries.filter((candidate) => candidate.id !== entry.id))

  const startEditing = (entry: SelectionActionSetting) => {
    setEditingId(entry.id)
    setDraft({
      label: labelFor(entry),
      instruction:
        entry.instruction ??
        getBuiltInSelectionAction(entry.id)?.instruction ??
        ""
    })
  }

  const saveDraft = (entry: SelectionActionSetting) => {
    const label = draft.label.trim()
    const instruction = draft.instruction.trim()
    const builtIn = getBuiltInSelectionAction(entry.id)
    // A user action has nothing to fall back on, so both fields are required.
    if (!builtIn && (!label || !instruction)) return

    const next: SelectionActionSetting = {
      id: entry.id,
      enabled: entry.enabled
    }
    if (!builtIn) {
      next.label = label
      next.instruction = instruction
    } else {
      // Text that still matches what was on screen is not an edit; storing it
      // would freeze a translation or a shipped prompt against later
      // improvements. Built-in labels are shown translated, so the comparison is
      // against `labelFor`, not the English definition.
      if (label && label !== labelFor(entry)) next.label = label
      if (instruction && instruction !== (builtIn.instruction ?? "")) {
        next.instruction = instruction
      }
    }

    persist(
      entries.map((candidate) => (candidate.id === entry.id ? next : candidate))
    )
    setEditingId(null)
  }

  const addAction = () => {
    const label = newAction.label.trim()
    const instruction = newAction.instruction.trim()
    if (!label || !instruction || entries.length >= MAX_SELECTION_ACTIONS)
      return
    persist([
      ...entries,
      {
        id: createUserSelectionActionId(
          label,
          entries.map((entry) => entry.id)
        ),
        enabled: true,
        label,
        instruction
      }
    ])
    setNewAction(EMPTY_DRAFT)
  }

  const restoreDefaults = () =>
    onUpdate({
      selectionActions: DEFAULT_CONTENT_EXTRACTION_CONFIG.selectionActions,
      selectionActionsEnabledIds:
        DEFAULT_CONTENT_EXTRACTION_CONFIG.selectionActionsEnabledIds
    })

  const canAdd =
    !!newAction.label.trim() &&
    !!newAction.instruction.trim() &&
    entries.length < MAX_SELECTION_ACTIONS

  return (
    <SettingsFormField
      label={t("settings.content_extraction.selection_actions_list.label")}
      description={t(
        "settings.content_extraction.selection_actions_list.description"
      )}>
      <div className="space-y-2">
        {entries.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t("settings.content_extraction.selection_actions_editor.empty")}
          </p>
        )}

        {entries.map((entry, index) => {
          const label = labelFor(entry)
          const builtIn = getBuiltInSelectionAction(entry.id)
          return (
            <div
              key={entry.id}
              className="rounded-control border border-stroke-control px-3 py-2">
              {editingId === entry.id ? (
                <div className="space-y-2">
                  <Input
                    value={draft.label}
                    maxLength={MAX_SELECTION_ACTION_LABEL}
                    aria-label={t(
                      "settings.content_extraction.selection_actions_editor.label_field"
                    )}
                    placeholder={t(
                      "settings.content_extraction.selection_actions_editor.label_placeholder"
                    )}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        label: event.target.value
                      }))
                    }
                  />
                  <Textarea
                    value={draft.instruction}
                    maxLength={MAX_SELECTION_ACTION_INSTRUCTION}
                    aria-label={t(
                      "settings.content_extraction.selection_actions_editor.instruction_field"
                    )}
                    placeholder={t(
                      "settings.content_extraction.selection_actions_editor.instruction_placeholder"
                    )}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        instruction: event.target.value
                      }))
                    }
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}>
                      <X className="icon-xs" />
                      {t(
                        "settings.content_extraction.selection_actions_editor.cancel"
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={!builtIn && !draft.instruction.trim()}
                      onClick={() => saveDraft(entry)}>
                      <Check className="icon-xs" />
                      {t(
                        "settings.content_extraction.selection_actions_editor.save"
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={entry.enabled}
                    aria-label={`${t(
                      "settings.content_extraction.selection_actions_editor.enable"
                    )} ${label}`}
                    onChange={(event) => toggle(entry, event.target.checked)}
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {label}
                  </span>
                  <Badge variant="outline" className="text-micro h-5 px-1.5">
                    {builtIn
                      ? t(
                          "settings.content_extraction.selection_actions_editor.builtin_badge"
                        )
                      : t(
                          "settings.content_extraction.selection_actions_editor.custom_badge"
                        )}
                  </Badge>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={t(
                      "settings.content_extraction.selection_actions_editor.move_up"
                    )}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}>
                    <ArrowUp className="icon-xs" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={t(
                      "settings.content_extraction.selection_actions_editor.move_down"
                    )}
                    disabled={index === entries.length - 1}
                    onClick={() => move(index, 1)}>
                    <ArrowDown className="icon-xs" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={t(
                      "settings.content_extraction.selection_actions_editor.edit"
                    )}
                    onClick={() => startEditing(entry)}>
                    <Pencil className="icon-xs" />
                  </Button>
                  {!builtIn && (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t(
                        "settings.content_extraction.selection_actions_editor.delete"
                      )}
                      onClick={() => remove(entry)}>
                      <Trash2 className="icon-xs" />
                    </Button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-3 space-y-2 rounded-control border border-dashed border-stroke-control p-3">
        <Input
          value={newAction.label}
          maxLength={MAX_SELECTION_ACTION_LABEL}
          aria-label={t(
            "settings.content_extraction.selection_actions_editor.label_field"
          )}
          placeholder={t(
            "settings.content_extraction.selection_actions_editor.label_placeholder"
          )}
          onChange={(event) =>
            setNewAction((current) => ({
              ...current,
              label: event.target.value
            }))
          }
        />
        <Textarea
          value={newAction.instruction}
          maxLength={MAX_SELECTION_ACTION_INSTRUCTION}
          aria-label={t(
            "settings.content_extraction.selection_actions_editor.instruction_field"
          )}
          placeholder={t(
            "settings.content_extraction.selection_actions_editor.instruction_placeholder"
          )}
          onChange={(event) =>
            setNewAction((current) => ({
              ...current,
              instruction: event.target.value
            }))
          }
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={restoreDefaults}>
            <RotateCcw className="icon-xs" />
            {t(
              "settings.content_extraction.selection_actions_editor.restore_defaults"
            )}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!canAdd}
            onClick={addAction}>
            <Plus className="icon-xs" />
            {t("settings.content_extraction.selection_actions_editor.add")}
          </Button>
        </div>
      </div>
    </SettingsFormField>
  )
}
