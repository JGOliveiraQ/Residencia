package br.com.estocai.dto;
import br.com.estocai.enums.UserRole; import jakarta.validation.constraints.*;
public record UserRequest(@NotBlank String name,@NotBlank @Email String email,String password,@NotNull UserRole role){}
