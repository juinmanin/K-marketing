import { Controller, Post, Body, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";

@ApiTags("Auth")
@Controller("auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post("register")
  @ApiOperation({ summary: "회원가입" })
  async register(@Body() dto: RegisterDto) {
    const tokens = await this.auth.register(dto);
    return { success: true, data: tokens };
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "로그인" })
  async login(@Body() dto: LoginDto) {
    const tokens = await this.auth.login(dto);
    return { success: true, data: tokens };
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "토큰 갱신" })
  async refresh(@Body() dto: RefreshTokenDto) {
    const tokens = await this.auth.refreshTokens(dto.refreshToken);
    return { success: true, data: tokens };
  }
}
