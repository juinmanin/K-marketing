import { IsEmail, IsNotEmpty, MinLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class LoginDto {
  @ApiProperty({ example: "user@example.com" })
  @IsEmail({}, { message: "올바른 이메일을 입력하세요" })
  email: string;

  @ApiProperty({ example: "password123" })
  @IsNotEmpty({ message: "비밀번호를 입력하세요" })
  @MinLength(6, { message: "비밀번호는 6자 이상이어야 합니다" })
  password: string;
}
