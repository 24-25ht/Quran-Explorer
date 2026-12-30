package com.example

import android.content.Context
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.net.Uri
import android.webkit.WebResourceResponse
import androidx.test.core.app.ApplicationProvider
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class ExampleRobolectricTest {

  @Test
  fun `read string from context`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val appName = context.getString(R.string.app_name)
    assertEquals("Quran Explorer", appName)
  }

  @Test
  fun `verify asset loader intercepts v5 modular files and fonts`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val assetsHandler = WebViewAssetLoader.AssetsPathHandler(context)
    val safePathHandler = WebViewAssetLoader.PathHandler { path ->
      val resolvedPath = if (path.isBlank() || path == "/") "index.html" else path.trimStart('/')
      try {
        assetsHandler.handle(resolvedPath)
      } catch (_: Exception) {
        null
      }
    }
    val assetLoader = WebViewAssetLoader.Builder()
      .setDomain("appassets.androidplatform.net")
      .addPathHandler("/assets/", safePathHandler)
      .build()

    val requiredAssets = listOf(
      "index.html",
      "index.html?appbuild=29",
      "css/tokens.css",
      "css/base.css",
      "css/shell.css",
      "css/leaf.css",
      "css/margin.css",
      "css/ledger.css",
      "css/library-search.css",
      "js/main.js",
      "js/store.js",
      "js/i18n.js",
      "js/db.js",
      "js/bridge.js",
      "js/router.js",
      "js/home.js",
      "js/leaf.js",
      "js/leaf-markup.js",
      "js/leaf-gestures.js",
      "js/contents.js",
      "js/margin.js",
      "js/listen.js",
      "js/listen-catalog.js",
      "js/downloads.js",
      "js/library.js",
      "js/ledger.js",
      "js/ledger-calc.js",
      "js/search.js",
      "js/settings.js",
      "js/features.js",
      "js/quick-settings.js",
      "js/surah-view.js",
      "js/online-data.js",
      "js/download-picker.js",
      "js/onboarding.js",
      "js/onboarding-steps.js",
      "js/onboarding-ui.js",
      "js/appearance.js",
      "js/catalog.js",
      "js/catalog-view.js",
      "js/tafsir-format.js",
      "js/about.js",
      "i18n/en.json",
      "i18n/bn.json",
      "i18n/ur.json",
      "data/surahs.json",
      "data/pages.json",
      "data/quran-uthmani.json",
      "data/quran-tajweed.json",
      "data/translations-en.json",
      "data/translations-bn.json",
      "data/catalog-editions.json",
      "data/meta.json"
    )
    requiredAssets.forEach { rel ->
      val resp = assetLoader.shouldInterceptRequest(Uri.parse("https://appassets.androidplatform.net/assets/$rel"))
      assertNotNull("$rel must be intercepted", resp)
      assertNotNull("$rel stream must exist", resp?.data)
      resp?.data?.close()
    }

    val resourcesLoader = WebViewAssetLoader.Builder()
      .setDomain("appassets.androidplatform.net")
      .addPathHandler("/res/", WebViewAssetLoader.ResourcesPathHandler(context))
      .build()
    val bundledFonts = listOf(
      "uthmanic_hafs.ttf",
      "amiri.ttf",
      "ibm_plex_sans.ttf",
      "source_serif_4.ttf",
      "noto_serif_bengali.ttf",
      "noto_nastaliq_urdu.ttf",
      "indopak_nastaleeq.ttf",
      "noto_naskh_arabic.ttf",
      "plus_jakarta_sans.ttf"
    )
    bundledFonts.forEach { fontFile ->
      val rawFontResponse = resourcesLoader.shouldInterceptRequest(
        Uri.parse("https://appassets.androidplatform.net/res/font/$fontFile")
      )
      assertNotNull("$fontFile must be intercepted", rawFontResponse)
      val safeFontResponse = WebResourceResponse(
        "font/ttf",
        rawFontResponse?.encoding ?: "UTF-8",
        200,
        "OK",
        mapOf("Access-Control-Allow-Origin" to "*"),
        rawFontResponse?.data
      )
      assertEquals(200, safeFontResponse.statusCode)
      assertNotNull("$fontFile stream must be readable", safeFontResponse.data)
      safeFontResponse.data?.close()
    }
  }

  @Test
  fun `verify bundled quran data integrity`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    fun readAsset(path: String): String = context.assets.open(path).bufferedReader().use { it.readText() }

    val surahs = JSONArray(readAsset("data/surahs.json"))
    assertEquals(114, surahs.length())

    val pages = JSONArray(readAsset("data/pages.json"))
    assertEquals(604, pages.length())
    for (i in 0 until pages.length()) {
      val pageObj = pages.getJSONObject(i)
      assertEquals(i + 1, pageObj.getInt("page"))
      assertTrue("Page ${i + 1} must be non-empty", pageObj.getJSONArray("ayahs").length() > 0)
    }

    val uthmani = JSONObject(readAsset("data/quran-uthmani.json"))
    assertEquals(6236, uthmani.length())
    assertEquals(1, uthmani.getJSONObject("1:1").getInt("p"))
    assertEquals(42, uthmani.getJSONObject("2:255").getInt("p"))
    assertEquals(49, uthmani.getJSONObject("2:286").getInt("p"))
    assertEquals(604, uthmani.getJSONObject("114:6").getInt("p"))

    val juzSet = HashSet<Int>()
    val hizbSet = HashSet<Int>()
    val rubSet = HashSet<Int>()
    val keys = uthmani.keys()
    while (keys.hasNext()) {
      val entry = uthmani.getJSONObject(keys.next())
      juzSet.add(entry.getInt("j"))
      hizbSet.add(entry.getInt("h"))
      rubSet.add(entry.getInt("r"))
    }
    assertEquals(30, juzSet.size)
    assertEquals(60, hizbSet.size)
    assertEquals(240, rubSet.size)

    val en = JSONObject(readAsset("data/translations-en.json"))
    val bn = JSONObject(readAsset("data/translations-bn.json"))
    assertEquals(6236, en.length())
    assertEquals(6236, bn.length())
  }

  @Test
  fun `verify least privilege location and media service in manifest`() {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val packageInfo = context.packageManager.getPackageInfo(
      context.packageName,
      PackageManager.GET_PERMISSIONS or PackageManager.GET_SERVICES
    )
    val permissions = packageInfo.requestedPermissions?.toSet().orEmpty()
    assertTrue(
      "ACCESS_COARSE_LOCATION must be declared",
      permissions.contains(android.Manifest.permission.ACCESS_COARSE_LOCATION)
    )
    assertTrue(
      "FOREGROUND_SERVICE_MEDIA_PLAYBACK must be declared",
      permissions.contains(android.Manifest.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK)
    )
    assertFalse(
      "ACCESS_FINE_LOCATION should not be requested",
      permissions.contains(android.Manifest.permission.ACCESS_FINE_LOCATION)
    )
    assertFalse(
      "ACCESS_BACKGROUND_LOCATION should not be requested",
      permissions.contains(android.Manifest.permission.ACCESS_BACKGROUND_LOCATION)
    )
    val mediaService = packageInfo.services?.firstOrNull {
      it.name == MediaPlaybackService::class.java.name
    }
    assertNotNull("MediaPlaybackService must be registered in manifest", mediaService)
    assertEquals(
      ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK,
      mediaService!!.foregroundServiceType
    )
  }
}
