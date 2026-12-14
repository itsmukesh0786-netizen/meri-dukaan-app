package com.meridukaan.app.data.local.entities

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "customers")
data class CustomerEntity(
    @PrimaryKey
    val id: String,
    val name: String,
    val phone: String = "",
    val address: String = "",
    val balance: Double = 0.0,
    val updatedAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "customer_transactions")
data class CustomerTransactionEntity(
    @PrimaryKey
    val id: String,
    val customerId: String,
    val date: Long = System.currentTimeMillis(),
    val type: String, // "sale", "payment", "opening"
    val amount: Double,
    val note: String = ""
)
