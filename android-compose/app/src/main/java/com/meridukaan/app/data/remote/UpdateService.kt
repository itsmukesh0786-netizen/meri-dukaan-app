package com.meridukaan.app.data.remote

import com.google.gson.annotations.SerializedName
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import com.google.gson.Gson

data class AppVersionResponse(
    val version: String,
    val versionCode: Int,
    val minSupportedVersion: String,
    val releaseDate: String,
    val mandatory: Boolean,
    val apkDownloadUrl: String,
    val aabDownloadUrl: String,
    val apkSizeMb: Double,
    val title: String,
    val highlights: List<String>,
    val featuresAdded: List<String>,
    val improvements: List<String>,
    val securityFixes: List<String>,
    val checksumSha256: String
)

data class RemoteFeatureDto(
    val key: String,
    val name: String,
    val description: String,
    val enabled: Boolean,
    val category: String,
    val minVersionRequired: String
)

data class ApiResponse<T>(
    val success: Boolean,
    val data: T
)

/**
 * Lightweight, zero-dependency HTTP client for Android to check updates & remote flags
 */
class UpdateApiClient(private val baseUrl: String = "https://ais-dev-fhjnvirb4xhrtmofs3gezd-919286898653.asia-east1.run.app") {

    private val gson = Gson()

    suspend fun fetchLatestVersion(): AppVersionResponse? = withContext(Dispatchers.IO) {
        try {
            val url = URL("$baseUrl/api/app-version")
            val conn = url.openConnection() as HttpURLConnection
            conn.requestMethod = "GET"
            conn.connectTimeout = 8000
            conn.readTimeout = 8000

            if (conn.responseCode == 200) {
                val reader = BufferedReader(InputStreamReader(conn.inputStream))
                val json = reader.readText()
                reader.close()
                val responseType = object : com.google.gson.reflect.TypeToken<ApiResponse<AppVersionResponse>>() {}.type
                val res: ApiResponse<AppVersionResponse> = gson.fromJson(json, responseType)
                return@withContext res.data
            }
            null
        } catch (e: Exception) {
            e.printStackTrace()
            null
        }
    }

    suspend fun fetchRemoteFeatures(): List<RemoteFeatureDto> = withContext(Dispatchers.IO) {
        try {
            val url = URL("$baseUrl/api/remote-features")
            val conn = url.openConnection() as HttpURLConnection
            conn.requestMethod = "GET"
            conn.connectTimeout = 8000
            conn.readTimeout = 8000

            if (conn.responseCode == 200) {
                val reader = BufferedReader(InputStreamReader(conn.inputStream))
                val json = reader.readText()
                reader.close()
                val responseType = object : com.google.gson.reflect.TypeToken<ApiResponse<List<RemoteFeatureDto>>>() {}.type
                val res: ApiResponse<List<RemoteFeatureDto>> = gson.fromJson(json, responseType)
                return@withContext res.data
            }
            emptyList()
        } catch (e: Exception) {
            e.printStackTrace()
            emptyList()
        }
    }
}
