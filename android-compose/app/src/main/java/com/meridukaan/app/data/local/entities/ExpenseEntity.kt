package com.meridukaan.app.data.local.entities

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "expenses")
data class ExpenseEntity(
    @PrimaryKey
    val id: String,
    val date: String, // YYYY-MM-DD
    val category: String,
    val amount: Double,
    val note: String = "",
    val createdBy: String = "मालिक",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "users")
data class UserEntity(
    @PrimaryKey
    val id: String,
    val name: String,
    val username: String,
    val role: String, // "owner", "admin", "cashier", "inventory"
    val pinHash: String, // SHA-256 hashed PIN
    val active: Boolean = true,
    val createdAt: Long = System.currentTimeMillis()
)
