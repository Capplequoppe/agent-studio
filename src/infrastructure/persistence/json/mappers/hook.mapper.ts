import { Hook, type HookProps } from '../../../../domain/hook/hook.entity.js';
import { HookId } from '../../../../domain/hook/value-objects/hook-id.js';
import { HookLocation } from '../../../../domain/hook/value-objects/hook-location.js';
import { HookType } from '../../../../domain/hook/value-objects/hook-type.js';
import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import { PromptContent } from '../../../../domain/shared/value-objects/prompt-content.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type { HookDto } from '../dtos/hook.dto.js';

export function hookToDto(hook: Hook): HookDto {
  return {
    id: hook.id.value,
    location: hook.location.value,
    type: hook.type.value,
    command: hook.command ?? null,
    prompt: hook.prompt?.value ?? null,
  };
}

export function dtoToHook(
  dto: HookDto,
): Result<Hook, DomainError | MappingError> {
  const idResult = HookId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const locationResult = HookLocation.create(dto.location);
  if (!isOk(locationResult)) return locationResult;

  const typeResult = HookType.create(dto.type);
  if (!isOk(typeResult)) return typeResult;

  let prompt: PromptContent | undefined;
  if (dto.prompt !== null) {
    const promptResult = PromptContent.create(dto.prompt);
    if (!isOk(promptResult)) {
      return promptResult;
    }
    prompt = promptResult.value;
  }

  const props: HookProps = {
    id: idResult.value,
    location: locationResult.value,
    type: typeResult.value,
    command: dto.command ?? undefined,
    prompt,
  };

  return Hook.create(props);
}

export function hooksToDto(hooks: readonly Hook[]): HookDto[] {
  return hooks.map(hookToDto);
}

export function dtoToHooks(
  dtos: HookDto[],
): Result<Hook[], DomainError | MappingError> {
  const hooks: Hook[] = [];
  for (const dto of dtos) {
    const result = dtoToHook(dto);
    if (!isOk(result)) {
      return result;
    }
    hooks.push(result.value);
  }
  return ok(hooks);
}
