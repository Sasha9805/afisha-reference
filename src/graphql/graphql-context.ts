import DataLoader from 'dataloader';
import type { Request, Response } from 'express';
import type { RegistrationsService } from '../registrations/registrations.service.js';

export interface GraphQLContext {
  req: Request;
  res: Response;
  taken: DataLoader<number, number>;
}

// Called for every HTTP request. The loader must be new each time: it also
// remembers the answers, and one person must not get what another one loaded
export function createContext(
  { req, res }: Pick<GraphQLContext, 'req' | 'res'>,
  registrations: RegistrationsService,
): GraphQLContext {
  return {
    req,
    res,
    // all load(id) of one moment come here together, in one array.
    // The answer must have the same length and the same order
    taken: new DataLoader(async (eventIds) => {
      const taken = await registrations.countTaken([...eventIds]);
      return eventIds.map((id) => taken.get(id) ?? 0);
    }),
  };
}
