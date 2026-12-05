import { Transform } from 'class-transformer';
import { IsOptional, Matches } from 'class-validator';

export class ProductQueryDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @Matches(/^\d{12}$/, { message: 'upcCode debe tener exactamente 12 dígitos' })
  upcCode?: string;
}
