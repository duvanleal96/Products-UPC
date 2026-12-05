import {
  ArgumentsHost,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

interface FakeResponse {
  status: jest.Mock<FakeResponse, [number]>;
  json: jest.Mock<void, [unknown]>;
}

function makeHost(): { host: ArgumentsHost; response: FakeResponse } {
  const response: FakeResponse = {
    status: jest.fn<FakeResponse, [number]>(),
    json: jest.fn<void, [unknown]>(),
  };
  response.status.mockReturnValue(response);
  const request = { method: 'GET', path: '/products' };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;
  return { host, response };
}

describe('AllExceptionsFilter', () => {
  let filter: AllExceptionsFilter;
  let loggerError: jest.SpyInstance<void, [unknown, ...unknown[]]>;

  beforeEach(() => {
    loggerError = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    filter = new AllExceptionsFilter();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should keep the status and body of an HttpException', () => {
    // GIVEN
    const { host, response } = makeHost();
    const exception = new NotFoundException('El producto con id 9 no existe');

    // WHEN
    filter.catch(exception, host);

    // THEN
    expect(response.status).toHaveBeenCalledWith(404);
    expect(response.json).toHaveBeenCalledWith(exception.getResponse());
    expect(loggerError).not.toHaveBeenCalled();
  });

  it('should keep the message array of a validation HttpException', () => {
    // GIVEN
    const { host, response } = makeHost();
    const exception = new BadRequestException(['upcCode es obligatorio']);

    // WHEN
    filter.catch(exception, host);

    // THEN
    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: ['upcCode es obligatorio'] }),
    );
  });

  it('should wrap a string HttpException response in a statusCode body', () => {
    // GIVEN
    const { host, response } = makeHost();
    const exception = new NotFoundException();
    jest.spyOn(exception, 'getResponse').mockReturnValue('plain');

    // WHEN
    filter.catch(exception, host);

    // THEN
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 404,
      message: 'plain',
    });
  });

  it('should return a generic 500 with a UUID errorId for a generic Error', () => {
    // GIVEN
    const { host, response } = makeHost();
    const error = new Error('password authentication failed for user db');

    // WHEN
    filter.catch(error, host);

    // THEN
    expect(response.status).toHaveBeenCalledWith(500);
    const body = response.json.mock.calls[0][0] as {
      statusCode: number;
      message: string;
      errorId: string;
    };
    expect(body).toEqual({
      statusCode: 500,
      message: 'Error interno del servidor',
      errorId: expect.stringMatching(UUID_V4) as string,
    });
    const serialized = JSON.stringify(body);
    expect(serialized).not.toContain(error.message);
    expect(serialized).not.toContain('at ');
  });

  it('should log the errorId, path and stack of a generic Error', () => {
    // GIVEN
    const { host, response } = makeHost();
    const error = new Error('boom');

    // WHEN
    filter.catch(error, host);

    // THEN
    const body = response.json.mock.calls[0][0] as { errorId: string };
    expect(loggerError).toHaveBeenCalledTimes(1);
    expect(loggerError).toHaveBeenCalledWith(
      expect.stringContaining(`errorId=${body.errorId}`),
      error.stack,
    );
    expect(loggerError.mock.calls[0][0]).toContain('GET /products');
  });

  it('should return a generic 500 when a non-Error value is thrown', () => {
    // GIVEN
    const { host, response } = makeHost();

    // WHEN
    filter.catch('something odd', host);

    // THEN
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Error interno del servidor' }),
    );
    expect(loggerError).toHaveBeenCalledWith(
      expect.any(String),
      'something odd',
    );
  });
});
