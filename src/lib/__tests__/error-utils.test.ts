import { describe, expect, it } from "vitest"
import {
  createAppError,
  describeFailureForLog,
  getErrorMessage,
  isAbortError,
  isNamedError
} from "../error-utils"

describe("error-utils", () => {
  it("gets messages from common error shapes", () => {
    expect(getErrorMessage(new Error("Native error"))).toBe("Native error")
    expect(getErrorMessage("String error")).toBe("String error")
    expect(getErrorMessage({ message: "Object error" })).toBe("Object error")
  })

  it("uses fallback for empty or unknown values", () => {
    expect(getErrorMessage(undefined, "Fallback")).toBe("Fallback")
    expect(getErrorMessage("", "Fallback")).toBe("Fallback")
    expect(getErrorMessage({}, "Fallback")).toBe("Fallback")
  })

  it("detects named errors without assuming Error instances", () => {
    expect(isAbortError(new DOMException("Stop", "AbortError"))).toBe(true)
    expect(isNamedError({ name: "SyntaxError" }, "SyntaxError")).toBe(true)
    expect(isAbortError("AbortError")).toBe(false)
  })

  it("describes a plain failure by its message", () => {
    expect(describeFailureForLog(new TypeError("Failed to fetch"))).toBe(
      "Failed to fetch"
    )
    expect(describeFailureForLog(undefined)).toBe("Unknown failure")
  })

  it("names the endpoint a bare fetch failure cannot", () => {
    expect(
      describeFailureForLog(new TypeError("Failed to fetch"), {
        providerId: "ollama",
        baseUrl: "http://localhost:11434"
      })
    ).toBe(
      "Failed to fetch (provider=ollama baseUrl=http://localhost:11434)"
    )
  })

  it("names the diagnostic fields a copied log line needs", () => {
    const error = createAppError("Ollama model list failed (503)", {
      kind: "provider",
      status: 503,
      providerId: "ollama",
      baseUrl: "http://localhost:11434"
    })

    const described = describeFailureForLog(error)

    expect(described).toContain("Ollama model list failed (503)")
    expect(described).toContain("code=OLC-UNKNOWN")
    expect(described).toContain("status=503")
    expect(described).toContain("provider=ollama")
    expect(described).toContain("baseUrl=http://localhost:11434")
    expect(described).toContain(`incident=${error.incidentId}`)
  })

  it("keeps credentials out of the endpoint it names", () => {
    const error = createAppError("connection failed", {
      kind: "provider",
      baseUrl: "https://user:secret@example.test/v1?api_key=abc123#frag"
    })

    const described = describeFailureForLog(error)

    expect(described).toContain("baseUrl=https://example.test/v1")
    expect(described).not.toContain("secret")
    expect(described).not.toContain("abc123")
  })
})
