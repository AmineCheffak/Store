package com.amine.ecommerce.dto.order;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OrderResponse(
        UUID id,
        Instant createdAt,
        List<ProductItem> products,
        UUID client,
        ClientInfo clientInfo,
        double totalPrice,
        String status
) {
    public record ProductItem(
            UUID id,
            String name,
            String category,
            double price,
            List<String> images,
            String status,
            int quantity
    ) {}

    public record ClientInfo(
            UUID id,
            String username,
            String firstName,
            String lastName
    ) {}
}