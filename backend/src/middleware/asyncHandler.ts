import type { Request, RequestHandler, Response } from 'express'

type AsyncController = (request: Request, response: Response) => unknown | Promise<unknown>

/** Send rejected async controller work through Express's shared error handler. */
export function asyncHandler(controller: AsyncController): RequestHandler {
  return (request, response, next) => {
    void Promise.resolve()
      .then(() => controller(request, response))
      .catch(next)
  }
}
