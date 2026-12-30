import type { Json } from "@/types/models";

type Mark = { type: string };
type TextNode = { type: "text"; text: string; marks?: Mark[] };
type InlineNode = TextNode;
type BlockNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Array<BlockNode | InlineNode>;
};

function textNode(text: string, marks?: Mark[]): TextNode {
  return marks?.length ? { type: "text", text, marks } : { type: "text", text };
}

function parseInline(input: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|__[^_]+__|_[^_]+_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input))) {
    if (match.index > lastIndex) {
      nodes.push(textNode(input.slice(lastIndex, match.index)));
    }

    const token = match[0];
    if (token.startsWith("**") || token.startsWith("__")) {
      nodes.push(textNode(token.slice(2, -2), [{ type: "bold" }]));
    } else {
      nodes.push(textNode(token.slice(1, -1), [{ type: "italic" }]));
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    nodes.push(textNode(input.slice(lastIndex)));
  }

  return nodes.length ? nodes : [textNode("")];
}

function paragraph(text: string): BlockNode {
  return {
    type: "paragraph",
    content: text ? parseInline(text) : undefined,
  };
}

export function textToTiptap(text: string): Json {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const content = lines.map((line) => paragraph(line));

  return {
    type: "doc",
    content: content.length ? content : [{ type: "paragraph" }],
  } as Json;
}

export function markdownToTiptap(markdown: string): Json {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const content: BlockNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      content.push({
        type: "heading",
        attrs: { level: heading[1].length },
        content: parseInline(heading[2]),
      });
      index += 1;
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: BlockNode[] = [];
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index])) {
        items.push({
          type: "listItem",
          content: [paragraph(lines[index].replace(/^\s*[-*]\s+/, ""))],
        });
        index += 1;
      }
      content.push({ type: "bulletList", content: items });
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: BlockNode[] = [];
      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index])) {
        items.push({
          type: "listItem",
          content: [paragraph(lines[index].replace(/^\s*\d+\.\s+/, ""))],
        });
        index += 1;
      }
      content.push({ type: "orderedList", content: items });
      continue;
    }

    content.push(paragraph(line));
    index += 1;
  }

  return {
    type: "doc",
    content: content.length ? content : [{ type: "paragraph" }],
  } as Json;
}

export function importContentToTiptap(extension: ".txt" | ".md", content: string) {
  return extension === ".md" ? markdownToTiptap(content) : textToTiptap(content);
}
