export interface SpeedyErrorBody {
  context: string
  message: string
  id: string
  code: number
  component?: string
}

export class SpeedyApiError extends Error {
  readonly context: string
  readonly id: string
  readonly code: number
  readonly component?: string

  constructor(body: SpeedyErrorBody) {
    super(`[${body.context}] ${body.message} (${body.id})`)
    this.name = "SpeedyApiError"
    this.context = body.context
    this.id = body.id
    this.code = body.code
    this.component = body.component
  }
}
