/** Host half: register the packaged smc2kit skill in the DSH skill registry. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const inject = ['skills'];

const ROOT = fileURLToPath(new URL('./', import.meta.url));
const SKILL_PATH = join(ROOT, 'SKILL.md');
const RESOURCE_BASE = ROOT.replace(/\\/g, '/');
const SKILL_FILE = SKILL_PATH.replace(/\\/g, '/');

function parseSkill(raw) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(raw);
  if (fm?.[1] === undefined) throw new Error('smc2kit: SKILL.md has no YAML frontmatter');
  const description = /^description:\s*(.+)$/m.exec(fm[1])?.[1]?.trim();
  if (!description) throw new Error('smc2kit: SKILL.md has no description');
  return { description, content: raw.slice(fm[0].length).trim() };
}

export function apply(ctx) {
  ctx.skills.registerProvider(() => ({
    name: 'dsh-smc2kit',
    async list(options) {
      let parsed;
      try {
        parsed = parseSkill(await readFile(SKILL_PATH, { encoding: 'utf8', signal: options.signal }));
      } catch (error) {
        if (options.signal?.aborted) throw error;
        return { candidates: [], complete: false };
      }
      return {
        candidates: [{
          name: 'smc2kit',
          description: parsed.description,
          invocation: { modelInvocable: true, userInvocable: true },
          provider: 'dsh-smc2kit',
          source: 'bundled',
          rank: 600,
          resourceBase: { kind: 'directory', path: RESOURCE_BASE },
          path: SKILL_FILE,
          locator: SKILL_FILE,
        }],
        complete: true,
      };
    },
    async get(candidate, options) {
      const parsed = parseSkill(await readFile(SKILL_PATH, { encoding: 'utf8', signal: options.signal }));
      const { rank, locator, ...summary } = candidate;
      return { ...summary, content: parsed.content };
    },
  }));
}
