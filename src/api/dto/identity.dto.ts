import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CallbackResponseDto,
  CreateCallbackRequestDto,
} from './callback.dto.js';

export class CreateIdentityRequestDto {
  @ApiProperty({
    description:
      'Unique name for the persona (e.g., "Alex the Architect", "Sam the Security Expert")',
    example: 'Alex',
    minLength: 1,
    maxLength: 100,
    type: String,
  })
  name!: string;

  @ApiProperty({
    description:
      'A brief description of who this persona is and their expertise',
    example:
      'Senior software architect with 15 years of experience in distributed systems',
    minLength: 1,
    maxLength: 1000,
  })
  description!: string;

  @ApiProperty({
    description:
      'The detailed persona definition including personality, expertise, communication style, and background',
    example:
      'You are Alex, a senior software architect. You have deep expertise in microservices, cloud architecture, and system design. You communicate clearly and enjoy mentoring others...',
    minLength: 1,
    maxLength: 100000,
  })
  content!: string;

  @ApiPropertyOptional({
    description:
      'References to specialized subagents this persona can delegate work to',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  subAgentRefs?: string[];

  @ApiPropertyOptional({
    description: 'References to skills this persona possesses or can invoke',
    type: [String],
    example: ['660e8400-e29b-41d4-a716-446655440001'],
  })
  skillRefs?: string[];

  @ApiPropertyOptional({
    description: 'Default callbacks for tasks created by this identity',
    type: [CreateCallbackRequestDto],
  })
  defaultCallbacks?: CreateCallbackRequestDto[];
}

export class UpdateIdentityRequestDto {
  @ApiPropertyOptional({
    description:
      'Unique name for the persona (e.g., "Alex the Architect", "Sam the Security Expert")',
    example: 'Alex',
    minLength: 1,
    maxLength: 100,
    type: String,
  })
  name?: string;

  @ApiPropertyOptional({
    description:
      'A brief description of who this persona is and their expertise',
    example:
      'Senior software architect with 15 years of experience in distributed systems',
    minLength: 1,
    maxLength: 1000,
  })
  description?: string;

  @ApiPropertyOptional({
    description:
      'The detailed persona definition including personality, expertise, communication style, and background',
    example:
      'You are Alex, a senior software architect. You have deep expertise in microservices, cloud architecture, and system design. You communicate clearly and enjoy mentoring others...',
    minLength: 1,
    maxLength: 100000,
  })
  content?: string;

  @ApiPropertyOptional({
    description:
      'References to specialized subagents this persona can delegate work to',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  subAgentRefs?: string[];

  @ApiPropertyOptional({
    description: 'References to skills this persona possesses or can invoke',
    type: [String],
    example: ['660e8400-e29b-41d4-a716-446655440001'],
  })
  skillRefs?: string[];

  @ApiPropertyOptional({
    description: 'Default callbacks for tasks created by this identity',
    type: [CreateCallbackRequestDto],
  })
  defaultCallbacks?: CreateCallbackRequestDto[];
}

export class IdentityResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the persona',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: 'The persona name',
    example: 'Alex',
    type: String,
  })
  name!: string;

  @ApiProperty({
    description: 'Brief description of the persona and their expertise',
    example:
      'Senior software architect with 15 years of experience in distributed systems',
  })
  description!: string;

  @ApiProperty({
    description:
      'The detailed persona definition including personality, expertise, and background',
    example:
      'You are Alex, a senior software architect. You have deep expertise in microservices...',
  })
  content!: string;

  @ApiProperty({
    description: 'Subagents this persona can delegate work to',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  subAgentRefs!: string[];

  @ApiProperty({
    description: 'Skills this persona possesses',
    type: [String],
    example: ['660e8400-e29b-41d4-a716-446655440001'],
  })
  skillRefs!: string[];

  @ApiProperty({
    description: 'Default callbacks for tasks created by this identity',
    type: [CallbackResponseDto],
  })
  defaultCallbacks!: CallbackResponseDto[];
}
