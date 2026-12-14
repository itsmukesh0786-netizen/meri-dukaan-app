package com.meridukaan.app.data.remote

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class RemoteConfigManager(private val context: Context) {

    private val prefs: SharedPreferences = context.getSharedPreferences("meri_dukaan_remote_config", Context.MODE_PRIVATE)
    private val client = UpdateApiClient()

    val currentInstalledVersion: String = "1.0.0"
    val currentInstalledVersionCode: Int = 100

    private val _featureFlags = MutableStateFlow<Map<String, Boolean>>(loadCachedFlags())
    val featureFlags: StateFlow<Map<String, Boolean>> = _featureFlags

    private val _latestRelease = MutableStateFlow<AppVersionResponse?>(null)
    val latestRelease: StateFlow<AppVersionResponse?> = _latestRelease

    suspend fun checkForUpdates(): Boolean {
        val release = client.fetchLatestVersion()
        if (release != null) {
            _latestRelease.value = release
        }

        val features = client.fetchRemoteFeatures()
        if (features.isNotEmpty()) {
            val map = features.associate { it.key to it.enabled }
            saveFlags(map)
            _featureFlags.value = map
        }

        return release != null && compareVersions(currentInstalledVersion, release.version) < 0
    }

    fun isFeatureEnabled(key: String, defaultValue: Boolean = false): Boolean {
        return _featureFlags.value[key] ?: prefs.getBoolean(key, defaultValue)
    }

    private fun saveFlags(map: Map<String, Boolean>) {
        val editor = prefs.edit()
        map.forEach { (k, v) -> editor.putBoolean(k, v) }
        editor.apply()
    }

    private fun loadCachedFlags(): Map<String, Boolean> {
        val map = mutableMapOf<String, Boolean>()
        prefs.all.forEach { (k, v) ->
            if (v is Boolean) map[k] = v
        }
        return map
    }

    companion object {
        fun compareVersions(v1: String, v2: String): Int {
            val parts1 = v1.replace("v", "").split(".").map { it.toIntOrNull() ?: 0 }
            val parts2 = v2.replace("v", "").split(".").map { it.toIntOrNull() ?: 0 }
            val maxLen = maxOf(parts1.size, parts2.size)

            for (i in 0 until maxLen) {
                val n1 = parts1.getOrElse(i) { 0 }
                val n2 = parts2.getOrElse(i) { 0 }
                if (n1 < n2) return -1
                if (n1 > n2) return 1
            }
            return 0
        }
    }
}
