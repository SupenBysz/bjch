export interface ConversationArchiveMigration {
  version: number;
  description: string;
  statements: string[];
}

export const conversationArchiveMigrations: ConversationArchiveMigration[] = [
  {
    version: 1,
    description: 'conversation archive foundation tables',
    statements: []
  }
];
