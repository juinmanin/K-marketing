import { IsEmail, IsNotEmpty, IsOptional, MinLength } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class RegisterDto {
  @ApiProperty({ example: "user@example.com" })
  @IsEmail({}, { message: "올바른 이메일을 입력하세요" })
  email: string;

  @ApiProperty({ example: "password123" })
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ example: "홍길동" })
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: "(주)한국수출" })
  @IsOptional()
  company?: string;
}
