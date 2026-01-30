import { Hook, type HookProps } from '../../domain/hook/hook.entity.js';
import { HookId } from '../../domain/hook/value-objects/hook-id.js';
import { HookLocation } from '../../domain/hook/value-objects/hook-location.js';
import { HookType } from '../../domain/hook/value-objects/hook-type.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import { ok, type Result } from '../../domain/shared/result.js';
import { PromptContent } from '../../domain/shared/value-objects/prompt-content.js';
import type { HookRequestDto, HookResponseDto } from '../dto/hook.dto.js';

export function hookToResponseDto(hook: Hook): HookResponseDto {
  const result: HookResponseDto = {
    id: hook.id.value,
    location: hook.location.value,
    type: hook.type.value,
  };

  if (hook.command) {
    result.command = hook.command;
  }

  if (hook.prompt) {
    result.prompt = hook.prompt.value;
  }

  return result;
}

export function hookRequestDtoToDomain(
  dto: HookRequestDto,
): Result<Hook, DomainError> {
  const idResult = dto.id ? HookId.create(dto.id) : ok(HookId.generate());
  if (!idResult.ok) return idResult;

  const locationResult = HookLocation.create(dto.location);
  if (!locationResult.ok) return locationResult;

  const typeResult = HookType.create(dto.type);
  if (!typeResult.ok) return typeResult;

  let prompt: PromptContent | undefined;
  if (dto.prompt) {
    const promptResult = PromptContent.create(dto.prompt);
    if (!promptResult.ok) return promptResult;
    prompt = promptResult.value;
  }

  const props: HookProps = {
    id: idResult.value,
    location: locationResult.value,
    type: typeResult.value,
    command: dto.command,
    prompt,
  };

  return Hook.create(props);
}
