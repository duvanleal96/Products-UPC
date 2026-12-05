import { IsNotEmpty, IsString } from 'class-validator';

/** Used for both the query string (GET) and the body (POST) of /auth/login. */
export class LoginDto {
  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}
