import { CATEGORIES, CATEGORY_MAP } from "../registry/categories";
import { AI_STUDIO_TOOLS, TOOLS } from "../registry/tools";
import type { AiToolMetadata, CategoryMetadata, ToolMetadata } from "../types/tool";

export type SearchResultKind = "tool" | "ai-tool" | "category";

export interface SearchHit {
  kind: SearchResultKind;
  id: string;
  slug: string;
  title: string;
  description: string;
  route: string;
  categoryName: string;
  accent: CategoryMetadata["accent"];
  iconName: string;
  processingLabel: string;
  score: number;
  tool?: ToolMetadata;
  aiTool?: AiToolMetadata;
  category?: CategoryMetadata;
}

export interface SearchAdapter {
  search(query: string, limit?: number): SearchHit[];
}

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9\s]+/g, " ").replace(/\s+/g, " ").trim();
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

function tokenMatchScore(queryToken: string, haystackTokens: string[]): number {
  if (!queryToken) return 0;
  let best = 0;
  for (const h of haystackTokens) {
    if (h === queryToken) return 18;
    if (h.startsWith(queryToken)) best = Math.max(best, 13);
    else if (queryToken.length >= 3 && h.includes(queryToken)) best = Math.max(best, 8);
    else if (queryToken.length >= 4 && editDistance(queryToken, h) <= 1) best = Math.max(best, 10);
    else if (queryToken.length >= 6 && editDistance(queryToken, h) <= 2) best = Math.max(best, 6);
  }
  return best;
}

const STOP_WORDS = new Set([
  "a", "an", "the", "to", "for", "of", "in", "on", "with", "my", "this", "that", "how", "do", "i", "can", "into",
]);

export class LocalSearchAdapter implements SearchAdapter {
  search(rawQuery: string, limit = 14): SearchHit[] {
    const q = normalize(rawQuery);
    if (!q) return [];

    const rawTokens = q.split(" ").filter(Boolean);
    const meaningfulTokens = rawTokens.filter((t) => !STOP_WORDS.has(t));
    const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;

    const hits: SearchHit[] = [];

    for (const tool of TOOLS) {
      const cat = CATEGORY_MAP[tool.category];
      const nameNorm = normalize(tool.name);
      const descNorm = normalize(tool.description);
      const naturalJoined = tool.naturalQueries.map(normalize);
      const synonymsJoined = tool.synonyms.map(normalize);

      let score = 0;

      if (nameNorm === q) score += 120;
      else if (nameNorm.startsWith(q)) score += 85;
      else if (nameNorm.includes(q)) score += 60;

      for (const nq of naturalJoined) {
        if (nq === q) score += 110;
        else if (nq.includes(q) || q.includes(nq)) score += 70;
      }

      for (const syn of synonymsJoined) {
        if (syn === q) score += 95;
        else if (syn.includes(q) || q.includes(syn)) score += 55;
      }

      const nameTokens = nameNorm.split(" ");
      const keywordTokens = [
        ...tool.keywords.flatMap((k) => normalize(k).split(" ")),
        ...tool.synonyms.flatMap((s) => normalize(s).split(" ")),
        ...tool.naturalQueries.flatMap((n) => normalize(n).split(" ")),
        ...normalize(cat.name).split(" "),
      ];
      const descTokens = descNorm.split(" ");

      let matchedTokenCount = 0;
      for (const t of tokens) {
        const nameScore = tokenMatchScore(t, nameTokens) * 1.6;
        const kwScore = tokenMatchScore(t, keywordTokens) * 1.2;
        const descScore = tokenMatchScore(t, descTokens) * 0.7;
        const best = Math.max(nameScore, kwScore, descScore);
        if (best > 0) {
          matchedTokenCount++;
          score += best;
        }
      }

      if (tokens.length > 1 && matchedTokenCount === tokens.length) {
        score += 32;
      }

      if (score >= 12) {
        hits.push({
          kind: "tool",
          id: tool.id,
          slug: tool.slug,
          title: tool.name,
          description: tool.description,
          route: `/tools/${tool.slug}`,
          categoryName: cat.name,
          accent: cat.accent,
          iconName: tool.iconName,
          processingLabel: tool.processingMode === "local" ? "Runs locally" : "Server assisted",
          score,
          tool,
        });
      }
    }

    for (const aiTool of AI_STUDIO_TOOLS) {
      const nameNorm = normalize(aiTool.name);
      const descNorm = normalize(aiTool.description);
      const kwTokens = [
        ...aiTool.keywords.flatMap((k) => normalize(k).split(" ")),
        "ai",
        "studio",
      ];
      let score = 0;
      if (nameNorm === q) score += 115;
      else if (nameNorm.startsWith(q)) score += 80;
      else if (nameNorm.includes(q)) score += 55;

      const nameTokens = nameNorm.split(" ");
      const descTokens = descNorm.split(" ");
      let matched = 0;
      for (const t of tokens) {
        const best = Math.max(
          tokenMatchScore(t, nameTokens) * 1.5,
          tokenMatchScore(t, kwTokens) * 1.15,
          tokenMatchScore(t, descTokens) * 0.65
        );
        if (best > 0) {
          matched++;
          score += best;
        }
      }
      if (tokens.length > 1 && matched === tokens.length) score += 28;

      if (score >= 12) {
        hits.push({
          kind: "ai-tool",
          id: aiTool.id,
          slug: aiTool.slug,
          title: aiTool.name,
          description: aiTool.description,
          route: `/ai-studio/${aiTool.slug}`,
          categoryName: "AI Studio",
          accent: aiTool.accent,
          iconName: aiTool.iconName,
          processingLabel: "Server AI",
          score,
          aiTool,
        });
      }
    }

    for (const cat of CATEGORIES) {
      const nameNorm = normalize(cat.name);
      let score = 0;
      if (nameNorm === q) score += 75;
      else if (nameNorm.includes(q)) score += 42;
      const nameTokens = nameNorm.split(" ");
      for (const t of tokens) {
        score += tokenMatchScore(t, nameTokens);
      }
      if (score >= 16) {
        hits.push({
          kind: "category",
          id: cat.id,
          slug: cat.slug,
          title: cat.name,
          description: cat.description,
          route: cat.slug === "ai-studio" ? "/ai-studio" : `/categories/${cat.slug}`,
          categoryName: "Category",
          accent: cat.accent,
          iconName: cat.iconName,
          processingLabel: "Collection",
          score,
          category: cat,
        });
      }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}

export const searchEngine: SearchAdapter = new LocalSearchAdapter();

export const SUGGESTED_SEARCHES: Array<{ label: string; query: string }> = [
  { label: "Make PDF smaller", query: "Make PDF smaller" },
  { label: "Change image dimensions", query: "Change image dimensions" },
  { label: "Clean this JSON", query: "Clean this JSON" },
  { label: "Calculate monthly loan payments", query: "Calculate monthly loan payments" },
  { label: "Create a QR code", query: "QR Generator" },
];