export class ProtocolError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "ProtocolError";
	}
}

export class InvalidJsonError extends ProtocolError {
	readonly rawText: string;
	readonly cause?: unknown;

	constructor(rawText: string, cause?: unknown) {
		super("Invalid JSON text.");
		this.name = "InvalidJsonError";
		this.rawText = rawText;
		this.cause = cause;
	}
}

export class MessageValidationError extends ProtocolError {
	readonly issues: string[];

	constructor(issues: string[]) {
		super("Message validation failed.");
		this.name = "MessageValidationError";
		this.issues = issues;
	}
}

export class UnknownMessageError extends ProtocolError {
	readonly details?: string;

	constructor(details?: string) {
		super("Unknown message type.");
		this.name = "UnknownMessageError";
		this.details = details;
	}
}
