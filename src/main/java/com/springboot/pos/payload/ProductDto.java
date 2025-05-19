package com.springboot.pos.payload;

import jakarta.persistence.Column;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Data;

import java.math.BigDecimal;
import java.util.Date;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import org.springframework.web.multipart.MultipartFile;

@Data
public class ProductDto {
    private Long id;

    private int lowStockThreshold;
    private int lowStockMinimumOrder;
    private Date createdAt;
    private Date updatedAt;

    @NotEmpty
    @Size(min = 2, message = "name should have at least 2 characters")
    private String name;

    @NotNull
    @Pattern(regexp = "AVAILABLE|NOT_AVAILABLE",
            message = "Status must be either 'AVAILABLE' or 'NOT_AVAILABLE'")
    private String status;

    @NotNull
    private int stock;

    private String description;

    private String imageUrl;

    private MultipartFile image; // Add this field to handle file uploads

    @NotNull
    private BigDecimal price;

    private int reservedStock;
    private String categoryName;
    private String supplierName;
}