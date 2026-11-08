package com.amine.ecommerce.dto.order;

import com.amine.ecommerce.entities.Enums.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatus(
        @NotNull OrderStatus status
) {
}
