import { Body, Controller, Get, HttpCode, HttpStatus, Ip, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  authResponseSchema,
  loginRequestSchema,
  logoutRequestSchema,
  meSchema,
  refreshRequestSchema,
  registerRequestSchema,
  updateMeRequestSchema,
  type AuthResponse,
  type Me,
} from '@forge/shared';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { AuthService } from './auth.service';
import { CurrentUserId } from './current-user.decorator';
import { Public } from './public.decorator';

class RegisterRequestDto extends createZodDto(registerRequestSchema) {}
class LoginRequestDto extends createZodDto(loginRequestSchema) {}
class RefreshRequestDto extends createZodDto(refreshRequestSchema) {}
class LogoutRequestDto extends createZodDto(logoutRequestSchema) {}
class AuthResponseDto extends createZodDto(authResponseSchema) {}
class MeDto extends createZodDto(meSchema) {}
class UpdateMeRequestDto extends createZodDto(updateMeRequestSchema) {}

@ApiTags('auth')
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @ApiOperation({ summary: 'Crear una cuenta con email y contraseña' })
  @ZodResponse({ status: 201, type: AuthResponseDto })
  register(@Body() body: RegisterRequestDto, @Ip() ip: string): Promise<AuthResponse> {
    return this.auth.register(body, ip);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ZodResponse({ status: 200, type: AuthResponseDto })
  login(@Body() body: LoginRequestDto, @Ip() ip: string): Promise<AuthResponse> {
    return this.auth.login(body, ip);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cambiar el refresh token por tokens nuevos (rotación)' })
  @ZodResponse({ status: 200, type: AuthResponseDto })
  refresh(@Body() body: RefreshRequestDto): Promise<AuthResponse> {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Cerrar la sesión del refresh token' })
  async logout(@Body() body: LogoutRequestDto): Promise<void> {
    await this.auth.logout(body.refreshToken);
  }
}

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly auth: AuthService) {}

  @Get()
  @ApiOperation({ summary: 'Datos de la cuenta propia' })
  @ZodResponse({ status: 200, type: MeDto })
  me(@CurrentUserId() userId: string): Promise<Me> {
    return this.auth.me(userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Cambiar datos de la cuenta propia: onboarding y Ajustes' })
  @ZodResponse({ status: 200, type: MeDto })
  updateMe(@CurrentUserId() userId: string, @Body() body: UpdateMeRequestDto): Promise<Me> {
    return this.auth.updateMe(userId, body);
  }
}
