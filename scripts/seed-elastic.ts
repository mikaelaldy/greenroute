import * as fs from "fs";
import * as path from "path";
import { Client } from "@elastic/elasticsearch";

interface TravelDoc {
  id: string;
  title: string;
  body: string;
  city: string;
  country: string;
  category: string;
  tags: string[];
  source_url: string;
  source_name: string;
  updated_at: string;
  reliability: string;
}

function loadLocalEnv() {
  for (const envFile of [".env.local", ".env"]) {
    const envPath = path.join(process.cwd(), envFile);
    if (!fs.existsSync(envPath)) continue;

    const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;

      const equalsIndex = trimmed.indexOf("=");
      if (equalsIndex === -1) continue;

      const key = trimmed.slice(0, equalsIndex).trim();
      const rawValue = trimmed.slice(equalsIndex + 1).trim();
      if (!key || process.env[key] !== undefined) continue;

      process.env[key] = rawValue.replace(/^["']|["']$/g, "");
    }
  }
}

async function run() {
  loadLocalEnv();

  const endpoint = process.env.ELASTIC_ENDPOINT;
  const apiKey = process.env.ELASTIC_API_KEY;
  const index = process.env.ELASTIC_INDEX || "greenroute_travel_docs";

  if (!endpoint || !apiKey) {
    console.warn(
      "[GreenRoute] Elasticsearch is not configured (missing ELASTIC_ENDPOINT or ELASTIC_API_KEY)."
    );
    console.warn("[GreenRoute] Skipping Elasticsearch index seeding.");
    process.exit(0);
  }

  const docsPath = path.join(__dirname, "data", "travel-docs.json");
  if (!fs.existsSync(docsPath)) {
    console.error(`[GreenRoute] travel-docs.json not found at ${docsPath}`);
    console.error("[GreenRoute] Please run 'pnpm generate-docs' first.");
    process.exit(1);
  }

  console.log(`[GreenRoute] Reading documents from ${docsPath}...`);
  const docsRaw = fs.readFileSync(docsPath, "utf-8");
  const docs = JSON.parse(docsRaw) as TravelDoc[];
  console.log(`[GreenRoute] Loaded ${docs.length} documents.`);

  console.log(`[GreenRoute] Connecting to Elasticsearch at ${endpoint}...`);
  const client = new Client({
    node: endpoint,
    auth: { apiKey },
  });

  try {
    // 1. Check if index exists
    console.log(`[GreenRoute] Checking if index '${index}' exists...`);
    const exists = await client.indices.exists({ index });

    if (exists) {
      console.log(`[GreenRoute] Index '${index}' already exists.`);
    } else {
      console.log(`[GreenRoute] Index '${index}' does not exist. Creating with mappings...`);
      await client.indices.create({
        index,
        mappings: {
          properties: {
            id: { type: "keyword" },
            title: { type: "text" },
            body: { type: "text" },
            city: { type: "keyword" },
            country: { type: "keyword" },
            category: { type: "keyword" },
            tags: { type: "keyword" },
            source_url: { type: "keyword" },
            source_name: { type: "text" },
            updated_at: { type: "date" },
            reliability: { type: "keyword" },
          },
        },
      });
      console.log(`[GreenRoute] Index '${index}' created.`);
    }

    // 2. Bulk index documents
    console.log(`[GreenRoute] Seeding ${docs.length} documents...`);
    const operations = docs.flatMap((doc) => [
      { index: { _index: index, _id: doc.id } },
      doc,
    ]);

    const bulkResponse = await client.bulk({ refresh: true, operations });

    if (bulkResponse.errors) {
      console.error("[GreenRoute] Bulk index operations encountered errors:");
      const erroredDocuments: Array<{
        status?: number;
        error: unknown;
        operation: unknown;
        document: unknown;
      }> = [];
      bulkResponse.items.forEach((action, i) => {
        const operation = Object.keys(action)[0] as "index" | "create" | "update" | "delete";
        const item = action[operation];
        if (item && item.error) {
          erroredDocuments.push({
            status: item.status,
            error: item.error,
            operation: operations[i * 2],
            document: operations[i * 2 + 1],
          });
        }
      });
      console.error(JSON.stringify(erroredDocuments.slice(0, 5), null, 2));
      process.exit(1);
    }

    console.log(`[GreenRoute] Seeding completed. Indexed ${docs.length} documents.`);

    // 3. Verification search query
    const searchQuery = "Seattle stadium transit";
    console.log(`[GreenRoute] Running verification search for: "${searchQuery}"...`);
    const searchResponse = await client.search<TravelDoc>({
      index,
      size: 3,
      query: {
        multi_match: {
          query: searchQuery,
          fields: ["title", "body", "tags"],
        },
      },
    });

    const hits = searchResponse.hits.hits;
    console.log(`[GreenRoute] Search returned ${hits.length} hits.`);
    hits.forEach((hit, idx) => {
      const source = hit._source;
      console.log(
        `  ${idx + 1}. [Score: ${hit._score}] Title: ${source?.title} (City: ${source?.city})`
      );
    });

    console.log("[GreenRoute] Seeding verification completed successfully.");
  } catch (error) {
    console.error("[GreenRoute] Error occurred during Elasticsearch seeding:", error);
    process.exit(1);
  }
}

run();
