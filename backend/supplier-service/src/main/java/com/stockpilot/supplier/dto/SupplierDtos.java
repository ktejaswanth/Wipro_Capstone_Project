package com.stockpilot.supplier.dto;

import com.stockpilot.supplier.domain.Supplier;
import com.stockpilot.supplier.domain.SupplierStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public final class SupplierDtos {

    private SupplierDtos() {
    }

    public record SupplierRequest(
            @NotBlank @Size(max = 20) String code,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 100) String contactPerson,
            @NotBlank @Email @Size(max = 150) String email,
            @Pattern(regexp = "^$|^[+0-9 ()-]{7,20}$", message = "Enter a valid phone number") String phone,
            @Size(max = 250) String address,
            @Size(max = 80) String city,
            @Size(max = 20) String taxId,
            @Size(max = 60) String paymentTerms,
            @Min(0) @Max(365) int leadTimeDays,
            @Min(1) @Max(5) int rating,
            SupplierStatus status) {
    }

    public record SupplierResponse(Long id, String code, String name, String contactPerson, String email,
                                   String phone, String address, String city, String taxId, String paymentTerms,
                                   int leadTimeDays, int rating, SupplierStatus status, int deliveredOrders,
                                   Integer onTimeRate, BigDecimal deliveredValue) {

        public static SupplierResponse from(Supplier s) {
            return new SupplierResponse(s.getId(), s.getCode(), s.getName(), s.getContactPerson(), s.getEmail(),
                    s.getPhone(), s.getAddress(), s.getCity(), s.getTaxId(), s.getPaymentTerms(),
                    s.getLeadTimeDays(), s.getRating(), s.getStatus(), s.getDeliveredOrders(), s.onTimeRate(),
                    s.getDeliveredValue());
        }
    }
}
