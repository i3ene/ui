interface Answer {
  status: number;
  json: unknown;
}
export function mockClassTemplates(german: boolean): Answer;
export function mockClasses(wanted: unknown, create: boolean): Answer;
