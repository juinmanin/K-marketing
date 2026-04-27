import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

export interface TokenPayload {
  sub: string;
  email: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private jwt: JwtService,
    private config: ConfigService,
    private users: UsersService
  ) {}

  async register(dto: RegisterDto): Promise<AuthTokens> {
    const user = await this.users.create({
      email: dto.email,
      name: dto.name,
      company: dto.company,
    });
    return this.generateTokens({ sub: user.id, email: user.email });
  }

  async login(dto: LoginDto): Promise<AuthTokens> {
    const user = await this.users.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException("이메일 또는 비밀번호가 올바르지 않습니다");
    }
    // TODO: 비밀번호 검증 (현재는 스켈레톤)
    return this.generateTokens({ sub: user.id, email: user.email });
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    try {
      const payload = this.jwt.verify(refreshToken, {
        secret: this.config.get("JWT_REFRESH_SECRET"),
      });
      return this.generateTokens({ sub: payload.sub, email: payload.email });
    } catch {
      throw new UnauthorizedException("유효하지 않은 리프레시 토큰");
    }
  }

  private generateTokens(payload: TokenPayload): AuthTokens {
    const accessToken = this.jwt.sign(payload);
    const refreshToken = this.jwt.sign(payload, {
      secret: this.config.get("JWT_REFRESH_SECRET"),
      expiresIn: this.config.get("JWT_REFRESH_EXPIRES_IN", "7d"),
    });
    return { accessToken, refreshToken };
  }
}
