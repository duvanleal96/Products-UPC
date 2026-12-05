import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '../users/role.enum';
import type { AuthenticatedUser } from './authenticated-user';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Challenge contract (credentials in the query string). See decision S1. */
  @Public()
  @Get('login')
  @Header('Cache-Control', 'no-store')
  login(@Query() dto: LoginDto): Promise<{ accessToken: string }> {
    return this.authService.authenticate(dto.username, dto.password);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  loginWithBody(@Body() dto: LoginDto): Promise<{ accessToken: string }> {
    return this.authService.authenticate(dto.username, dto.password);
  }

  @Roles(Role.Admin, Role.Manager)
  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
