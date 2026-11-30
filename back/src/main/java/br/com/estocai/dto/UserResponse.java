package br.com.estocai.dto;
import br.com.estocai.enums.UserRole; public record UserResponse(Long id,String name,String email,UserRole role,boolean active){}
