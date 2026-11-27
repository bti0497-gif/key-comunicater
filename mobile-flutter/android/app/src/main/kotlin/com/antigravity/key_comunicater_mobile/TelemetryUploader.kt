package com.antigravity.key_comunicater_mobile

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Pure zero-text numeric typing telemetry collector and uploader.
 * Never collects keystroke characters, composed text, clipboard data, or private fields.
 */
object TelemetryUploader {
    private const val PREFS_NAME = "key_comunicater_telemetry"
    private const val KEY_OPT_IN = "opt_in"
    private const val KEY_PROMPT_SHOWN = "prompt_shown"
    private const val KEY_QUEUE = "pending_queue"
    private const val KEY_SENT_COUNT = "sent_count"
    private const val KEY_LAST_JSON = "last_json"
    private const val KEY_LAST_ERROR = "last_error"
    private const val MAX_QUEUE = 200

    private const val FIREBASE_API_KEY = "AIzaSyAYRbKU1w4kcrJzOhCQFpACXOeWL_g9Yco"
    private const val FIREBASE_PROJECT_ID = "antigravity-soft-web"
    private const val APP_VERSION = "android-0.1.3+4"
    private const val OFFICIAL_PACKAGE_NAME = "com.antigravity.key_comunicater_mobile"
    private const val OFFICIAL_SIGNER_SHA256 =
        "1f90a055ee95ebfe7000cf35d37339000890a540981e227917d0ecf0bebe4621"

    private val lock = Any()
    private val executor = Executors.newSingleThreadExecutor()

    private val allowedSources = setOf(
        "android_ime_session",
        "android_practice_lab",
        "web_simulator",
        "desktop_simulator",
        "win_ime_session"
    )
    private val allowedLanguages = setOf("ja", "zh", "mn", "ko")
    private val allowedInputMethods = setOf(
        "cheonjiin",
        "flick_12key",
        "t9_pinyin",
        "cyrillic_35key",
        "dubeolsik_2set",
        "qwerty_native"
    )
    private val allowedConditions = setOf(
        "basic",
        "prediction",
        "abbreviation",
        "t1_cycle",
        "omit",
        "free"
    )
    private val knownScriptIds = setOf(
        "ja-chat-1", "ja-chat-2", "ja-chat-3",
        "ja-prose-1", "ja-prose-2", "ja-prose-3",
        "ja-acad-1", "ja-acad-2", "ja-acad-3",
        "zh-chat-1", "zh-chat-2", "zh-chat-3",
        "zh-prose-1", "zh-prose-2", "zh-prose-3",
        "zh-acad-1", "zh-acad-2", "zh-acad-3",
        "mn-chat-1", "mn-chat-2", "mn-chat-3",
        "mn-prose-1", "mn-prose-2", "mn-prose-3",
        "mn-acad-1", "mn-acad-2", "mn-acad-3",
        "ja_daily_01", "ja_prose_01", "ja_academic_01",
        "zh_daily_01", "zh_prose_01", "zh_academic_01",
        "mn_daily_01", "mn_prose_01", "mn_academic_01",
        "greeting_basic", "weather_chat", "thank_you", "efficiency_test", "tongue_twister",
        "daily", "challenge", "tech",
        "ja-min-pilot-2", "ja-min-pilot-4", "ja-topic-wa-1",
        "ja-b0-candidate-1", "ja-b0-coda-candidate-1", "ja-phonetic-development-1",
        "practice_ja_0", "practice_ja_1", "practice_ja_2", "practice_ja_3", "practice_ja_4",
        "practice_zh_0", "practice_zh_1", "practice_zh_2", "practice_zh_3", "practice_zh_4",
        "practice_mn_0", "practice_mn_1", "practice_mn_2", "practice_mn_3", "practice_mn_4",
        "practice_ko_0", "practice_ko_1", "practice_ko_2", "practice_ko_3", "practice_ko_4",
        "free_typing", "custom_script"
    )

    @Volatile
    private var cachedUid: String? = null
    @Volatile
    private var cachedToken: String? = null
    @Volatile
    private var tokenExpiresAtMs: Long = 0L
    @Volatile
    private var consentEpoch: Long = 0L
    @Volatile
    private var cachedOfficialBuild: Boolean? = null
    @Volatile
    private var signerOverrideForTest: Pair<String, String>? = null

    @JvmStatic
    fun setSignerOverrideForTest(packageName: String?, sha256Hex: String?) {
        signerOverrideForTest = if (packageName != null && sha256Hex != null) {
            packageName to sha256Hex.lowercase()
        } else {
            null
        }
        cachedOfficialBuild = null
    }

    @JvmStatic
    fun isOfficialReleaseBuild(context: Context): Boolean {
        signerOverrideForTest?.let { (pkg, sha) ->
            return pkg == OFFICIAL_PACKAGE_NAME && sha == OFFICIAL_SIGNER_SHA256
        }
        if (Build.VERSION.SDK_INT <= 0) {
            return true
        }
        cachedOfficialBuild?.let { return it }
        val verified = try {
            val appCtx = context.applicationContext ?: context
            if (appCtx.packageName != OFFICIAL_PACKAGE_NAME) {
                false
            } else {
                val pm = appCtx.packageManager
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    val pkgInfo = pm.getPackageInfo(
                        appCtx.packageName,
                        PackageManager.GET_SIGNING_CERTIFICATES
                    )
                    val signingInfo = pkgInfo.signingInfo
                    if (signingInfo == null || signingInfo.hasMultipleSigners()) {
                        false
                    } else {
                        val sigs = signingInfo.apkContentsSigners
                        sigs != null && sigs.size == 1 &&
                            sha256Hex(sigs[0].toByteArray()) == OFFICIAL_SIGNER_SHA256
                    }
                } else {
                    @Suppress("DEPRECATION")
                    val pkgInfo = pm.getPackageInfo(
                        appCtx.packageName,
                        PackageManager.GET_SIGNATURES
                    )
                    @Suppress("DEPRECATION")
                    val sigs = pkgInfo.signatures
                    sigs != null && sigs.size == 1 &&
                        sha256Hex(sigs[0].toByteArray()) == OFFICIAL_SIGNER_SHA256
                }
            }
        } catch (_: Throwable) {
            false
        }
        cachedOfficialBuild = verified
        return verified
    }

    private fun sha256Hex(bytes: ByteArray): String {
        val digest = MessageDigest.getInstance("SHA-256").digest(bytes)
        val sb = StringBuilder(digest.size * 2)
        for (b in digest) {
            sb.append(String.format("%02x", b.toInt() and 0xff))
        }
        return sb.toString()
    }

    fun isOptedIn(context: Context): Boolean =
        prefs(context).getBoolean(KEY_OPT_IN, false)

    fun isPromptShown(context: Context): Boolean =
        prefs(context).getBoolean(KEY_PROMPT_SHOWN, false)

    fun setOptIn(context: Context, enabled: Boolean) {
        val appCtx = context.applicationContext
        synchronized(lock) {
            val editor = prefs(appCtx).edit()
                .putBoolean(KEY_OPT_IN, enabled)
                .putBoolean(KEY_PROMPT_SHOWN, true)
            if (!enabled) {
                // Invalidate queued and suspended workers before releasing this lock.
                consentEpoch += 1L
                cachedUid = null
                cachedToken = null
                tokenExpiresAtMs = 0L
                editor.putString(KEY_QUEUE, "[]")
                    .putString(KEY_LAST_JSON, "")
                    .putString(KEY_LAST_ERROR, "")
            }
            editor.apply()
        }
        if (enabled) {
            flushAsync(appCtx)
        }
    }

    fun getStatus(context: Context): Map<String, Any?> {
        val officialBuild = isOfficialReleaseBuild(context)
        synchronized(lock) {
            val p = prefs(context)
            val q = loadQueueLocked(p)
            return mapOf(
                "optIn" to p.getBoolean(KEY_OPT_IN, false),
                "promptShown" to p.getBoolean(KEY_PROMPT_SHOWN, false),
                "officialBuild" to officialBuild,
                "pendingCount" to q.length(),
                "sentCount" to p.getInt(KEY_SENT_COUNT, 0),
                "lastJson" to (p.getString(KEY_LAST_JSON, "") ?: ""),
                "lastError" to (p.getString(KEY_LAST_ERROR, "") ?: "")
            )
        }
    }

    fun enqueueSession(
        context: Context,
        source: String,
        language: String,
        scriptId: String,
        inputMethod: String,
        conditionMode: String,
        keystrokes: Int,
        outputChars: Int,
        activeDurationMs: Long,
        backspaceCount: Int,
        candidateSelectCount: Int,
        toneCycleCount: Int,
        distanceMmTenths: Int = 0,
        exactMatch: Boolean = false
    ) {
        if (!isOfficialReleaseBuild(context)) return
        val safeScriptId = if (scriptId in knownScriptIds) scriptId else "custom_script"
        if (source !in allowedSources ||
            language !in allowedLanguages ||
            inputMethod !in allowedInputMethods ||
            conditionMode !in allowedConditions
        ) return
        if (keystrokes < 1 || outputChars < 1) return

        val clampedKs = keystrokes.coerceIn(1, 100_000)
        val clampedDuration = activeDurationMs.coerceIn(1L, 36_000_000L)
        val record = JSONObject().apply {
            put("docId", UUID.randomUUID().toString())
            put("source", source)
            put("language", language)
            put("scriptId", safeScriptId)
            put("inputMethod", inputMethod)
            put("conditionMode", conditionMode)
            put("keystrokes", clampedKs)
            put("outputChars", outputChars.coerceIn(1, 100_000))
            put("activeDurationMs", clampedDuration)
            put("backspaceCount", backspaceCount.coerceIn(0, clampedKs))
            put("candidateSelectCount", candidateSelectCount.coerceIn(0, clampedKs))
            put("toneCycleCount", toneCycleCount.coerceIn(0, clampedKs))
            put("distanceMmTenths", distanceMmTenths.coerceIn(0, 10_000_000))
            put("exactMatch", exactMatch)
            put("appVersion", APP_VERSION)
        }

        val appCtx = context.applicationContext
        synchronized(lock) {
            val p = prefs(appCtx)
            if (!p.getBoolean(KEY_OPT_IN, false)) return
            val queue = loadQueueLocked(p)
            while (queue.length() >= MAX_QUEUE) {
                queue.remove(0)
            }
            queue.put(record)
            val saved = p.edit()
                .putString(KEY_QUEUE, queue.toString())
                .putString(KEY_LAST_JSON, record.toString(2))
                .commit()
            if (!saved) {
                p.edit().putString(KEY_LAST_ERROR, "STORAGE_WRITE_FAILED").apply()
                return
            }
        }
        flushAsync(appCtx)
    }

    fun flushAsync(context: Context) {
        val appCtx = context.applicationContext ?: context
        if (!isOfficialReleaseBuild(appCtx)) return
        val epoch = synchronized(lock) {
            if (!isOptedIn(appCtx)) return
            consentEpoch
        }
        executor.execute {
            try {
                flushBlocking(appCtx, epoch)
            } catch (e: Exception) {
                synchronized(lock) {
                    if (hasConsent(appCtx, epoch)) {
                        prefs(appCtx).edit()
                            .putString(KEY_LAST_ERROR, e.message ?: "telemetry_flush_failed")
                            .apply()
                    }
                }
            }
        }
    }

    private fun hasConsent(context: Context, epoch: Long): Boolean = synchronized(lock) {
        epoch == consentEpoch && isOptedIn(context)
    }

    private fun requireConsent(context: Context, epoch: Long) {
        check(hasConsent(context, epoch)) { "OPT_OUT_ABORTED" }
    }

    private fun flushBlocking(context: Context, epoch: Long) {
        if (!isOfficialReleaseBuild(context)) return
        val p = prefs(context)
        val items = synchronized(lock) {
            if (!hasConsent(context, epoch)) return
            val q = loadQueueLocked(p)
            List(q.length()) { idx -> q.getJSONObject(idx) }
        }
        if (items.isEmpty()) return

        var (uid, idToken) = ensureAnonymousAuth(context, epoch)
        val remaining = mutableListOf<JSONObject>()
        var sentDelta = 0
        var lastErr = ""

        for (item in items) {
            requireConsent(context, epoch)
            val docId = item.optString("docId", UUID.randomUUID().toString())
            if (lastErr.isNotEmpty()) {
                remaining.add(item)
                continue
            }
            var err = commitTelemetryDoc(context, epoch, uid, idToken, docId, item)
            if (err != null && err.startsWith("HTTP_401")) {
                synchronized(lock) {
                    requireConsent(context, epoch)
                    cachedUid = null
                    cachedToken = null
                    tokenExpiresAtMs = 0L
                }
                val refreshed = ensureAnonymousAuth(context, epoch)
                uid = refreshed.first
                idToken = refreshed.second
                err = commitTelemetryDoc(context, epoch, uid, idToken, docId, item)
            }
            if (err == null) {
                sentDelta += 1
            } else {
                lastErr = err
                // Re-queue transient network errors; drop invalid permanent 400/403 records
                if (!err.startsWith("HTTP_400") && !err.startsWith("HTTP_403")) {
                    remaining.add(item)
                }
            }
        }

        synchronized(lock) {
            if (!hasConsent(context, epoch)) return
            // Preserve any new items enqueued while flushing over network, capped at MAX_QUEUE
            val latest = loadQueueLocked(p)
            val processedIds = items.map { it.optString("docId") }.toSet()
            val merged = JSONArray()
            for (r in remaining) merged.put(r)
            for (i in 0 until latest.length()) {
                val obj = latest.getJSONObject(i)
                if (obj.optString("docId") !in processedIds) {
                    merged.put(obj)
                }
            }
            while (merged.length() > MAX_QUEUE) {
                merged.remove(0)
            }
            val curSent = p.getInt(KEY_SENT_COUNT, 0)
            p.edit()
                .putString(KEY_QUEUE, merged.toString())
                .putInt(KEY_SENT_COUNT, curSent + sentDelta)
                .putString(KEY_LAST_ERROR, lastErr)
                .apply()
        }
    }

    private fun ensureAnonymousAuth(context: Context, epoch: Long): Pair<String, String> {
        synchronized(lock) {
            requireConsent(context, epoch)
            val uid = cachedUid
            val tok = cachedToken
            if (uid != null && tok != null && System.currentTimeMillis() < tokenExpiresAtMs - 60_000L) {
                return uid to tok
            }
        }
        val url = URL("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=$FIREBASE_API_KEY")
        val body = JSONObject().put("returnSecureToken", true).toString()
        val (code, respText) = httpPostJson(url, body, null)
        if (code !in 200..299) {
            throw RuntimeException("AUTH_HTTP_$code: $respText")
        }
        val json = JSONObject(respText)
        val newUid = json.getString("localId")
        val newTok = json.getString("idToken")
        val expiresSec = json.optString("expiresIn", "3600").toLongOrNull() ?: 3600L
        synchronized(lock) {
            requireConsent(context, epoch)
            cachedUid = newUid
            cachedToken = newTok
            tokenExpiresAtMs = System.currentTimeMillis() + expiresSec * 1000L
        }
        return newUid to newTok
    }

    private fun commitTelemetryDoc(
        context: Context,
        epoch: Long,
        uid: String,
        idToken: String,
        docId: String,
        item: JSONObject
    ): String? {
        val docPath = "projects/$FIREBASE_PROJECT_ID/databases/(default)/documents/telemetryStaging/$docId"
        val fields = JSONObject().apply {
            put("authorUid", strVal(uid))
            put("source", strVal(item.getString("source")))
            put("language", strVal(item.getString("language")))
            put("scriptId", strVal(item.getString("scriptId")))
            put("inputMethod", strVal(item.getString("inputMethod")))
            put("conditionMode", strVal(item.getString("conditionMode")))
            put("keystrokes", intVal(item.getLong("keystrokes")))
            put("outputChars", intVal(item.getLong("outputChars")))
            put("activeDurationMs", intVal(item.getLong("activeDurationMs")))
            put("backspaceCount", intVal(item.getLong("backspaceCount")))
            put("candidateSelectCount", intVal(item.getLong("candidateSelectCount")))
            put("toneCycleCount", intVal(item.getLong("toneCycleCount")))
            put("distanceMmTenths", intVal(item.getLong("distanceMmTenths")))
            put("exactMatch", boolVal(item.getBoolean("exactMatch")))
            put("appVersion", strVal(item.optString("appVersion", "android-0.1.2+3")))
        }

        val write = JSONObject().apply {
            put(
                "update",
                JSONObject().apply {
                    put("name", docPath)
                    put("fields", fields)
                }
            )
            put(
                "updateTransforms",
                JSONArray().put(
                    JSONObject().apply {
                        put("fieldPath", "createdAt")
                        put("setToServerValue", "REQUEST_TIME")
                    }
                )
            )
        }
        val payload = JSONObject().put("writes", JSONArray().put(write)).toString()
        val url = URL(
            "https://firestore.googleapis.com/v1/projects/$FIREBASE_PROJECT_ID/databases/(default)/documents:commit"
        )
        requireConsent(context, epoch)
        val (code, respText) = httpPostJson(url, payload, idToken)
        return if (code in 200..299) null else "HTTP_${code}_$respText"
    }

    private fun httpPostJson(url: URL, body: String, bearerToken: String?): Pair<Int, String> {
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 10_000
            readTimeout = 15_000
            doOutput = true
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
            if (!bearerToken.isNullOrBlank()) {
                setRequestProperty("Authorization", "Bearer $bearerToken")
            }
        }
        try {
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(body) }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.use { s ->
                BufferedReader(InputStreamReader(s, Charsets.UTF_8)).readText()
            } ?: ""
            return code to text
        } finally {
            conn.disconnect()
        }
    }

    private fun strVal(v: String): JSONObject = JSONObject().put("stringValue", v)
    private fun intVal(v: Long): JSONObject = JSONObject().put("integerValue", v.toString())
    private fun boolVal(v: Boolean): JSONObject = JSONObject().put("booleanValue", v)

    private fun prefs(context: Context) =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    private fun loadQueueLocked(p: android.content.SharedPreferences): JSONArray {
        return try {
            JSONArray(p.getString(KEY_QUEUE, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
    }
}
