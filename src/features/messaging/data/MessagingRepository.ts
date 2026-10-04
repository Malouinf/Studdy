import type {
  Capabilities,
  Conversation,
  MessagePage,
  SendInput,
} from "../types";
export interface MessagingRepository {
  capabilities: Capabilities;
  listConversations(): Conversation[];
  page(
    conversationId: string,
    cursor?: string | null,
    limit?: number,
  ): MessagePage;
  send(conversationId: string, input: SendInput): Promise<void>;
  react(
    conversationId: string,
    messageId: string,
    emoji: string,
  ): Promise<void>;
  remove(
    conversationId: string,
    messageId: string,
    everyone: boolean,
  ): Promise<void>;
  markRead(conversationId: string): Promise<void>;
}
