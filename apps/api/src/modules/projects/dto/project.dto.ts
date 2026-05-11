import { IsNotEmpty, IsString, IsOptional } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CreateProjectDto {
  @ApiProperty({ example: "프리미엄 김치 세트", description: "프로젝트 이름" })
  @IsNotEmpty({ message: "프로젝트 이름은 필수입니다" })
  @IsString()
  name: string;

  @ApiProperty({ example: "food", description: "제품 카테고리 ID" })
  @IsNotEmpty()
  @IsString()
  categoryId: string;

  @ApiProperty({ example: "US", description: "대상 국가 코드" })
  @IsNotEmpty()
  @IsString()
  country: string;
}

export class UpdateProjectDto {
  @ApiPropertyOptional({ example: "김치 프리미엄 세트 v2" })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: "JP" })
  @IsOptional()
  @IsString()
  country?: string;
}

export class CrawlRequestDto {
  @ApiProperty({ example: "https://example.com/product/123" })
  @IsNotEmpty()
  @IsString()
  url: string;
}
