export interface SessionMessageDto {
  type: string;
  content: string;
  uuid: string;
  timestamp: string;
}

export interface SessionDto {
  id: string;
  workingDirectory: string;
  sdkSessionId: string | null;
  status: string;
  errorMessage: string | null;
  model: string;
  messages: SessionMessageDto[];
  createdAt: string;
  updatedAt: string;
}
