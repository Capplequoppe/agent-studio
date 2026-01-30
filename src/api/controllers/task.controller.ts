import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type {
  TaskExecutionResult,
  TaskExecutorService,
} from '../../application/task/task-executor.service.js';
import type { Callback } from '../../domain/callback/callback.entity.js';
import { CallbackMergeStrategy } from '../../domain/callback/value-objects/callback-merge-strategy.js';
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { isOk } from '../../domain/shared/result.js';
import { Name } from '../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../domain/shared/value-objects/prompt-content.js';
import {
  type CreateTaskInput,
  createTask,
} from '../../domain/task/task.factory.js';
import type { TaskRepository } from '../../domain/task/task.repository.js';
import { TaskId } from '../../domain/task/value-objects/task-id.js';
import { TaskPriority } from '../../domain/task/value-objects/task-priority.js';
import { TaskResultFormat } from '../../domain/task/value-objects/task-result-format.js';
import { TASK_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import { TASK_EXECUTOR_SERVICE } from '../../infrastructure/task/task.constants.js';
import { isTaskExecutionError } from '../../infrastructure/task/task-executor.service.js';
import {
  type CreateTaskRequestDto,
  TaskExecutionResponseDto,
  TaskResponseDto,
  type UpdateTaskRequestDto,
} from '../dto/task.dto.js';
import { requestDtosToCallbacks } from '../mappers/callback.mapper.js';
import { taskToResponseDto } from '../mappers/task.mapper.js';

@ApiTags('tasks')
@Controller('tasks')
export class TaskController {
  constructor(
    @Inject(TASK_REPOSITORY)
    private readonly taskRepository: TaskRepository,
    @Inject(TASK_EXECUTOR_SERVICE)
    private readonly taskExecutorService: TaskExecutorService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all tasks',
    description:
      'Retrieve all tasks, optionally filtered by identity or status',
  })
  @ApiQuery({
    name: 'identityId',
    required: false,
    description: 'Filter by identity ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status',
    enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
  })
  @ApiOkResponse({
    description: 'List of tasks',
    type: [TaskResponseDto],
  })
  async findAll(
    @Query('identityId') identityId?: string,
    @Query('status') status?: string,
  ): Promise<TaskResponseDto[]> {
    let tasks: Awaited<ReturnType<typeof this.taskRepository.findAll>>;

    if (identityId && status) {
      const idResult = IdentityId.create(identityId);
      if (!idResult.ok) {
        throw new HttpException(idResult.error.message, HttpStatus.BAD_REQUEST);
      }
      tasks = await this.taskRepository.findByIdentityIdAndStatus(
        idResult.value,
        status as
          | 'pending'
          | 'in_progress'
          | 'completed'
          | 'failed'
          | 'cancelled',
      );
    } else if (identityId) {
      const idResult = IdentityId.create(identityId);
      if (!idResult.ok) {
        throw new HttpException(idResult.error.message, HttpStatus.BAD_REQUEST);
      }
      tasks = await this.taskRepository.findByIdentityId(idResult.value);
    } else if (status) {
      tasks = await this.taskRepository.findByStatus(
        status as
          | 'pending'
          | 'in_progress'
          | 'completed'
          | 'failed'
          | 'cancelled',
      );
    } else {
      tasks = await this.taskRepository.findAll();
    }

    return tasks.map(taskToResponseDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a task by ID',
    description: 'Retrieve a specific task by its unique identifier',
  })
  @ApiOkResponse({ description: 'The task', type: TaskResponseDto })
  @ApiNotFoundResponse({ description: 'Task not found' })
  async findById(@Param('id') id: string): Promise<TaskResponseDto> {
    const taskIdResult = TaskId.create(id);
    if (!taskIdResult.ok) {
      throw new HttpException(
        taskIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const task = await this.taskRepository.findById(taskIdResult.value);
    if (!task) {
      throw new HttpException('Task not found', HttpStatus.NOT_FOUND);
    }

    return taskToResponseDto(task);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new task',
    description: 'Create a new task in pending status',
  })
  @ApiCreatedResponse({
    description: 'Task created successfully',
    type: TaskResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input' })
  async create(@Body() dto: CreateTaskRequestDto): Promise<TaskResponseDto> {
    const identityRefResult = IdentityId.create(dto.identityRef);
    if (!identityRefResult.ok) {
      throw new HttpException(
        identityRefResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const input: CreateTaskInput = {
      title: dto.title,
      prompt: dto.prompt,
      identityRef: identityRefResult.value,
    };

    if (dto.priority !== undefined) {
      input.priority = dto.priority;
    }

    if (dto.resultFormat !== undefined) {
      input.resultFormat = dto.resultFormat;
    }

    if (dto.callbacks && dto.callbacks.length > 0) {
      const callbacksResult = requestDtosToCallbacks(dto.callbacks);
      if (!isOk(callbacksResult)) {
        throw new HttpException(
          callbacksResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      input.callbacks = callbacksResult.value;
    }

    if (dto.callbackMergeStrategy) {
      const mergeStrategyResult = CallbackMergeStrategy.create(
        dto.callbackMergeStrategy,
      );
      if (!isOk(mergeStrategyResult)) {
        throw new HttpException(
          mergeStrategyResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      input.callbackMergeStrategy = mergeStrategyResult.value;
    }

    const result = createTask(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.taskRepository.save(result.value);
    return taskToResponseDto(result.value);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update a task',
    description: 'Update a pending task. Only pending tasks can be updated.',
  })
  @ApiOkResponse({
    description: 'Task updated successfully',
    type: TaskResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Task not found' })
  @ApiBadRequestResponse({
    description: 'Task is not pending or invalid input',
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskRequestDto,
  ): Promise<TaskResponseDto> {
    const taskIdResult = TaskId.create(id);
    if (!taskIdResult.ok) {
      throw new HttpException(
        taskIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const existingTask = await this.taskRepository.findById(taskIdResult.value);
    if (!existingTask) {
      throw new HttpException('Task not found', HttpStatus.NOT_FOUND);
    }

    const updateProps: {
      title?: Name;
      prompt?: PromptContent;
      priority?: TaskPriority;
      resultFormat?: TaskResultFormat;
      callbacks?: Callback[];
      callbackMergeStrategy?: CallbackMergeStrategy;
    } = {};

    if (dto.title) {
      const titleResult = Name.create(dto.title, 'title');
      if (!titleResult.ok) {
        throw new HttpException(
          titleResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      updateProps.title = titleResult.value;
    }

    if (dto.prompt) {
      const promptResult = PromptContent.create(dto.prompt, 'prompt');
      if (!promptResult.ok) {
        throw new HttpException(
          promptResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      updateProps.prompt = promptResult.value;
    }

    if (dto.priority !== undefined) {
      const priorityResult = TaskPriority.create(dto.priority);
      if (!priorityResult.ok) {
        throw new HttpException(
          priorityResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      updateProps.priority = priorityResult.value;
    }

    if (dto.resultFormat !== undefined) {
      const resultFormatResult = TaskResultFormat.create(dto.resultFormat);
      if (!resultFormatResult.ok) {
        throw new HttpException(
          resultFormatResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      updateProps.resultFormat = resultFormatResult.value;
    }

    if (dto.callbacks !== undefined) {
      if (dto.callbacks.length > 0) {
        const callbacksResult = requestDtosToCallbacks(dto.callbacks);
        if (!isOk(callbacksResult)) {
          throw new HttpException(
            callbacksResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        updateProps.callbacks = callbacksResult.value;
      } else {
        updateProps.callbacks = [];
      }
    }

    if (dto.callbackMergeStrategy !== undefined) {
      const mergeStrategyResult = CallbackMergeStrategy.create(
        dto.callbackMergeStrategy,
      );
      if (!isOk(mergeStrategyResult)) {
        throw new HttpException(
          mergeStrategyResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      updateProps.callbackMergeStrategy = mergeStrategyResult.value;
    }

    const updateResult = existingTask.update(updateProps);
    if (!isOk(updateResult)) {
      throw new HttpException(
        updateResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.taskRepository.save(updateResult.value);
    return taskToResponseDto(updateResult.value);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a task',
    description: 'Delete a task and its associated session (cascade delete).',
  })
  @ApiNoContentResponse({ description: 'Task deleted successfully' })
  @ApiNotFoundResponse({ description: 'Task not found' })
  async delete(@Param('id') id: string): Promise<void> {
    const taskIdResult = TaskId.create(id);
    if (!taskIdResult.ok) {
      throw new HttpException(
        taskIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.taskExecutorService.deleteTask(
      taskIdResult.value,
    );

    if (result && isTaskExecutionError(result)) {
      const status =
        result.type === 'TASK_NOT_FOUND'
          ? HttpStatus.NOT_FOUND
          : HttpStatus.BAD_REQUEST;
      throw new HttpException(result.message, status);
    }
  }

  @Post(':id/start')
  @ApiOperation({
    summary: 'Start a task',
    description:
      'Start executing a task. Creates a session and transitions to in_progress.',
  })
  @ApiOkResponse({
    description: 'Task started successfully',
    type: TaskExecutionResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Task not found' })
  @ApiBadRequestResponse({ description: 'Task cannot be started' })
  async start(@Param('id') id: string): Promise<TaskExecutionResponseDto> {
    const taskIdResult = TaskId.create(id);
    if (!taskIdResult.ok) {
      throw new HttpException(
        taskIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.taskExecutorService.startTask(taskIdResult.value);

    if (isTaskExecutionError(result)) {
      const status =
        result.type === 'TASK_NOT_FOUND' || result.type === 'IDENTITY_NOT_FOUND'
          ? HttpStatus.NOT_FOUND
          : HttpStatus.BAD_REQUEST;
      throw new HttpException(result.message, status);
    }

    const executionResult = result as TaskExecutionResult;
    return {
      task: taskToResponseDto(executionResult.task),
      sessionId: executionResult.sessionId,
      workingDirectory: executionResult.workingDirectory,
    };
  }

  @Post(':id/cancel')
  @ApiOperation({
    summary: 'Cancel a task',
    description:
      'Cancel a pending or in_progress task. Stops the session if running.',
  })
  @ApiOkResponse({
    description: 'Task cancelled successfully',
    type: TaskResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Task not found' })
  @ApiBadRequestResponse({ description: 'Task cannot be cancelled' })
  async cancel(@Param('id') id: string): Promise<TaskResponseDto> {
    const taskIdResult = TaskId.create(id);
    if (!taskIdResult.ok) {
      throw new HttpException(
        taskIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.taskExecutorService.cancelTask(
      taskIdResult.value,
    );

    if (isTaskExecutionError(result)) {
      const status =
        result.type === 'TASK_NOT_FOUND'
          ? HttpStatus.NOT_FOUND
          : HttpStatus.BAD_REQUEST;
      throw new HttpException(result.message, status);
    }

    return taskToResponseDto(result);
  }
}
