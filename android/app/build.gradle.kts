import javax.inject.Inject

plugins {
    id("com.android.application")
}

android {
    namespace = "io.github.momokjy.estellia"
    compileSdk = 36

    defaultConfig {
        // 플레이 스토어에 처음 올린 뒤에는 바꿀 수 없다
        applicationId = "io.github.momokjy.estellia"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "9.0.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
}

// 게임 파일은 저장소 맨 위의 것을 그대로 쓴다. 앱을 만들 때마다 app/build 안으로 복사해 assets/www에 넣는다
val webFiles = listOf(
    "index.html",
    "manifest.webmanifest",
    "dist/game.bundle.js",
    "dist/assets.bundle.js",
    "dist/art.bundle.js",
    "dist/fonts.bundle.js",
    "fonts/OFL-Pretendard.txt",
    "fonts/OFL-NotoSerifKR.txt",
    "assets/pwa_icon.png",
    "assets/pwa_icon_512.png",
)

abstract class SyncWebAssets : DefaultTask() {
    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val sources: ConfigurableFileCollection

    @get:Internal
    abstract val webRoot: DirectoryProperty

    @get:Input
    abstract val includes: ListProperty<String>

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @get:Inject
    abstract val fs: FileSystemOperations

    @TaskAction
    fun sync() {
        val root = webRoot.get().asFile
        // 아래 from { } 안에서는 includes가 복사 설정의 속성으로 읽히므로 미리 꺼내 둔다
        val patterns = includes.get()
        val target = outputDir.get().dir("www")
        val missing = patterns.filter { !root.resolve(it).isFile }
        if (missing.isNotEmpty()) {
            throw GradleException("게임 파일이 없습니다: $missing. 저장소 맨 위에서 npm run build와 npm run art:extra를 먼저 실행하세요.")
        }
        fs.sync {
            from(root) { include(patterns) }
            into(target)
        }
    }
}

val gameRoot = rootProject.layout.projectDirectory.dir("..")
val syncWebAssets = tasks.register<SyncWebAssets>("syncWebAssets") {
    webRoot.set(gameRoot)
    includes.set(webFiles)
    sources.from(webFiles.map { gameRoot.file(it) })
    outputDir.set(layout.buildDirectory.dir("generated/webAssets"))
}

androidComponents {
    onVariants { variant ->
        variant.sources.assets?.addGeneratedSourceDirectory(syncWebAssets, SyncWebAssets::outputDir)
    }
}
