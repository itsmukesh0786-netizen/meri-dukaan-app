package com.meridukaan.app.data.local.entities

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "sales")
data class SaleEntity(
    @PrimaryKey
    val id: String,
    val invoiceNo: String,
    val date: Long = System.currentTimeMillis(),
    val customerId: String = "",
    val customerName: String = "नकद ग्राहक",
    val customerPhone: String = "",
    val itemsJson: String, // serialized CartItem list
    val subtotal: Double,
    val discount: Double,
    val total: Double,
    val paid: Double,
    val due: Double,
    val paymentMode: String,
    val profit: Double,
    val userId: String,
    val userName: String
)
