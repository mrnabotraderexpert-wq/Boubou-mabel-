/** Contrats de données BOUBOU MABEL. Indépendants du fournisseur pour préparer l'intégration. */

export type SupportedMessageRole = "user" | "assistant";
export type MemoryCategory = "preference" | "project" | "goal" | "context" | "other";

export interface UserProfile {
  id: string;
  displayName: string | null;
  preferredLanguage: string;
  timezone: string | null;
  memoryEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationRecord {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  userId: string;
  role: SupportedMessageRole;
  content: string;
  createdAt: string;
  metadata: Record<string, unknown>;
}

export interface MemoryRecord {
  id: string;
  userId: string;
  category: MemoryCategory;
  content: string;
  source: string;
  importance: 1 | 2 | 3 | 4 | 5;
  confidence: number;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Interface à implémenter lors de la connexion réelle à Supabase. */
export interface BoubouMabelDataRepository {
  listConversations(userId: string): Promise<ConversationRecord[]>;
  createConversation(userId: string, title?: string): Promise<ConversationRecord>;
  listMessages(userId: string, conversationId: string): Promise<MessageRecord[]>;
  appendUserMessage(userId: string, conversationId: string, content: string): Promise<MessageRecord>;
  appendAssistantMessage(userId: string, conversationId: string, content: string): Promise<MessageRecord>;
  listMemories(userId: string): Promise<MemoryRecord[]>;
  saveMemory(userId: string, memory: Omit<MemoryRecord, "id" | "userId" | "createdAt" | "updatedAt">): Promise<MemoryRecord>;
  deleteMemory(userId: string, memoryId: string): Promise<void>;
}
