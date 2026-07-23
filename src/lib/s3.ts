import "server-only";

import { S3Client } from "@aws-sdk/client-s3";
import { serverEnv } from "@/env/server";

export const s3 = new S3Client({
  region: serverEnv.S3_REGION,
  endpoint: serverEnv.S3_ENDPOINT_URL_S3,
  credentials: {
    accessKeyId: serverEnv.S3_ACCESS_KEY_ID,
    secretAccessKey: serverEnv.S3_SECRET_ACCESS_KEY,
  },
});

export const S3_BUCKET = serverEnv.S3_BUCKET;
