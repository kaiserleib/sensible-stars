// STUB (T17). TODO(T17): write the 96 scenarios and the two pools of unhelpful moves.
import { SIGNS } from '../astro/types';
import { list, stub, table } from './stub';
import { SCENARIO_BODIES, type Scenarios } from './types';

const POOL = 30;

export const SCENARIOS: Scenarios = {
  self: table(SCENARIO_BODIES, (body) =>
    table(SIGNS, (sign) => ({
      ask: stub(body, 'in', sign, 'scenario'),
      right: stub(body, 'in', sign, 'helpful move'),
      why: stub(body, 'in', sign, 'why'),
    })),
  ),
  care: table(SCENARIO_BODIES, (body) =>
    table(SIGNS, (sign) => ({
      ask: stub(body, 'in', sign, 'scenario about {name}'),
      right: stub(body, 'in', sign, 'helpful move for {name}'),
      why: stub(body, 'in', sign, 'why, about {name}'),
    })),
  ),
  unhelpfulSelf: list(POOL, (i) => stub('unhelpful move for yourself', i + 1)),
  unhelpfulOther: list(POOL, (i) => stub('unhelpful move toward someone', i + 1)),
};
