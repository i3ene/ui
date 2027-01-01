import {
  type Constraint,
  decodeAttributeConstraint,
} from './article-classification-api';
import { readBoundedJson } from './bounded-json';

const path = '/v1/classification';

/** An attribute as a class takes it over. */
export interface TemplateAttribute {
  name: string;
  /** As Master Data writes it. */
  constraint: { type: string };
  required: boolean;
}
export interface ClassTemplate {
  key: string;
  field: string;
  name: string;
  attributes: TemplateAttribute[];
}
export interface WantedClass {
  name: string;
  attributes: TemplateAttribute[];
}
export interface PlannedClass {
  name: string;
  status: 'new' | 'known' | 'differs';
  id?: string;
  attributes: (TemplateAttribute & {
    status: 'new' | 'known' | 'differs' | 'unknown_unit';
  })[];
}

export type ClassAnswer =
  | { kind: 'ready'; classes: PlannedClass[] }
  | { kind: 'denied' | 'conflict' | 'unavailable' };

/** Null when they cannot be read. */
export async function readClassTemplates(
  headers: Record<string, string>,
  signal: AbortSignal,
): Promise<ClassTemplate[] | null> {
  try {
    const response = await fetch(`${path}/class-templates`, {
      headers,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    });
    if (response.status !== 200) return null;
    const { templates } = (await readBoundedJson(response)) as {
      templates?: ClassTemplate[];
    };
    return Array.isArray(templates) ? templates : null;
  } catch {
    return null;
  }
}

/** What creating the classes would do; with `create` it is done. */
export async function sendClasses(
  headers: Record<string, string>,
  signal: AbortSignal,
  classes: WantedClass[],
  create: boolean,
): Promise<ClassAnswer> {
  try {
    const response = await fetch(`${path}/classes${create ? '' : ':check'}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      body: JSON.stringify({ classes }),
    });
    if (response.status === 401 || response.status === 403)
      return { kind: 'denied' };
    if (response.status === 409) return { kind: 'conflict' };
    if (response.status !== 200 && response.status !== 201)
      return { kind: 'unavailable' };
    const answer = (await readBoundedJson(response)) as {
      classes?: PlannedClass[];
    };
    return Array.isArray(answer.classes)
      ? { kind: 'ready', classes: answer.classes }
      : { kind: 'unavailable' };
  } catch {
    return { kind: 'unavailable' };
  }
}

export function templateConstraint(
  attribute: TemplateAttribute,
): Constraint | null {
  return decodeAttributeConstraint(attribute.constraint);
}
