import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '../../auth/authenticated-user';
import { Role } from '../../users/role.enum';
import { RolesGuard } from './roles.guard';

/** Minimal fake context: only what RolesGuard reads. */
function makeContext(user?: AuthenticatedUser): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

const admin: AuthenticatedUser = { id: 1, username: 'a', role: Role.Admin };
const manager: AuthenticatedUser = { id: 2, username: 'm', role: Role.Manager };

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let getAllAndOverride: jest.Mock<Role[] | undefined, unknown[]>;

  beforeEach(() => {
    getAllAndOverride = jest.fn<Role[] | undefined, unknown[]>();
    guard = new RolesGuard({ getAllAndOverride } as unknown as Reflector);
  });

  it('should allow any authenticated user when there is no @Roles', () => {
    // GIVEN
    getAllAndOverride.mockReturnValue(undefined);

    // WHEN
    const result = guard.canActivate(makeContext(manager));

    // THEN
    expect(result).toBe(true);
  });

  it('should allow an admin on an admin-only route', () => {
    // GIVEN
    getAllAndOverride.mockReturnValue([Role.Admin]);

    // WHEN
    const result = guard.canActivate(makeContext(admin));

    // THEN
    expect(result).toBe(true);
  });

  it('should throw ForbiddenException for a manager on an admin-only route', () => {
    // GIVEN
    getAllAndOverride.mockReturnValue([Role.Admin]);

    // WHEN
    const act = () => guard.canActivate(makeContext(manager));

    // THEN
    expect(act).toThrow(ForbiddenException);
    expect(act).toThrow('No tiene permisos para esta operación');
  });

  it('should throw ForbiddenException when the request has no user', () => {
    // GIVEN
    getAllAndOverride.mockReturnValue([Role.Admin]);

    // WHEN
    const act = () => guard.canActivate(makeContext(undefined));

    // THEN
    expect(act).toThrow(ForbiddenException);
  });
});
