import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Shares one counter per IP between GET and POST /auth/login so that switching
 * verb does not reset the brute-force limit.
 */
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected generateKey(
    context: ExecutionContext,
    suffix: string,
    name: string,
  ): string {
    if (name === 'login') {
      return `${name}-${suffix}`;
    }
    return super.generateKey(context, suffix, name);
  }
}
