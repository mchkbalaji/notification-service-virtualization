package com.indusind.transaction.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CardSettingUpdateRequest {

    @NotBlank(message = "Setting name is required ('isFrozen', 'onlineEnabled', or 'internationalEnabled')")
    private String setting;

    @NotNull(message = "Setting value is required")
    private Boolean value;

    // Required when setting isFrozen to false (unfreezing card)
    private String otp;
}
