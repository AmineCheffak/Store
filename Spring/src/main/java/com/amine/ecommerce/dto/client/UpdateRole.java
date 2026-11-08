package com.amine.ecommerce.dto.client;

import com.amine.ecommerce.entities.Enums.Role;
import jakarta.validation.constraints.NotNull;

public record UpdateRole(
        @NotNull Role role
) {
}
