package com.antigravity.key_comunicater_mobile

import android.os.Build
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.view.ViewTreeObserver
import android.view.WindowInsets
import android.view.inputmethod.InputMethodManager
import android.view.inputmethod.InputMethodSubtype
import android.graphics.Color
import android.graphics.Typeface
import android.inputmethodservice.InputMethodService
import android.text.InputType
import android.view.inputmethod.EditorInfo
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.widget.Button
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.PopupMenu
import android.widget.TextView
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader

class CheonjiinImeService : InputMethodService() {

    private enum class LangMode { JA, ZH, MN, KO }

    private data class ZhEntry(
        val hanzi: String,
        val syllables: List<String>,
        val tones: List<Int>,
        val freq: Int
    )

    private data class MergeablePrevKo(
        val cho: String,
        val vowelState: String,
        val jong: String,
        val group: String,
        val tapMs: Long,
        val syllable: String
    )

    private var mode: LangMode = LangMode.JA
    private var activeTone: Int = 0 // 0=none, 1..4=tones

    // Hangul Cheonjiin syllable state
    private var cho: String = ""
    private var vowelState: String = ""
    private var jong: String = ""
    private var lastKeyGroup: String = ""
    private var lastTapMs: Long = 0L
    private var mergeablePrevKo: MergeablePrevKo? = null

    // Accumulated reading buffer for JA / ZH chunks
    private var committedHangulBuffer: String = ""
    private val zhLockedChunks = mutableListOf<Pair<String, Int>>() // (hangul, tone)

    // Mongolian 12-key state
    private var awaitingMnVowelCommitSelection = false
    private var mnPendingVowel: String = ""
    private var mnCycleIdx: Int = 0
    private var mnUpperNext: Boolean = false
    private var mnPendingUpper: Boolean = false
    private var mnCycleUpper: Boolean = false

    // Parallel Hangul shadow buffer for Mongolian seamless Korean shorthand
    private var mnShadowCho: String = ""
    private var mnShadowVowel: String = ""
    private var mnShadowJong: String = ""
    private var mnShadowCommitted: String = ""
    private var mnShadowLastGroup: String = ""
    private var mnShadowLastTapMs: Long = 0L
    private var mnWordCommittedChars: Int = 0

    private var currentAppContext: String = "default"

    // Dictionaries loaded from assets
    private val jaDict = mutableMapOf<String, List<String>>()
    private val zhPinyinMap = mutableMapOf<String, List<String>>()
    private val zhDict = mutableListOf<ZhEntry>()
    private var dictsLoaded = false

    // UI references
    private var statusLabel: TextView? = null
    private var candidateRow: LinearLayout? = null
    private var toneButton: Button? = null
    private var langButton: Button? = null

    private val choList = listOf(
        "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ",
        "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"
    )
    private val jungList = listOf(
        "ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ",
        "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ"
    )
    private val jongList = listOf(
        "", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ",
        "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ", "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ",
        "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"
    )

    private val consonantGroups = mapOf(
        "ㄱㅋ" to listOf("ㄱ", "ㅋ", "ㄲ"),
        "ㄴㄹ" to listOf("ㄴ", "ㄹ"),
        "ㄷㅌ" to listOf("ㄷ", "ㅌ", "ㄸ"),
        "ㅂㅍ" to listOf("ㅂ", "ㅍ", "ㅃ"),
        "ㅅㅎ" to listOf("ㅅ", "ㅎ", "ㅆ"),
        "ㅈㅊ" to listOf("ㅈ", "ㅊ", "ㅉ"),
        "ㅇㅁ" to listOf("ㅇ", "ㅁ")
    )

    private val mnConsonantGroups = mapOf(
        "ㄱㅋ" to listOf("г", "х", "к"),
        "ㄴㄹ" to listOf("н", "л", "р"),
        "ㄷㅌ" to listOf("д", "т"),
        "ㅂㅍ" to listOf("б", "в", "п", "ф"),
        "ㅅㅎ" to listOf("с", "ш", "щ"),
        "ㅈㅊ" to listOf("ж", "з", "ц", "ч"),
        "ㅇㅁ" to listOf("м", "ь", "ъ")
    )

    private val compoundJong = mapOf(
        "ㄱ|ㅅ" to "ㄳ",
        "ㄴ|ㅈ" to "ㄵ",
        "ㄴ|ㅎ" to "ㄶ",
        "ㄹ|ㄱ" to "ㄺ",
        "ㄹ|ㅁ" to "ㄻ",
        "ㄹ|ㅂ" to "ㄼ",
        "ㄹ|ㅅ" to "ㄽ",
        "ㄹ|ㅌ" to "ㄾ",
        "ㄹ|ㅍ" to "ㄿ",
        "ㄹ|ㅎ" to "ㅀ",
        "ㅂ|ㅅ" to "ㅄ"
    )

    private val splitCompoundJong = mapOf(
        "ㄳ" to ("ㄱ" to "ㅅ"),
        "ㄵ" to ("ㄴ" to "ㅈ"),
        "ㄶ" to ("ㄴ" to "ㅎ"),
        "ㄺ" to ("ㄹ" to "ㄱ"),
        "ㄻ" to ("ㄹ" to "ㅁ"),
        "ㄼ" to ("ㄹ" to "ㅂ"),
        "ㄽ" to ("ㄹ" to "ㅅ"),
        "ㄾ" to ("ㄹ" to "ㅌ"),
        "ㄿ" to ("ㄹ" to "ㅍ"),
        "ㅀ" to ("ㄹ" to "ㅎ"),
        "ㅄ" to ("ㅂ" to "ㅅ")
    )

    private val topicWaSubjects = setOf(
        "わたしわ", "ぼくわ", "かれわ", "かのじょわ", "これわ",
        "それわ", "あれわ", "きょうわ", "あしたわ", "ここわ",
        "にほんわ", "かんこくわ", "わがはいわ"
    )

    private var inputManager: InputMethodManager? = null

    // Zero-text numeric telemetry session counters (never stores characters or text)
    private var sessionKeystrokes = 0
    private var sessionBackspaces = 0
    private var sessionCandidateSelects = 0
    private var sessionToneCycles = 0
    private var sessionOutputChars = 0
    private var sessionActiveDurationMs = 0L
    private var sessionLastActionMs = 0L

    private fun resetSessionTelemetry() {
        sessionKeystrokes = 0
        sessionBackspaces = 0
        sessionCandidateSelects = 0
        sessionToneCycles = 0
        sessionOutputChars = 0
        sessionActiveDurationMs = 0L
        sessionLastActionMs = 0L
    }

    private fun recordImeTap(
        isBackspace: Boolean = false,
        isCandidateSelect: Boolean = false,
        isToneCycle: Boolean = false
    ) {
        if (privateEditor || !TelemetryUploader.isOptedIn(this)) return
        val now = android.os.SystemClock.elapsedRealtime()
        sessionKeystrokes += 1
        if (isBackspace) sessionBackspaces += 1
        if (isCandidateSelect) sessionCandidateSelects += 1
        if (isToneCycle) sessionToneCycles += 1
        if (sessionLastActionMs > 0L) {
            sessionActiveDurationMs += (now - sessionLastActionMs).coerceIn(1L, 5000L)
        }
        sessionLastActionMs = now
    }

    private fun recordCommittedCount(text: String) {
        if (privateEditor || !TelemetryUploader.isOptedIn(this) || text.isEmpty()) return
        sessionOutputChars += text.codePointCount(0, text.length)
    }

    private fun flushImeTelemetrySession() {
        val ks = sessionKeystrokes
        val chars = sessionOutputChars
        val bs = sessionBackspaces
        val cands = sessionCandidateSelects
        val tones = sessionToneCycles
        val activeMs = sessionActiveDurationMs
        val lang = mode.name.lowercase()
        resetSessionTelemetry()
        if (privateEditor || ks < 2 || chars < 1 || activeMs < 1L) return
        if (!TelemetryUploader.isOptedIn(this)) return
        TelemetryUploader.enqueueSession(
            context = this,
            source = "android_ime_session",
            language = lang,
            scriptId = "free_typing",
            inputMethod = "cheonjiin",
            conditionMode = "free",
            keystrokes = ks,
            outputChars = chars,
            activeDurationMs = activeMs,
            backspaceCount = bs,
            candidateSelectCount = cands,
            toneCycleCount = tones,
            distanceMmTenths = 0,
            exactMatch = false
        )
    }

    @Suppress("DEPRECATION")
    private fun languageOf(subtype: InputMethodSubtype?): LangMode? {
        val code = subtype?.locale?.substringBefore('_')?.substringBefore('-')
        return LangMode.values().firstOrNull { it.name.equals(code, ignoreCase = true) }
    }

    private fun changeLanguage(next: LangMode) {
        if (mode == next) return
        commitAllPending()
        currentInputConnection?.finishComposingText()
        flushImeTelemetrySession()
        mode = next
        resetComposition()
    }

    override fun onCurrentInputMethodSubtypeChanged(newSubtype: InputMethodSubtype?) {
        super.onCurrentInputMethodSubtypeChanged(newSubtype)
        languageOf(newSubtype)?.let { changeLanguage(it) }
    }

    @Suppress("DEPRECATION")
    private fun cycleLanguage() {
        val next = LangMode.values()[(mode.ordinal + 1) % LangMode.values().size]
        val manager = inputManager
        val info = manager?.inputMethodList?.firstOrNull { it.serviceName == javaClass.name && it.packageName == packageName }
        val subtype = info?.let { ime -> (0 until ime.subtypeCount).map { ime.getSubtypeAt(it) }
            .firstOrNull { languageOf(it) == next } }
        if (info != null && subtype != null) {
            if (Build.VERSION.SDK_INT >= 28) switchInputMethod(info.id, subtype)
            else manager.setInputMethodAndSubtype(window.window!!.attributes.token, info.id, subtype)
        }
        changeLanguage(next)
    }

    override fun onCreate() {
        super.onCreate()
        inputManager = getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager
        loadDictionariesIfNeeded()
    }

    private var privateEditor = true

    override fun onStartInput(attribute: EditorInfo?, restarting: Boolean) {
        super.onStartInput(attribute, restarting)
        val type = attribute?.inputType ?: InputType.TYPE_NULL
        val variation = type and InputType.TYPE_MASK_VARIATION
        val noPersonalized = ((attribute?.imeOptions ?: 0) and EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING) != 0
        val protect = noPersonalized || when (type and InputType.TYPE_MASK_CLASS) {
            InputType.TYPE_CLASS_TEXT -> variation in setOf(
                InputType.TYPE_TEXT_VARIATION_PASSWORD,
                InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD,
                InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD,
                InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS,
                InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS,
                InputType.TYPE_TEXT_VARIATION_URI,
                InputType.TYPE_TEXT_VARIATION_PERSON_NAME,
                InputType.TYPE_TEXT_VARIATION_POSTAL_ADDRESS,
                InputType.TYPE_TEXT_VARIATION_FILTER
            )
            else -> true
        }
        val reset = !restarting || privateEditor != protect
        if (reset) {
            if (!privateEditor) {
                commitAllPending()
                flushImeTelemetrySession()
            } else {
                resetSessionTelemetry()
            }
        }
        privateEditor = protect
        currentAppContext = attribute?.packageName?.takeIf { it.isNotBlank() } ?: "default"
        if (protect) {
            PersonalIntelligenceStore.resetSessionContext(currentAppContext)
        }
        @Suppress("DEPRECATION")
        val selected = languageOf(inputManager?.currentInputMethodSubtype)
        if (reset) {
            if (selected != null) mode = selected
            resetComposition()
        } else if (selected != null && selected != mode) changeLanguage(selected)
        else refreshUi()
    }

    override fun onEvaluateFullscreenMode(): Boolean = !privateEditor && super.onEvaluateFullscreenMode()

    override fun onFinishInput() {
        commitAllPending()
        flushImeTelemetrySession()
        PersonalIntelligenceStore.resetSessionContext(currentAppContext)
        privateEditor = true
        super.onFinishInput()
        resetComposition()
    }

    private fun resetComposition() {
        awaitingMnVowelCommitSelection = false
        cho = ""
        vowelState = ""
        jong = ""
        lastKeyGroup = ""
        lastTapMs = 0L
        mergeablePrevKo = null
        committedHangulBuffer = ""
        zhLockedChunks.clear()
        mnPendingVowel = ""
        mnCycleIdx = 0
        mnUpperNext = false
        mnPendingUpper = false
        mnCycleUpper = false
        resetMnShadow()
        activeTone = 0
        refreshUi()
    }

    private fun loadDictionariesIfNeeded() {
        if (dictsLoaded) return
        try {
            val jaRaw = readAssetText("ja-dict.json")
            val jaObj = JSONObject(jaRaw)
            val keys = jaObj.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                val arr = jaObj.getJSONArray(k)
                val list = mutableListOf<String>()
                for (i in 0 until arr.length()) {
                    list.add(arr.getString(i))
                }
                jaDict[k] = list
            }

            val pyRaw = readAssetText("zh-pinyin.json")
            val pyObj = JSONObject(pyRaw)
            val pyKeys = pyObj.keys()
            while (pyKeys.hasNext()) {
                val k = pyKeys.next()
                val arr = pyObj.getJSONArray(k)
                val list = mutableListOf<String>()
                for (i in 0 until arr.length()) {
                    list.add(arr.getString(i))
                }
                zhPinyinMap[k] = list
            }

            val zhRaw = readAssetText("zh-dict.json")
            val zhArr = JSONArray(zhRaw)
            for (i in 0 until zhArr.length()) {
                val item = zhArr.getJSONObject(i)
                val sylArr = item.getJSONArray("syllables")
                val toneArr = item.getJSONArray("tones")
                val syls = mutableListOf<String>()
                val tones = mutableListOf<Int>()
                for (j in 0 until sylArr.length()) syls.add(sylArr.getString(j))
                for (j in 0 until toneArr.length()) tones.add(toneArr.getInt(j))
                zhDict.add(
                    ZhEntry(
                        hanzi = item.getString("hanzi"),
                        syllables = syls,
                        tones = tones,
                        freq = item.optInt("freq", 100)
                    )
                )
            }
            try {
                PersonalIntelligenceStore.loadDictFromJson(readAssetText("ko-shorthand-dict.json"))
            } catch (_: Exception) {
            }
            dictsLoaded = true
        } catch (_: Exception) {
        }
    }

    private fun readAssetText(name: String): String {
        assets.open(name).use { stream ->
            BufferedReader(InputStreamReader(stream, Charsets.UTF_8)).use { reader ->
                return reader.readText()
            }
        }
    }

    override fun onCreateInputView(): View {
        loadDictionariesIfNeeded()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0F172A"))
            val side = dp(6)
            val bottom = dp(10)
            setPadding(side, side, side, bottom)
            fun updatePadding(left: Int, right: Int, lower: Int) {
                if (paddingLeft != left || paddingRight != right || paddingBottom != lower) {
                    setPadding(left, side, right, lower)
                }
            }
            fun applySafePadding(insets: WindowInsets) {
                @Suppress("DEPRECATION")
                if (Build.VERSION.SDK_INT >= 30) {
                    val remaining = insets.getInsets(WindowInsets.Type.navigationBars() or WindowInsets.Type.displayCutout())
                    // The IME's own navigation controls can be taller than the app's gesture bar.
                    val metrics = window.window?.windowManager?.currentWindowMetrics ?: return
                    val bars = WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()
                    val windowSafe = (rootWindowInsets ?: insets).getInsets(bars)
                    val displaySafe = metrics.windowInsets.getInsets(bars)
                    updatePadding(maxOf(side, remaining.left, displaySafe.left),
                        maxOf(side, remaining.right, displaySafe.right),
                        maxOf(bottom, remaining.bottom, windowSafe.bottom, displaySafe.bottom))
                } else {
                    updatePadding(maxOf(side, insets.systemWindowInsetLeft),
                        maxOf(side, insets.systemWindowInsetRight), maxOf(bottom, insets.systemWindowInsetBottom))
                }
            }
            setOnApplyWindowInsetsListener { _, insets ->
                applySafePadding(insets)
                insets
            }
            // Ancestors may consume inset dispatch. Recheck after the window's layout,
            // including when only the system navigation overlay changed.
            val layoutListener = ViewTreeObserver.OnGlobalLayoutListener {
                rootWindowInsets?.let { applySafePadding(it) }
            }
            addOnAttachStateChangeListener(object : View.OnAttachStateChangeListener {
                override fun onViewAttachedToWindow(view: View) {
                    view.viewTreeObserver.addOnGlobalLayoutListener(layoutListener)
                }
                override fun onViewDetachedFromWindow(view: View) {
                    view.viewTreeObserver.removeOnGlobalLayoutListener(layoutListener)
                }
            })
        }

        // Top bar: Mode indicator + Candidate HorizontalScrollView
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), dp(2), dp(4), dp(6))
        }

        statusLabel = TextView(this).apply {
            setTextColor(Color.parseColor("#34D399"))
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            typeface = Typeface.DEFAULT_BOLD
            setPadding(dp(8), dp(4), dp(8), dp(4))
            setBackgroundResource(R.drawable.ime_language_menu)
            isFocusable = true
            setOnClickListener { anchor -> showFeedbackMenu(anchor) }
        }
        topBar.addView(statusLabel)

        val scroll = HorizontalScrollView(this).apply {
            isHorizontalScrollBarEnabled = false
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        candidateRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(dp(6), 0, dp(6), 0)
        }
        scroll.addView(candidateRow)
        topBar.addView(scroll)
        root.addView(topBar)

        // 4x4 Cheonjiin Grid
        val rows = listOf(
            listOf("ㅣ", "ㆍ", "ㅡ", "⌫"),
            listOf("ㄱㅋ", "ㄴㄹ", "ㄷㅌ", "↵"),
            listOf("ㅂㅍ", "ㅅㅎ", "ㅈㅊ", ".,?!"),
            listOf("LANG", "ㅇㅁ", "␣", "TONE")
        )

        for (r in rows) {
            val rowLayout = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
            }
            for (key in r) {
                val btn = Button(this).apply {
                    isAllCaps = false
                    setTextColor(Color.WHITE)
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
                    typeface = Typeface.DEFAULT_BOLD
                    if (key == "TONE") {
                        setPadding(dp(2), 0, dp(2), 0)
                        maxLines = 1
                        if (android.os.Build.VERSION.SDK_INT >= 26) {
                            setAutoSizeTextTypeUniformWithConfiguration(10, 16, 1, TypedValue.COMPLEX_UNIT_SP)
                        } else {
                            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
                        }
                    }
                    val lp = LinearLayout.LayoutParams(0, dp(52), 1f)
                    lp.setMargins(dp(3), dp(3), dp(3), dp(3))
                    layoutParams = lp
                    setBackgroundColor(
                        when (key) {
                            "ㅣ", "ㆍ", "ㅡ" -> Color.parseColor("#1E3A8A")
                            "⌫", "↵", "LANG", "TONE" -> Color.parseColor("#334155")
                            else -> Color.parseColor("#1E293B")
                        }
                    )
                    text = when (key) {
                        "LANG" -> "🌐 JA"
                        "TONE" -> "한자/확정"
                        "␣" -> "␣ 다음"
                        else -> key
                    }
                    setOnClickListener { onKeyPress(key) }
                    if (key == "TONE") setOnLongClickListener {
                        if (mode != LangMode.ZH) false else {
                            onKeyPress("TONE_CLEAR")
                            true
                        }
                    }
                }
                if (key == "LANG") langButton = btn
                if (key == "TONE") toneButton = btn
                rowLayout.addView(btn)
            }
            root.addView(rowLayout)
        }

        refreshUi()
        return root
    }

    private fun showFeedbackMenu(anchor: View) {
        val popup = PopupMenu(anchor.context, anchor)
        popup.menu.add(R.string.ime_feedback_action).setOnMenuItemClickListener {
            val board = Uri.parse("https://antigravity-soft-web.web.app/").buildUpon()
                .appendQueryParameter("lang", getString(R.string.ime_feedback_portal_language))
                .appendQueryParameter("target", "android-apk")
                .fragment("feedback")
                .build()
            try {
                startActivity(Intent(Intent.ACTION_VIEW, board).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (_: ActivityNotFoundException) {
                Toast.makeText(this, R.string.ime_feedback_no_browser, Toast.LENGTH_SHORT).show()
            }
            true
        }
        popup.show()
    }

    private fun hasActiveBuffer(): Boolean =
        committedHangulBuffer.isNotEmpty() ||
            currentSyllable().isNotEmpty() ||
            zhLockedChunks.isNotEmpty() ||
            mnPendingVowel.isNotEmpty()

    override fun onUpdateSelection(
        oldSelStart: Int, oldSelEnd: Int, newSelStart: Int, newSelEnd: Int,
        candidatesStart: Int, candidatesEnd: Int
    ) {
        super.onUpdateSelection(oldSelStart, oldSelEnd, newSelStart, newSelEnd, candidatesStart, candidatesEnd)
        if (awaitingMnVowelCommitSelection) {
            awaitingMnVowelCommitSelection = false
            // Finishing the previous vowel can report a cleared span after the next key.
            // The acknowledgement keeps the same collapsed cursor. A real move still resets.
            if (oldSelStart >= 0 && oldSelStart == oldSelEnd && oldSelStart == newSelStart && newSelStart == newSelEnd &&
                candidatesStart == -1 && candidatesEnd == -1) return
        }
        val editing = when (mode) {
            LangMode.MN -> lastKeyGroup in mnConsonantGroups || mnPendingVowel.isNotEmpty()
            LangMode.KO -> currentSyllable().isNotEmpty()
            else -> false
        }
        if (editing && (newSelStart != candidatesEnd || newSelEnd != candidatesEnd || candidatesStart < 0)) {
            currentInputConnection?.finishComposingText()
            resetComposition()
        }
    }

    private fun onKeyPress(key: String) {
        val editor = currentInputConnection ?: return
        editor.beginBatchEdit()
        try {
            if (mode == LangMode.MN && lastKeyGroup in mnConsonantGroups && lastKeyGroup != key) {
                editor.finishComposingText()
                mnWordCommittedChars += 1
                lastKeyGroup = ""
            }
            if (mergeablePrevKo != null && key != mergeablePrevKo?.group) settlePreviousKo()
            when (key) {
                "LANG" -> Unit
                "⌫" -> recordImeTap(isBackspace = true)
                "TONE", "TONE_CLEAR" -> recordImeTap(isToneCycle = (mode == LangMode.ZH))
                else -> recordImeTap()
            }
            applyKey(key)
        } finally {
            editor.endBatchEdit()
        }
    }

    private fun applyKey(key: String) {
        when (key) {
            "LANG" -> cycleLanguage()
            "TONE_CLEAR" -> if (mode == LangMode.ZH) {
                activeTone = 0
                refreshUi()
            }
            "TONE" -> {
                if (mode == LangMode.ZH) {
                    if (currentSyllable().isNotEmpty()) activeTone = activeTone % 4 + 1
                    refreshUi()
                } else if (mode == LangMode.MN) {
                    mnUpperNext = !mnUpperNext
                    refreshUi()
                } else {
                    val cands = computeCandidates()
                    if (cands.isNotEmpty()) {
                        selectCandidate(cands.first())
                    } else {
                        commitAllPending()
                    }
                }
            }
            "⌫" -> {
                handleBackspace()
                if (currentSyllable().isEmpty() && activeTone != 0) {
                    activeTone = 0
                    refreshUi()
                }
            }
            "↵" -> {
                val cands = computeCandidates()
                if (cands.isNotEmpty() && hasActiveBuffer()) {
                    selectCandidate(cands.first())
                } else if (hasActiveBuffer()) {
                    commitAllPending()
                } else {
                    currentInputConnection?.sendKeyEvent(
                        KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER)
                    )
                    currentInputConnection?.sendKeyEvent(
                        KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER)
                    )
                }
            }
            "␣" -> {
                if (mode == LangMode.MN) {
                    if (mnPendingVowel.isNotEmpty()) {
                        awaitingMnVowelCommitSelection = true
                        recordCommittedCount(mnPendingVowel)
                        currentInputConnection?.commitText(mnPendingVowel, 1)
                        mnPendingVowel = ""
                        mnPendingUpper = false
                    } else {
                        recordCommittedCount(" ")
                        currentInputConnection?.commitText(" ", 1)
                    }
                    resetMnShadow()
                    lastKeyGroup = ""
                    refreshUi()
                } else if (currentSyllable().isNotEmpty()) {
                    lockCurrentSyllable()
                    refreshUi()
                } else if (hasActiveBuffer()) {
                    val cands = computeCandidates()
                    if (cands.isNotEmpty()) {
                        selectCandidate(cands.first())
                    } else {
                        commitAllPending()
                    }
                } else {
                    recordCommittedCount(" ")
                    currentInputConnection?.commitText(" ", 1)
                }
            }
            ".,?!" -> {
                commitAllPending()
                resetMnShadow()
                val punct = when (mode) {
                    LangMode.JA -> "。"
                    LangMode.ZH -> "。"
                    else -> "."
                }
                recordCommittedCount(punct)
                currentInputConnection?.commitText(punct, 1)
                refreshUi()
            }
            "ㅣ", "ㆍ", "ㅡ" -> {
                if (mode == LangMode.MN) {
                    handleMongolianVowel(key)
                } else {
                    handleHangulVowel(key)
                }
            }
            else -> {
                if (mode == LangMode.MN) {
                    handleMongolianConsonant(key)
                } else {
                    handleHangulConsonant(key)
                }
            }
        }
    }

    private fun handleMongolianVowel(v: String) {
        lastKeyGroup = ""
        mnShadowHandleVowel(v)
        val comb = mnPendingVowel.lowercase() + v
        val mapped = when (comb) {
            "ㆍ" -> "а"
            "аㆍ" -> "я"
            "аㅡ" -> "о"
            "яㅡ" -> "ё"
            "оㅣ" -> "ө"
            "ㅡ" -> "ы"
            "ыㆍ" -> "у"
            "уㆍ" -> "ю"
            "уㅣ" -> "ү"
            "ыㅣ" -> "й"
            "ㅣ" -> "и"
            "аㅣ" -> "э"
            "яㅣ" -> "е"
            else -> null
        }
        if (mapped != null) {
            if (mnPendingVowel.isEmpty()) {
                mnPendingUpper = mnUpperNext
                mnUpperNext = false
            }
            mnPendingVowel = if (mnPendingUpper) mapped.uppercase() else mapped
        } else {
            if (mnPendingVowel.isNotEmpty()) {
                recordCommittedCount(mnPendingVowel)
                currentInputConnection?.commitText(mnPendingVowel, 1)
                mnWordCommittedChars += mnPendingVowel.length
            }
            mnPendingUpper = mnUpperNext
            mnUpperNext = false
            val base = when (v) {
                "ㆍ" -> "а"
                "ㅡ" -> "ы"
                else -> "и"
            }
            mnPendingVowel = if (mnPendingUpper) base.uppercase() else base
        }
        currentInputConnection?.setComposingText(mnPendingVowel, 1)
        refreshUi()
    }

    private fun handleMongolianConsonant(group: String) {
        if (mnPendingVowel.isNotEmpty()) {
            recordCommittedCount(mnPendingVowel)
            currentInputConnection?.commitText(mnPendingVowel, 1)
            mnWordCommittedChars += mnPendingVowel.length
            mnPendingVowel = ""
            mnPendingUpper = false
        }
        val cycle = mnConsonantGroups[group] ?: return
        val now = System.currentTimeMillis()
        mnShadowHandleConsonant(group, now)
        if (lastKeyGroup == group && (now - lastTapMs) <= 800L) {
            mnCycleIdx = (mnCycleIdx + 1) % cycle.size
        } else {
            if (lastKeyGroup == group) {
                currentInputConnection?.finishComposingText()
                mnWordCommittedChars += 1
            }
            mnCycleUpper = mnUpperNext
            mnUpperNext = false
            mnCycleIdx = 0
        }
        val ch = if (mnCycleUpper) cycle[mnCycleIdx].uppercase() else cycle[mnCycleIdx]
        currentInputConnection?.setComposingText(ch, 1)
        lastKeyGroup = group
        lastTapMs = now
        refreshUi()
    }

    private fun handleHangulConsonant(group: String) {
        val cycle = consonantGroups[group] ?: return
        val now = System.currentTimeMillis()
        val isCycle = (lastKeyGroup == group && (now - lastTapMs) <= 800L)

        val prevKo = mergeablePrevKo
        if (mode == LangMode.KO &&
            isCycle &&
            vowelState.isEmpty() &&
            jong.isEmpty() &&
            prevKo != null &&
            prevKo.group == group &&
            (now - prevKo.tapMs) <= 800L
        ) {
            val idx = cycle.indexOf(cho)
            val nextCho = if (idx >= 0) cycle[(idx + 1) % cycle.size] else cycle[0]
            val combined = compoundJong["${prevKo.jong}|$nextCho"]
            if (combined != null) {
                mergeablePrevKo = null
                cho = prevKo.cho
                vowelState = prevKo.vowelState
                jong = combined
                lastKeyGroup = group
                lastTapMs = now
                updateComposingInEditor()
                refreshUi()
                return
            }
        }
        settlePreviousKo()

        if (vowelState.isEmpty()) {
            if (cho.isEmpty()) {
                cho = cycle[0]
            } else if (isCycle) {
                val idx = cycle.indexOf(cho)
                cho = if (idx >= 0) cycle[(idx + 1) % cycle.size] else cycle[0]
            } else {
                lockCurrentSyllable()
                cho = cycle[0]
            }
        } else if (!isRealVowel(vowelState)) {
            lockCurrentSyllable()
            cho = cycle[0]
        } else {
            if (jong.isEmpty()) {
                val cand = cycle[0]
                if (cand in jongList) {
                    jong = cand
                } else {
                    lockCurrentSyllable()
                    cho = cand
                }
            } else if (isCycle) {
                val split = if (mode == LangMode.KO) splitCompoundJong[jong] else null
                if (split != null) {
                    val (j1, j2) = split
                    val idx = cycle.indexOf(j2)
                    val next = if (idx >= 0) cycle[(idx + 1) % cycle.size] else cycle[0]
                    val nextCompound = compoundJong["$j1|$next"]
                    if (nextCompound != null) {
                        jong = nextCompound
                    } else {
                        jong = j1
                        lockCurrentSyllable()
                        cho = next
                    }
                } else {
                    val idx = cycle.indexOf(jong)
                    val next = if (idx >= 0) cycle[(idx + 1) % cycle.size] else cycle[0]
                    if (next in jongList) {
                        jong = next
                    } else {
                        val prevJong = jong
                        jong = ""
                        lockCurrentSyllable()
                        cho = prevJong
                    }
                }
            } else {
                val directCompound = if (mode == LangMode.KO) compoundJong["$jong|${cycle[0]}"] else null
                if (directCompound != null) {
                    jong = directCompound
                } else {
                    val mergeableLater = mode == LangMode.KO &&
                        cycle.drop(1).any { c -> compoundJong.containsKey("$jong|$c") }
                    if (mergeableLater) {
                        // Both parts stay inside our composing span while the second tap can merge them.
                        mergeablePrevKo = MergeablePrevKo(cho, vowelState, jong, group, now, currentSyllable())
                        vowelState = ""
                        jong = ""
                    } else {
                        lockCurrentSyllable()
                    }
                    cho = cycle[0]
                }
            }
        }

        lastKeyGroup = group
        lastTapMs = now
        updateComposingInEditor()
        refreshUi()
    }

    private fun handleHangulVowel(v: String) {
        lastKeyGroup = ""
        if (jong.isNotEmpty()) {
            val split = if (mode == LangMode.KO) splitCompoundJong[jong] else null
            val spilled: String
            if (split != null) {
                jong = split.first
                spilled = split.second
            } else {
                spilled = jong
                jong = ""
            }
            lockCurrentSyllable()
            cho = spilled
        }
        val next = combineCheonjiinVowel(vowelState, v)
        if (next != null) {
            vowelState = next
        } else {
            lockCurrentSyllable()
            vowelState = v
        }
        updateComposingInEditor()
        refreshUi()
    }

    private fun combineCheonjiinVowel(cur: String, key: String): String? {
        return when (cur to key) {
            "" to "ㅣ" -> "ㅣ"
            "" to "ㆍ" -> "ㆍ"
            "" to "ㅡ" -> "ㅡ"
            "ㅣ" to "ㆍ" -> "ㅏ"
            "ㅏ" to "ㆍ" -> "ㅑ"
            "ㅏ" to "ㅣ" -> "ㅐ"
            "ㅑ" to "ㅣ" -> "ㅒ"
            "ㆍ" to "ㆍ" -> "ᆢ"
            "ㆍ" to "ㅣ" -> "ㅓ"
            "ᆢ" to "ㅣ" -> "ㅕ"
            "ㅓ" to "ㅣ" -> "ㅔ"
            "ㅕ" to "ㅣ" -> "ㅖ"
            "ㆍ" to "ㅡ" -> "ㅗ"
            "ᆢ" to "ㅡ" -> "ㅛ"
            "ㅗ" to "ㅣ" -> "ㅚ"
            "ㅚ" to "ㆍ" -> "ㅘ"
            "ㅗ" to "ㆍ" -> "ㅗㆍ"
            "ㅗㆍ" to "ㅣ" -> "ㅘ"
            "ㅘ" to "ㅣ" -> "ㅙ"
            "ㅡ" to "ㆍ" -> "ㅜ"
            "ㅜ" to "ㆍ" -> "ㅠ"
            "ㅠ" to "ㅣ" -> "ㅝ"
            "ㅝ" to "ㅣ" -> "ㅞ"
            "ㅜ" to "ㅣ" -> "ㅟ"
            "ㅡ" to "ㅣ" -> "ㅢ"
            else -> null
        }
    }

    private fun isRealVowel(v: String): Boolean = v in jungList

    private fun isCompleteHangulSyllable(s: String): Boolean {
        if (s.length != 1) return false
        val code = s[0].code
        return code in 0xAC00..0xD7A3
    }

    private fun currentSyllable(): String {
        if (cho.isEmpty() && vowelState.isEmpty()) return ""
        if (cho.isNotEmpty() && isRealVowel(vowelState)) {
            val cIdx = choList.indexOf(cho)
            val vIdx = jungList.indexOf(vowelState)
            val jIdx = jongList.indexOf(jong).coerceAtLeast(0)
            if (cIdx >= 0 && vIdx >= 0) {
                val code = 0xAC00 + (cIdx * 21 + vIdx) * 28 + jIdx
                return code.toChar().toString()
            }
        }
        return cho + vowelState + jong
    }

    private fun settlePreviousKo() {
        val previous = mergeablePrevKo ?: return
        mergeablePrevKo = null
        recordCommittedCount(previous.syllable)
        currentInputConnection?.commitText(previous.syllable, 1)
        currentInputConnection?.setComposingText(currentSyllable(), 1)
    }

    private fun lockCurrentSyllable() {
        val syl = currentSyllable()
        if (syl.isEmpty()) return
        if (mode == LangMode.KO) {
            recordCommittedCount(syl)
            currentInputConnection?.commitText(syl, 1)
        } else if (mode == LangMode.ZH) {
            // Untoned syllable isolation: capture tone snapshot & reset activeTone = 0
            zhLockedChunks.add(syl to activeTone)
            activeTone = 0
        } else {
            committedHangulBuffer += syl
        }
        cho = ""
        vowelState = ""
        jong = ""
        lastKeyGroup = ""
    }

    private fun handleBackspace() {
        lastKeyGroup = ""
        if (mode == LangMode.MN) {
            mnShadowBackspace()
            if (mnPendingVowel.isNotEmpty()) {
                mnPendingVowel = ""
                mnPendingUpper = false
                currentInputConnection?.setComposingText("", 1)
                refreshUi()
                return
            }
        }
        if (jong.isNotEmpty()) {
            val split = if (mode == LangMode.KO) splitCompoundJong[jong] else null
            jong = split?.first ?: ""
        } else if (vowelState.isNotEmpty()) {
            vowelState = ""
        } else if (cho.isNotEmpty()) {
            cho = ""
        } else if (mode == LangMode.ZH && zhLockedChunks.isNotEmpty()) {
            zhLockedChunks.removeAt(zhLockedChunks.lastIndex)
        } else if (committedHangulBuffer.isNotEmpty()) {
            committedHangulBuffer = committedHangulBuffer.dropLast(1)
        } else {
            if (mode == LangMode.MN && mnWordCommittedChars > 0) {
                mnWordCommittedChars -= 1
            }
            currentInputConnection?.deleteSurroundingText(1, 0)
        }
        updateComposingInEditor()
        refreshUi()
    }

    private fun updateComposingInEditor() {
        val preview = when (mode) {
            LangMode.KO -> mergeablePrevKo?.syllable.orEmpty() + currentSyllable()
            LangMode.JA -> hangulToHiragana(committedHangulBuffer + currentSyllable())
            LangMode.ZH -> {
                val cands = computeCandidates()
                cands.firstOrNull() ?: buildZhPinyinDisplay()
            }
            LangMode.MN -> mnPendingVowel
        }
        currentInputConnection?.setComposingText(preview, 1)
    }

    private fun zhQueryChunks(): List<Pair<String, Int>> {
        val chunks = zhLockedChunks.toMutableList()
        val cur = currentSyllable()
        if (cur.isNotEmpty()) {
            chunks.add(cur to activeTone)
        }
        return chunks
    }

    private fun parseZhInterpretations(
        chunks: List<Pair<String, Int>>
    ): List<Pair<List<String>, List<Int>>> {
        if (chunks.isEmpty() || chunks.any { !isCompleteHangulSyllable(it.first) }) return emptyList()
        val fullHangul = chunks.joinToString("") { it.first }
        val charTones = mutableListOf<Int>()
        for ((h, t) in chunks) {
            for (i in h.indices) charTones.add(t)
        }
        val results = mutableListOf<Pair<List<String>, List<Int>>>()
        fun dfs(pos: Int, syls: MutableList<String>, tones: MutableList<Int>) {
            if (results.size >= 16) return
            if (pos == fullHangul.length) {
                results.add(syls.toList() to tones.toList())
                return
            }
            for (len in listOf(2, 1)) {
                if (pos + len > fullHangul.length) continue
                val sub = fullHangul.substring(pos, pos + len)
                val pinyins = zhPinyinMap[sub] ?: continue
                if (pinyins.isEmpty()) continue
                var tone = 0
                for (i in pos until (pos + len)) {
                    if (charTones[i] != 0) {
                        tone = charTones[i]
                        break
                    }
                }
                for (py in pinyins) {
                    syls.add(py)
                    tones.add(tone)
                    dfs(pos + len, syls, tones)
                    syls.removeAt(syls.lastIndex)
                    tones.removeAt(tones.lastIndex)
                }
            }
        }
        dfs(0, mutableListOf(), mutableListOf())
        return results
    }

    private fun buildZhPinyinDisplay(): String {
        val chunks = zhQueryChunks()
        if (chunks.any { !isCompleteHangulSyllable(it.first) }) {
            return chunks.joinToString("") { it.first }
        }
        val interps = parseZhInterpretations(chunks)
        val parts = mutableListOf<String>()
        if (interps.isNotEmpty()) {
            val (syls, tones) = interps.first()
            for (i in syls.indices) {
                val t = tones[i]
                parts.add(if (t > 0) "${syls[i]}$t" else syls[i])
            }
        } else {
            for ((h, t) in chunks) {
                parts.add(if (t > 0) "$h$t" else h)
            }
        }
        return parts.joinToString("'")
    }

    private fun resetMnShadow() {
        mnShadowCho = ""
        mnShadowVowel = ""
        mnShadowJong = ""
        mnShadowCommitted = ""
        mnShadowLastGroup = ""
        mnShadowLastTapMs = 0L
        mnWordCommittedChars = 0
    }

    private fun mnShadowCurrentSyllable(): String {
        if (mnShadowCho.isEmpty() && mnShadowVowel.isEmpty()) return ""
        if (mnShadowCho.isNotEmpty() && isRealVowel(mnShadowVowel)) {
            val cIdx = choList.indexOf(mnShadowCho)
            val vIdx = jungList.indexOf(mnShadowVowel)
            val jIdx = jongList.indexOf(mnShadowJong).coerceAtLeast(0)
            if (cIdx >= 0 && vIdx >= 0) {
                val code = 0xAC00 + (cIdx * 21 + vIdx) * 28 + jIdx
                return code.toChar().toString()
            }
        }
        return mnShadowCho + mnShadowVowel + mnShadowJong
    }

    private fun mnShadowFullText(): String = mnShadowCommitted + mnShadowCurrentSyllable()

    private fun lockMnShadowSyllable() {
        val syl = mnShadowCurrentSyllable()
        if (syl.isNotEmpty()) mnShadowCommitted += syl
        mnShadowCho = ""
        mnShadowVowel = ""
        mnShadowJong = ""
        mnShadowLastGroup = ""
    }

    private fun mnShadowHandleVowel(v: String) {
        mnShadowLastGroup = ""
        if (mnShadowJong.isNotEmpty()) {
            val spilled = mnShadowJong
            mnShadowJong = ""
            lockMnShadowSyllable()
            mnShadowCho = spilled
        }
        val next = combineCheonjiinVowel(mnShadowVowel, v)
        if (next != null) {
            mnShadowVowel = next
        } else {
            lockMnShadowSyllable()
            mnShadowVowel = v
        }
    }

    private fun mnShadowHandleConsonant(group: String, now: Long) {
        val cycle = consonantGroups[group] ?: return
        val isCycle = (mnShadowLastGroup == group && (now - mnShadowLastTapMs) <= 800L)
        if (mnShadowVowel.isEmpty()) {
            if (mnShadowCho.isEmpty()) {
                mnShadowCho = cycle[0]
            } else if (isCycle) {
                val idx = cycle.indexOf(mnShadowCho)
                mnShadowCho = if (idx >= 0) cycle[(idx + 1) % cycle.size] else cycle[0]
            } else {
                lockMnShadowSyllable()
                mnShadowCho = cycle[0]
            }
        } else if (!isRealVowel(mnShadowVowel)) {
            lockMnShadowSyllable()
            mnShadowCho = cycle[0]
        } else {
            if (mnShadowJong.isEmpty()) {
                val cand = cycle[0]
                if (cand in jongList) {
                    mnShadowJong = cand
                } else {
                    lockMnShadowSyllable()
                    mnShadowCho = cand
                }
            } else if (isCycle) {
                val idx = cycle.indexOf(mnShadowJong)
                val next = if (idx >= 0) cycle[(idx + 1) % cycle.size] else cycle[0]
                if (next in jongList) {
                    mnShadowJong = next
                } else {
                    val prevJ = mnShadowJong
                    mnShadowJong = ""
                    lockMnShadowSyllable()
                    mnShadowCho = prevJ
                }
            } else {
                lockMnShadowSyllable()
                mnShadowCho = cycle[0]
            }
        }
        mnShadowLastGroup = group
        mnShadowLastTapMs = now
    }

    private fun mnShadowBackspace() {
        mnShadowLastGroup = ""
        if (mnShadowJong.isNotEmpty()) mnShadowJong = ""
        else if (mnShadowVowel.isNotEmpty()) mnShadowVowel = ""
        else if (mnShadowCho.isNotEmpty()) mnShadowCho = ""
        else if (mnShadowCommitted.isNotEmpty()) mnShadowCommitted = mnShadowCommitted.dropLast(1)
    }

    private fun selectCandidate(text: String) {
        val activeKey = when (mode) {
            LangMode.JA -> committedHangulBuffer + currentSyllable()
            LangMode.ZH -> zhLockedChunks.joinToString("") { it.first } + currentSyllable()
            LangMode.MN -> mnShadowFullText()
            LangMode.KO -> ""
        }
        if (activeKey.isNotEmpty() && mode != LangMode.KO) {
            PersonalIntelligenceStore.recordSelection(
                context = this,
                contextKey = currentAppContext,
                lang = mode.name.lowercase(),
                hangulKey = activeKey,
                selected = text,
                privateEditor = privateEditor
            )
        }
        if (mode == LangMode.MN) {
            currentInputConnection?.setComposingText("", 1)
            if (mnWordCommittedChars > 0) {
                currentInputConnection?.deleteSurroundingText(mnWordCommittedChars, 0)
            }
        }
        mergeablePrevKo = null
        cho = ""
        vowelState = ""
        jong = ""
        committedHangulBuffer = ""
        zhLockedChunks.clear()
        mnPendingVowel = ""
        mnPendingUpper = false
        resetMnShadow()
        activeTone = 0
        lastKeyGroup = ""
        recordCommittedCount(text)
        currentInputConnection?.commitText(text, 1)
        refreshUi()
    }

    private fun commitAllPending() {
        mergeablePrevKo = null
        val cands = computeCandidates()
        if (mode == LangMode.JA && (committedHangulBuffer.isNotEmpty() || currentSyllable().isNotEmpty())) {
            val hira = hangulToHiragana(committedHangulBuffer + currentSyllable())
            selectCandidate(applyTopicParticleOrthography(hira))
        } else if (mode == LangMode.ZH && (zhLockedChunks.isNotEmpty() || currentSyllable().isNotEmpty())) {
            selectCandidate(cands.firstOrNull() ?: buildZhPinyinDisplay())
        } else if (mode == LangMode.MN && mnPendingVowel.isNotEmpty()) {
            recordCommittedCount(mnPendingVowel)
            currentInputConnection?.commitText(mnPendingVowel, 1)
            mnPendingVowel = ""
            mnPendingUpper = false
            refreshUi()
        } else if (currentSyllable().isNotEmpty()) {
            selectCandidate(currentSyllable())
        }
    }

    private fun applyTopicParticleOrthography(reading: String): String {
        for (subject in japaneseSubjects) {
            val prefix = subject + "わ"
            if (!reading.startsWith(prefix)) continue
            val tail = reading.substring(prefix.length)
            if (tail.isEmpty() || tail in japanesePredicateTails) return subject + "は" + tail
        }
        if (reading in topicWaSubjects && reading.endsWith("わ")) {
            return reading.dropLast(1) + "は"
        }
        return reading
    }

    private fun computeCandidates(): List<String> {
        return when (mode) {
            LangMode.JA -> {
                val allHangul = committedHangulBuffer + currentSyllable()
                if (allHangul.isEmpty()) return emptyList()
                val hira = hangulToHiragana(allHangul)
                val normalized = applyTopicParticleOrthography(hira)
                val exactHit = jaDict.containsKey(normalized) || jaDict.containsKey(hira)
                val out = mutableListOf<String>()
                if (normalized != hira) out.add(normalized)
                jaDict[normalized]?.forEach { w -> if (!out.contains(w)) out.add(w) }
                if (normalized != hira) {
                    jaDict[hira]?.forEach { w -> if (!out.contains(w)) out.add(w) }
                }
                if (!out.contains(normalized)) out.add(normalized)
                if (normalized != hira && !out.contains(hira)) out.add(hira)
                for ((k, v) in jaDict) {
                    if ((k.startsWith(normalized) && k != normalized) || (k.startsWith(hira) && k != hira)) {
                        for (item in v) {
                            if (!out.contains(item)) out.add(item)
                            if (out.size >= 8) break
                        }
                    }
                    if (out.size >= 8) break
                }
                PersonalIntelligenceStore.mergeCandidates(
                    context = this,
                    contextKey = currentAppContext,
                    lang = "ja",
                    hangulKey = allHangul,
                    phoneticCandidates = out,
                    hasExactPhoneticHit = exactHit,
                    privateEditor = privateEditor,
                    maxResults = 8
                )
            }
            LangMode.ZH -> {
                val chunks = zhQueryChunks()
                val fullZhHangul = chunks.joinToString("") { it.first }
                if (fullZhHangul.isEmpty()) return emptyList()
                val interps = parseZhInterpretations(chunks)
                val exact = mutableListOf<ZhEntry>()
                val prefix = mutableListOf<ZhEntry>()
                for ((syls, tones) in interps) {
                    val hasTone = tones.any { it != 0 }
                    for (entry in zhDict) {
                        if (entry.syllables.size == syls.size && syllablesEqual(entry.syllables, syls)) {
                            if (!hasTone || tonesMatch(entry.tones, tones)) {
                                exact.add(entry)
                            }
                        } else if (entry.syllables.size > syls.size &&
                            syllablesPrefix(entry.syllables, syls) &&
                            (!hasTone || tonesMatch(entry.tones, tones))
                        ) {
                            prefix.add(entry)
                        }
                    }
                }
                exact.sortByDescending { it.freq }
                prefix.sortByDescending { it.freq }
                val baseZh = (exact.map { it.hanzi } + prefix.map { it.hanzi }).distinct().take(8)
                PersonalIntelligenceStore.mergeCandidates(
                    context = this,
                    contextKey = currentAppContext,
                    lang = "zh",
                    hangulKey = fullZhHangul,
                    phoneticCandidates = baseZh,
                    hasExactPhoneticHit = exact.isNotEmpty(),
                    privateEditor = privateEditor,
                    maxResults = 8
                )
            }
            LangMode.MN -> {
                val shadowKey = mnShadowFullText()
                if (shadowKey.isEmpty()) return emptyList()
                PersonalIntelligenceStore.mergeCandidates(
                    context = this,
                    contextKey = currentAppContext,
                    lang = "mn",
                    hangulKey = shadowKey,
                    phoneticCandidates = emptyList(),
                    hasExactPhoneticHit = false,
                    privateEditor = privateEditor,
                    maxResults = 8
                )
            }
            else -> emptyList()
        }
    }

    private fun syllablesEqual(entrySyls: List<String>, querySyls: List<String>): Boolean {
        for (i in querySyls.indices) {
            if (entrySyls[i] != querySyls[i]) return false
        }
        return true
    }

    private fun syllablesPrefix(entrySyls: List<String>, querySyls: List<String>): Boolean {
        for (i in querySyls.indices) {
            if (entrySyls[i] != querySyls[i]) return false
        }
        return true
    }

    private fun tonesMatch(entryTones: List<Int>, queryTones: List<Int>): Boolean {
        for (i in queryTones.indices) {
            val t = queryTones[i]
            if (t > 0 && entryTones.getOrNull(i) != t) return false
        }
        return true
    }

    private fun hangulToHiragana(input: String): String {
        return buildString {
            for (ch in input) {
                val index = ch.code - 0xac00
                val coda = index % 28
                val base = if (index in 0 until 11172) japaneseBase[(ch - coda).toString()] else null
                val ending = when (coda) {
                    0 -> ""
                    1, 7, 17, 19 -> "っ"
                    4, 16, 21 -> "ん"
                    8 -> "る"
                    else -> null
                }
                if (base == null || ending == null) append(ch) else append(base).append(ending)
            }
        }
    }

    private fun visibleCandidates(): List<String> =
        if (privateEditor) emptyList() else computeCandidates()

    private fun refreshUi() {
        langButton?.text = "🌐 ${mode.name}"
        toneButton?.text = when (mode) {
            LangMode.ZH -> if (activeTone == 0) "성조 T1" else "성조 ${activeTone}성"
            LangMode.MN -> if (mnUpperNext) "⇧ ON" else "⇧ А/а"
            else -> "한자/확정"
        }
        toneButton?.setBackgroundColor(
            if (mode == LangMode.MN && mnUpperNext) Color.parseColor("#059669")
            else Color.parseColor("#334155")
        )
        val languageLabel = when (mode) {
            LangMode.JA -> "일본어 JA"
            LangMode.ZH -> if (activeTone == 0) "중국어 ZH" else "ZH (${activeTone}성)"
            LangMode.MN -> if (mnUpperNext) "몽골어 MN ⇧" else "몽골어 MN"
            LangMode.KO -> "한국어 KO"
        }
        statusLabel?.apply {
            text = languageLabel
            contentDescription = getString(R.string.ime_feedback_menu_description, languageLabel)
        }

        val row = candidateRow ?: return
        row.removeAllViews()
        for (c in visibleCandidates()) {
            val chip = Button(this).apply {
                isAllCaps = false
                text = c
                setTextColor(Color.WHITE)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
                setBackgroundColor(Color.parseColor("#065F46"))
                setPadding(dp(10), dp(2), dp(10), dp(2))
                val lp = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    dp(34)
                )
                lp.setMargins(dp(3), 0, dp(3), 0)
                layoutParams = lp
                setOnClickListener {
                    if (c in visibleCandidates()) {
                        recordImeTap(isCandidateSelect = true)
                        selectCandidate(c)
                    }
                }
            }
            row.addView(chip)
        }
    }

    private fun dp(v: Int): Int =
        TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            v.toFloat(),
            resources.displayMetrics
        ).toInt()
}
