import { Client } from "@elastic/elasticsearch";
import { QueryDslQueryContainer } from "@elastic/elasticsearch/lib/api/types";
import { SourceSnippet } from "@/lib/agent/types";
import { SearchTravelDocsInput } from "@/lib/agent/tools";

type TravelDocCategory = SourceSnippet["category"];

interface TravelDoc {
  title?: string;
  body?: string;
  city?: string;
  country?: string;
  category?: TravelDocCategory;
  tags?: string[];
  source_url?: string;
  source_name?: string;
  updated_at?: string;
  reliability?: "official" | "trusted" | "curated" | "synthetic";
}

let client: Client | null = null;

export function isElasticConfigured() {
  return Boolean(process.env.ELASTIC_ENDPOINT && process.env.ELASTIC_API_KEY);
}

function getElasticClient() {
  if (!isElasticConfigured()) {
    return null;
  }

  if (!client) {
    client = new Client({
      node: process.env.ELASTIC_ENDPOINT,
      auth: {
        apiKey: process.env.ELASTIC_API_KEY ?? "",
      },
    });
  }

  return client;
}

function toSourceSnippet(doc: TravelDoc): SourceSnippet {
  const sourceName = doc.source_name ? `${doc.source_name}: ` : "";
  const reliability = doc.reliability ? ` (${doc.reliability})` : "";

  return {
    title: doc.title || "Untitled travel document",
    sourceUrl: doc.source_url || "#",
    category: doc.category || "fan_info",
    snippet: doc.body?.slice(0, 320) || "No snippet available.",
    reasonUsed: `${sourceName}Matched the trip query and city/category filters${reliability}.`,
  };
}

export async function searchTravelDocsFromElastic(
  input: SearchTravelDocsInput
): Promise<SourceSnippet[]> {
  const elastic = getElasticClient();
  const index = process.env.ELASTIC_INDEX || "greenroute_travel_docs";

  if (!elastic) {
    return [];
  }

  const filters: QueryDslQueryContainer[] = [];
  if (input.city) {
    filters.push({ term: { "city.keyword": input.city } });
  }
  if (input.category) {
    filters.push({ term: { "category.keyword": input.category } });
  }

  try {
    const response = await elastic.search<TravelDoc>({
      index,
      size: input.topK ?? 5,
      query: {
        bool: {
          must: [
            {
              multi_match: {
                query: input.query,
                fields: ["title^3", "body", "city^2", "category", "tags^2"],
                fuzziness: "AUTO",
              },
            },
          ],
          filter: filters,
        },
      },
    });

    return response.hits.hits
      .map((hit) => hit._source)
      .filter((doc): doc is TravelDoc => Boolean(doc))
      .map(toSourceSnippet);
  } catch (error) {
    console.warn("[GreenRoute] Elastic search unavailable:", error);
    return [];
  }
}
