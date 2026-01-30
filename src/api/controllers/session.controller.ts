import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Sse,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { from, map, type Observable } from 'rxjs';
import type { SessionService } from '../../application/session/session.service.js';
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import type { SessionRepository } from '../../domain/session/session.repository.js';
import { SessionId } from '../../domain/session/value-objects/session-id.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import { TASK_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import {
  SESSION_REPOSITORY,
  SESSION_SERVICE,
} from '../../infrastructure/session/session.constants.js';
import {
  type SendMessageRequestDto,
  SendMessageResponseDto,
  SessionMessageDto,
  SessionResponseDto,
} from '../dto/session.dto.js';
import {
  sessionMessageToDto,
  sessionToResponseDto,
} from '../mappers/session.mapper.js';

@ApiTags('sessions')
@Controller('sessions')
export class SessionController {
  constructor(
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepository,
    @Inject(SESSION_SERVICE)
    private readonly sessionService: SessionService,
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all sessions',
    description: 'Retrieve all sessions, optionally filtered by identity',
  })
  @ApiQuery({
    name: 'identityId',
    required: false,
    description: 'Filter sessions by identity ID (via tasks)',
  })
  @ApiOkResponse({
    description: 'List of sessions',
    type: [SessionResponseDto],
  })
  async findAll(
    @Query('identityId') identityId?: string,
  ): Promise<SessionResponseDto[]> {
    if (identityId) {
      // Find sessions via tasks for the identity
      const idResult = IdentityId.create(identityId);
      if (!idResult.ok) {
        throw new HttpException(idResult.error.message, HttpStatus.BAD_REQUEST);
      }

      const tasks = await this.taskRepository.findByIdentityId(idResult.value);
      const sessionIds = tasks
        .filter(
          (
            task,
          ): task is typeof task & {
            sessionRef: NonNullable<typeof task.sessionRef>;
          } => task.sessionRef !== undefined,
        )
        .map((task) => task.sessionRef);

      const sessions = await Promise.all(
        sessionIds.map((id) => this.sessionRepository.findById(id)),
      );

      return sessions
        .filter((session) => session !== null)
        .map(sessionToResponseDto);
    }

    const sessions = await this.sessionRepository.findAll();
    return sessions.map(sessionToResponseDto);
  }

  @Get('active')
  @ApiOperation({
    summary: 'List active sessions',
    description: 'Retrieve all currently active (running or pending) sessions',
  })
  @ApiOkResponse({
    description: 'List of active sessions',
    type: [SessionResponseDto],
  })
  async findActive(): Promise<SessionResponseDto[]> {
    const sessions = await this.sessionRepository.findAllActive();
    return sessions.map(sessionToResponseDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a session by ID',
    description: 'Retrieve a specific session by its unique identifier',
  })
  @ApiOkResponse({ description: 'The session', type: SessionResponseDto })
  @ApiNotFoundResponse({ description: 'Session not found' })
  async findById(@Param('id') id: string): Promise<SessionResponseDto> {
    const sessionId = SessionId.fromString(id);
    const session = await this.sessionService.getSession(sessionId);

    if (!session) {
      throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
    }

    return sessionToResponseDto(session);
  }

  @Post(':id/stop')
  @ApiOperation({
    summary: 'Stop a session',
    description: 'Stop a running session',
  })
  @ApiOkResponse({
    description: 'Session stopped successfully',
    type: SessionResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Session not found' })
  @ApiBadRequestResponse({ description: 'Session is not running' })
  async stop(@Param('id') id: string): Promise<SessionResponseDto> {
    const sessionId = SessionId.fromString(id);
    const session = await this.sessionService.getSession(sessionId);

    if (!session) {
      throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
    }

    if (!session.isActive) {
      throw new HttpException('Session is not active', HttpStatus.BAD_REQUEST);
    }

    await this.sessionService.stopSession(sessionId);

    // Get updated session
    const updatedSession = await this.sessionService.getSession(sessionId);
    if (!updatedSession) {
      throw new HttpException(
        'Session not found after stop',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return sessionToResponseDto(updatedSession);
  }

  @Post(':id/message')
  @ApiOperation({
    summary: 'Send a message to a session',
    description: 'Send a message to an active session',
  })
  @ApiOkResponse({
    description: 'Message sent result',
    type: SendMessageResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Session not found' })
  @ApiBadRequestResponse({ description: 'Session is not active' })
  async sendMessage(
    @Param('id') id: string,
    @Body() dto: SendMessageRequestDto,
  ): Promise<SendMessageResponseDto> {
    const sessionId = SessionId.fromString(id);
    const session = await this.sessionService.getSession(sessionId);

    if (!session) {
      throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
    }

    const result = await this.sessionService.sendMessage(
      sessionId,
      dto.message,
    );
    return result;
  }

  @Sse(':id/messages')
  @ApiOperation({
    summary: 'Stream session messages',
    description: 'Get a Server-Sent Events stream of messages from the session',
  })
  @ApiProduces('text/event-stream')
  @ApiOkResponse({
    description: 'Stream of messages',
    type: SessionMessageDto,
  })
  @ApiNotFoundResponse({ description: 'Session not found' })
  streamMessages(
    @Param('id') id: string,
  ): Observable<{ data: SessionMessageDto }> {
    const sessionId = SessionId.fromString(id);

    async function* generateMessages(
      sessionService: SessionService,
    ): AsyncGenerator<SessionMessageDto> {
      for await (const message of sessionService.streamMessages(sessionId)) {
        yield sessionMessageToDto(message);
      }
    }

    return from(generateMessages(this.sessionService)).pipe(
      map((data) => ({ data })),
    );
  }

  @Get(':id/history')
  @ApiOperation({
    summary: 'Get session conversation history',
    description:
      'Retrieve stored messages from a session (only user messages and results)',
  })
  @ApiOkResponse({
    description: 'List of messages',
    type: [SessionMessageDto],
  })
  @ApiNotFoundResponse({ description: 'Session not found' })
  async getHistory(@Param('id') id: string): Promise<SessionMessageDto[]> {
    const sessionId = SessionId.fromString(id);
    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      throw new HttpException('Session not found', HttpStatus.NOT_FOUND);
    }

    // Filter out system and assistant messages
    return session.messages
      .filter((msg) => msg.type !== 'system' && msg.type !== 'assistant')
      .map((msg) => ({
        type: msg.type,
        content: msg.content,
        uuid: msg.uuid,
        sessionId: id,
      }));
  }
}
