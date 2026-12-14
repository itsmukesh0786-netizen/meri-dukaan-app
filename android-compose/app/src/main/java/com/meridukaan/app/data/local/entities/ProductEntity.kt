package com.meridukaan.app.data.local.entities

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "products")
data class ProductEntity(
    @PrimaryKey
    val id: String,
    val sku: String,
    val name: String,
    val category: String,
    val purchasePrice: Double,
    val salePrice: Double,
    val qty: Double,
    val minStock: Double = 5.0,
    val unit: String = "पीस",
    val updatedAt: Long = System.currentTimeMillis()
)
