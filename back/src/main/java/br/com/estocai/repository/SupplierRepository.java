package br.com.estocai.repository;
import br.com.estocai.entity.Supplier; import org.springframework.data.jpa.repository.JpaRepository; import java.util.Optional;
public interface SupplierRepository extends JpaRepository<Supplier,Long>{Optional<Supplier> findByCnpj(String cnpj); boolean existsByCnpj(String cnpj);}
