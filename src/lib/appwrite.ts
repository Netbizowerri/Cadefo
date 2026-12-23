import { Account, Client, Databases, Storage } from 'appwrite';

const endpoint = (import.meta.env.VITE_APPWRITE_ENDPOINT || '').trim();
const projectId = (import.meta.env.VITE_APPWRITE_PROJECT_ID || '').trim();
export const appwriteDatabaseId = (
  import.meta.env.VITE_APPWRITE_DATABASE_ID || 'cadefo_db'
).trim();

export const appwriteClientConfigured = Boolean(endpoint && projectId);

const client = new Client();
if (appwriteClientConfigured) {
  client.setEndpoint(endpoint).setProject(projectId);
}

export const appwriteAccount = appwriteClientConfigured ? new Account(client) : null;
export const appwriteDatabases = appwriteClientConfigured ? new Databases(client) : null;
export const appwriteStorage = appwriteClientConfigured ? new Storage(client) : null;
export { client as appwriteClient };
