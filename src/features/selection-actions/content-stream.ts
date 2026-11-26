import type { ResolvedSelectionAction } from "@/application/selection-actions/action-registry"
import { MESSAGE_KEYS } from "@/lib/constants"
import { STREAM_PROTOCOL_VERSION } from "@/protocol/streams/version"
import { type SelectionCapture, toSelectionPayload } from "./dom"
import type {
  SelectionOverlayEvent,
  SelectionOverlayState
} from "./overlay-state"
import { connectSelectionStream } from "./overlay-stream"
import type { SelectionActionRequest } from "./types"

export function stopSelectionStream(port: chrome.runtime.Port | null) {
  if (!port) return null

  port.postMessage({
    version: STREAM_PROTOCOL_VERSION,
    type: MESSAGE_KEYS.PROVIDER.CANCEL_SELECTION_ACTION
  })
  port.disconnect()
  return null
}

interface StartSelectionStreamOptions {
  capture: SelectionCapture
  state: SelectionOverlayState
  /**
   * The resolved action being run. Its label and instruction ride with the
   * request, because a user-created action exists only in the page's settings.
   */
  action?: ResolvedSelectionAction
  panelModel: string
  panelProviderId?: string
  dispatch: (event: SelectionOverlayEvent) => void
  onFinish: () => void
}

/** Adapt the selected action and its refinement input to the cancellable content-script stream. */
export function startSelectionActionStream({
  capture,
  state,
  action,
  panelModel,
  panelProviderId,
  dispatch,
  onFinish
}: StartSelectionStreamOptions) {
  dispatch({ type: "stream.start" })

  const request: SelectionActionRequest = {
    actionId: state.currentAction,
    selection: toSelectionPayload(capture),
    ...(action?.carriesDefinition && {
      action: { label: action.label, instruction: action.instruction }
    }),
    customInstruction: state.customInstruction,
    ...(state.refinement && { refinement: state.refinement }),
    ...(panelModel && { model: panelModel }),
    ...(panelProviderId && { providerId: panelProviderId })
  }

  let port: chrome.runtime.Port | null = connectSelectionStream(request, {
    onChunk: ({ visibleDelta, thinkingDelta, isThinking }) => {
      dispatch({
        type: "stream.chunk",
        visibleDelta,
        thinkingDelta,
        isThinking
      })
    },
    onDone: () => {
      dispatch({ type: "stream.done" })
      port?.disconnect()
      port = null
      onFinish()
    },
    onError: (message, messageKey) => {
      dispatch({
        type: "stream.error",
        message,
        ...(messageKey && { messageKey })
      })
      port?.disconnect()
      port = null
      onFinish()
    }
  })

  return port
}
