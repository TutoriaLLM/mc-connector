import { existsSync, mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
	createInboundSchemaCollector,
	createSubscribeAllRequests,
	inboundEventNames,
	InboundMessageSchema,
	PROTOCOL_VERSION,
	schemaGenInternals,
} from "../index";

const TEST_OUTPUT_ROOT = join(process.cwd(), "packages/protocol/.tmp-tests");
mkdirSync(TEST_OUTPUT_ROOT, { recursive: true });

describe("createSubscribeAllRequests", () => {
	it("creates one subscribe request for each inbound event", () => {
		let count = 0;

		const requests = createSubscribeAllRequests({
			createRequestId: () =>
				`550e8400-e29b-41d4-a716-${String(count++).padStart(12, "0")}`,
		});

		expect(requests).toHaveLength(inboundEventNames.length);
		expect(requests[0].header.messagePurpose).toBe("subscribe");
		expect(requests[0].header.messageType).toBe("commandRequest");
		expect(requests[0].header.version).toBe(PROTOCOL_VERSION);
		expect(requests.map((request) => request.body.eventName)).toEqual(inboundEventNames);
	});
});

describe("createInboundSchemaCollector", () => {
	it("creates generated files from raw and object messages", () => {
		const outDir = mkdtempSync(join(TEST_OUTPUT_ROOT, "protocol-schema-gen-"));
		const collector = createInboundSchemaCollector({ outDir });

		const first = collector.observe(
			JSON.stringify({
				header: {
					eventName: "PlayerJoin",
				},
				body: {
					player: {
						id: "abc",
					},
				},
			})
		);

		const second = collector.observe({
			header: {
				eventName: "PlayerJoin",
			},
			body: {
				player: {
					id: "def",
					name: "Alex",
				},
				isHost: true,
			},
		});

		expect(first.eventName).toBe("PlayerJoin");
		expect(second.eventName).toBe("PlayerJoin");
		expect(second.warnings).toHaveLength(0);

		const eventFile = join(outDir, "playerJoin", "index.ts");
		const registryFile = join(outDir, "index.ts");
		expect(existsSync(eventFile)).toBe(true);
		expect(existsSync(registryFile)).toBe(true);

		const eventSchemaText = readFileSync(eventFile, "utf8");
		expect(eventSchemaText).toContain("export const PlayerJoinBodySchema");
		expect(eventSchemaText).toContain('"isHost": z.boolean().optional()');
		expect(eventSchemaText).toContain('"name": z.string().optional()');

		const registryText = readFileSync(registryFile, "utf8");
		expect(registryText).toContain('import { PlayerJoinMessageSchema');
		expect(registryText).toContain("generatedInboundMessageSchemas");
	});

	it("warns and skips invalid messages", () => {
		const outDir = mkdtempSync(join(TEST_OUTPUT_ROOT, "protocol-schema-gen-"));
		const warnings: string[] = [];
		const collector = createInboundSchemaCollector({
			logger: {
				warn: (message) => warnings.push(message),
			},
			outDir,
		});

		const invalidJson = collector.observe("{");
		const missingEventName = collector.observe({
			header: {},
			body: {},
		});
		const missingBody = collector.observe({
			header: {
				eventName: "PlayerJoin",
			},
		});

		expect(invalidJson.eventName).toBeUndefined();
		expect(invalidJson.savedPaths).toEqual([]);
		expect(missingEventName.warnings).toContain("Message header.eventName is missing.");
		expect(missingBody.warnings).toContain("Message must include header and body.");
		expect(warnings).toContain("[schema-gen] warn: Invalid JSON payload.");
	});

	it("accepts protocol-relative outDir values", () => {
		const relativeOutDir = ".tmp-tests/protocol-relative-out";
		const collector = createInboundSchemaCollector({ outDir: relativeOutDir });

		const result = collector.observe({
			header: {
				eventName: "PlayerJoin",
			},
			body: {
				player: {
					id: "abc",
				},
			},
		});

		expect(result.eventName).toBe("PlayerJoin");
		expect(
			existsSync(join(process.cwd(), "packages/protocol/.tmp-tests/protocol-relative-out/index.ts"))
		).toBe(true);
	});

	it("renders merged nullable and optional shapes", () => {
		const first = schemaGenInternals.inferNode({
			player: {
				id: "abc",
			},
			metadata: null,
		});
		const second = schemaGenInternals.inferNode({
			player: {
				id: "def",
				level: 12,
			},
			metadata: {
				world: "overworld",
			},
		});
		const merged = schemaGenInternals.mergeNodes(first, second);
		const expression = schemaGenInternals.renderSchemaExpression(merged, 0);

		expect(expression).toContain('"level": z.number().optional()');
		expect(expression).toContain('"metadata": z.object({');
		expect(expression).toContain("}).nullable()");
		expect(() =>
			InboundMessageSchema.parse({
				header: {
					eventName: "PlayerTravelled",
				},
				body: {
					player: {
						position: { x: 1, y: 2, z: 3 },
					},
					isUnderwater: false,
				},
			})
		).not.toThrow();
	});
});
