export class DomainError extends Error {
  constructor(public code: "NOT_FOUND" | "NO_DECISION" | "BAD_CHOICE", message: string) {
    super(message);
    this.name = "DomainError";
  }
}
