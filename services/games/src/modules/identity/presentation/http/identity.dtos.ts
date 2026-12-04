import { IsEmail, IsString, Matches, MaxLength, MinLength } from "class-validator";

export class LoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(254)
  public email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(128)
  public password!: string;
}

export class RegisterPlayerDto {
  @IsString()
  @MinLength(3)
  @MaxLength(32)
  @Matches(/^[a-zA-Z0-9_-]+$/, {
    message: "Nome de usuario deve conter apenas letras, numeros, _ ou -.",
  })
  public username!: string;

  @IsEmail()
  @MaxLength(254)
  public email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  public password!: string;
}

export class VerifyEmailDto {
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  public token!: string;
}

export class EmailOnlyDto {
  @IsEmail()
  @MaxLength(254)
  public email!: string;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(1)
  @MaxLength(256)
  public token!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  public password!: string;
}
