export type ScrollStrategy = "none" | "gradual" | "instant" | "smart"
export type ContentScraper = "auto" | "defuddle" | "readability"

/**
 * One row of the user-editable selection action list, in toolbar order.
 *
 * A row for a built-in id carries only what the user changed; `label` and
 * `instruction` left unset inherit the shipped definition, so an improved
 * built-in prompt reaches users who never edited it. A row for a
 * `user:` id must carry its own `instruction`, because nothing else defines it.
 */
export interface SelectionActionSetting {
  id: string
  enabled: boolean
  label?: string
  shortLabel?: string
  instruction?: string
}

export interface ContentExtractionConfig {
  enabled: boolean
  showSelectionButton: boolean // Whether to show the floating AI button on text selection
  selectionActionsEnabled: boolean
  selectionActionsMinChars: number
  selectionActionsEnabledIds: string[]
  /**
   * The ordered action list once the user has edited it. Absent or empty means
   * "the shipped actions", so a user who never opened the editor stores nothing
   * extra in the synced config.
   */
  selectionActions?: SelectionActionSetting[]
  contentScraper: ContentScraper // Which scraper to use: auto (try defuddle then readability), defuddle, or readability
  excludedUrlPatterns: string[] // URL patterns to exclude from extraction
  scrollStrategy: ScrollStrategy
  scrollDepth: number // 0-1 (percentage of page)
  scrollDelay: number // ms between scroll steps
  mutationObserverTimeout: number // ms to wait for DOM changes
  networkIdleTimeout: number // ms to wait for network idle
  maxWaitTime: number // total timeout in ms
  siteOverrides: Record<string, Partial<ContentExtractionConfig>>
}

export interface ExtractionMetrics {
  startTime: number
  endTime?: number
  duration?: number
  scrollSteps: number
  mutationsDetected: number
  contentLength: number
  config: ContentExtractionConfig
  site?: string
  detectedPatterns: string[]
}

export interface ExtractionLogEntry {
  timestamp: number
  url: string
  site: string
  metrics: ExtractionMetrics
  config: ContentExtractionConfig
  detectedPatterns: string[]
  errors?: string[]
}
