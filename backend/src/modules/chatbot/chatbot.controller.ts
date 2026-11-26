import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsEmail, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { ChatbotService } from './chatbot.service';

class ChatMsgDto {
  @IsIn(['user', 'assistant']) role!: 'user' | 'assistant';
  @IsString() @MinLength(1) @MaxLength(1000) content!: string;
}

class ChatDto {
  @ValidateNested({ each: true }) @Type(() => ChatMsgDto) @ArrayMinSize(1) @ArrayMaxSize(30)
  messages!: ChatMsgDto[];
}

class ContactoDto {
  @IsString() @MinLength(2) @MaxLength(100) nombre!: string;
  @IsEmail() @MaxLength(150) email!: string;
  @IsOptional() @IsString() @MaxLength(100) empresa?: string;
  @IsString() @MinLength(2) @MaxLength(1000) mensaje!: string;
  @IsOptional() @ValidateNested({ each: true }) @Type(() => ChatMsgDto) @ArrayMaxSize(30)
  historial?: ChatMsgDto[];
}

/** Endpoints públicos (sin JWT) usados por el widget del landing. Cada llamada cuesta tokens → throttle estricto. */
@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly service: ChatbotService) {}

  @Post()
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 15 } })
  chat(@Body() dto: ChatDto) {
    return this.service.reply(dto.messages);
  }

  @Post('contacto')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  async contacto(@Body() dto: ContactoDto) {
    await this.service.contacto(dto);
    return { ok: true };
  }
}
