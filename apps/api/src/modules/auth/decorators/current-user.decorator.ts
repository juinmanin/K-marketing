import { createParamDecorator, ExecutionContext } from "@nestjs/common";

/**
 * 현재 인증된 사용자 정보를 주입하는 데코레이터
 * @example
 * @Get('me')
 * getProfile(@CurrentUser() user: { id: string; email: string }) {}
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    return data ? user?.[data] : user;
  }
);
