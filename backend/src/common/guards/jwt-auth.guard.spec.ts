import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

const context = {
  getHandler: () => undefined,
  getClass: () => undefined,
} as unknown as ExecutionContext;

describe('JwtAuthGuard', () => {
  it('should allow a @Public route without calling passport', () => {
    // GIVEN
    const getAllAndOverride = jest.fn().mockReturnValue(true);
    const guard = new JwtAuthGuard({
      getAllAndOverride,
    } as unknown as Reflector);
    // Passport's guard is the parent class; its canActivate must not run.
    const parentCanActivate = jest.spyOn(
      Object.getPrototypeOf(JwtAuthGuard.prototype) as {
        canActivate: () => boolean;
      },
      'canActivate',
    );

    // WHEN
    const result = guard.canActivate(context);

    // THEN
    expect(result).toBe(true);
    expect(getAllAndOverride).toHaveBeenCalledWith(
      IS_PUBLIC_KEY,
      expect.any(Array),
    );
    expect(parentCanActivate).not.toHaveBeenCalled();
    parentCanActivate.mockRestore();
  });
});
