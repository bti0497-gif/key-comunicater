package com.antigravity.key_comunicater_mobile

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.exp

/**
 * On-device Personal & Couple Intelligence + Seamless Korean Shorthand Merger.
 * 100% local to this device (SharedPreferences). Never uploaded to Firebase or any remote server.
 */
object PersonalIntelligenceStore {
    private const val PREFS_NAME = "key_comunicater_personal_intel"
    private const val KEY_SNAPSHOT = "intel_snapshot_v1"
    private const val MAX_PAIRS = 500
    private const val MAX_APPS = 64
    private const val HALF_LIFE_MS = 30.0 * 24.0 * 60.0 * 60.0 * 1000.0
    private const val MAX_RECENT_TURNS = 3

    data class ShorthandEntry(
        val polite: List<String>,
        val casual: List<String>
    )

    private data class PairStat(
        val count: Int,
        val lastUsedMs: Long
    )

    private data class ContextProfile(
        val casualScore: Double,
        val politeScore: Double,
        val lastUsedMs: Long
    )

    private val lock = Any()
    private val dictByLang = mutableMapOf<String, MutableMap<String, ShorthandEntry>>()
    private val recentTurnsByCtx = mutableMapOf<String, MutableList<String>>()

    // In-memory state mirrors SharedPreferences so tests and rapid candidate lookups stay fast
    private val pairs = mutableMapOf<String, PairStat>()
    private val contexts = mutableMapOf<String, ContextProfile>()
    private val custom = mutableMapOf<String, MutableMap<String, MutableMap<String, MutableList<String>>>>()
    private var loadedPrefsFromCtx = false

    fun loadDictFromJson(jsonText: String) {
        synchronized(lock) {
            dictByLang.clear()
            val root = JSONObject(jsonText)
            for (lang in listOf("ja", "zh", "mn")) {
                val langMap = mutableMapOf<String, ShorthandEntry>()
                val obj = root.optJSONObject(lang) ?: continue
                val keys = obj.keys()
                while (keys.hasNext()) {
                    val ko = keys.next()
                    val entryObj = obj.getJSONObject(ko)
                    val pArr = entryObj.optJSONArray("polite") ?: JSONArray()
                    val cArr = entryObj.optJSONArray("casual") ?: JSONArray()
                    val pList = List(pArr.length()) { i -> pArr.getString(i) }
                    val cList = List(cArr.length()) { i -> cArr.getString(i) }
                    langMap[ko] = ShorthandEntry(polite = pList, casual = cList)
                }
                dictByLang[lang] = langMap
            }
        }
    }

    private fun normalizeCtx(raw: String?): String {
        val cleaned = (raw ?: "default").trim().lowercase()
        return if (cleaned.isEmpty()) "default" else cleaned
    }

    private fun defaultAppRegisterBias(ctx: String): Double {
        return when {
            Regex("(kakao|line|whatsapp|instagram|telegram|wechat|discord|messenger|chat)").containsMatchIn(ctx) -> 0.35
            Regex("(mail|gm|outlook|slack|teams|office|docs|work|doc)").containsMatchIn(ctx) -> -0.35
            else -> 0.0
        }
    }

    fun inferRegisterFromText(lang: String, text: String): String? {
        val s = text.trim()
        if (s.isEmpty()) return null
        return when (lang) {
            "ja" -> when {
                Regex("(です|ます|ました|ません|ください|ございます|お願い|申し訳|さん$)").containsMatchIn(s) -> "polite"
                Regex("(ちゃん$|くん$|マジ|やばい|だよ|だね|かな|よね|笑|ｗ|草|ありがと$|ごめん$)").containsMatchIn(s) -> "casual"
                else -> null
            }
            "zh" -> when {
                Regex("(您|请|请问|谢谢您|不好意思|非常感谢|抱歉)").containsMatchIn(s) -> "polite"
                Regex("(呀$|啦$|咯$|嘛$|哟$|呢$|宝贝|亲爱的|死我了|yyds|牛啊)").containsMatchIn(s) -> "casual"
                else -> null
            }
            "mn" -> {
                val low = s.lowercase()
                when {
                    Regex("(байна уу|гяр|баярлалаа|уучлаарай|хүсье|танайд)").containsMatchIn(low) -> "polite"
                    Regex("(шүү|даа|ээ$|аа$|минь|юм бэ|чихлээ|хайраа)").containsMatchIn(low) -> "casual"
                    else -> null
                }
            }
            else -> null
        }
    }

    fun resetSessionContext(contextKey: String? = null) {
        synchronized(lock) {
            if (contextKey == null) recentTurnsByCtx.clear()
            else recentTurnsByCtx.remove(normalizeCtx(contextKey))
        }
    }

    fun resetForTest(context: Context? = null) {
        synchronized(lock) {
            recentTurnsByCtx.clear()
            pairs.clear()
            contexts.clear()
            custom.clear()
            loadedPrefsFromCtx = false
            if (context != null) {
                (context.applicationContext ?: context)
                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_SNAPSHOT, "")
                    .commit()
            }
        }
    }

    private fun ensureLoadedLocked(context: Context) {
        if (loadedPrefsFromCtx) return
        loadedPrefsFromCtx = true
        val raw = (context.applicationContext ?: context)
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_SNAPSHOT, "") ?: ""
        if (raw.isBlank()) return
        try {
            val root = JSONObject(raw)
            val pObj = root.optJSONObject("pairs")
            if (pObj != null) {
                val keys = pObj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    val v = pObj.getJSONObject(k)
                    pairs[k] = PairStat(v.optInt("count", 1), v.optLong("lastUsedMs", 0L))
                }
            }
            val cObj = root.optJSONObject("contexts")
            if (cObj != null) {
                val keys = cObj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    val v = cObj.getJSONObject(k)
                    contexts[k] = ContextProfile(
                        v.optDouble("casualScore", 0.0),
                        v.optDouble("politeScore", 0.0),
                        v.optLong("lastUsedMs", 0L)
                    )
                }
            }
            val cuObj = root.optJSONObject("custom")
            if (cuObj != null) {
                val langs = cuObj.keys()
                while (langs.hasNext()) {
                    val l = langs.next()
                    val koMap = mutableMapOf<String, MutableMap<String, MutableList<String>>>()
                    val koObj = cuObj.getJSONObject(l)
                    val koKeys = koObj.keys()
                    while (koKeys.hasNext()) {
                        val ko = koKeys.next()
                        val ctxMap = mutableMapOf<String, MutableList<String>>()
                        val ctxObj = koObj.getJSONObject(ko)
                        val cKeys = ctxObj.keys()
                        while (cKeys.hasNext()) {
                            val c = cKeys.next()
                            val arr = ctxObj.getJSONArray(c)
                            ctxMap[c] = MutableList(arr.length()) { idx -> arr.getString(idx) }
                        }
                        koMap[ko] = ctxMap
                    }
                    custom[l] = koMap
                }
            }
        } catch (_: Exception) {
        }
    }

    private fun pruneAndPersistLocked(context: Context) {
        if (pairs.size > MAX_PAIRS) {
            val keep = pairs.entries.sortedByDescending { it.value.lastUsedMs }.take(MAX_PAIRS)
            pairs.clear()
            for ((k, v) in keep) pairs[k] = v
        }
        if (contexts.size > MAX_APPS) {
            val keep = contexts.entries.sortedByDescending { it.value.lastUsedMs }.take(MAX_APPS)
            contexts.clear()
            for ((k, v) in keep) contexts[k] = v
        }
        val root = JSONObject()
        val pObj = JSONObject()
        for ((k, v) in pairs) {
            pObj.put(k, JSONObject().put("count", v.count).put("lastUsedMs", v.lastUsedMs))
        }
        val cObj = JSONObject()
        for ((k, v) in contexts) {
            cObj.put(
                k,
                JSONObject()
                    .put("casualScore", v.casualScore)
                    .put("politeScore", v.politeScore)
                    .put("lastUsedMs", v.lastUsedMs)
            )
        }
        val cuObj = JSONObject()
        for ((l, koMap) in custom) {
            val koJson = JSONObject()
            for ((ko, ctxMap) in koMap) {
                val ctxJson = JSONObject()
                for ((c, targets) in ctxMap) {
                    ctxJson.put(c, JSONArray(targets))
                }
                koJson.put(ko, ctxJson)
            }
            cuObj.put(l, koJson)
        }
        root.put("version", 1).put("pairs", pObj).put("contexts", cObj).put("custom", cuObj)
        (context.applicationContext ?: context)
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SNAPSHOT, root.toString())
            .apply()
    }

    private fun decayedCount(stat: PairStat?, nowMs: Long): Double {
        if (stat == null) return 0.0
        val age = (nowMs - stat.lastUsedMs).coerceAtLeast(0L).toDouble()
        return stat.count * exp(-age / HALF_LIFE_MS)
    }

    private fun liveSessionBiasLocked(lang: String, ctx: String): Double {
        val turns = recentTurnsByCtx[ctx] ?: return 0.0
        if (turns.isEmpty()) return 0.0
        var bias = 0.0
        for (i in turns.indices) {
            val reg = inferRegisterFromText(lang, turns[i])
            val w = 0.25 * ((i + 1).toDouble() / turns.size)
            if (reg == "casual") bias += w
            else if (reg == "polite") bias -= w
        }
        return bias
    }

    @JvmStatic
    fun getShorthandCandidateSet(
        context: Context,
        contextKey: String?,
        lang: String,
        hangulKey: String,
        privateEditor: Boolean
    ): Set<String> {
        val clean = hangulKey.trim()
        if (clean.isEmpty()) return emptySet()
        synchronized(lock) {
            if (!privateEditor) ensureLoadedLocked(context)
            val out = linkedSetOf<String>()
            val entry = dictByLang[lang]?.get(clean)
            if (entry != null) {
                out.addAll(entry.polite)
                out.addAll(entry.casual)
            }
            if (!privateEditor) {
                val ctx = normalizeCtx(contextKey)
                val byCtx = custom[lang]?.get(clean)
                byCtx?.get(ctx)?.let { out.addAll(it) }
                if (ctx != "default") byCtx?.get("default")?.let { out.addAll(it) }
            }
            return out
        }
    }

    @JvmStatic
    fun mergeCandidates(
        context: Context,
        contextKey: String?,
        lang: String,
        hangulKey: String,
        phoneticCandidates: List<String>,
        hasExactPhoneticHit: Boolean,
        privateEditor: Boolean,
        maxResults: Int = 8
    ): List<String> {
        val clean = hangulKey.trim()
        val basePhonetic = phoneticCandidates.filter { it.isNotEmpty() }
        if (clean.isEmpty()) return basePhonetic.take(maxResults)

        synchronized(lock) {
            if (!privateEditor) ensureLoadedLocked(context)
            val nowMs = System.currentTimeMillis()
            val ctx = normalizeCtx(contextKey)

            val rankedPhonetic = basePhonetic
                .mapIndexed { idx, w ->
                    val score = if (privateEditor) 0.0
                    else decayedCount(pairs["$ctx\u0000$lang\u0000$clean\u0000$w"], nowMs) * 1.5
                    Triple(w, idx, score)
                }
                .sortedWith(
                    Comparator { a, b ->
                        val sa = (a.third * 10).toInt()
                        val sb = (b.third * 10).toInt()
                        if (sb != sa) sb.compareTo(sa) else a.second.compareTo(b.second)
                    }
                )
                .map { it.first }

            val entry = dictByLang[lang]?.get(clean)
            val pool = linkedMapOf<String, Pair<String, Int>>()
            if (entry != null) {
                entry.polite.forEachIndexed { idx, w -> if (w !in pool) pool[w] = "polite" to idx }
                entry.casual.forEachIndexed { idx, w -> if (w !in pool) pool[w] = "casual" to idx }
            }
            if (!privateEditor) {
                val byCtx = custom[lang]?.get(clean)
                val customTargets = ((byCtx?.get(ctx).orEmpty()) +
                    (if (ctx != "default") byCtx?.get("default").orEmpty() else emptyList())).distinct()
                customTargets.forEachIndexed { idx, w -> if (w !in pool) pool[w] = "custom" to idx }
            }

            if (pool.isEmpty()) return rankedPhonetic.take(maxResults)

            val prof = if (privateEditor) null else contexts[ctx]
            val appLearned = if (prof != null) (prof.casualScore - prof.politeScore) * 0.45 else 0.0
            val liveBias = if (privateEditor) 0.0 else liveSessionBiasLocked(lang, ctx)
            val registerBias = defaultAppRegisterBias(ctx) + appLearned + liveBias

            var topPersonalScore = 0.0
            data class Scored(val word: String, val score: Double, val order: Int)
            val scoredList = mutableListOf<Scored>()
            var orderIdx = 0
            for ((word, meta) in pool) {
                val pApp = if (privateEditor) 0.0
                else decayedCount(pairs["$ctx\u0000$lang\u0000$clean\u0000$word"], nowMs) * 2.0
                val pGlob = if (privateEditor || ctx == "default") 0.0
                else decayedCount(pairs["default\u0000$lang\u0000$clean\u0000$word"], nowMs) * 0.45
                if (pApp + pGlob > topPersonalScore) topPersonalScore = pApp + pGlob

                val regScore = when (meta.first) {
                    "casual" -> if (registerBias > 0) registerBias * 1.4 else registerBias * 0.4 - 0.1
                    "polite" -> if (registerBias < 0) -registerBias * 1.4 else -registerBias * 0.4 + 0.15
                    else -> 0.6
                }
                scoredList.add(Scored(word, pApp + pGlob + regScore - meta.second * 0.05, orderIdx++))
            }
            scoredList.sortWith(Comparator { a, b ->
                val cmp = b.score.compareTo(a.score)
                if (cmp != 0) cmp else a.order.compareTo(b.order)
            })
            val shorthandCands = scoredList.map { it.word }

            val out = mutableListOf<String>()
            fun add(w: String) {
                if (w.isNotEmpty() && w !in out) out.add(w)
            }
            if (!hasExactPhoneticHit || topPersonalScore >= 3.0) {
                shorthandCands.forEach(::add)
                rankedPhonetic.forEach(::add)
            } else {
                rankedPhonetic.firstOrNull()?.let(::add)
                shorthandCands.forEach(::add)
                rankedPhonetic.drop(1).forEach(::add)
            }
            return out.take(maxResults)
        }
    }

    @JvmStatic
    fun recordSelection(
        context: Context,
        contextKey: String?,
        lang: String,
        hangulKey: String,
        selected: String,
        privateEditor: Boolean
    ) {
        val chosen = selected.trim()
        if (chosen.isEmpty() || privateEditor) return

        synchronized(lock) {
            ensureLoadedLocked(context)
            val ctx = normalizeCtx(contextKey)
            val turns = recentTurnsByCtx.getOrPut(ctx) { mutableListOf() }
            turns.add(chosen)
            while (turns.size > MAX_RECENT_TURNS) turns.removeAt(0)

            val clean = hangulKey.trim()
            if (clean.isEmpty()) return

            val nowMs = System.currentTimeMillis()
            val pairKey = "$ctx\u0000$lang\u0000$clean\u0000$chosen"
            pairs[pairKey] = PairStat((pairs[pairKey]?.count ?: 0) + 1, nowMs)

            val entry = dictByLang[lang]?.get(clean)
            var matchedReg: String? = null
            if (entry != null) {
                val isC = chosen in entry.casual
                val isP = chosen in entry.polite
                if (isC && !isP) matchedReg = "casual"
                else if (isP && !isC) matchedReg = "polite"
            }
            if (matchedReg == null) matchedReg = inferRegisterFromText(lang, chosen)

            if (matchedReg != null) {
                val prof = contexts[ctx] ?: ContextProfile(0.0, 0.0, nowMs)
                contexts[ctx] = if (matchedReg == "casual") {
                    ContextProfile((prof.casualScore * 0.9 + 1.0).coerceAtMost(20.0), prof.politeScore * 0.9, nowMs)
                } else {
                    ContextProfile(prof.casualScore * 0.9, (prof.politeScore * 0.9 + 1.0).coerceAtMost(20.0), nowMs)
                }
            }
            pruneAndPersistLocked(context)
        }
    }

    @JvmStatic
    fun recordCustomShorthand(
        context: Context,
        contextKey: String?,
        lang: String,
        hangulKey: String,
        target: String,
        privateEditor: Boolean
    ) {
        val clean = hangulKey.trim()
        val chosen = target.trim()
        if (clean.isEmpty() || chosen.isEmpty() || privateEditor) return
        synchronized(lock) {
            ensureLoadedLocked(context)
            val ctx = normalizeCtx(contextKey)
            val list = custom.getOrPut(lang) { mutableMapOf() }
                .getOrPut(clean) { mutableMapOf() }
                .getOrPut(ctx) { mutableListOf() }
            if (chosen !in list) list.add(0, chosen)
            val nowMs = System.currentTimeMillis()
            val pairKey = "$ctx\u0000$lang\u0000$clean\u0000$chosen"
            pairs[pairKey] = PairStat((pairs[pairKey]?.count ?: 0) + 1, nowMs)
            pruneAndPersistLocked(context)
        }
    }
}
