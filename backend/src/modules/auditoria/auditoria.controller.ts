import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';
import { AuditoriaService } from './auditoria.service';

class CsatDto {
  @IsInt() @Min(1) @Max(5) puntaje!: number;
  @IsOptional() @IsString() @MaxLength(500) comentario?: string;
}

@Controller('auditoria')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  @Get('factura/:id')
  @Roles('SUPERADMIN', 'CONTADOR')
  historial(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: CurrentUserPayload) {
    return this.auditoria.historialFactura(id, user.organizationId);
  }

  @Get('kpis')
  @Roles('SUPERADMIN')
  kpis(@CurrentUser() user: CurrentUserPayload) {
    return this.auditoria.kpis(user.organizationId);
  }

  @Post('csat')
  @HttpCode(200)
  async csat(@Body() dto: CsatDto, @CurrentUser() user: CurrentUserPayload) {
    await this.auditoria.registrar(user.organizationId, user.userId, 'CSAT', { ...dto });
    return { ok: true };
  }
}
