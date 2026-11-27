package com.antigravity.key_comunicater_mobile

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.view.inputmethod.InputMethodManager
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private val channelName = "com.antigravity.keycomunicater/ime"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "openImeSettings" -> {
                        try {
                            val intent = Intent(Settings.ACTION_INPUT_METHOD_SETTINGS)
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            startActivity(intent)
                            result.success(true)
                        } catch (e: Exception) {
                            result.error("ERR_SETTINGS", e.message, null)
                        }
                    }
                    "showImePicker" -> {
                        try {
                            val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
                            imm.showInputMethodPicker()
                            result.success(true)
                        } catch (e: Exception) {
                            result.error("ERR_PICKER", e.message, null)
                        }
                    }
                    "getImeStatus" -> {
                        try {
                            val imm = getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager
                            val enabledList = imm.enabledInputMethodList.map { it.packageName }
                            val isEnabled = enabledList.contains(packageName)
                            val defaultIme = Settings.Secure.getString(
                                contentResolver,
                                Settings.Secure.DEFAULT_INPUT_METHOD
                            ) ?: ""
                            val isSelected = defaultIme.startsWith(packageName)
                            result.success(
                                mapOf(
                                    "enabled" to isEnabled,
                                    "selected" to isSelected,
                                    "defaultIme" to defaultIme
                                )
                            )
                        } catch (e: Exception) {
                            result.success(
                                mapOf(
                                    "enabled" to false,
                                    "selected" to false,
                                    "defaultIme" to ""
                                )
                            )
                        }
                    }
                    "openUrl" -> {
                        val url = call.argument<String>("url")
                        if (url.isNullOrBlank()) {
                            result.error("ERR_URL", "Missing url", null)
                        } else {
                            try {
                                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                                startActivity(intent)
                                result.success(true)
                            } catch (e: Exception) {
                                result.error("ERR_URL_OPEN", e.message, null)
                            }
                        }
                    }
                    "getTelemetryStatus" -> {
                        TelemetryUploader.flushAsync(applicationContext)
                        result.success(TelemetryUploader.getStatus(applicationContext))
                    }
                    "setTelemetryOptIn" -> {
                        val enabled = call.argument<Boolean>("enabled") ?: false
                        TelemetryUploader.setOptIn(applicationContext, enabled)
                        result.success(TelemetryUploader.getStatus(applicationContext))
                    }
                    "flushTelemetryNow" -> {
                        TelemetryUploader.flushAsync(applicationContext)
                        result.success(TelemetryUploader.getStatus(applicationContext))
                    }
                    "recordPracticeSession" -> {
                        val language = call.argument<String>("language") ?: "ja"
                        val scriptId = call.argument<String>("scriptId") ?: "practice_0"
                        val inputMethod = call.argument<String>("inputMethod") ?: "cheonjiin"
                        val conditionMode = call.argument<String>("conditionMode") ?: "basic"
                        val keystrokes = (call.argument<Number>("keystrokes"))?.toInt() ?: 0
                        val outputChars = (call.argument<Number>("outputChars"))?.toInt() ?: 0
                        val activeDurationMs = (call.argument<Number>("activeDurationMs"))?.toLong() ?: 1L
                        val backspaceCount = (call.argument<Number>("backspaceCount"))?.toInt() ?: 0
                        val candidateSelectCount = (call.argument<Number>("candidateSelectCount"))?.toInt() ?: 0
                        val toneCycleCount = (call.argument<Number>("toneCycleCount"))?.toInt() ?: 0
                        val distanceMmTenths = (call.argument<Number>("distanceMmTenths"))?.toInt() ?: 0
                        val exactMatch = call.argument<Boolean>("exactMatch") ?: false
                        TelemetryUploader.enqueueSession(
                            context = applicationContext,
                            source = "android_practice_lab",
                            language = language,
                            scriptId = scriptId,
                            inputMethod = inputMethod,
                            conditionMode = conditionMode,
                            keystrokes = keystrokes,
                            outputChars = outputChars,
                            activeDurationMs = activeDurationMs,
                            backspaceCount = backspaceCount,
                            candidateSelectCount = candidateSelectCount,
                            toneCycleCount = toneCycleCount,
                            distanceMmTenths = distanceMmTenths,
                            exactMatch = exactMatch
                        )
                        result.success(TelemetryUploader.getStatus(applicationContext))
                    }
                    else -> result.notImplemented()
                }
            }
    }
}
