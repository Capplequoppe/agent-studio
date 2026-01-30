import { describe, expect, it } from 'vitest';
import { isOk } from '../shared/result.js';
import { Description } from '../shared/value-objects/description.js';
import { Name } from '../shared/value-objects/name.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { SkillId } from '../skill/value-objects/skill-id.js';
import { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import { Identity, type IdentityProps } from './identity.aggregate.js';
import { IdentityId } from './value-objects/identity-id.js';

function createIdentityProps(
  overrides?: Partial<IdentityProps>,
): IdentityProps {
  const nameResult = Name.create('testIdentity');
  const descriptionResult = Description.create('A test identity');
  const contentResult = PromptContent.create('Identity content');

  if (!isOk(nameResult) || !isOk(descriptionResult) || !isOk(contentResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: IdentityId.generate(),
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    subAgentRefs: undefined,
    skillRefs: undefined,
    defaultCallbacks: [],
    ...overrides,
  };
}

describe('Identity', () => {
  describe('create', () => {
    it('should create valid identity with minimal props', () => {
      const props = createIdentityProps();
      const result = Identity.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name.value).toBe('testIdentity');
        expect(result.value.description.value).toBe('A test identity');
        expect(result.value.content.value).toBe('Identity content');
        expect(result.value.subAgentRefs).toHaveLength(0);
        expect(result.value.skillRefs).toHaveLength(0);
      }
    });

    it('should create identity with subagent references', () => {
      const subAgentId = SubAgentId.generate();

      const result = Identity.create(
        createIdentityProps({ subAgentRefs: [subAgentId] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.subAgentRefs).toHaveLength(1);
        expect(result.value.hasSubAgentRef(subAgentId)).toBe(true);
      }
    });

    it('should create identity with skill references', () => {
      const skillId = SkillId.generate();

      const result = Identity.create(
        createIdentityProps({ skillRefs: [skillId] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.skillRefs).toHaveLength(1);
        expect(result.value.hasSkillRef(skillId)).toBe(true);
      }
    });

    it('should create identity with both subagent and skill references', () => {
      const subAgentId = SubAgentId.generate();
      const skillId = SkillId.generate();

      const result = Identity.create(
        createIdentityProps({
          subAgentRefs: [subAgentId],
          skillRefs: [skillId],
        }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.subAgentRefs).toHaveLength(1);
        expect(result.value.skillRefs).toHaveLength(1);
      }
    });
  });

  describe('hasSubAgentRef', () => {
    it('should return true when subagent ref exists', () => {
      const subAgentId = SubAgentId.generate();

      const result = Identity.create(
        createIdentityProps({ subAgentRefs: [subAgentId] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.hasSubAgentRef(subAgentId)).toBe(true);
        expect(result.value.hasSubAgentRef(SubAgentId.generate())).toBe(false);
      }
    });
  });

  describe('hasSkillRef', () => {
    it('should return true when skill ref exists', () => {
      const skillId = SkillId.generate();

      const result = Identity.create(
        createIdentityProps({ skillRefs: [skillId] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.hasSkillRef(skillId)).toBe(true);
        expect(result.value.hasSkillRef(SkillId.generate())).toBe(false);
      }
    });
  });
});
