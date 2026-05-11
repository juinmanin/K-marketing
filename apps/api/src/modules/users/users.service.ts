import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../libs/prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(data: { email: string; name?: string; company?: string }) {
    return this.prisma.user.create({ data });
  }

  async updatePlan(id: string, plan: "FREE" | "STARTER" | "PRO" | "ENTERPRISE") {
    return this.prisma.user.update({ where: { id }, data: { plan } });
  }
}
