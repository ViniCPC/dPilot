import { Injectable, NestMiddleware } from '@nestjs/common';
import { json, NextFunction, Request, Response } from 'express';

export type RawBodyRequest = Request & {
  rawBody?: Buffer;
};

@Injectable()
export class RawBodyMiddleware implements NestMiddleware {
  private readonly parser = json({
    verify: (request, _response, buffer) => {
      (request as RawBodyRequest).rawBody = Buffer.from(buffer);
    },
  });

  use(request: RawBodyRequest, response: Response, next: NextFunction) {
    this.parser(request, response, next);
  }
}
