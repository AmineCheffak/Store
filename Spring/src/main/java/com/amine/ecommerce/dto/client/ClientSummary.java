package com.amine.ecommerce.dto.client;

import java.util.Date;
import java.util.UUID;

public record ClientSummary(
        UUID id,
        String username,
        String firstName,
        String lastName,
        String email,
        String phone,
        int age,
        String address,
        String avatar,
        Date dateCreate,
        String role
) {
}
