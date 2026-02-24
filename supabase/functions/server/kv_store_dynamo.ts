import { 
  DynamoDBClient, 
  PutItemCommand, 
  GetItemCommand, 
  DeleteItemCommand, 
  ScanCommand, 
  QueryCommand,
  BatchGetItemCommand, 
  BatchWriteItemCommand 
} from "npm:@aws-sdk/client-dynamodb";
import { marshall, unmarshall } from "npm:@aws-sdk/util-dynamodb";

// Fix for AWS SDK trying to access HOME directory in Edge Runtime
// We rely on explicit credentials and configuration now, so we remove the Deno.env.set hack
// which is not supported in the Edge Runtime.

let dbClient: DynamoDBClient | null = null;

function getClient() {
  if (dbClient) return dbClient;

  const region = Deno.env.get("AWS_REGION") ?? "us-east-1";
  const accessKeyId = Deno.env.get("AWS_ACCESS_KEY_ID");
  const secretAccessKey = Deno.env.get("AWS_SECRET_ACCESS_KEY");

  // Prevent initialization without credentials to avoid fs.readFile errors in non-Node environments
  if (!accessKeyId || !secretAccessKey) {
    throw new Error("Missing AWS credentials. Please set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.");
  }

  dbClient = new DynamoDBClient({
    region,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
    // Explicitly disabling file-system based credential loading defaults
    defaultsMode: 'mobile', 
  });

  return dbClient;
}

const TABLE_NAME = Deno.env.get("DYNAMODB_TABLE") ?? "GrowthStudentData";
// The table uses a PK/SK schema (PK=Partition Key, SK=Sort Key).
// We use a fixed Partition Key for all KV store items to allow querying by prefix using the Sort Key.
const KV_PARTITION_ID = "KV_STORE";
const PK_ATTR = "PK";
const SK_ATTR = "SK";

// Set stores a key-value pair in the database.
export const set = async (key: string, value: any): Promise<void> => {
  const command = new PutItemCommand({
    TableName: TABLE_NAME,
    Item: marshall({
      [PK_ATTR]: KV_PARTITION_ID,
      [SK_ATTR]: key,
      Value: value,
      UpdatedAt: new Date().toISOString()
    }),
  });
  await getClient().send(command);
};

// Get retrieves a key-value pair from the database.
export const get = async (key: string): Promise<any> => {
  const command = new GetItemCommand({
    TableName: TABLE_NAME,
    Key: marshall({
      [PK_ATTR]: KV_PARTITION_ID,
      [SK_ATTR]: key,
    }),
  });
  const response = await getClient().send(command);
  if (!response.Item) return undefined;
  return unmarshall(response.Item).Value;
};

// Delete deletes a key-value pair from the database.
export const del = async (key: string): Promise<void> => {
  const command = new DeleteItemCommand({
    TableName: TABLE_NAME,
    Key: marshall({
      [PK_ATTR]: KV_PARTITION_ID,
      [SK_ATTR]: key,
    }),
  });
  await getClient().send(command);
};

// Sets multiple key-value pairs in the database.
export const mset = async (keys: string[], values: any[]): Promise<void> => {
  // DynamoDB BatchWriteItem is limited to 25 items. We need to chunk.
  const chunks = [];
  const chunkSize = 25;
  
  for (let i = 0; i < keys.length; i += chunkSize) {
    const chunkKeys = keys.slice(i, i + chunkSize);
    const chunkValues = values.slice(i, i + chunkSize);
    
    const putRequests = chunkKeys.map((key, idx) => ({
      PutRequest: {
        Item: marshall({
          [PK_ATTR]: KV_PARTITION_ID,
          [SK_ATTR]: key,
          Value: chunkValues[idx],
          UpdatedAt: new Date().toISOString()
        })
      }
    }));
    
    chunks.push(putRequests);
  }

  const client = getClient();
  for (const chunk of chunks) {
    const command = new BatchWriteItemCommand({
      RequestItems: {
        [TABLE_NAME]: chunk
      }
    });
    await client.send(command);
  }
};

// Gets multiple key-value pairs from the database.
export const mget = async (keys: string[]): Promise<any[]> => {
  if (keys.length === 0) return [];

  // DynamoDB BatchGetItem is limited to 100 items (or 16MB).
  const chunks = [];
  const chunkSize = 100;

  for (let i = 0; i < keys.length; i += chunkSize) {
    chunks.push(keys.slice(i, i + chunkSize));
  }

  let results: Record<string, any> = {};
  const client = getClient();

  for (const chunk of chunks) {
    const keysToGet = chunk.map(key => marshall({
      [PK_ATTR]: KV_PARTITION_ID,
      [SK_ATTR]: key
    }));

    const command = new BatchGetItemCommand({
      RequestItems: {
        [TABLE_NAME]: {
          Keys: keysToGet
        }
      }
    });

    const response = await client.send(command);
    if (response.Responses && response.Responses[TABLE_NAME]) {
      for (const item of response.Responses[TABLE_NAME]) {
        const unmarshalled = unmarshall(item);
        // The key is in the SK attribute
        const key = unmarshalled[SK_ATTR];
        results[key] = unmarshalled.Value;
      }
    }
  }

  // Return in order
  return keys.map(key => results[key]);
};

// Deletes multiple key-value pairs from the database.
export const mdel = async (keys: string[]): Promise<void> => {
  const chunks = [];
  const chunkSize = 25;
  
  for (let i = 0; i < keys.length; i += chunkSize) {
    chunks.push(keys.slice(i, i + chunkSize));
  }

  const client = getClient();
  for (const chunk of chunks) {
    const deleteRequests = chunk.map(key => ({
      DeleteRequest: {
        Key: marshall({
          [PK_ATTR]: KV_PARTITION_ID,
          [SK_ATTR]: key,
        })
      }
    }));

    const command = new BatchWriteItemCommand({
      RequestItems: {
        [TABLE_NAME]: deleteRequests
      }
    });
    await client.send(command);
  }
};

// Search for key-value pairs by prefix.
export const getByPrefix = async (prefix: string): Promise<any[]> => {
  // Using Query with begins_with on the Sort Key (SK) matches the prefix efficiently
  // This is much better than Scan used previously.
  const command = new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: "#pk = :pk AND begins_with(#sk, :prefix)",
    ExpressionAttributeNames: {
      "#pk": PK_ATTR,
      "#sk": SK_ATTR
    },
    ExpressionAttributeValues: marshall({
      ":pk": KV_PARTITION_ID,
      ":prefix": prefix
    })
  });

  const response = await getClient().send(command);
  return response.Items?.map(item => unmarshall(item).Value) ?? [];
};