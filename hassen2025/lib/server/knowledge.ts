import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import type { Locale } from "@/app/i18n/settings";
import { tokenize } from "@/lib/server/tokenize";
type KnowledgeSection = {
  id: string;
  title: string;
  text: string;
  textLower: string;
  locale: Locale | "multi";
};

let knowledgePromise: Promise<KnowledgeSection[]> | null = null;

async function loadKnowledgeBase(): Promise<KnowledgeSection[]> {
  if (knowledgePromise) {
    return knowledgePromise;
  }

  knowledgePromise = (async () => {
    const root = process.cwd();
    const docConfigs: {
      path: string[];
      extractor: (markdown: string) => KnowledgeSection[];
    }[] = [
      {
        path: ["docs", "products.md"],
        extractor: (markdown) => extractProductSections(markdown, "ja"),
      },
      {
        path: ["docs", "products.en.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^##\s+(.+)/,
            "product-en",
            "en",
          ),
      },
      {
        path: ["docs", "faq.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(markdown, /^###\s+(.+)/, "faq", "ja"),
      },
      {
        path: ["docs", "faq-en.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(markdown, /^##\s+(.+)/, "faq-en", "en"),
      },
      {
        path: ["docs", "faq.en.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(markdown, /^##\s+(.+)/, "faq-en", "en"),
      },
      {
        path: ["docs", "natural-japanese-improvements.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^##\s+(.+)/,
            "natural-ja",
            "ja",
          ),
      },
      {
        path: ["docs", "natural-japanese-improvements.en.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^##\s+(.+)/,
            "natural-en",
            "en",
          ),
      },
      {
        path: ["docs", "product-readings.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^###\s+(.+)/,
            "readings-ja",
            "ja",
          ),
      },
      {
        path: ["docs", "product-readings.en.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^##\s+(.+)/,
            "readings-en",
            "en",
          ),
      },
      {
        path: ["docs", "sake-knowledge.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^##\s+(.+)/,
            "knowledge-ja",
            "ja",
          ),
      },
      {
        path: ["docs", "sake-knowledge.en.md"],
        extractor: (markdown) =>
          extractSectionsWithRegex(
            markdown,
            /^##\s+(.+)/,
            "knowledge-en",
            "en",
          ),
      },
      {
        path: ["plan.md"],
        extractor: (markdown) => extractPlanSections(markdown, "ja"),
      },
    ];

    const contents = await Promise.all(
      docConfigs.map((config) => readMarkdownSafely(join(root, ...config.path))),
    );

    return contents.flatMap((content, index) => {
      if (!content) {
        return [];
      }
      return docConfigs[index].extractor(content);
    });
  })();

  return knowledgePromise;
}

function extractProductSections(
  markdown: string,
  locale: Locale,
): KnowledgeSection[] {
  return extractSectionsWithRegex(
    markdown,
    /^###\s+\*\*(.+?)\*\*/,
    "product",
    locale,
  );
}

function extractSectionsWithRegex(
  markdown: string,
  headingRegex: RegExp,
  prefix: string,
  locale: Locale | "multi",
): KnowledgeSection[] {
  if (!markdown) {
    return [];
  }

  const lines = markdown.split(/\r?\n/);
  const sections: KnowledgeSection[] = [];
  let currentTitle: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (!currentTitle) {
      return;
    }
    const text = buffer.join("\n").trim();
    if (!text) {
      return;
    }
    sections.push({
      id: `${prefix}:${sections.length}`,
      title: currentTitle,
      text,
      textLower: text.toLowerCase(),
      locale,
    });
  };

  for (const line of lines) {
    const headingMatch = line.match(headingRegex);
    if (headingMatch) {
      flush();
      currentTitle = headingMatch[1].trim();
      buffer = [];
      continue;
    }
    if (currentTitle) {
      buffer.push(line);
    }
  }

  flush();
  return sections;
}

function extractPlanSections(
  markdown: string,
  locale: Locale | "multi",
): KnowledgeSection[] {
  if (!markdown) {
    return [];
  }

  return extractSectionsWithRegex(
    markdown,
    /^##\s+(.+)/,
    "plan",
    locale,
  );
}

async function readMarkdownSafely(path: string): Promise<string> {
  try {
    const buffer = await readFile(path);
    return buffer.toString("utf-8");
  } catch (error) {
    console.warn("[knowledge] Failed to read markdown", path, error);
    return "";
  }
}

export async function findKnowledgeSnippets(
  query: string,
  limit = 2,
  locale?: Locale,
): Promise<string[]> {
  const normalizedQuery = query.toLowerCase().trim();
  if (!normalizedQuery) {
    return [];
  }

  const tokens = tokenize(normalizedQuery);

  const sections = await loadKnowledgeBase();
  const relevantSections = sections.filter((section) =>
    matchesLocale(section.locale, locale),
  );

  const scored = relevantSections
    .map((section) => {
      let score = 0;
      if (section.textLower.includes(normalizedQuery)) {
        score += 5;
      }
      for (const token of tokens) {
        if (section.textLower.includes(token)) {
          score += 2;
        }
      }
      return { score, section };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map(({ section }) => {
    const summary = summariseSection(section.text);
    return `${section.title}\n${summary}`.trim();
  });
}

function matchesLocale(
  sectionLocale: Locale | "multi",
  requested?: Locale,
): boolean {
  if (sectionLocale === "multi") {
    return true;
  }
  if (!requested) {
    return true;
  }
  if (sectionLocale === requested) {
    return true;
  }
  // Treat Japanese as the default for other non-English locales.
  if (sectionLocale === "ja" && requested !== "en") {
    return true;
  }
  return false;
}

function summariseSection(text: string): string {
  const bulletMatch = text
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .slice(0, 6);

  return bulletMatch.join("\n");
}
