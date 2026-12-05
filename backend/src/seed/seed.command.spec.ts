import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SeedSummary } from './seed.types';

jest.mock('@nestjs/core', () => ({
  NestFactory: { createApplicationContext: jest.fn() },
}));
jest.mock('./seed-app.module', () => ({
  SeedAppModule: class SeedAppModule {},
}));
jest.mock('./seed-summary.formatter', () => ({
  formatSummary: jest.fn(() => 'formatted-summary'),
}));

const SUMMARY = { rowsRead: 0 } as unknown as SeedSummary;

describe('seed.command', () => {
  const originalArgv = process.argv;
  let seed: { isCatalogEmpty: jest.Mock; run: jest.Mock };
  let closed: Promise<void>;

  /** Runs the command module (bootstrap executes on import) and waits until the app context is closed. */
  const runCommand = async (args: string[]): Promise<void> => {
    process.argv = [...originalArgv.slice(0, 2), ...args];
    jest.isolateModules(() => {
      jest.requireActual('./seed.command');
    });
    await closed;
  };

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    seed = {
      isCatalogEmpty: jest.fn(),
      run: jest.fn().mockResolvedValue(SUMMARY),
    };
    let resolveClosed: () => void = () => undefined;
    closed = new Promise<void>((resolve) => {
      resolveClosed = resolve;
    });
    const app = {
      get: jest.fn(() => seed),
      close: jest.fn(() => {
        resolveClosed();
        return Promise.resolve();
      }),
    };
    (NestFactory.createApplicationContext as jest.Mock).mockResolvedValue(app);
  });

  afterEach(() => {
    process.argv = originalArgv;
    jest.restoreAllMocks();
  });

  it('should not call run() when --if-empty is set and the catalog is not empty', async () => {
    // GIVEN
    seed.isCatalogEmpty.mockResolvedValue(false);

    // WHEN
    await runCommand(['--if-empty']);

    // THEN
    expect(seed.isCatalogEmpty).toHaveBeenCalledTimes(1);
    expect(seed.run).not.toHaveBeenCalled();
  });

  it('should call run() once when --if-empty is set and the catalog is empty', async () => {
    // GIVEN
    seed.isCatalogEmpty.mockResolvedValue(true);

    // WHEN
    await runCommand(['--if-empty']);

    // THEN
    expect(seed.isCatalogEmpty).toHaveBeenCalledTimes(1);
    expect(seed.run).toHaveBeenCalledTimes(1);
  });

  it('should call run() without checking the catalog when --if-empty is not set', async () => {
    // GIVEN
    seed.isCatalogEmpty.mockResolvedValue(false);

    // WHEN
    await runCommand([]);

    // THEN
    expect(seed.isCatalogEmpty).not.toHaveBeenCalled();
    expect(seed.run).toHaveBeenCalledTimes(1);
  });
});
