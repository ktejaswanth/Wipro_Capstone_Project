package com.stockpilot.warehouse.dto;

import com.stockpilot.warehouse.domain.Warehouse;
import com.stockpilot.warehouse.domain.Zone;
import com.stockpilot.warehouse.domain.ZoneType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class WarehouseDtos {

    private WarehouseDtos() {
    }

    public record WarehouseRequest(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 80) String city,
            @Size(max = 250) String address,
            @Size(max = 100) String managerName,
            @Min(1) int capacity,
            Boolean active) {
    }

    public record ZoneRequest(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 80) String name,
            @NotNull ZoneType type,
            @Min(1) int capacity) {
    }

    public record ZoneResponse(Long id, String code, String name, ZoneType type, int capacity) {

        public static ZoneResponse from(Zone z) {
            return new ZoneResponse(z.getId(), z.getCode(), z.getName(), z.getType(), z.getCapacity());
        }
    }

    public record WarehouseResponse(Long id, String code, String name, String city, String address,
                                    String managerName, int capacity, boolean active, List<ZoneResponse> zones) {

        public static WarehouseResponse from(Warehouse w) {
            return new WarehouseResponse(w.getId(), w.getCode(), w.getName(), w.getCity(), w.getAddress(),
                    w.getManagerName(), w.getCapacity(), w.isActive(),
                    w.getZones().stream().map(ZoneResponse::from).toList());
        }
    }
}
