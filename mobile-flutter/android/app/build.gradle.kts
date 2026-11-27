import java.util.Properties
import java.security.KeyStore
import java.security.MessageDigest

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file(providers.gradleProperty("releaseSigningProperties").getOrElse("key.properties"))
if (keystorePropertiesFile.exists()) {
    keystorePropertiesFile.inputStream().use { keystoreProperties.load(it) }
}

android {
    namespace = "com.antigravity.key_comunicater_mobile"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.antigravity.key_comunicater_mobile"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            keyAlias = keystoreProperties.getProperty("keyAlias")
            keyPassword = keystoreProperties.getProperty("keyPassword")
            storeFile = keystoreProperties.getProperty("storeFile")?.let { rootProject.file(it) }
            storePassword = keystoreProperties.getProperty("storePassword")
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
        }
    }
}

flutter {
    source = "../.."
}

// Release tasks (including bundles) must use the certificate already issued to 0.1.1 users.
val verifyReleaseCertificate = tasks.register("verifyReleaseCertificate") {
    doLast {
        val config = android.signingConfigs.getByName("release")
        val file = config.storeFile
        check(file != null && file.isFile && !config.keyAlias.isNullOrBlank() && !config.storePassword.isNullOrEmpty() && !config.keyPassword.isNullOrEmpty()) {
            "Release signing configuration is missing or incomplete"
        }
        val store = KeyStore.getInstance(file, config.storePassword!!.toCharArray())
        val alias = config.keyAlias!!
        check(store.isKeyEntry(alias)) { "Release signing alias is missing" }
        val digest = MessageDigest.getInstance("SHA-256").digest(store.getCertificate(alias).encoded)
            .joinToString("") { "%02x".format(it) }
        check(digest == "1f90a055ee95ebfe7000cf35d37339000890a540981e227917d0ecf0bebe4621") {
            "Release signing certificate does not match the pinned SHA-256"
        }
    }
}
tasks.matching { it.name == "preReleaseBuild" || it.name == "validateSigningRelease" }.configureEach {
    dependsOn(verifyReleaseCertificate)
}
