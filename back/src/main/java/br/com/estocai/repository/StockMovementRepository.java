package br.com.estocai.repository;
import br.com.estocai.entity.StockMovement; import org.springframework.data.jpa.repository.JpaRepository;
public interface StockMovementRepository extends JpaRepository<StockMovement,Long>{long countByType(br.com.estocai.enums.MovementType type);}
