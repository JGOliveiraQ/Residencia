package br.com.estocai.dto;
import br.com.estocai.enums.AdjustmentDirection; import jakarta.validation.constraints.*; import java.math.BigDecimal;
public record MovementItemRequest(@NotNull Long productId,@NotNull @Positive BigDecimal quantity,AdjustmentDirection adjustmentDirection,@PositiveOrZero BigDecimal unitCost){}
