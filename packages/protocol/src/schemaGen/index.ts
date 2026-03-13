import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { inboundEventNames } from "../messages/eventNames";
import { createSubscribeRequestMessage } from "../messages/outbound";
import { parseJsonText } from "../validate";

type PrimitiveSchemaNode =
  | { kind: "boolean" }
  | { kind: "null" }
  | { kind: "number" }
  | { kind: "string" }
  | { kind: "unknown" };

type SchemaNode =
  | PrimitiveSchemaNode
  | {
      element: SchemaNode;
      kind: "array";
    }
  | {
      fields: Record<string, ObjectField>;
      kind: "object";
    }
  | {
      kind: "union";
      options: SchemaNode[];
    };

type ObjectField = {
  node: SchemaNode;
  optional: boolean;
};

type MessageLike = {
  body?: unknown;
  header?: unknown;
  message?: unknown;
};

type Logger = Pick<Console, "warn">;

export type SubscribeAllRequestOptions = {
  createRequestId: () => string;
};

export type InboundSchemaCollectorConfig = {
  knownEventNames?: readonly string[];
  logger?: Logger;
  outDir?: string;
};

export type ObserveResult = {
  eventName?: string;
  savedPaths: string[];
  warnings: string[];
};

type EventSchemaRecord = {
  dirName: string;
  node: SchemaNode;
  symbolName: string;
};

const PROTOCOL_PACKAGE_ROOT = findProtocolPackageRoot();
const DEFAULT_OUT_DIR = resolve(
  PROTOCOL_PACKAGE_ROOT,
  "src/messages/inbound/generated",
);
export function createSubscribeAllRequests(
  options: SubscribeAllRequestOptions,
) {
  return inboundEventNames.map((eventName) =>
    createSubscribeRequestMessage(eventName, {
      requestId: options.createRequestId(),
    }),
  );
}

export function createInboundSchemaCollector(
  config: InboundSchemaCollectorConfig = {},
) {
  const outDir = validateOutDir(config.outDir ?? DEFAULT_OUT_DIR);
  const logger = config.logger;
  const knownEventNames = new Set(config.knownEventNames ?? inboundEventNames);
  const eventSchemas = new Map<string, EventSchemaRecord>();

  mkdirSync(outDir, { recursive: true });
  writeGeneratedIndex(outDir, eventSchemas);

  return {
    observe(rawOrMessage: string | object): ObserveResult {
      const warnings: string[] = [];
      const savedPaths: string[] = [];

      const data =
        typeof rawOrMessage === "string"
          ? parseRawMessage(rawOrMessage, warnings)
          : rawOrMessage;
      if (!data) {
        emitWarnings(logger, warnings);
        return { savedPaths, warnings };
      }

      const message = extractMessage(data, warnings);
      if (!message) {
        emitWarnings(logger, warnings);
        return { savedPaths, warnings };
      }

      const eventName = extractEventName(message, warnings);
      const body = extractBody(message, warnings);
      if (!eventName || body === undefined) {
        emitWarnings(logger, warnings);
        return { savedPaths, warnings };
      }

      if (!knownEventNames.has(eventName)) {
        warnings.push(`Unknown event name: ${eventName}`);
      }

      const bodyNode = inferNode(body);
      const nextRecord = mergeEventSchema(
        eventSchemas.get(eventName),
        eventName,
        bodyNode,
      );
      eventSchemas.set(eventName, nextRecord);

      savedPaths.push(writeEventModule(outDir, eventName, nextRecord));
      savedPaths.push(writeGeneratedIndex(outDir, eventSchemas));

      emitWarnings(logger, warnings);
      return { eventName, savedPaths, warnings };
    },
  };
}

function parseRawMessage(
  rawMessage: string,
  warnings: string[],
): object | undefined {
  try {
    const parsed = parseJsonText(rawMessage);
    if (!isRecord(parsed)) {
      warnings.push("Message is not an object.");
      return undefined;
    }
    return parsed;
  } catch {
    warnings.push("Invalid JSON payload.");
    return undefined;
  }
}

function extractMessage(
  value: object,
  warnings: string[],
): { body: unknown; header: unknown } | undefined {
  if (hasHeaderAndBody(value)) {
    return value;
  }

  if ("message" in value && isRecord((value as MessageLike).message)) {
    const message = (value as { message: object }).message;
    if (hasHeaderAndBody(message)) {
      return message;
    }
  }

  warnings.push("Message must include header and body.");
  return undefined;
}

function extractEventName(
  message: { header: unknown },
  warnings: string[],
): string | undefined {
  if (!isRecord(message.header)) {
    warnings.push("Message header is missing.");
    return undefined;
  }

  const eventName = message.header.eventName;
  if (typeof eventName !== "string" || eventName.length === 0) {
    warnings.push("Message header.eventName is missing.");
    return undefined;
  }

  return eventName;
}

function extractBody(
  message: { body: unknown },
  warnings: string[],
): object | undefined {
  if (!isRecord(message.body)) {
    warnings.push("Message body must be an object.");
    return undefined;
  }

  return message.body;
}

function mergeEventSchema(
  existing: EventSchemaRecord | undefined,
  eventName: string,
  bodyNode: SchemaNode,
): EventSchemaRecord {
  const symbolName = toPascalCase(eventName);
  const dirName = toLowerCamelCase(eventName);

  if (!existing) {
    return {
      dirName,
      node: bodyNode,
      symbolName,
    };
  }

  return {
    ...existing,
    node: mergeNodes(existing.node, bodyNode),
  };
}

function inferNode(value: unknown): SchemaNode {
  if (value === null) {
    return { kind: "null" };
  }

  if (Array.isArray(value)) {
    return {
      element:
        value.length === 0
          ? { kind: "unknown" }
          : value.map(inferNode).reduce(mergeNodes),
      kind: "array",
    };
  }

  if (isRecord(value)) {
    const fields: Record<string, ObjectField> = {};
    for (const [key, childValue] of Object.entries(value)) {
      fields[key] = {
        node: inferNode(childValue),
        optional: false,
      };
    }
    return { fields, kind: "object" };
  }

  switch (typeof value) {
    case "boolean":
      return { kind: "boolean" };
    case "number":
      return { kind: "number" };
    case "string":
      return { kind: "string" };
    default:
      return { kind: "unknown" };
  }
}

function mergeNodes(left: SchemaNode, right: SchemaNode): SchemaNode {
  if (left.kind === "unknown") {
    return right;
  }

  if (right.kind === "unknown") {
    return left;
  }

  if (left.kind === right.kind) {
    switch (left.kind) {
      case "array":
        return {
          element: mergeNodes(
            left.element,
            (right as Extract<SchemaNode, { kind: "array" }>).element,
          ),
          kind: "array",
        };
      case "object": {
        const mergedFields: Record<string, ObjectField> = {};
        const rightFields = (right as Extract<SchemaNode, { kind: "object" }>)
          .fields;
        const keys = new Set([
          ...Object.keys(left.fields),
          ...Object.keys(rightFields),
        ]);

        for (const key of [...keys].sort()) {
          const leftField = left.fields[key];
          const rightField = rightFields[key];

          if (leftField && rightField) {
            mergedFields[key] = {
              node: mergeNodes(leftField.node, rightField.node),
              optional: leftField.optional || rightField.optional,
            };
            continue;
          }

          if (leftField) {
            mergedFields[key] = { ...leftField, optional: true };
            continue;
          }

          mergedFields[key] = { ...rightField, optional: true };
        }

        return { fields: mergedFields, kind: "object" };
      }
      case "union":
        return normalizeUnion({
          kind: "union",
          options: [
            ...left.options,
            ...(right as Extract<SchemaNode, { kind: "union" }>).options,
          ],
        });
      default:
        return left;
    }
  }

  return normalizeUnion({
    kind: "union",
    options: [left, right],
  });
}

function normalizeUnion(
  node: Extract<SchemaNode, { kind: "union" }>,
): SchemaNode {
  const options: SchemaNode[] = [];
  const signatures = new Set<string>();

  for (const option of node.options) {
    if (option.kind === "union") {
      for (const nested of option.options) {
        const normalizedNested =
          nested.kind === "union" ? normalizeUnion(nested) : nested;
        const signature = createNodeSignature(normalizedNested);
        if (!signatures.has(signature)) {
          signatures.add(signature);
          options.push(normalizedNested);
        }
      }
      continue;
    }

    const signature = createNodeSignature(option);
    if (!signatures.has(signature)) {
      signatures.add(signature);
      options.push(option);
    }
  }

  if (options.length === 1) {
    return options[0];
  }

  return {
    kind: "union",
    options: options.sort((left, right) =>
      createNodeSignature(left).localeCompare(createNodeSignature(right)),
    ),
  };
}

function createNodeSignature(node: SchemaNode): string {
  switch (node.kind) {
    case "array":
      return `array(${createNodeSignature(node.element)})`;
    case "object":
      return `object(${Object.entries(node.fields)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(
          ([key, field]) =>
            `${key}:${field.optional ? "optional:" : ""}${createNodeSignature(field.node)}`,
        )
        .join(",")})`;
    case "union":
      return `union(${node.options.map(createNodeSignature).join("|")})`;
    default:
      return node.kind;
  }
}

function writeEventModule(
  outDir: string,
  eventName: string,
  record: EventSchemaRecord,
): string {
  const eventDir = resolve(outDir, record.dirName);
  mkdirSync(eventDir, { recursive: true });

  const filePath = resolve(eventDir, "index.ts");
  const bodySchemaExpression = renderSchemaExpression(record.node, 0);
  const content = [
    'import { z } from "zod";',
    "",
    'import { BaseHeaderSchema } from "../../../types/common";',
    "",
    `export const ${record.symbolName}BodySchema = ${bodySchemaExpression};`,
    "",
    `export const ${record.symbolName}HeaderSchema = BaseHeaderSchema.extend({`,
    `  eventName: z.literal(${JSON.stringify(eventName)}),`,
    "});",
    "",
    `export const ${record.symbolName}MessageSchema = z.object({`,
    `  header: ${record.symbolName}HeaderSchema,`,
    `  body: ${record.symbolName}BodySchema,`,
    "});",
    "",
    `export type ${record.symbolName}Message = z.infer<`,
    `  typeof ${record.symbolName}MessageSchema`,
    ">;",
    "",
  ].join("\n");

  writeFileSync(filePath, content, "utf8");
  return filePath;
}

function writeGeneratedIndex(
  outDir: string,
  eventSchemas: Map<string, EventSchemaRecord>,
): string {
  const entries = [...eventSchemas.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  );

  if (entries.length === 0) {
    writeFileSync(
      resolve(outDir, "index.ts"),
      [
        'import { z } from "zod";',
        "",
        "export const generatedInboundMessageSchemas = [] as const;",
        "export const GeneratedInboundMessageSchema = z.never();",
        "",
        "export type GeneratedInboundMessage = never;",
        "",
      ].join("\n"),
      "utf8",
    );
    return resolve(outDir, "index.ts");
  }

  const imports = entries
    .map(([, record]) => {
      return `import { ${record.symbolName}MessageSchema, type ${record.symbolName}Message } from "./${record.dirName}";`;
    })
    .join("\n");
  const schemaNames = entries
    .map(([, record]) => `${record.symbolName}MessageSchema`)
    .join(",\n  ");
  const typeNames = entries
    .map(([, record]) => `${record.symbolName}Message`)
    .join(" | ");
  const content = [
    'import { z } from "zod";',
    'import { unionFrom } from "../../utils";',
    "",
    imports,
    "",
    "export const generatedInboundMessageSchemas = [",
    `  ${schemaNames},`,
    "];",
    "export const GeneratedInboundMessageSchema = unionFrom(",
    "  generatedInboundMessageSchemas as z.ZodTypeAny[]",
    ") as z.ZodType<GeneratedInboundMessage>;",
    "",
    `export type GeneratedInboundMessage = ${typeNames};`,
    "",
  ].join("\n");

  writeFileSync(resolve(outDir, "index.ts"), content, "utf8");
  return resolve(outDir, "index.ts");
}

function renderSchemaExpression(node: SchemaNode, indentLevel: number): string {
  if (node.kind === "union") {
    const nullable = node.options.some((option) => option.kind === "null");
    const nonNullOptions = node.options.filter(
      (option) => option.kind !== "null",
    );
    const unionTarget =
      nonNullOptions.length === 1
        ? renderSchemaExpression(nonNullOptions[0], indentLevel)
        : `z.union([${formatUnionOptions(nonNullOptions, indentLevel)}])`;

    return nullable ? `${unionTarget}.nullable()` : unionTarget;
  }

  switch (node.kind) {
    case "array":
      return `z.array(${renderSchemaExpression(node.element, indentLevel)})`;
    case "boolean":
      return "z.boolean()";
    case "null":
      return "z.null()";
    case "number":
      return "z.number()";
    case "object":
      return renderObjectExpression(node, indentLevel);
    case "string":
      return "z.string()";
    case "unknown":
      return "z.unknown()";
  }
}

function formatUnionOptions(
  options: SchemaNode[],
  indentLevel: number,
): string {
  const indent = "  ".repeat(indentLevel + 1);
  const closingIndent = "  ".repeat(indentLevel);
  return `\n${indent}${options
    .map((option) => renderSchemaExpression(option, indentLevel + 1))
    .join(`,\n${indent}`)}\n${closingIndent}`;
}

function renderObjectExpression(
  node: Extract<SchemaNode, { kind: "object" }>,
  indentLevel: number,
): string {
  const keys = Object.keys(node.fields).sort((left, right) =>
    left.localeCompare(right),
  );
  if (keys.length === 0) {
    return "z.object({})";
  }

  const indent = "  ".repeat(indentLevel + 1);
  const closingIndent = "  ".repeat(indentLevel);
  const fieldLines = keys.map((key) => {
    const field = node.fields[key];
    const expression = renderSchemaExpression(field.node, indentLevel + 1);
    return `${indent}${JSON.stringify(key)}: ${
      field.optional ? `${expression}.optional()` : expression
    }`;
  });

  return `z.object({\n${fieldLines.join(",\n")}\n${closingIndent}})`;
}

function emitWarnings(logger: Logger | undefined, warnings: string[]) {
  for (const warning of warnings) {
    logger?.warn(`[schema-gen] warn: ${warning}`);
  }
}

function validateOutDir(outDir: string): string {
  const resolvedOutDir = resolveOutDir(outDir);
  if (!isInsideProtocolRoot(resolvedOutDir)) {
    throw new Error(`outDir must be inside ${PROTOCOL_PACKAGE_ROOT}`);
  }

  return resolvedOutDir;
}

function resolveOutDir(outDir: string): string {
  if (isInsideProtocolRoot(resolve(outDir))) {
    return resolve(outDir);
  }

  return resolve(PROTOCOL_PACKAGE_ROOT, outDir);
}

function isInsideProtocolRoot(targetPath: string): boolean {
  const relativePath = relative(PROTOCOL_PACKAGE_ROOT, targetPath);
  return (
    relativePath.length === 0 ||
    (!relativePath.startsWith("..") && !relativePath.includes(`${sep}..${sep}`))
  );
}

function hasHeaderAndBody(
  value: object,
): value is { body: unknown; header: unknown } {
  return "header" in value && "body" in value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function findProtocolPackageRoot(): string {
  const currentDirectory = dirname(fileURLToPath(import.meta.url));
  const packageRoot = resolve(currentDirectory, "../..");
  return packageRoot;
}

function toLowerCamelCase(value: string): string {
  const words = splitWords(value);
  if (words.length === 0) {
    return "generatedEvent";
  }

  return words
    .map((word, index) => {
      const normalized = word.toLowerCase();
      return index === 0
        ? normalized
        : normalized.charAt(0).toUpperCase() + normalized.slice(1);
    })
    .join("");
}

function toPascalCase(value: string): string {
  const words = splitWords(value);
  if (words.length === 0) {
    return "GeneratedEvent";
  }

  return words
    .map((word) => {
      const normalized = word.toLowerCase();
      return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    })
    .join("");
}

function splitWords(value: string): string[] {
  const withWordBoundaries = value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim();

  return withWordBoundaries.length === 0
    ? []
    : withWordBoundaries.split(/\s+/).filter(Boolean);
}

export const schemaGenInternals = {
  createNodeSignature,
  inferNode,
  mergeNodes,
  renderSchemaExpression,
  toLowerCamelCase,
  toPascalCase,
};
