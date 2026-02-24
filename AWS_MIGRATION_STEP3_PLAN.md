# AWS Migration Step 3: Database & Auth (Plan)

## 🎯 Objective
Migrate the core application data and authentication from Supabase to AWS Native Services:
- **Auth**: Supabase Auth -> AWS Cognito
- **Database**: Supabase KV Store (Postgres) -> Amazon DynamoDB

## ⚠️ Critical Impact Warning
This step involves **updating every single file in your frontend** and backend.
- Users will need to reset passwords (unless we migrate hashes, which is complex).
- The application will be in a "maintenance mode" during the switch.

## 📋 Migration Phases

### Phase 1: Infrastructure Deployment (Action Required)
We need to provision the AWS resources. I have generated a SAM template for this.

**Action**: Run `sam deploy --guided` in the `aws_step3_db_auth` directory.

Resources to be created:
1.  **Cognito User Pool**: For user management (Sign up, Sign in).
2.  **Cognito User Pool Client**: For the frontend application.
3.  **DynamoDB Table (`GrowthStudentData`)**: Replaces the KV store.
    - Partition Key: `PK` (string)
    - Sort Key: `SK` (string)
    - *Design: Single Table Design (matches our KV pattern)*

### Phase 2: Backend Adaptation
Update the Supabase Edge Functions (`/supabase/functions/server/`) to:
1.  Verify Cognito JWTs instead of Supabase Tokens.
2.  Use `DynamoDBClient` instead of the local `kv_store.tsx`.

### Phase 3: Frontend Migration
Update the React App (`/src/app/`):
1.  Install `aws-amplify` libraries.
2.  Replace `supabase.auth` calls with `Amplify.Auth`.
3.  Update "Deepsy" references in UI to "AI Assistant" (Strict Requirement).

### Phase 4: Data Migration
Write a script to:
1.  Export data from Supabase KV.
2.  Import data into DynamoDB.

## 🛑 Naming Convention Requirement
**Strict Rule**: The User Interface must **ALWAYS** refer to the AI as "**AI Assistant**".
- ❌ Never use "Deepsy" in visible text, labels, or buttons.
- ✅ Internal API routes (e.g., `/deepsy/assess-me`) can remain if necessary, but UI must be sanitized.

---

## 🚀 How to Apply Step 3 NOW

1.  **Review the generated files** in `/aws_step3_db_auth/`.
2.  **Deploy the stack** using AWS SAM.
3.  **Provide the outputs** (UserPoolId, ClientId, TableName) to me.
4.  **I will then rewrite the backend code.**
